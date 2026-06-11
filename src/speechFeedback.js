export class SpeechFeedback {
  constructor({ lang = "zh-CN", rate = 1.05, pitch = 1 } = {}) {
    this.lang = lang;
    this.rate = rate;
    this.pitch = pitch;
    this.supported = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
    this.lastText = "";
    this.lastSpokenAt = 0;
  }

  speak(text, { interrupt = true } = {}) {
    if (!this.supported || !text) {
      return;
    }

    const now = performance.now();
    if (text === this.lastText && now - this.lastSpokenAt < 1200) {
      return;
    }

    if (interrupt) {
      window.speechSynthesis.cancel();
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = this.lang;
    utterance.rate = this.rate;
    utterance.pitch = this.pitch;
    window.speechSynthesis.speak(utterance);

    this.lastText = text;
    this.lastSpokenAt = now;
  }
}
