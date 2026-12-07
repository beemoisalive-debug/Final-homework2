// 벽 충돌음을 담당하는 아주 작은 Web Audio 엔진.
// p5.sound는 로컬 미리보기에서 초기화가 멈추는 문제가 있어서 직접 만들었다.
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.lastPlay = 0;
    this.voices = 0;

    // Confetti 예제처럼 펜타토닉 계열의 음을 랜덤으로 사용
    this.scale = [
      130.81, 146.83, 164.81, 196.00, 220.00,
      261.63, 293.66, 329.63, 392.00, 440.00, 523.25
    ];
  }

  // 반드시 사용자 제스처(마우스 클릭/드래그) 안에서 호출
  start() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;

      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.45;
      this.master.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  playWallHit(body) {
    if (!this.ctx || this.ctx.state !== 'running') return;

    const speed = Math.hypot(body.velocity.x, body.velocity.y);
    if (speed < 1.2) return;

    const now = this.ctx.currentTime;
    if (now - this.lastPlay < 0.04) return; // 너무 많은 소리가 겹치지 않게
    if (this.voices > 9) return;

    this.lastPlay = now;

    const freq = this.scale[Math.floor(Math.random() * this.scale.length)];
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    const volume = Math.min(0.14, 0.025 + speed * 0.007);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      now + 0.18 + Math.random() * 0.22
    );

    const pan = this.ctx.createStereoPanner
      ? this.ctx.createStereoPanner()
      : null;

    osc.connect(gain);

    if (pan) {
      pan.pan.value = Math.max(
        -0.8,
        Math.min(0.8, (body.position.x / width) * 1.6 - 0.8)
      );
      gain.connect(pan);
      pan.connect(this.master);
    } else {
      gain.connect(this.master);
    }

    this.voices++;
    osc.onended = () => { this.voices--; };

    osc.start(now);
    osc.stop(now + 0.5);
  }

  // 땀방울이 벽에 닿을 때: 짧게 떨어지는 물방울 소리
  playDrop(x, y, speed) {
    if (!this.ctx || this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    if (now - this.lastPlay < 0.03) return;
    if (this.voices > 14) return;

    this.lastPlay = now;

    const freq = 620 + Math.random() * 480 + Math.min(speed, 18) * 22;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.45, now + 0.09);

    const volume = Math.min(0.16, 0.03 + speed * 0.005);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

    const pan = this.ctx.createStereoPanner
      ? this.ctx.createStereoPanner()
      : null;

    osc.connect(gain);

    if (pan) {
      pan.pan.value = Math.max(
        -0.9,
        Math.min(0.9, (x / width) * 1.8 - 0.9)
      );
      gain.connect(pan);
      pan.connect(this.master);
    } else {
      gain.connect(this.master);
    }

    this.voices++;
    osc.onended = () => { this.voices--; };

    osc.start(now);
    osc.stop(now + 0.2);
  }
}
