// 땀방울 파티클.
// 머리를 흔들면 사방으로 튀어 나가고,
// 화면 가장자리(벽)에 닿으면 소리와 함께 사라진다.

class Sweat {
  constructor(x, y, vx, vy, size) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.size = size;
    this.angle = Math.atan2(vy, vx);
    this.speed = Math.sqrt(vx * vx + vy * vy);
  }

  // 벽에 닿으면 true
  update() {
    this.vx *= 0.997;
    this.vy *= 0.997;
    this.x += this.vx;
    this.y += this.vy;
    this.angle = Math.atan2(this.vy, this.vx);
    this.speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);

    return this.x < 0 || this.x > width || this.y < 0 || this.y > height;
  }

  draw() {
    push();
    translate(this.x, this.y);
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
