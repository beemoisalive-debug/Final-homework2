// 입자들을 한 배열에 담아 update/draw를 한 번에 호출한다.
// 수업 예제의 ParticleSystem과 같은 역할이다.

class ParticleSystem {
  constructor() {
    this.particles = [];
    this.onRemove = null;
  }

  add(particle) {
    this.particles.push(particle);
  }

  // particle.update()가 true를 돌려주면 수명이 끝난 것으로 보고 지운다.
  update(t) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      if (p.update(t)) {
        if (this.onRemove) this.onRemove(p);
        this.particles.splice(i, 1);
      }
    }
  }

  draw() {
    for (const p of this.particles) p.draw();
  }
}
