// Draws the console header: node render.mjs
// A terminal runs my bio as commands. Each picture is made of the 13 blocks from my
// GitHub avatar, and each block is made of the five-letter word being run.
import { writeFileSync } from "node:fs";

const LOOP = 22;
const CHAR = 12; // width of one character
const ROW = 20; // height of one line
const COLS = 35; // 7 blocks of 5 letters
const ROWS = 18; // 6 blocks of 3 lines

const AVATAR = ["...#...", ".##.##.", ".#.#.#.", ".#.#.#.", "..#.#..", "......."];
const CURVE = ["......#", ".....##", ".....##", "....###", "..#####", "......."];
const SMILE = [".#...#.", ".#...#.", ".......", "#.....#", "##...##", "..###.."];

const STEPS = [
  { command: "./build", reply: "13 blocks, 0 warnings", word: "build", picture: AVATAR, start: 0.6, end: 4.4 },
  { command: "./break", reply: "oops. core dumped", word: "break", picture: AVATAR, broken: true, start: 4.4, end: 8 },
  { command: "./learn", reply: "reading the stack trace...", word: "learn", picture: CURVE, start: 8, end: 11.8 },
  { command: "./rebuild", reply: "13 blocks, 1 lesson", word: "again", picture: AVATAR, start: 11.8, end: 15.4 },
  { command: "./smile", reply: "even better.", word: "smile", picture: SMILE, start: 15.4, end: LOOP, last: true },
];

const THEMES = {
  light: { bg: "#CFF3EE", bar: "#B4E8E1", ink: "#0B3236", dim: "#3C7478", art: "#0E6B70", bad: "#B3263A", good: "#0B3236" },
  dark: { bg: "#0A2529", bar: "#113439", ink: "#E9FFFB", dim: "#7FB0B0", art: "#81E0D6", bad: "#FF8A7A", good: "#FFD166" },
};

// Same "random" on every run, so the files only change when the design does.
function randomizer(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

function draw({ picture, word, broken }) {
  const grid = Array.from({ length: ROWS }, () => Array(COLS).fill(" "));
  const random = randomizer(7);
  let blocks = 0;
  picture.forEach((line, by) => [...line].forEach((mark, bx) => {
    if (mark !== "#") return;
    blocks += 1;
    const dx = broken ? Math.round((random() - 0.5) * 12) : 0;
    const dy = broken ? Math.round((random() - 0.3) * 7) : 0;
    for (let y = 0; y < 3; y++) for (let x = 0; x < 5; x++) {
      const row = by * 3 + y + dy + (broken && random() > 0.8 ? 1 : 0);
      const col = bx * 5 + x + dx;
      const char = broken && random() > 0.65 ? "/\\*#%?"[Math.floor(random() * 6)] : word[x];
      if (grid[row]?.[col]) grid[row][col] = char;
    }
  }));
  if (blocks !== 13) throw new Error(`Expected 13 blocks, got ${blocks}`);
  return grid.map((row) => row.join(""));
}

const pct = (seconds) => `${((seconds / LOOP) * 100).toFixed(2)}%`;
const escape = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/ /g, "\u00a0");
// textLength pins every line to the grid, whatever monospace font the reader has.
const line = (x, y, text, attributes = "") =>
  `<text x="${x}" y="${y}" textLength="${text.length * CHAR}" ${attributes}>${escape(text)}</text>`;

function header(c) {
  const css = [];
  const art = [];
  const log = [];
  const leftX = 60;
  const artX = 712;
  const artY = 112;
  const prompt = "~ $ ";

  STEPS.forEach((step, n) => {
    const typed = step.start + 0.8; // the command is typed, then the picture is printed
    const printed = typed + 0.9;
    const color = step.broken ? c.bad : step.last ? c.good : c.art;
    const gone = step.last ? LOOP - 0.5 : step.end + 0.8;

    // Each picture appears line by line, like a slow terminal.
    css.push(`@keyframes p${n}{0%,${pct(typed)}{opacity:0}${pct(typed + 0.01)},${pct(gone)}{opacity:1}${pct(gone + 0.01)},100%{opacity:0}}
.p${n}{opacity:${step.last ? 1 : 0};animation:p${n} ${LOOP}s infinite backwards}`);
    const rows = draw(step).map((text, i) => {
      const first = text.search(/\S/);
      if (first < 0) return "";
      const body = text.trim();
      return line(artX + first * CHAR, artY + i * ROW, body, `class="p${n}" style="animation-delay:${(i * 0.04).toFixed(2)}s"`);
    });
    art.push(`<g fill="${color}" font-weight="700">${rows.join("")}</g>`);

    // A cover the colour of the background slides off to "type" the command.
    const y = 118 + n * 76;
    const width = step.command.length * CHAR;
    css.push(`@keyframes l${n}{0%,${pct(step.start)}{opacity:0}${pct(step.start + 0.01)},${pct(LOOP - 0.5)}{opacity:1}${pct(LOOP - 0.49)},100%{opacity:0}}
@keyframes c${n}{0%,${pct(step.start + 0.15)}{transform:scaleX(1);animation-timing-function:steps(${step.command.length})}${pct(typed)},100%{transform:scaleX(0)}}
@keyframes r${n}{0%,${pct(printed)}{opacity:0}${pct(printed + 0.01)},${pct(LOOP - 0.5)}{opacity:1}${pct(LOOP - 0.49)},100%{opacity:0}}
.l${n}{animation:l${n} ${LOOP}s infinite}.c${n}{transform:scaleX(0);transform-box:fill-box;transform-origin:right;animation:c${n} ${LOOP}s infinite}.r${n}{animation:r${n} ${LOOP}s infinite}`);
    log.push(`<g class="l${n}">${line(leftX, y, prompt, `fill="${c.dim}"`)}${line(leftX + prompt.length * CHAR, y, step.command, `fill="${c.ink}" font-weight="700"`)}<rect class="c${n}" x="${leftX + prompt.length * CHAR}" y="${y - 20}" width="${width + 4}" height="28" fill="${c.bg}"/></g>
${line(leftX, y + 30, step.reply, `class="r${n}" fill="${step.broken ? c.bad : step.last ? c.good : c.dim}"`)}`);
  });

  // The cursor waits after the last reply.
  const endY = 118 + STEPS.length * 76;
  const ready = STEPS.at(-1).start + 2.2;
  css.push(`@keyframes ready{0%,${pct(ready)}{opacity:0}${pct(ready + 0.01)},${pct(LOOP - 0.5)}{opacity:1}${pct(LOOP - 0.49)},100%{opacity:0}}.ready{animation:ready ${LOOP}s infinite}
@keyframes blink{50%{opacity:0}}.cursor{animation:blink 1.1s steps(1) infinite}`);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 560" role="img" aria-label="A console runs: build, break, learn, rebuild, smile. Each command draws a picture, the last one is a smile.">
<style>text{font-family:ui-monospace,'Cascadia Mono',Consolas,Menlo,'DejaVu Sans Mono',monospace;font-size:20px}
${css.join("\n")}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>
<rect width="1200" height="560" rx="16" fill="${c.bg}"/>
<path d="M0 52V16A16 16 0 0 1 16 0H1184A16 16 0 0 1 1200 16V52Z" fill="${c.bar}"/>
${line(leftX, 33, "bosithon@github", `fill="${c.ink}"`)}
${log.join("\n")}
<g class="ready">${line(leftX, endY, prompt, `fill="${c.dim}"`)}<rect class="cursor" x="${leftX + prompt.length * CHAR}" y="${endY - 18}" width="12" height="23" fill="${c.ink}"/></g>
${art.join("\n")}
</svg>
`;
}

for (const [name, colors] of Object.entries(THEMES)) {
  writeFileSync(new URL(`header-${name}.svg`, import.meta.url), header(colors));
}
