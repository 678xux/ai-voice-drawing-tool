export class VoiceController extends EventTarget {
  constructor({ lang = "zh-CN", continuous = true } = {}) {
    super();
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    this.supported = Boolean(SpeechRecognition);
    this.lang = lang;
    this.continuous = continuous;
    this.listening = false;
    this.restartTimer = null;
    this.lastSpeechStartAt = 0;
    this.shouldAutoRestart = continuous;

    if (!this.supported) {
      return;
    }

    this.recognition = new SpeechRecognition();
    this.recognition.lang = lang;
    this.recognition.continuous = continuous;
    this.recognition.interimResults = true;
    this.recognition.maxAlternatives = 3;
    this.bindEvents();
  }

  start() {
    if (!this.supported || this.listening || !this.shouldAutoRestart) {
      return;
    }
    try {
      this.recognition.start();
      this.listening = true;
      this.emit("state", { state: "listening", message: "正在监听" });
    } catch (error) {
      this.emit("error", { message: normalizeSpeechError(error) });
    }
  }

  stop() {
    window.clearTimeout(this.restartTimer);
    this.restartTimer = null;
    this.shouldAutoRestart = false;
    if (!this.supported || !this.listening) {
      return;
    }
    this.recognition.stop();
    this.listening = false;
    this.emit("state", { state: "stopped", message: "已停止" });
  }

  bindEvents() {
    this.recognition.onaudiostart = () => {
      this.emit("state", { state: "audio", message: "检测到麦克风" });
    };

    this.recognition.onspeechstart = () => {
      this.lastSpeechStartAt = performance.now();
      this.emit("state", { state: "speech", message: "正在识别语音" });
    };

    this.recognition.onresult = (event) => {
      const alternatives = [];
      let finalText = "";
      let interimText = "";

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const text = result[0]?.transcript?.trim() || "";
        if (!text) continue;

        alternatives.push(
          ...Array.from(result)
            .map((item) => item.transcript?.trim())
            .filter(Boolean)
        );

        if (result.isFinal) finalText += text;
        else interimText += text;
      }

      this.emit("transcript", {
        final: finalText,
        interim: interimText,
        alternatives: [...new Set(alternatives)].slice(0, 5),
        speechStartedAt: this.lastSpeechStartAt,
        receivedAt: performance.now()
      });
    };

    this.recognition.onerror = (event) => {
      if (isFatalSpeechError(event.error)) {
        this.shouldAutoRestart = false;
        window.clearTimeout(this.restartTimer);
        this.restartTimer = null;
      }
      this.emit("error", { message: normalizeSpeechError(event.error) });
    };

    this.recognition.onend = () => {
      this.listening = false;
      if (this.continuous && this.shouldAutoRestart) {
        this.emit("state", { state: "ended", message: "监听已结束，正在重启" });
        this.restartTimer = window.setTimeout(() => this.start(), 500);
      } else {
        this.emit("state", { state: "stopped", message: "监听已停止" });
      }
    };
  }

  emit(type, detail) {
    this.dispatchEvent(new CustomEvent(type, { detail }));
  }
}

function isFatalSpeechError(error) {
  return ["not-allowed", "service-not-allowed"].includes(error);
}

function normalizeSpeechError(error) {
  const code = typeof error === "string" ? error : error?.message;
  const map = {
    "not-allowed": "麦克风权限未开启",
    "service-not-allowed": "浏览器语音服务不可用",
    "no-speech": "没有检测到语音",
    network: "语音识别网络异常",
    aborted: "语音识别已中断"
  };
  return map[code] || code || "语音识别异常";
}
