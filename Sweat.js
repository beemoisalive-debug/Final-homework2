// 땀방울도 머리카락과 같은 Particle이다.
// 머리를 흔들면 사방으로 튀어 나가고,
// 화면 가장자리(벽)에 닿으면 소리와 함께 사라진다.

class Sweat extends Particle {
  constructor(x, y, vx, vy, size) {
    super(x, y);
    this.vel.set(vx, vy);
    this.size = size;
    this.angle = Math.atan2(vy, vx);
    this.speed = Math.sqrt(vx * vx + vy * vy);
  }

  // 벽에 닿으면 true를 돌려준다. ParticleSystem이 이 값을 보고 지운다.
  update() {
    this.vel.mult(0.997);
    super.update();

    this.angle = Math.atan2(this.vel.y, this.vel.x);
    this.speed = this.vel.mag();

    return (
      this.pos.x < 0 ||
      this.pos.x > width ||
      this.pos.y < 0 ||
      this.pos.y > height
    );
  }

  draw() {
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.angle);
    noStroke();

    // 물방울 몸통
    fill(196, 229, 242, 170);
    ellipse(0, 0, this.size * 1.9, this.size);

    // 밝은 부분
    fill(225, 244, 250, 200);
    ellipse(this.size * 0.28, 0, this.size * 0.85, this.size * 0.55);

    // 하이라이트
    fill(255, 255, 255, 230);
    ellipse(this.size * 0.5, -this.size * 0.13, this.size * 0.3, this.size * 0.22);

    pop();
  }
}
