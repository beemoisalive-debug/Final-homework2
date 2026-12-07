// 벽 충돌음을 담당하는 아주 작은 Web Audio 엔진.
// 민들레 홀씨가 벽에 닿으면 여린 유리 같은 소리가 난다.
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.lastPlay = 0;
    this.voices = 0;

    // 높은 펜타토닉 계열의 음을 랜덤으로 사용
    this.scale = [
      440.00, 523.25, 587.33, 659.25, 783.99,
      880.00, 1046.50, 1174.66, 1318.51, 1567.98, 1760.00
    ];
  }

  // 반드시 사용자 제스처(마우스 클릭/드래그) 안에서 호출
  start() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;

      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  playWallHit(body) {
    if (!this.ctx || this.ctx.state !== 'running') return;

    const speed = Math.hypot(body.velocity.x, body.velocity.y);
    if (speed < 0.7) return;

    const now = this.ctx.currentTime;
    if (now - this.lastPlay < 0.035) return;
    if (this.voices > 11) return;

    this.lastPlay = now;

    const freq = this.scale[Math.floor(Math.random() * this.scale.length)];
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    const volume = Math.min(0.11, 0.018 + speed * 0.012);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      now + 0.14 + Math.random() * 0.24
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
}
