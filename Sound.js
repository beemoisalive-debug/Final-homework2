// 벽 충돌음을 p5.MonoSynth로 만든다.
// 수업 예제와 같은 방식으로, 정해진 음계에서 음을 하나 골라 짧게 재생한다.

class SoundEngine {
  constructor() {
    this.synths = [];
    this.next = 0;
    this.lastPlay = -1000;

    // Confetti 예제처럼 펜타토닉 계열의 음을 사용한다.
    this.notes = ['C4', 'D4', 'E4', 'G4', 'A4', 'C5', 'D5', 'E5'];
  }

  // 반드시 사용자 제스처(마우스 클릭/드래그) 안에서 호출한다.
  start() {
    userStartAudio();

    // MonoSynth 하나는 한 번에 한 음만 낼 수 있어서
    // 소리가 서로 끊기지 않도록 4개를 번갈아 사용한다.
    if (this.synths.length === 0) {
      for (let i = 0; i < 4; i++) {
        this.synths.push(new p5.MonoSynth());
      }
    }
  }

  // 땀방울이 벽에 닿을 때: 짧은 물방울 소리
  playDrop(x, y, speed) {
    if (this.synths.length === 0) return;

    const now = millis();
    if (now - this.lastPlay < 60) return; // 소리가 너무 많이 겹치지 않게
    this.lastPlay = now;

    // 벽에 닿은 위치가 왼쪽이면 낮은 음, 오른쪽이면 높은 음
    const idx = constrain(
      floor(map(x, 0, width, 0, this.notes.length)),
      0,
      this.notes.length - 1
    );
    const note = this.notes[idx];

    // 빠르게 튄 땀일수록 조금 더 크게
    const velocity = constrain(map(speed, 2, 16, 0.08, 0.35), 0.08, 0.35);

    const synth = this.synths[this.next % this.synths.length];
    this.next++;
    synth.play(note, 0.12, 0, velocity);
  }
}
