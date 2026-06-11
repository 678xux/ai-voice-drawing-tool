import assert from "node:assert/strict";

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

export class MockCanvas {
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
