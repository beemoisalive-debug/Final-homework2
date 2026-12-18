// 수업 예제에서 가져온 가장 작은 단위.
// 위치(pos), 속도(vel), 가속도(acc)를 가지고,
// applyForce()로 힘을 받고 update()로 한 프레임 움직인다.

class Particle {
  constructor(x, y) {
    this.pos = createVector(x, y);
    this.vel = createVector(0, 0);
    this.acc = createVector(0, 0);
  }

  applyForce(force) {
    this.acc.add(force);
  }

  update() {
    this.vel.add(this.acc);
    this.pos.add(this.vel);
    this.acc.mult(0);
  }

  draw() {}
}
