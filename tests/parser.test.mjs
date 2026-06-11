import assert from "node:assert/strict";
import { parseVoiceCommand, parseVoiceCommandCandidates, splitComplexCommand } from "../src/commandParser.js";

const cases = [
  {
    text: "画一个红色大圆在左上角",
    expected: { type: "draw", shape: "circle", color: "#e53935", size: "large", position: "top-left" }
  },
  {
    text: "设置线宽为12 然后画一个蓝色箭头从左下到右上",
    expectedActions: ["style", "draw"],
    expectedShape: "arrow"
  },
  {
    text: "设置线宽为十二 然后画一个蓝色箭头从左下到右上",
    expectedActions: ["style", "draw"],
    expectedShape: "arrow",
    expectedStrokeWidth: 12
  },
  {
    text: "写上比赛冠军",
    expected: { type: "draw", shape: "text", text: "比赛冠军" }
  },
  {
    text: "清空画布",
    expected: { type: "clear" }
  },
  {
    text: "背景换成黄色",
    expected: { type: "background", color: "#f2c94c" }
  },
  {
    text: "把最近的图形移动到右下角",
    expected: { type: "move", position: "bottom-right" }
  },
  {
    text: "删除最近图形",
    expected: { type: "delete", target: "last" }
  },
  {
    text: "帮助",
    expected: { type: "help" }
  },
  {
    text: "当前状态",
    expected: { type: "status" }
  },
  {
    text: "演示模式",
    expected: { type: "demo" }
  },
  {
    text: "确认清空",
    expected: { type: "confirm" }
  },
  {
    text: "取消",
    expected: { type: "cancel" }
  },
  {
    text: "把最近图形改成红色",
    expected: { type: "restyle", target: "last", color: "#e53935" }
  },
  {
    text: "把最近图形放大",
    expected: { type: "restyle", target: "last", size: "large" }
  },
  {
    text: "最近图形线宽为十二",
    expected: { type: "restyle", target: "last", strokeWidth: 12 }
  }
];

assert.deepEqual(splitComplexCommand("画圆，然后画星星，再保存"), ["画圆", "画星星", "保存"]);

for (const item of cases) {
  const result = parseVoiceCommand(item.text);
  assert.equal(result.warnings.length, 0, `${item.text} should not warn`);
  if (item.expectedActions) {
    assert.deepEqual(result.actions.map((action) => action.type), item.expectedActions);
    assert.equal(result.actions.at(-1).shape, item.expectedShape);
    if (item.expectedStrokeWidth) {
      assert.equal(result.actions[0].strokeWidth, item.expectedStrokeWidth);
    }
  } else {
    for (const [key, value] of Object.entries(item.expected)) {
      assert.equal(result.actions[0][key], value, `${item.text} ${key}`);
    }
  }
}

const unknown = parseVoiceCommand("给我来点抽象感觉");
assert.equal(unknown.actions.length, 0);
assert.equal(unknown.warnings.length, 1);

const correctedCandidate = parseVoiceCommandCandidates(["画一个蓝色元", "画一个蓝色圆"]);
assert.equal(correctedCandidate.usedAlternative, true);
assert.equal(correctedCandidate.selectedText, "画一个蓝色圆");
assert.equal(correctedCandidate.actions[0].shape, "circle");
assert.equal(correctedCandidate.warnings.length, 0);

const directCandidate = parseVoiceCommandCandidates(["画一个红色圆", "画一个红色园"]);
assert.equal(directCandidate.usedAlternative, false);
assert.equal(directCandidate.selectedText, "画一个红色圆");
assert.equal(directCandidate.actions[0].color, "#e53935");

const repeatedCircles = parseVoiceCommand("画三个蓝色圆");
assert.equal(repeatedCircles.actions.length, 3);
assert.equal(repeatedCircles.actions.every((action) => action.type === "draw" && action.shape === "circle"), true);
assert.equal(repeatedCircles.actions.every((action) => action.color === "#1f6feb"), true);
assert.equal(repeatedCircles.actions.every((action) => action.coordinates), true);

const repeatedStars = parseVoiceCommand("画5个黄色星星");
assert.equal(repeatedStars.actions.length, 5);
assert.equal(repeatedStars.actions.at(-1).batchTotal, 5);

const cappedShapes = parseVoiceCommand("画二十个圆");
assert.equal(cappedShapes.actions.length, 8);

const triangle = parseVoiceCommand("画一个三角形");
assert.equal(triangle.actions.length, 1);
assert.equal(triangle.actions[0].shape, "triangle");

const tree = parseVoiceCommand("画一棵树");
assert.equal(tree.actions.length, 4);
assert.equal(tree.actions.every((action) => action.type === "draw"), true);
assert.equal(tree.actions.every((action) => action.parentComposite === "tree"), true);

const topLeftTree = parseVoiceCommand("在左上角画一棵树");
assert.equal(topLeftTree.actions.length, 4);
assert.equal(topLeftTree.actions[0].coordinates.x < tree.actions[0].coordinates.x, true);
assert.equal(topLeftTree.actions[0].coordinates.y < tree.actions[0].coordinates.y, true);

const house = parseVoiceCommand("画一座房子");
assert.equal(house.actions.length, 5);
assert.equal(house.actions[0].shape, "rectangle");
assert.equal(house.actions[1].shape, "triangle");

const sun = parseVoiceCommand("画太阳");
assert.equal(sun.actions.length, 9);
assert.equal(sun.actions[0].shape, "circle");
assert.equal(sun.actions.slice(1).every((action) => action.shape === "line"), true);
assert.equal(sun.actions.slice(1).every((action) => action.path.fromPoint && action.path.toPoint), true);

const rightSun = parseVoiceCommand("右边画太阳");
assert.equal(rightSun.actions[0].coordinates.x > sun.actions[0].coordinates.x, true);
assert.equal(rightSun.actions.slice(1).every((action) => action.path.fromPoint.x > 640 || action.path.toPoint.x > 640), true);

console.log("parser tests passed");
