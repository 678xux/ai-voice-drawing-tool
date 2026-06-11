const SIZE_SCALE = {
  tiny: 0.48,
  small: 0.7,
  medium: 1,
  large: 1.35,
  huge: 1.75
};

const POSITION_ANCHORS = {
  center: [0.5, 0.5],
  left: [0.24, 0.5],
  right: [0.76, 0.5],
  top: [0.5, 0.24],
  bottom: [0.5, 0.76],
  "top-left": [0.24, 0.24],
  "top-right": [0.76, 0.24],
  "bottom-left": [0.24, 0.76],
  "bottom-right": [0.76, 0.76]
};

export class CanvasEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.state = {
      color: "#1f6feb",
      fill: "transparent",
      strokeWidth: 8,
      size: "medium",
      position: "center",
      background: "#fffdf8"
    };
    this.elements = [];
    this.history = [];
    this.redoStack = [];
    this.actionCount = 0;
    this.resetCanvas();
  }

  execute(actions) {
    const startedAt = performance.now();
    const results = [];
    for (const action of actions) {
      results.push(this.executeOne(action));
    }
    return {
      results,
      durationMs: Math.round(performance.now() - startedAt),
      state: { ...this.state },
      actionCount: this.actionCount
    };
  }

  executeOne(action) {
    if (action.type === "style") {
      this.applyStyle(action);
      return { ok: true, message: "样式已更新" };
    }
    if (action.type === "background") {
      this.snapshot();
      this.state.background = action.color || this.state.background;
      this.renderScene();
      this.redoStack = [];
      this.actionCount += 1;
      return { ok: true, message: "背景已更新" };
    }
    if (action.type === "clear") {
      this.snapshot();
      this.elements = [];
      this.resetCanvas();
      this.redoStack = [];
      this.actionCount += 1;
      return { ok: true, message: "画布已清空" };
    }
    if (action.type === "undo") {
      return this.undo();
    }
    if (action.type === "redo") {
      return this.redo();
    }
    if (action.type === "export") {
      this.exportPng();
      return { ok: true, message: "图片已导出" };
    }
    if (action.type === "delete") {
      return this.deleteLastElement();
    }
    if (action.type === "move") {
      return this.moveLastElement(action);
    }
    if (action.type === "restyle") {
      return this.restyleLastElement(action);
    }
    if (action.type === "draw") {
      this.snapshot();
      const element = this.materializeDrawAction(action);
      this.elements.push(element);
      this.draw(element);
      this.applyStyle(element);
      this.redoStack = [];
      this.actionCount += 1;
      return { ok: true, message: `已绘制 ${action.shape}` };
    }
    return { ok: false, message: "未知动作" };
  }

  applyStyle(action) {
    for (const key of ["color", "fill", "strokeWidth", "size", "position"]) {
      if (action[key]) {
        this.state[key] = action[key];
      }
    }
  }

  resetCanvas() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.paintBackground();
  }

  paintBackground() {
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = this.state.background;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.restore();
  }

  snapshot() {
    this.history.push(this.captureSnapshot());
    if (this.history.length > 40) {
      this.history.shift();
    }
  }

  captureSnapshot() {
    return {
      state: { ...this.state },
      elements: this.elements.map(cloneAction)
    };
  }

  restoreSnapshot(snapshot) {
    this.state = { ...snapshot.state };
    this.elements = snapshot.elements.map(cloneAction);
    this.renderScene();
  }

  renderScene() {
    this.resetCanvas();
    for (const element of this.elements) {
      this.draw(element);
    }
  }

  undo() {
    const previous = this.history.pop();
    if (!previous) {
      return { ok: false, message: "没有可撤销内容" };
    }
    this.redoStack.push(this.captureSnapshot());
    this.restoreSnapshot(previous);
    this.actionCount += 1;
    return { ok: true, message: "已撤销" };
  }

  redo() {
    const next = this.redoStack.pop();
    if (!next) {
      return { ok: false, message: "没有可恢复内容" };
    }
    this.history.push(this.captureSnapshot());
    this.restoreSnapshot(next);
    this.actionCount += 1;
    return { ok: true, message: "已恢复" };
  }

  deleteLastElement() {
    if (!this.elements.length) {
      return { ok: false, message: "没有可删除图形" };
    }
    this.snapshot();
    this.elements.pop();
    this.renderScene();
    this.redoStack = [];
    this.actionCount += 1;
    return { ok: true, message: "已删除最近图形" };
  }

  moveLastElement(action) {
    if (!this.elements.length) {
      return { ok: false, message: "没有可移动图形" };
    }
    this.snapshot();
    const element = this.elements[this.elements.length - 1];
    if (action.coordinates) {
      element.coordinates = { ...action.coordinates };
      delete element.position;
      delete element.path;
    } else if (action.position) {
      element.position = action.position;
      delete element.coordinates;
      delete element.path;
    }
    this.renderScene();
    this.redoStack = [];
    this.actionCount += 1;
    return { ok: true, message: "已移动最近图形" };
  }

  restyleLastElement(action) {
    if (!this.elements.length) {
      return { ok: false, message: "没有可修改图形" };
    }
    this.snapshot();
    const element = this.elements[this.elements.length - 1];
    for (const key of ["color", "fill", "strokeWidth", "size"]) {
      if (action[key]) {
        element[key] = action[key];
      }
    }
    this.renderScene();
    this.redoStack = [];
    this.actionCount += 1;
    return { ok: true, message: "已修改最近图形样式" };
  }

  materializeDrawAction(action) {
    return {
      ...cloneAction(action),
      color: action.color || this.state.color,
      fill: action.fill || this.state.fill,
      strokeWidth: action.strokeWidth || this.state.strokeWidth,
      size: action.size || this.state.size,
      position: action.position || this.state.position,
      dimensions: action.dimensions || {}
    };
  }

  draw(action) {
    const ctx = this.ctx;
    const style = this.resolveStyle(action);
    const point = this.resolvePoint(action);
    const size = this.resolveSize(action);

    ctx.save();
    ctx.lineWidth = style.strokeWidth;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = style.color;
    ctx.fillStyle = style.fill === "currentColor" ? style.color : style.fill;
    ctx.globalAlpha = action.opacity ?? 1;

    if (action.shape === "circle") this.drawCircle(point, size);
    if (action.shape === "ellipse") this.drawEllipse(point, size);
    if (action.shape === "rectangle") this.drawRectangle(point, size);
    if (action.shape === "square") this.drawSquare(point, size);
    if (action.shape === "triangle") this.drawTriangle(point, size);
    if (action.shape === "star") this.drawStar(point, size);
    if (action.shape === "heart") this.drawHeart(point, size);
    if (action.shape === "line") this.drawLine(action, style);
    if (action.shape === "arrow") this.drawArrow(action, style);
    if (action.shape === "text") this.drawText(action, point, size, style);

    ctx.restore();
  }

  resolveStyle(action) {
    return {
      color: action.color || this.state.color,
      fill: action.fill || this.state.fill,
      strokeWidth: action.strokeWidth || this.state.strokeWidth
    };
  }

  resolvePoint(action) {
    if (action.coordinates) {
      return {
        x: clamp(action.coordinates.x, 40, this.canvas.width - 40),
        y: clamp(action.coordinates.y, 40, this.canvas.height - 40)
      };
    }
    const anchor = POSITION_ANCHORS[action.position || this.state.position] || POSITION_ANCHORS.center;
    return {
      x: Math.round(this.canvas.width * anchor[0]),
      y: Math.round(this.canvas.height * anchor[1])
    };
  }

  resolveSize(action) {
    const scale = SIZE_SCALE[action.size || this.state.size] || 1;
    const dimensions = action.dimensions || {};
    return {
      radius: dimensions.radius || dimensions.size || Math.round(72 * scale),
      width: dimensions.width || dimensions.size || Math.round(190 * scale),
      height: dimensions.height || dimensions.size || Math.round(130 * scale),
      side: dimensions.side || dimensions.size || Math.round(145 * scale),
      font: dimensions.size || Math.round(50 * scale)
    };
  }

  drawCircle(point, size) {
    this.ctx.beginPath();
    this.ctx.arc(point.x, point.y, size.radius, 0, Math.PI * 2);
    this.fillAndStroke();
  }

  drawEllipse(point, size) {
    this.ctx.beginPath();
    this.ctx.ellipse(point.x, point.y, size.width * 0.5, size.height * 0.5, 0, 0, Math.PI * 2);
    this.fillAndStroke();
  }

  drawRectangle(point, size) {
    this.ctx.beginPath();
    this.ctx.roundRect(point.x - size.width / 2, point.y - size.height / 2, size.width, size.height, 18);
    this.fillAndStroke();
  }

  drawSquare(point, size) {
    this.ctx.beginPath();
    this.ctx.roundRect(point.x - size.side / 2, point.y - size.side / 2, size.side, size.side, 14);
    this.fillAndStroke();
  }

  drawTriangle(point, size) {
    const h = size.side * 0.95;
    this.ctx.beginPath();
    this.ctx.moveTo(point.x, point.y - h / 2);
    this.ctx.lineTo(point.x - size.side / 2, point.y + h / 2);
    this.ctx.lineTo(point.x + size.side / 2, point.y + h / 2);
    this.ctx.closePath();
    this.fillAndStroke();
  }

  drawStar(point, size) {
    const outer = size.radius;
    const inner = outer * 0.43;
    this.ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const radius = i % 2 === 0 ? outer : inner;
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      const x = point.x + Math.cos(angle) * radius;
      const y = point.y + Math.sin(angle) * radius;
      if (i === 0) this.ctx.moveTo(x, y);
      else this.ctx.lineTo(x, y);
    }
    this.ctx.closePath();
    this.fillAndStroke();
  }

  drawHeart(point, size) {
    const scale = size.radius / 78;
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.moveTo(point.x, point.y + 28 * scale);
    ctx.bezierCurveTo(point.x - 110 * scale, point.y - 38 * scale, point.x - 62 * scale, point.y - 110 * scale, point.x, point.y - 54 * scale);
    ctx.bezierCurveTo(point.x + 62 * scale, point.y - 110 * scale, point.x + 110 * scale, point.y - 38 * scale, point.x, point.y + 28 * scale);
    ctx.closePath();
    this.fillAndStroke();
  }

  drawLine(action) {
    const { from, to } = this.resolvePath(action);
    this.ctx.beginPath();
    this.ctx.moveTo(from.x, from.y);
    this.ctx.lineTo(to.x, to.y);
    this.ctx.stroke();
  }

  drawArrow(action, style) {
    const { from, to } = this.resolvePath(action);
    this.drawLine(action);
    const angle = Math.atan2(to.y - from.y, to.x - from.x);
    const length = 28 + style.strokeWidth;
    this.ctx.beginPath();
    this.ctx.moveTo(to.x, to.y);
    this.ctx.lineTo(to.x - Math.cos(angle - Math.PI / 6) * length, to.y - Math.sin(angle - Math.PI / 6) * length);
    this.ctx.moveTo(to.x, to.y);
    this.ctx.lineTo(to.x - Math.cos(angle + Math.PI / 6) * length, to.y - Math.sin(angle + Math.PI / 6) * length);
    this.ctx.stroke();
  }

  drawText(action, point, size, style) {
    const text = action.text || "Text";
    this.ctx.font = `700 ${size.font}px "Segoe UI", "Microsoft YaHei", sans-serif`;
    this.ctx.textAlign = "center";
    this.ctx.textBaseline = "middle";
    this.ctx.fillStyle = style.color;
    this.ctx.fillText(text, point.x, point.y);
  }

  resolvePath(action) {
    if (action.path) {
      if (action.path.fromPoint && action.path.toPoint) {
        return {
          from: {
            x: clamp(action.path.fromPoint.x, 0, this.canvas.width),
            y: clamp(action.path.fromPoint.y, 0, this.canvas.height)
          },
          to: {
            x: clamp(action.path.toPoint.x, 0, this.canvas.width),
            y: clamp(action.path.toPoint.y, 0, this.canvas.height)
          }
        };
      }
      return {
        from: this.pointFromPosition(action.path.from || "left"),
        to: this.pointFromPosition(action.path.to || "right")
      };
    }
    if (action.position === "top" || action.position === "bottom") {
      return {
        from: this.pointFromPosition("left"),
        to: this.pointFromPosition("right")
      };
    }
    return {
      from: this.pointFromPosition("left"),
      to: this.pointFromPosition("right")
    };
  }

  pointFromPosition(position) {
    const anchor = POSITION_ANCHORS[position] || POSITION_ANCHORS.center;
    return {
      x: Math.round(this.canvas.width * anchor[0]),
      y: Math.round(this.canvas.height * anchor[1])
    };
  }

  fillAndStroke() {
    if (this.ctx.fillStyle !== "rgba(0, 0, 0, 0)" && this.ctx.fillStyle !== "transparent") {
      this.ctx.fill();
    }
    this.ctx.stroke();
  }

  exportPng() {
    const link = document.createElement("a");
    link.download = `voice-drawing-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.png`;
    link.href = this.canvas.toDataURL("image/png");
    link.click();
  }
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function cloneAction(action) {
  return JSON.parse(JSON.stringify(action));
}
