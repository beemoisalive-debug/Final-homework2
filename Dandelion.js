// 바닥에 뿌리내린 민들레.
// 줄기 밑동(root)은 바닥에 고정되어 있고, 머리만 줄기 길이만큼 원호를 그리며 흔들린다.
// 물리적으로는 머리 위치의 작은 원형 정적 바디라서, 떨어진 홀씨를 자석처럼 끌어당긴다.
class Dandelion {
  constructor(world, x, y, r, rootX, rootY) {
    this.world = world;
    this.r = r;

    this.rootX = rootX;
    this.rootY = rootY;
    this.stemLength = Math.hypot(x - rootX, y - rootY);

    this.angle = Math.atan2(x - rootX, rootY - y); // 0 = 곧게 위
    this.angularVelocity = 0;
    this.grabOffset = 0;
    this.maxAngle = 1.2;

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

  // 현재 각도에 맞춰 머리 위치를 줄기 원호 위에 둔다.
  setHeadFromAngle() {
    this.moveTo(
      this.rootX + Math.sin(this.angle) * this.stemLength,
      this.rootY - Math.cos(this.angle) * this.stemLength
    );
  }

  // 마우스로 머리를 끌 때: 마우스 방향으로 각도를 부드럽게 움직인다.
  dragTo(mx, my, k) {
    const mouseAngle = Math.atan2(mx - this.rootX, this.rootY - my);
    const target = constrain(
      mouseAngle + this.grabOffset,
      -this.maxAngle,
      this.maxAngle
    );

    const prev = this.angle;
    this.angle += (target - this.angle) * k;
    this.angularVelocity = this.angle - prev;

    this.setHeadFromAngle();
  }

  // 놓았을 때: 줄기가 감쇠 진동하며 제자리로 돌아온다.
  updateSwing(now, isDragging) {
    if (isDragging) return;

    this.angularVelocity += -0.006 * this.angle;
    this.angularVelocity *= 0.985;

    const next = this.angle + this.angularVelocity;

    if (next > this.maxAngle || next < -this.maxAngle) {
      // 너무 크게 휘면 살짝 튕겨 돌아온다
      this.angle = constrain(next, -this.maxAngle, this.maxAngle);
      this.angularVelocity *= -0.2;
    } else {
      this.angle = next;
    }

    // 거의 멈췄을 때는 아주 미세한 바람에 흔들리게
    if (
      Math.abs(this.angle) < 0.012 &&
      Math.abs(this.angularVelocity) < 0.0015
    ) {
      this.angle = Math.sin(now * 0.0009) * 0.01;
      this.angularVelocity = 0;
    }

    this.setHeadFromAngle();
  }

  // 한 프레임 동안 얼마나 움직였는지 (흔들기 감지 + 솜털 처짐)
  updateMotion() {
    const p = this.body.position;

    this.velocity = {
      x: p.x - this.prevPosition.x,
      y: p.y - this.prevPosition.y
    };
    this.prevPosition = { x: p.x, y: p.y };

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

  // 바닥에 뻗은 잎
  drawLeaves(time) {
    const sway = Math.sin(time * 0.0008) * 3;
    const rx = this.rootX;
    const ry = this.rootY;

    noStroke();
    fill(132, 148, 110, 210);
    beginShape();
    vertex(rx, ry - 2);
    bezierVertex(rx + 30, ry - 26 + sway, rx + 80, ry - 20 + sway, rx + 94, ry - 2);
    bezierVertex(rx + 62, ry + 10, rx + 24, ry + 8, rx, ry - 2);
    endShape(CLOSE);

    fill(142, 158, 118, 220);
    beginShape();
    vertex(rx, ry - 2);
    bezierVertex(rx - 26, ry - 22 - sway, rx - 72, ry - 16 - sway, rx - 86, ry - 2);
    bezierVertex(rx - 56, ry + 10, rx - 20, ry + 8, rx, ry - 2);
    endShape(CLOSE);

    fill(150, 165, 126, 200);
    beginShape();
    vertex(rx - 4, ry - 1);
    bezierVertex(rx - 2, ry - 34, rx + 6, ry - 42, rx + 10, ry - 2);
    endShape(CLOSE);
  }

  // 밑동(바닥)에서 머리까지 이어지는 줄기
  drawStem(time) {
    const hx = this.body.position.x;
    const hy = this.body.position.y;
    const bend = Math.sin(time * 0.0009) * 4;
    const ctx = drawingContext;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.bezierCurveTo(
      hx + bend * 0.3, hy + this.stemLength * 0.35,
      this.rootX + bend * 0.6, this.rootY - this.stemLength * 0.35,
      this.rootX, this.rootY
    );
    ctx.strokeStyle = 'rgba(158, 172, 132, 0.9)';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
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
