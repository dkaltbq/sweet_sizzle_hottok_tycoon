const IMAGE_FILES = {
  bg: "배경 이미지.png",
  logo: "타이쿤 로고.png",
  btnStart: "영업시작ui.png",
  btnTutorial: "조작법.png",

  // Hotteok states
  dough: "반죽.png",
  cook1: "1차 굽기.png",
  flip: "뒤집기.png",
  press: "누름.png",
  honeyDone: "완성 꿀호떡.png",
  seedDone: "씨앗호떡.png",
  cheeseDone: "치즈호떡.png",
  burnt: "탄호떡.png",

  // Tools & items
  toolPresser: "누르개.png",
  toolFlipper: "뒤집개.png",
  bowlDough: "반죽그릇.png",
  bowlSugar: "설탕속재료.png",
  bowlSeed: "씨앗토핑.png",
  cupEmpty: "종이컵.png",
  cupHotteok: "종이컵호떡.png",
  trash: "휴지통.png",

  // Customers
  studentWait: "학생 대기.png",
  studentHappy: "학생 만족.png",
  studentAngry: "학생 분노.png",
  workerWait: "직장인 대기.png",
  workerHappy: "직장인 만족.png",
  workerAngry: "직장인 분노.png",
  grandmaWait: "할머니 대기.png",
  grandmaHappy: "할머니 만족.png",
  grandmaAngry: "할머니 분노.png",

  // Shop & upgrades
  upGriddle: "철판증설ui.png",
  upBurner: "고화력버너ui.png",
  upBrass: "황동누르개.png",
  upWarmer: "보온진열대.png",
  coinBag: "코인주머니ui.png",

  // Endings & badges
  rankS: "특급사장.png",
  rankA: "우수사장.png",
  rankB: "노력사장.png",
  trophy: "트로피.png",
  cert: "증서.png",

  // HUD & VFX
  judgePerfect: "perfect.png",
  judgeGood: "good.png",
  judgeMiss: "miss.png",
  iconHp: "hpui.png",
  iconSweat: "식은땀ui.png",
  iconAngry: "화남ui.png",
  iconSound: "소리ui.png",
  iconMute: "음소거ui.png",
};

export function loadAllImages() {
  const entries = Object.entries(IMAGE_FILES);
  const images = {};
  let loaded = 0;

  return new Promise((resolve) => {
    for (const [key, filename] of entries) {
      const img = new Image();
      img.onload = img.onerror = () => {
        loaded += 1;
        if (loaded === entries.length) {
          resolve(images);
        }
      };
      img.src = encodeURI(`./Image/${filename}`);
      images[key] = img;
    }
  });
}

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.sizzleNode = null;
    this.sizzleGain = null;
  }

  ensureCtx() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.sizzleGain && this.ctx) {
      this.sizzleGain.gain.setValueAtTime(this.muted ? 0 : 0.035, this.ctx.currentTime);
    }
    return this.muted;
  }

  startSizzle() {
    this.ensureCtx();
    if (!this.ctx || this.sizzleNode) return;
    const bufferSize = this.ctx.sampleRate * 1.5;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (Math.random() > 0.85 ? 0.9 : 0.25);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 3200;
    filter.Q.value = 1.2;

    const gain = this.ctx.createGain();
    gain.gain.value = this.muted ? 0 : 0.035;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start();

    this.sizzleNode = noise;
    this.sizzleGain = gain;
  }

  stopSizzle() {
    if (this.sizzleNode) {
      try {
        this.sizzleNode.stop();
      } catch (_) {}
      this.sizzleNode.disconnect();
      this.sizzleNode = null;
      this.sizzleGain = null;
    }
  }

  playTone(freq, duration, type = "sine", volume = 0.12, slideTo = null) {
    if (this.muted) return;
    this.ensureCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playFlip() {
    this.playTone(320, 0.09, "triangle", 0.12, 540);
  }

  playPress() {
    this.playTone(160, 0.12, "square", 0.1, 80);
  }

  playJudge(result) {
    if (result === "perfect") {
      this.playTone(587, 0.1, "sine", 0.14);
      setTimeout(() => this.playTone(880, 0.18, "sine", 0.14), 70);
    } else if (result === "good") {
      this.playTone(523, 0.14, "sine", 0.12);
    } else {
      this.playTone(220, 0.2, "sawtooth", 0.1, 140);
    }
  }

  playBurnWarn() {
    this.playTone(440, 0.08, "sawtooth", 0.08);
    setTimeout(() => this.playTone(330, 0.12, "sawtooth", 0.08), 90);
  }

  playCoin() {
    this.playTone(988, 0.07, "sine", 0.12);
    setTimeout(() => this.playTone(1319, 0.18, "sine", 0.13), 65);
  }
}
