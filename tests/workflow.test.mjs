import assert from "node:assert/strict";
import { CanvasEngine } from "../src/canvasEngine.js";
import { parseVoiceCommand, parseVoiceCommandCandidates } from "../src/commandParser.js";
import { MockCanvas } from "./helpers/mockCanvas.mjs";

const engine = new CanvasEngine(new MockCanvas());
let parserContext = undefined;

const commands = [
  "背景换成灰色",
  "在左上角画一棵树",
  "右边画太阳",
  "画三个蓝色圆",
  "设置线宽为十二，然后画一个蓝色箭头从左下到右上",
  "写上 AI 语音绘图",
  "把最近图形改成红色"
];

for (const command of commands) {
  const parsed = parseVoiceCommand(command, parserContext);
  assert.equal(parsed.warnings.length, 0, `${command} should parse without warnings`);
  const executableActions = parsed.actions.filter((action) => !["help", "status", "confirm", "cancel", "demo"].includes(action.type));
  const execution = engine.execute(executableActions);
  parserContext = {
    color: execution.state.color,
    fill: execution.state.fill,
    strokeWidth: execution.state.strokeWidth,
    size: execution.state.size,
    position: execution.state.position
  };
}

assert.equal(engine.state.background, "#6b7280");
assert.equal(engine.elements.some((element) => element.parentComposite === "tree"), true);
assert.equal(engine.elements.some((element) => element.parentComposite === "sun"), true);
assert.equal(engine.elements.filter((element) => element.shape === "circle" && element.color === "#1f6feb").length >= 3, true);
assert.equal(engine.elements.some((element) => element.shape === "arrow" && element.strokeWidth === 12), true);
assert.equal(engine.elements.at(-1).shape, "text");
assert.equal(engine.elements.at(-1).color, "#e53935");
assert.equal(engine.actionCount >= commands.length, true);

const candidateEngine = new CanvasEngine(new MockCanvas());
const corrected = parseVoiceCommandCandidates(["画一个蓝色元", "画一个蓝色圆"]);
assert.equal(corrected.usedAlternative, true);
candidateEngine.execute(corrected.actions);
assert.equal(candidateEngine.elements.length, 1);
assert.equal(candidateEngine.elements[0].shape, "circle");
assert.equal(candidateEngine.elements[0].color, "#1f6feb");

console.log("workflow tests passed");
