// 자석 원본체.
// 지금은 무대에 놓이고 마우스로 끌리는 것까지만 담당한다.
// 다음 단계에서 attract() 안에 침(needle)을 끌어당기는 힘이 들어간다.
class Magnet {
  constructor(world, x, y, r) {
    this.r = r;
    this.attracted = [];
    this.prevPosition = { x, y };

    this.body = Matter.Bodies.circle(x, y, r, {
      isStatic: true,
      friction: 0.4,
      restitution: 0.2,
      label: 'magnet'
    });

    Matter.Composite.add(world, this.body);
  }

  get position() {
    return this.body.position;
  }

  addAttracted(bodies) {
    this.attracted.push(...bodies);
  }

  moveTo(x, y) {
    Matter.Body.setPosition(this.body, { x, y });
  }

  // 자석이 한 프레임 동안 얼마나 움직였는지 (3단계의 "흔들기" 감지에 사용)
  updateMotion() {
    const p = this.body.position;
    this.velocity = {
      x: p.x - this.prevPosition.x,
      y: p.y - this.prevPosition.y
    };
    this.prevPosition = { x: p.x, y: p.y };
  }

  attract() {
    // 2단계에서 구현
  }

  draw() {
    const p = this.body.position;

    noStroke();

    // 바깥쪽 은은한 빛
    for (let i = 6; i >= 1; i--) {
      const rr = this.r + i * 10;
      fill(140, 200, 255, 6);
      ellipse(p.x, p.y, rr * 2, rr * 2);
    }

    // 원본체
    fill(48, 56, 66);
    ellipse(p.x, p.y, this.r * 2, this.r * 2);

    // 테두리 링
    noFill();
    stroke(150, 210, 255, 220);
    strokeWeight(3);
    ellipse(p.x, p.y, this.r * 2, this.r * 2);

    stroke(150, 210, 255, 90);
    strokeWeight(1);
    ellipse(p.x, p.y, this.r * 2 - 14, this.r * 2 - 14);

    // 중심점
    noStroke();
    fill(190, 225, 255);
    ellipse(p.x, p.y, 8, 8);
  }
}
