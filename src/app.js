import { CanvasEngine } from "./canvasEngine.js";
import { DEFAULT_CONTEXT, parseVoiceCommand, parseVoiceCommandCandidates } from "./commandParser.js";
import { SpeechFeedback } from "./speechFeedback.js";
import { VoiceController } from "./voiceController.js";

const canvas = document.querySelector("#drawingCanvas");
const statusBox = document.querySelector("#liveStatus");
const statusText = document.querySelector("#statusText");
const transcriptEl = document.querySelector("#transcript");
const planList = document.querySelector("#planList");
const latencyEl = document.querySelector("#latency");
const actionCountEl = document.querySelector("#actionCount");
const modeLabel = document.querySelector("#modeLabel");
const brushLabel = document.querySelector("#brushLabel");
const eventLog = document.querySelector("#eventLog");

const engine = new CanvasEngine(canvas);
const voice = new VoiceController({ lang: "zh-CN", continuous: true });
const feedback = new SpeechFeedback({ lang: "zh-CN" });
let parserContext = { ...DEFAULT_CONTEXT };
let pendingConfirmation = null;
let demoRunning = false;

const DEMO_COMMANDS = [
  "背景换成灰色",
  "在左上角画一棵树",
  "右边画太阳",
  "画三个蓝色圆",
  "设置线宽为十二，然后画一个蓝色箭头从左下到右上",
  "写上 AI 语音绘图",
  "把最近图形改成红色",
  "当前状态"
];

renderPlan(["加载语音识别服务"]);
logEvent("应用已启动，等待浏览器麦克风权限。");
feedback.speak("语音绘图工具已启动，请允许麦克风权限。", { interrupt: false });

if (voice.supported) {
  voice.addEventListener("state", (event) => updateStatus(event.detail));
  voice.addEventListener("error", (event) => {
    updateStatus({ state: "error", message: event.detail.message });
    logEvent(event.detail.message, "error");
    feedback.speak(event.detail.message);
  });
  voice.addEventListener("transcript", (event) => handleTranscript(event.detail));
  window.setTimeout(() => voice.start(), 650);
} else {
  updateStatus({ state: "error", message: "当前浏览器不支持 Web Speech API" });
  renderPlan(["请使用 Chrome 或 Edge 运行作品"]);
    logEvent("当前浏览器缺少语音识别能力。", "error");
  feedback.speak("当前浏览器不支持语音识别，请使用 Chrome 或 Edge。");
}

function handleTranscript(detail) {
  const visibleText = detail.final || detail.interim;
  if (visibleText) {
    transcriptEl.textContent = visibleText;
  }
  if (!detail.final) {
    return;
  }

  const candidates = [detail.final, ...(detail.alternatives || [])];
  const parsed = parseVoiceCommandCandidates(candidates, parserContext);
  if (parsed.usedAlternative) {
    logEvent(`已采用更可信的候选识别：“${parsed.selectedText}”`);
  }
  renderPlan(parsed.plan.length ? parsed.plan : parsed.warnings);

  for (const warning of parsed.warnings) {
    logEvent(warning, "warn");
  }

  if (!parsed.actions.length) {
    if (parsed.warnings.length) {
      feedback.speak("没有理解这条绘图指令，请换一种说法。");
    }
    return;
  }

  const assistantActions = parsed.actions.filter(isAssistantAction);
  const drawingActions = parsed.actions.filter((action) => !isAssistantAction(action));

  for (const action of assistantActions) {
    handleAssistantAction(action);
  }

  if (!drawingActions.length) {
    return;
  }

  const executableActions = [];
  for (const action of drawingActions) {
    if (action.type === "clear") {
      pendingConfirmation = {
        label: "清空画布",
        actions: [action]
      };
      const message = "清空画布会删除当前作品。请说确认清空，或说取消。";
      renderPlan([message]);
      logEvent(message, "warn");
      feedback.speak(message);
    } else {
      executableActions.push(action);
    }
  }

  if (!executableActions.length) {
    return;
  }

  const execution = engine.execute(executableActions);
  parserContext = {
    ...parserContext,
    color: execution.state.color,
    fill: execution.state.fill,
    strokeWidth: execution.state.strokeWidth,
    size: execution.state.size,
    position: execution.state.position
  };

  const latency = detail.speechStartedAt
    ? Math.max(0, Math.round(performance.now() - detail.speechStartedAt))
    : execution.durationMs;
  latencyEl.textContent = `${latency} ms`;
  actionCountEl.textContent = String(execution.actionCount);
  brushLabel.textContent = `${execution.state.color} / ${execution.state.strokeWidth}`;

  for (const result of execution.results) {
    logEvent(result.message, result.ok ? "info" : "warn");
  }
  feedback.speak(summarizeExecution(execution.results));
}

function isAssistantAction(action) {
  return ["help", "status", "demo", "confirm", "cancel"].includes(action.type);
}

function handleAssistantAction(action) {
  if (action.type === "demo") {
    runDemoSequence();
    return;
  }

  if (action.type === "confirm") {
    if (!pendingConfirmation) {
      const message = "当前没有等待确认的操作。";
      logEvent(message, "warn");
      feedback.speak(message);
      return;
    }
    const confirmed = pendingConfirmation;
    pendingConfirmation = null;
    const execution = engine.execute(confirmed.actions);
    renderPlan([`已确认：${confirmed.label}`]);
    for (const result of execution.results) {
      logEvent(result.message, result.ok ? "info" : "warn");
    }
    parserContext = {
      ...parserContext,
      color: execution.state.color,
      fill: execution.state.fill,
      strokeWidth: execution.state.strokeWidth,
      size: execution.state.size,
      position: execution.state.position
    };
    latencyEl.textContent = `${execution.durationMs} ms`;
    actionCountEl.textContent = String(execution.actionCount);
    brushLabel.textContent = `${execution.state.color} / ${execution.state.strokeWidth}`;
    feedback.speak(`已确认${confirmed.label}`);
    return;
  }

  if (action.type === "cancel") {
    if (!pendingConfirmation) {
      const message = "当前没有等待取消的操作。";
      logEvent(message, "warn");
      feedback.speak(message);
      return;
    }
    const cancelled = pendingConfirmation;
    pendingConfirmation = null;
    const message = `已取消：${cancelled.label}`;
    renderPlan([message]);
    logEvent(message);
    feedback.speak(message);
    return;
  }

  if (action.type === "help") {
    const message = "支持画圆形、矩形、星星、箭头、文字，也可以设置颜色、线宽、位置、背景，支持移动最近图形、删除、撤销、重做、清空和保存。";
    logEvent(message);
    feedback.speak(message);
  }
  if (action.type === "status") {
    const state = engine.state;
    const message = `当前画笔颜色 ${state.color}，线宽 ${state.strokeWidth}，动作数量 ${engine.actionCount}。`;
    logEvent(message);
    feedback.speak(message);
  }
}

function runDemoSequence() {
  if (demoRunning) {
    const message = "演示正在运行。";
    logEvent(message, "warn");
    feedback.speak(message);
    return;
  }

  demoRunning = true;
  pendingConfirmation = null;
  const startedMessage = "开始演示模式，将自动执行一组语音绘图指令。";
  renderPlan(DEMO_COMMANDS);
  logEvent(startedMessage);
  feedback.speak(startedMessage);
  engine.execute([{ type: "clear" }]);
  actionCountEl.textContent = String(engine.actionCount);

  let delay = 0;
  for (const command of DEMO_COMMANDS) {
    window.setTimeout(() => {
      handleTranscript({
        final: command,
        interim: "",
        alternatives: [command],
        speechStartedAt: performance.now(),
        receivedAt: performance.now()
      });
    }, delay);
    delay += 620;
  }

  window.setTimeout(() => {
    demoRunning = false;
    const doneMessage = "演示模式完成。";
    logEvent(doneMessage);
    feedback.speak(doneMessage);
  }, delay + 200);
}

function updateStatus({ state, message }) {
  statusText.textContent = message;
  modeLabel.textContent = stateLabel(state);
  statusBox.classList.toggle("is-listening", ["listening", "speech", "audio"].includes(state));
  statusBox.classList.toggle("is-error", state === "error");
}

function renderPlan(items) {
  planList.innerHTML = "";
  for (const [index, item] of items.entries()) {
    const li = document.createElement("li");
    li.dataset.step = String(index + 1);
    li.textContent = item;
    planList.append(li);
  }
}

function logEvent(message, level = "info") {
  const li = document.createElement("li");
  li.className = level === "info" ? "" : level;
  li.textContent = `${new Date().toLocaleTimeString("zh-CN", { hour12: false })} ${message}`;
  eventLog.prepend(li);
  while (eventLog.children.length > 8) {
    eventLog.lastElementChild?.remove();
  }
}

function stateLabel(state) {
  const labels = {
    listening: "监听",
    audio: "接入",
    speech: "识别",
    stopped: "停止",
    ended: "重启",
    error: "异常"
  };
  return labels[state] || "监听";
}

function summarizeExecution(results) {
  const successful = results.filter((result) => result.ok);
  const failed = results.filter((result) => !result.ok);
  if (failed.length && !successful.length) {
    return failed[0].message;
  }
  if (successful.length === 1) {
    return successful[0].message;
  }
  return `已执行 ${successful.length} 个动作`;
}

window.__voiceDrawingApp = {
  parseVoiceCommand,
  parseVoiceCommandCandidates,
  engine,
  run(text) {
    handleTranscript({
      final: text,
      interim: "",
      alternatives: [text],
      speechStartedAt: performance.now(),
      receivedAt: performance.now()
    });
  }
};
