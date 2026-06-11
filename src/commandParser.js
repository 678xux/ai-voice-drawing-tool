const COLOR_WORDS = {
  黑色: "#111827",
  黑: "#111827",
  白色: "#ffffff",
  白: "#ffffff",
  红色: "#e53935",
  红: "#e53935",
  蓝色: "#1f6feb",
  蓝: "#1f6feb",
  绿色: "#1f9d55",
  绿: "#1f9d55",
  黄色: "#f2c94c",
  黄: "#f2c94c",
  橙色: "#f2994a",
  橙: "#f2994a",
  紫色: "#8e44ad",
  紫: "#8e44ad",
  粉色: "#ff6fae",
  粉: "#ff6fae",
  青色: "#00a6a6",
  青: "#00a6a6",
  灰色: "#6b7280",
  灰: "#6b7280",
  棕色: "#8b5e3c",
  棕: "#8b5e3c",
  navy: "#1f3a5f",
  red: "#e53935",
  blue: "#1f6feb",
  green: "#1f9d55",
  yellow: "#f2c94c",
  orange: "#f2994a",
  black: "#111827",
  white: "#ffffff",
  purple: "#8e44ad",
  pink: "#ff6fae",
  gray: "#6b7280",
  grey: "#6b7280"
};

const SHAPE_WORDS = [
  ["circle", ["圆形", "圆圈", "圆", "园", "circle"]],
  ["rectangle", ["长方形", "矩形", "方框", "rectangle"]],
  ["square", ["正方形", "方形", "square"]],
  ["ellipse", ["椭圆", "oval", "ellipse"]],
  ["triangle", ["三角形", "三角", "triangle"]],
  ["star", ["五角星", "星星", "星形", "star"]],
  ["heart", ["爱心", "心形", "heart"]],
  ["line", ["直线", "线条", "一条线", "线", "line"]],
  ["arrow", ["箭头", "arrow"]],
  ["text", ["文字", "文本", "写", "输入", "text"]]
];

const POSITION_WORDS = [
  ["top-left", ["左上角", "左上"]],
  ["top-right", ["右上角", "右上"]],
  ["bottom-left", ["左下角", "左下"]],
  ["bottom-right", ["右下角", "右下"]],
  ["top", ["上方", "顶部", "上面"]],
  ["bottom", ["下方", "底部", "下面"]],
  ["left", ["左侧", "左边"]],
  ["right", ["右侧", "右边"]],
  ["center", ["中间", "中央", "中心", "画布中心", "center", "middle"]]
];

const SIZE_WORDS = [
  ["tiny", ["很小", "极小", "tiny"]],
  ["small", ["小一点", "小号", "小的", "小", "small"]],
  ["large", ["大一点", "大号", "大的", "大", "large"]],
  ["huge", ["很大", "巨大", "超大", "huge"]],
  ["medium", ["中等", "适中", "默认", "medium"]]
];

const COMMAND_SPLITTER =
  /(?:，|。|；|;|\.|、|\n|\r|然后|接着|再|之后|并且|同时|以及|还有|then|and then|,)/gi;

const CANVAS_SIZE = { width: 1280, height: 820 };

const COMPOSITE_ANCHORS = {
  tree: { x: 640, y: 455 },
  house: { x: 640, y: 455 },
  sun: { x: 640, y: 410 }
};

const COMPOSITE_TARGETS = {
  center: { x: 640, y: 410 },
  left: { x: 330, y: 410 },
  right: { x: 950, y: 410 },
  top: { x: 640, y: 235 },
  bottom: { x: 640, y: 610 },
  "top-left": { x: 330, y: 260 },
  "top-right": { x: 950, y: 260 },
  "bottom-left": { x: 330, y: 590 },
  "bottom-right": { x: 950, y: 590 }
};

const ACTION_SCORES = {
  draw: 30,
  move: 24,
  restyle: 22,
  delete: 20,
  undo: 18,
  redo: 18,
  background: 16,
  export: 16,
  clear: 14,
  style: 8,
  help: 6,
  status: 6,
  demo: 6,
  confirm: 4,
  cancel: 4
};

export const DEFAULT_CONTEXT = Object.freeze({
  color: "#1f6feb",
  fill: "transparent",
  strokeWidth: 8,
  size: "medium",
  position: "center",
  opacity: 1
});

export function parseVoiceCommand(transcript, context = DEFAULT_CONTEXT) {
  const normalized = normalizeText(transcript);
  if (!normalized) {
    return buildResult(transcript, [], ["没有识别到有效语音内容"]);
  }

  const segments = splitComplexCommand(normalized);
  const working = { ...DEFAULT_CONTEXT, ...context };
  const actions = [];
  const warnings = [];

  for (const segment of segments) {
    const parsed = parseSegment(segment, working);
    if (parsed.warning) {
      warnings.push(parsed.warning);
    }
    if (parsed.action) {
      const expandedActions = expandAction(parsed.action);
      actions.push(...expandedActions);
      for (const action of expandedActions) {
        applyActionToContext(action, working);
      }
    }
  }

  if (!actions.length && !warnings.length) {
    warnings.push("没有匹配到可执行绘图指令");
  }

  return buildResult(transcript, actions, warnings);
}

export function parseVoiceCommandCandidates(transcripts, context = DEFAULT_CONTEXT) {
  const candidates = [...new Set(toArray(transcripts).map(normalizeText).filter(Boolean))].slice(0, 5);
  if (!candidates.length) {
    return parseVoiceCommand("", context);
  }

  const parsedCandidates = candidates.map((text, index) => ({
    text,
    index,
    result: parseVoiceCommand(text, context)
  }));

  const best = parsedCandidates.reduce((currentBest, candidate) => {
    const currentScore = scoreParseResult(currentBest.result, currentBest.index);
    const candidateScore = scoreParseResult(candidate.result, candidate.index);
    return candidateScore > currentScore ? candidate : currentBest;
  });

  return {
    ...best.result,
    requestedText: candidates[0],
    selectedText: best.text,
    usedAlternative: best.index > 0,
    candidateCount: candidates.length
  };
}

export function splitComplexCommand(text) {
  return text
    .split(COMMAND_SPLITTER)
    .map((part) => part.trim())
    .filter(Boolean);
}

function buildResult(originalText, actions, warnings) {
  return {
    originalText,
    actions,
    warnings,
    plan: actions.map(describeAction)
  };
}

function parseSegment(segment, context) {
  if (hasAny(segment, ["确认", "确认清空", "确定", "执行", "confirm"])) {
    return { action: { type: "confirm" } };
  }
  if (hasAny(segment, ["取消", "不用了", "不要", "cancel"])) {
    return { action: { type: "cancel" } };
  }
  if (hasAny(segment, ["帮助", "怎么用", "有哪些指令", "支持什么", "help"])) {
    return { action: { type: "help" } };
  }
  if (hasAny(segment, ["演示模式", "开始演示", "自动演示", "demo"])) {
    return { action: { type: "demo" } };
  }
  if (hasAny(segment, ["当前状态", "状态", "画笔状态", "现在状态", "status"])) {
    return { action: { type: "status" } };
  }
  if (hasAny(segment, ["撤销", "退回", "上一步", "undo"])) {
    return { action: { type: "undo" } };
  }
  if (hasAny(segment, ["重做", "恢复", "redo"])) {
    return { action: { type: "redo" } };
  }
  if (hasAny(segment, ["清空", "清除", "擦掉全部", "重新开始", "clear canvas"])) {
    return { action: { type: "clear" } };
  }
  if (hasAny(segment, ["保存", "导出", "下载", "save", "download"])) {
    return { action: { type: "export" } };
  }

  const color = parseColor(segment);
  const fill = parseFill(segment, color);
  const strokeWidth = parseStrokeWidth(segment);
  const size = parseSize(segment);
  const position = parsePosition(segment);
  const effectiveStrokeWidth = strokeWidth ?? context.strokeWidth;
  const effectiveSize = size ?? context.size;
  const effectivePosition = position ?? context.position;
  const explicitCoordinates = parseCoordinates(segment);

  const composite = parseCompositeDrawing(segment, {
    color: color ?? context.color,
    fill,
    strokeWidth: effectiveStrokeWidth,
    size: effectiveSize,
    position: effectivePosition,
    coordinates: explicitCoordinates
  });
  if (composite) {
    return { action: composite };
  }

  if (hasAny(segment, ["删除", "删掉", "移除", "去掉", "delete", "remove"])) {
    return {
      action: {
        type: "delete",
        target: "last"
      }
    };
  }

  if (hasAny(segment, ["移动", "移到", "挪到", "放到", "放在", "move"]) && (position || explicitCoordinates)) {
    return {
      action: {
        type: "move",
        target: "last",
        position,
        coordinates: explicitCoordinates
      }
    };
  }

  if (mentionsLastElement(segment) && (color || fill || strokeWidth || size)) {
    return {
      action: {
        type: "restyle",
        target: "last",
        color,
        fill,
        strokeWidth,
        size
      }
    };
  }

  if (hasAny(segment, ["背景", "底色", "画布颜色", "background"])) {
    return {
      action: {
        type: "background",
        color: color ?? context.color
      }
    };
  }

  if (isStyleOnly(segment)) {
    return {
      action: {
        type: "style",
        color,
        fill,
        strokeWidth,
        size,
        position
      }
    };
  }

  const text = parseQuotedText(segment);
  if (text || mentionsShape(segment, "text")) {
    return {
      action: {
        type: "draw",
        shape: "text",
        text: text || stripTextCommandWords(segment),
        color: color ?? context.color,
        strokeWidth: effectiveStrokeWidth,
        size: effectiveSize,
        position: effectivePosition,
        coordinates: explicitCoordinates
      }
    };
  }

  const shape = parseShape(segment);
  if (shape) {
    const repeat = parseRepeatCount(segment);
    const action = {
      type: "draw",
      shape,
      color: color ?? context.color,
      fill,
      strokeWidth: effectiveStrokeWidth,
      size: effectiveSize,
      position: effectivePosition,
      coordinates: explicitCoordinates,
      dimensions: parseDimensions(segment),
      repeat
    };

    if (shape === "line" || shape === "arrow") {
      action.path = parsePath(segment);
    }

    return { action };
  }

  if (color || strokeWidth || fill || size || position) {
    return {
      action: {
        type: "style",
        color,
        fill,
        strokeWidth,
        size,
        position
      }
    };
  }

  return { warning: `未理解片段：“${segment}”` };
}

function expandAction(action) {
  if (action.type === "composite") {
    return offsetCompositeActions(action).map((childAction) => ({
      ...cloneAction(childAction),
      parentComposite: action.name
    }));
  }
  if (action.type !== "draw" || !action.repeat || action.repeat <= 1 || action.coordinates) {
    return [action];
  }
  const count = clamp(action.repeat, 1, 8);
  return autoLayoutPoints(count).map((coordinates, index) => ({
    ...cloneAction(action),
    repeat: undefined,
    coordinates,
    batchIndex: index + 1,
    batchTotal: count
  }));
}

function offsetCompositeActions(action) {
  const source = COMPOSITE_ANCHORS[action.name] || COMPOSITE_TARGETS.center;
  const target = action.coordinates || COMPOSITE_TARGETS[action.position] || COMPOSITE_TARGETS.center;
  const delta = {
    x: target.x - source.x,
    y: target.y - source.y
  };

  return action.actions.map((childAction) => offsetAction(childAction, delta));
}

function offsetAction(action, delta) {
  const next = cloneAction(action);
  if (next.coordinates) {
    next.coordinates = clampPoint({
      x: next.coordinates.x + delta.x,
      y: next.coordinates.y + delta.y
    });
  }
  if (next.path?.fromPoint && next.path?.toPoint) {
    next.path.fromPoint = clampPoint({
      x: next.path.fromPoint.x + delta.x,
      y: next.path.fromPoint.y + delta.y
    });
    next.path.toPoint = clampPoint({
      x: next.path.toPoint.x + delta.x,
      y: next.path.toPoint.y + delta.y
    });
  }
  return next;
}

function clampPoint(point) {
  return {
    x: clamp(Math.round(point.x), 0, CANVAS_SIZE.width),
    y: clamp(Math.round(point.y), 0, CANVAS_SIZE.height)
  };
}

function parseCompositeDrawing(text, style) {
  if (hasAny(text, ["树", "树木", "一棵树", "tree"])) {
    return {
      type: "composite",
      name: "tree",
      position: style.position,
      coordinates: style.coordinates,
      actions: [
        drawTemplate("rectangle", { x: 640, y: 540 }, { color: "#8b5e3c", fill: "#8b5e3c", strokeWidth: 4, size: "small", dimensions: { width: 88, height: 190 } }),
        drawTemplate("circle", { x: 640, y: 365 }, { color: style.color || "#1f9d55", fill: style.fill || "#1f9d55", strokeWidth: style.strokeWidth, size: "large", dimensions: { radius: 118 } }),
        drawTemplate("circle", { x: 535, y: 425 }, { color: style.color || "#1f9d55", fill: style.fill || "#1f9d55", strokeWidth: style.strokeWidth, size: "medium", dimensions: { radius: 82 } }),
        drawTemplate("circle", { x: 745, y: 425 }, { color: style.color || "#1f9d55", fill: style.fill || "#1f9d55", strokeWidth: style.strokeWidth, size: "medium", dimensions: { radius: 82 } })
      ]
    };
  }

  if (hasAny(text, ["房子", "房屋", "小屋", "house"])) {
    return {
      type: "composite",
      name: "house",
      position: style.position,
      coordinates: style.coordinates,
      actions: [
        drawTemplate("rectangle", { x: 640, y: 510 }, { color: style.color || "#1f6feb", fill: "#d9f0ec", strokeWidth: style.strokeWidth, size: "large", dimensions: { width: 330, height: 220 } }),
        drawTemplate("triangle", { x: 640, y: 330 }, { color: "#d95f43", fill: "#d95f43", strokeWidth: 6, size: "large", dimensions: { side: 380 } }),
        drawTemplate("rectangle", { x: 640, y: 570 }, { color: "#8b5e3c", fill: "#8b5e3c", strokeWidth: 4, size: "small", dimensions: { width: 76, height: 120 } }),
        drawTemplate("square", { x: 545, y: 495 }, { color: "#0f766e", fill: "#ffffff", strokeWidth: 5, size: "small", dimensions: { side: 62 } }),
        drawTemplate("square", { x: 735, y: 495 }, { color: "#0f766e", fill: "#ffffff", strokeWidth: 5, size: "small", dimensions: { side: 62 } })
      ]
    };
  }

  if (hasAny(text, ["太阳", "日头", "sun"])) {
    const rays = sunRayTemplates();
    return {
      type: "composite",
      name: "sun",
      position: style.position,
      coordinates: style.coordinates,
      actions: [
        drawTemplate("circle", { x: 640, y: 410 }, { color: style.color || "#f2c94c", fill: style.fill || "#f2c94c", strokeWidth: style.strokeWidth, size: "large", dimensions: { radius: 92 } }),
        ...rays.map((path) => drawTemplate("line", undefined, { color: "#f2994a", strokeWidth: 9, path }))
      ]
    };
  }

  return undefined;
}

function sunRayTemplates() {
  const center = { x: 640, y: 410 };
  const inner = 132;
  const outer = 178;
  return Array.from({ length: 8 }, (_, index) => {
    const angle = (Math.PI * 2 * index) / 8;
    return {
      fromPoint: {
        x: Math.round(center.x + Math.cos(angle) * inner),
        y: Math.round(center.y + Math.sin(angle) * inner)
      },
      toPoint: {
        x: Math.round(center.x + Math.cos(angle) * outer),
        y: Math.round(center.y + Math.sin(angle) * outer)
      }
    };
  });
}

function drawTemplate(shape, coordinates, overrides = {}) {
  return {
    type: "draw",
    shape,
    color: overrides.color || DEFAULT_CONTEXT.color,
    fill: overrides.fill,
    strokeWidth: overrides.strokeWidth || DEFAULT_CONTEXT.strokeWidth,
    size: overrides.size || DEFAULT_CONTEXT.size,
    position: overrides.position || DEFAULT_CONTEXT.position,
    coordinates,
    dimensions: overrides.dimensions || {},
    path: overrides.path
  };
}

function autoLayoutPoints(count) {
  const anchors = {
    1: [[0.5, 0.5]],
    2: [[0.36, 0.5], [0.64, 0.5]],
    3: [[0.3, 0.5], [0.5, 0.5], [0.7, 0.5]],
    4: [[0.32, 0.34], [0.68, 0.34], [0.32, 0.66], [0.68, 0.66]],
    5: [[0.28, 0.34], [0.5, 0.34], [0.72, 0.34], [0.38, 0.66], [0.62, 0.66]],
    6: [[0.28, 0.34], [0.5, 0.34], [0.72, 0.34], [0.28, 0.66], [0.5, 0.66], [0.72, 0.66]],
    7: [[0.25, 0.3], [0.5, 0.3], [0.75, 0.3], [0.25, 0.55], [0.5, 0.55], [0.75, 0.55], [0.5, 0.78]],
    8: [[0.24, 0.3], [0.42, 0.3], [0.6, 0.3], [0.78, 0.3], [0.24, 0.68], [0.42, 0.68], [0.6, 0.68], [0.78, 0.68]]
  }[count];

  return anchors.map(([x, y]) => ({
    x: Math.round(CANVAS_SIZE.width * x),
    y: Math.round(CANVAS_SIZE.height * y)
  }));
}

function normalizeText(value) {
  return String(value ?? "")
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'");
}

function toArray(value) {
  return Array.isArray(value) ? value : [value];
}

function scoreParseResult(result, index) {
  const actionScoreTotal = result.actions.reduce((total, action) => total + scoreAction(action), 0);
  const warningPenalty = result.warnings.length * 8;
  const orderPenalty = index * 0.5;
  return actionScoreTotal - warningPenalty - orderPenalty;
}

function scoreAction(action) {
  return ACTION_SCORES[action.type] || 0;
}

function hasAny(text, words) {
  return words.some((word) => text.toLowerCase().includes(word.toLowerCase()));
}

function findByDictionary(text, dictionary) {
  const lower = text.toLowerCase();
  for (const [key, words] of dictionary) {
    if (words.some((word) => lower.includes(word.toLowerCase()))) {
      return key;
    }
  }
  return undefined;
}

function parseColor(text) {
  const lower = text.toLowerCase();
  const hex = lower.match(/#(?:[0-9a-f]{3}){1,2}\b/);
  if (hex) {
    return hex[0];
  }

  const sorted = Object.entries(COLOR_WORDS).sort((a, b) => b[0].length - a[0].length);
  const match = sorted.find(([word]) => lower.includes(word.toLowerCase()));
  return match?.[1];
}

function parseFill(text, color) {
  if (hasAny(text, ["空心", "不要填充", "无填充", "透明填充", "outline"])) {
    return "transparent";
  }
  if (hasAny(text, ["实心", "填充", "涂满", "filled", "fill"])) {
    return color || "currentColor";
  }
  return undefined;
}

function parseStrokeWidth(text, fallback) {
  const numeric = text.match(numberPattern("(?:线宽|画笔|笔触|粗细|stroke|width)"));
  if (numeric) {
    return clamp(parseSpokenNumber(numeric[1]), 1, 40);
  }
  if (hasAny(text, ["很粗", "更粗", "粗一点", "加粗", "thicker"])) {
    return clamp((fallback || DEFAULT_CONTEXT.strokeWidth) + 4, 1, 40);
  }
  if (hasAny(text, ["很细", "更细", "细一点", "变细", "thinner"])) {
    return clamp((fallback || DEFAULT_CONTEXT.strokeWidth) - 3, 1, 40);
  }
  return fallback;
}

function parseSize(text, fallback) {
  const size = findByDictionary(text, SIZE_WORDS);
  return size || fallback;
}

function parsePosition(text, fallback) {
  const position = findByDictionary(text, POSITION_WORDS);
  return position || fallback;
}

function parseCoordinates(text) {
  const xy = text.match(/x\s*(\d{1,4})\s*y\s*(\d{1,4})/i) || text.match(/坐标\s*(\d{1,4})\s*[，, ]\s*(\d{1,4})/);
  if (!xy) {
    return undefined;
  }
  return { x: Number(xy[1]), y: Number(xy[2]) };
}

function parseDimensions(text) {
  const radius = text.match(numberPattern("(?:半径|radius)", 4));
  const width = text.match(numberPattern("(?:宽度|宽|width)", 4));
  const height = text.match(numberPattern("(?:高度|高|height)", 4));
  const side = text.match(numberPattern("(?:边长|side)", 4));
  const size = text.match(numberPattern("(?:大小|尺寸|size)", 4));

  return compactObject({
    radius: radius ? parseSpokenNumber(radius[1]) : undefined,
    width: width ? parseSpokenNumber(width[1]) : undefined,
    height: height ? parseSpokenNumber(height[1]) : undefined,
    side: side ? parseSpokenNumber(side[1]) : undefined,
    size: size ? parseSpokenNumber(size[1]) : undefined
  });
}

function parseRepeatCount(text) {
  const match =
    text.match(/([0-9]{1,2}|[零〇一二两三四五六七八九十]{1,4})\s*(?:个|只|颗|枚|条|朵|幅|张)/) ||
    text.match(/(?:draw|create)\s+([0-9]{1,2})/i);
  if (!match) {
    return undefined;
  }
  const count = parseSpokenNumber(match[1]);
  return count > 1 ? clamp(count, 2, 8) : undefined;
}

function numberPattern(prefix, maxDigits = 2) {
  return new RegExp(`${prefix}\\s*(?:为|是|到|=|:)?\\s*([0-9]{1,${maxDigits}}|[零〇一二两三四五六七八九十百千]{1,8})`, "i");
}

function parseSpokenNumber(value) {
  if (/^\d+$/.test(value)) {
    return Number(value);
  }

  const digits = {
    零: 0,
    "〇": 0,
    一: 1,
    二: 2,
    两: 2,
    三: 3,
    四: 4,
    五: 5,
    六: 6,
    七: 7,
    八: 8,
    九: 9
  };
  const units = { 十: 10, 百: 100, 千: 1000 };
  let total = 0;
  let current = 0;

  for (const char of value) {
    if (char in digits) {
      current = digits[char];
    } else if (char in units) {
      total += (current || 1) * units[char];
      current = 0;
    }
  }

  return total + current;
}

function parsePath(text) {
  const fromTo =
    text.match(/从(.+?)(?:到|至|连到)(.+)/) ||
    text.match(/from\s+(.+?)\s+to\s+(.+)/i);

  if (!fromTo) {
    return undefined;
  }

  return {
    from: parsePosition(fromTo[1], "left"),
    to: parsePosition(fromTo[2], "right")
  };
}

function parseShape(text) {
  return findByDictionary(text, SHAPE_WORDS);
}

function mentionsShape(text, target) {
  return parseShape(text) === target;
}

function isStyleOnly(text) {
  return hasAny(text, ["换成", "改成", "设置", "调整", "线宽", "画笔", "笔触", "颜色", "style"]);
}

function mentionsLastElement(text) {
  return hasAny(text, ["最近", "上一个", "上一", "刚才", "最后", "last"]);
}

function parseQuotedText(text) {
  const quoted = text.match(/["'](.+?)["']/);
  if (quoted) {
    return quoted[1].trim();
  }

  const writeMatch = text.match(/(?:写上|写|输入|添加文字|文字是|文本是)\s*(.+)$/);
  if (writeMatch) {
    return writeMatch[1].replace(/^(文字|文本)/, "").trim();
  }

  return "";
}

function stripTextCommandWords(text) {
  return text
    .replace(/^(写上|写|输入|添加文字|文字|文本|text)/i, "")
    .trim();
}

function compactObject(object) {
  return Object.fromEntries(Object.entries(object).filter(([, value]) => value !== undefined));
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function cloneAction(action) {
  return JSON.parse(JSON.stringify(action));
}

function applyActionToContext(action, context) {
  if (action.type === "style" || action.type === "draw") {
    if (action.color) context.color = action.color;
    if (action.fill) context.fill = action.fill;
    if (action.strokeWidth) context.strokeWidth = action.strokeWidth;
    if (action.size) context.size = action.size;
    if (action.position) context.position = action.position;
  }
  if (action.type === "background" && action.color) {
    context.background = action.color;
  }
}

export function describeAction(action) {
  if (action.type === "confirm") return "确认执行待确认操作";
  if (action.type === "cancel") return "取消待确认操作";
  if (action.type === "help") return "播报支持的语音指令";
  if (action.type === "demo") return "运行语音绘图演示";
  if (action.type === "status") return "播报当前画布状态";
  if (action.type === "undo") return "撤销上一步";
  if (action.type === "redo") return "恢复下一步";
  if (action.type === "clear") return "清空画布";
  if (action.type === "export") return "导出当前作品";
  if (action.type === "delete") return "删除最近绘制的图形";
  if (action.type === "move") return `移动最近图形到 ${action.position || "指定坐标"}`;
  if (action.type === "restyle") return "修改最近图形样式";
  if (action.type === "background") return `设置背景为 ${action.color}`;
  if (action.type === "style") {
    const parts = [
      action.color ? `颜色 ${action.color}` : "",
      action.fill ? `填充 ${action.fill}` : "",
      action.strokeWidth ? `线宽 ${action.strokeWidth}` : "",
      action.size ? `尺寸 ${action.size}` : "",
      action.position ? `位置 ${action.position}` : ""
    ].filter(Boolean);
    return `更新画笔：${parts.join("，")}`;
  }
  if (action.shape === "text") {
    return `写入文字“${action.text || ""}”`;
  }
  return `绘制 ${action.shape}，颜色 ${action.color}，位置 ${action.position}`;
}
