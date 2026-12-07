// 화면에 떠 있는 민들레.
// 물리적으로는 작은 원형 정적 바디라서, 떨어진 홀씨를 자석처럼 끌어당긴다.
class Dandelion {
  constructor(world, x, y, r) {
    this.world = world;
    this.r = r;

    this.attracted = [];
    this.prevPosition = { x, y };
    this.velocity = { x: 0, y: 0 };
    this.tilt = 0;

    this.pull = 0.006;       // 홀씨를 끌어당기는 세기
    this.attractRange = 700; // 화면 전체를 커버

    this.body = Matter.Bodies.circle(x, y, r * 0.4, {
      isStatic: true,
      label: 'dandelion',
      collisionFilter: { category: 0x0001, mask: 0x0002 }
    });

    Matter.Composite.add(world, this.body);
  }

  get position() {
    return this.body.position;
  }

  moveTo(x, y) {
    Matter.Body.setPosition(this.body, { x, y });
  }

  // 한 프레임 동안 얼마나 움직였는지 (흔들기 감지 + 솜털 처짐)
  updateMotion() {
    const p = this.body.position;

    this.velocity = {
      x: p.x - this.prevPosition.x,
      y: p.y - this.prevPosition.y
    };
    this.prevPosition = { x: p.x, y: p.y };

    // 옆으로 빠르게 움직이면 머리가 살짝 기운다
    const target = constrain(this.velocity.x * 0.012, -0.18, 0.18);
    this.tilt += (target - this.tilt) * 0.08;
  }

  addAttracted(bodies) {
    this.attracted.push(...bodies);
  }

  removeAttracted(body) {
    const i = this.attracted.indexOf(body);
    if (i >= 0) this.attracted.splice(i, 1);
  }

  // 매 물리 스텝마다: 홀씨를 천천히 띄우고, 잠시 뒤 자석처럼 끌어당긴다.
  attract() {
    const now = millis();
    const cx = this.body.position.x;
    const cy = this.body.position.y;

    for (const body of this.attracted) {
      const m = body.mass;

      // 바람에 살랑거리며 천천히 내려오게 하는 힘
      const phase = body.plugin ? body.plugin.phase : 0;
      const wind = Math.sin(now * 0.0011 + phase) * 0.00005 * m;
      Matter.Body.applyForce(body, body.position, {
        x: wind,
        y: -0.0008 * m
      });

      // 떨어진 직후에는 잠깐 인력을 무시하고 떠내려간다
      if (now < body.plugin.ignoreUntil) continue;

      const dx = cx - body.position.x;
      const dy = cy - body.position.y;
      const distance = Math.hypot(dx, dy) || 1;

      if (distance > this.attractRange) continue;

      // 가까울수록 강하게 끌어당긴다
      const falloff = 120 / Math.max(distance, 70);
      const accel = this.pull * falloff;

      Matter.Body.applyForce(body, body.position, {
        x: (dx / distance) * accel * m,
        y: (dy / distance) * accel * m
      });
    }
  }

  // 민들레 뒤의 아주 옅은 빛무리
  drawGlow() {
    const p = this.body.position;
    const ctx = drawingContext;
    const outer = this.r * 2.3;

    const g = ctx.createRadialGradient(
      p.x, p.y, this.r * 0.35,
      p.x, p.y, outer
    );
    g.addColorStop(0, 'rgba(236, 242, 232, 0.09)');
    g.addColorStop(0.55, 'rgba(236, 242, 232, 0.035)');
    g.addColorStop(1, 'rgba(236, 242, 232, 0)');

    ctx.save();
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, outer, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 줄기와 잎 (머리 중심을 원점으로 하는 좌표계에서 호출)
  drawStem(time) {
    const sway = Math.sin(time * 0.0009) * 7 - this.tilt * 90;
    const ctx = drawingContext;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.bezierCurveTo(sway * 0.15, 55, sway * 0.65, 108, sway + 16, 158);
    ctx.strokeStyle = 'rgba(158, 172, 132, 0.9)';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();

    // 잎 두 장
    const lx1 = sway * 0.6 + 10;
    noStroke();
    fill(142, 157, 118, 220);
    beginShape();
    vertex(lx1, 128);
    bezierVertex(lx1 + 20, 112, lx1 + 44, 114, lx1 + 50, 121);
    bezierVertex(lx1 + 32, 136, lx1 + 10, 139, lx1, 128);
    endShape(CLOSE);

    const lx2 = sway * 0.8 + 13;
    beginShape();
    vertex(lx2, 146);
    bezierVertex(lx2 - 22, 133, lx2 - 42, 136, lx2 - 46, 143);
    bezierVertex(lx2 - 28, 156, lx2 - 9, 156, lx2, 146);
    endShape(CLOSE);
  }

  // 솜털이 모여 있는 중심(꽃받침)
  drawCore() {
    noStroke();
    fill(210, 215, 196);
    circle(0, 0, 24);

    stroke(150, 163, 125, 230);
    strokeWeight(1.3);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TWO_PI + 0.15;
      line(
        Math.cos(a) * 7, Math.sin(a) * 7,
        Math.cos(a) * 16, Math.sin(a) * 16
      );
    }

    noStroke();
    fill(126, 137, 106);
    circle(0, 0, 11);
  }
}
