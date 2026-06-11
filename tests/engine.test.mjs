import assert from "node:assert/strict";
import { CanvasEngine } from "../src/canvasEngine.js";

class MockCanvasContext {
  constructor(canvas) {
    this.canvas = canvas;
    this.fillStyle = "";
    this.strokeStyle = "";
    this.lineWidth = 1;
  }

  save() {}
  restore() {}
  clearRect() {}
  fillRect() {}
  beginPath() {}
  arc() {}
  ellipse() {}
  roundRect() {}
  moveTo() {}
  lineTo() {}
  closePath() {}
  fill() {}
  stroke() {}
  bezierCurveTo() {}
  fillText() {}
}

class MockCanvas {
  constructor() {
    this.width = 1280;
    this.height = 820;
    this.context = new MockCanvasContext(this);
  }

  getContext(type) {
    assert.equal(type, "2d");
    return this.context;
  }

  toDataURL() {
    return "data:image/png;base64,mock";
  }
}

const engine = new CanvasEngine(new MockCanvas());

let result = engine.execute([
  {
    type: "draw",
    shape: "circle",
    color: "#e53935",
    fill: "transparent",
    strokeWidth: 8,
    size: "large",
    position: "top-left"
  }
]);

assert.equal(result.results[0].ok, true);
assert.equal(engine.elements.length, 1);
assert.equal(engine.elements[0].position, "top-left");

result = engine.execute([{ type: "move", target: "last", position: "bottom-right" }]);
assert.equal(result.results[0].ok, true);
assert.equal(engine.elements[0].position, "bottom-right");

result = engine.execute([{ type: "restyle", target: "last", color: "#1f6feb", size: "small", strokeWidth: 12 }]);
assert.equal(result.results[0].ok, true);
assert.equal(engine.elements[0].color, "#1f6feb");
assert.equal(engine.elements[0].size, "small");
assert.equal(engine.elements[0].strokeWidth, 12);

result = engine.execute([{ type: "delete", target: "last" }]);
assert.equal(result.results[0].ok, true);
assert.equal(engine.elements.length, 0);

result = engine.execute([{ type: "undo" }]);
assert.equal(result.results[0].ok, true);
assert.equal(engine.elements.length, 1);

result = engine.execute([{ type: "redo" }]);
assert.equal(result.results[0].ok, true);
assert.equal(engine.elements.length, 0);

result = engine.execute([
  { type: "draw", shape: "circle", coordinates: { x: 360, y: 300 }, color: "#1f6feb", strokeWidth: 8, size: "small" },
  { type: "draw", shape: "circle", coordinates: { x: 640, y: 300 }, color: "#1f6feb", strokeWidth: 8, size: "small" },
  { type: "draw", shape: "circle", coordinates: { x: 920, y: 300 }, color: "#1f6feb", strokeWidth: 8, size: "small" }
]);
assert.equal(result.results.length, 3);
assert.equal(engine.elements.length, 3);
assert.equal(engine.elements[1].coordinates.x, 640);

result = engine.execute([
  {
    type: "draw",
    shape: "line",
    color: "#f2994a",
    strokeWidth: 9,
    path: { fromPoint: { x: 640, y: 250 }, toPoint: { x: 640, y: 190 } }
  }
]);
assert.equal(result.results[0].ok, true);
assert.equal(engine.elements.at(-1).path.fromPoint.y, 250);

console.log("engine tests passed");
