import { spawnSync } from "node:child_process";

const commands = [
  ["node", ["--check", "scripts/serve.mjs"]],
  ["node", ["--check", "src/app.js"]],
  ["node", ["--check", "src/canvasEngine.js"]],
  ["node", ["--check", "src/commandParser.js"]],
  ["node", ["--check", "src/speechFeedback.js"]],
  ["node", ["--check", "src/voiceController.js"]],
  ["node", ["--check", "tests/parser.test.mjs"]],
  ["node", ["--check", "tests/engine.test.mjs"]],
  ["node", ["--check", "tests/workflow.test.mjs"]],
  ["node", ["--check", "tests/helpers/mockCanvas.mjs"]],
  ["node", ["tests/parser.test.mjs"]],
  ["node", ["tests/engine.test.mjs"]],
  ["node", ["tests/workflow.test.mjs"]]
];

for (const [command, args] of commands) {
  const label = [command, ...args].join(" ");
  console.log(`> ${label}`);
  const result = spawnSync(command, args, { stdio: "inherit" });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

console.log("all checks passed");
