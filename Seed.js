// 민들레 홀씨 하나.
// 붙어 있을 때는 물리 바디 없이 각도/깊이만 갖고 있다가 민들레와 함께 그려진다.
// 떨어지면 작은 물리 바디가 되어 천천히 떠내려가고,
// 잠시 뒤 자석처럼 민들레 쪽으로 끌려와 다시 붙는다.
class Seed {
  constructor(dandelion, angle, depth) {
    this.dandelion = dandelion;

    this.baseAngle = angle;
    this.depth = depth;              // -1 = 뒤쪽, 1 = 앞쪽
    this.phase = random(TWO_PI);

    this.r0 = 16 + random(0, 8);

    // 공 표면을 2D로 투영한 반지름
    const flat = Math.sqrt(1 - depth * depth);
    this.reach = dandelion.r * (0.18 + 0.82 * flat) + random(-5, 6);

    // 앞쪽 솜털은 크고, 뒤쪽은 작고 흐리게
    this.size = 0.8 + 0.4 * (depth * 0.5 + 0.5);

    this.hairs = [];
    const n = 6;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      this.hairs.push({
        off: (t - 0.5) * 1.15 + random(-0.05, 0.05),
        len: random(9, 15) * (0.85 + 0.3 * (depth * 0.5 + 0.5))
      });
    }

    this.attached = true;
    this.body = null;
  }

  // 민들레 머리 기준의 현재 각도
  localAngle(time) {
    const sway = Math.sin(time * 0.0011 + this.phase) * 0.012;
    const drag = -this.dandelion.velocity.x * 0.0011 * (0.5 + this.depth * 0.5);
    return this.baseAngle + sway + drag;
  }

  // 중심에서 솜털 끝까지 이어지는 줄기
  pathStalk(ctx, time) {
    const a = this.localAngle(time);
    const ca = Math.cos(a);
    const sa = Math.sin(a);

    ctx.moveTo(ca * this.r0, sa * this.r0);
    ctx.lineTo(ca * this.reach, sa * this.reach);
  }

  // 솜털 끝에서 퍼지는 낙하산 가닥들
  pathHairs(ctx, time) {
    const a = this.localAngle(time);
    const x1 = Math.cos(a) * this.reach;
    const y1 = Math.sin(a) * this.reach;

    for (const h of this.hairs) {
      const ha = a + h.off;
      const len = h.len * this.size;
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 + Math.cos(ha) * len, y1 + Math.sin(ha) * len);
    }
  }

  // 떨어진 홀씨: 씨앗은 아래, 솜털 낙하산은 위
  drawDetached(time) {
    if (!this.body) return;

    const b = this.body;
    const sway = Math.sin(time * 0.0014 + this.phase) * 0.16;

    push();
    translate(b.position.x, b.position.y);
    rotate(sway + b.angle * 0.12);

    stroke(222, 228, 218, 150);
    strokeWeight(0.8);
    line(0, 0, 0, -13);

    stroke(248, 250, 244, 200);
    strokeWeight(0.7);
    for (const h of this.hairs) {
      const ha = -HALF_PI + h.off;
      const len = h.len * this.size;
      line(0, -13, Math.cos(ha) * len, -13 + Math.sin(ha) * len);
    }

    noStroke();
    fill(224, 207, 166);
    circle(0, 0, 3.2);

    pop();
  }

  // 붙어 있던 홀씨를 물리 바디로 바꿔 날려보낸다.
  detach(time) {
    if (!this.attached) return;

    const a = this.localAngle(time) + this.dandelion.tilt;
    const r1 = this.reach;
    const x = this.dandelion.position.x + Math.cos(a) * r1;
    const y = this.dandelion.position.y + Math.sin(a) * r1;

    const body = Matter.Bodies.circle(x, y, 3, {
      density: 0.0006,
      friction: 0.4,
      frictionAir: 0.02,
      restitution: 0.35,
      label: 'seed',
      // 홀씨끼리는 충돌하지 않고 벽에만 부딪힌다
      collisionFilter: { category: 0x0002, mask: 0x0004 }
    });

    const dv = this.dandelion.velocity;
    const out = 2.2 + random(2.2);
    let vx = dv.x * 0.55 + Math.cos(a) * out + random(-0.9, 0.9);
    let vy = dv.y * 0.55 + Math.sin(a) * out + random(-0.9, 0.9);

    // 살짝 떠오르는 느낌
    vy -= random(0.3, 1.1);

    vx = Math.max(-14, Math.min(14, vx));
    vy = Math.max(-14, Math.min(14, vy));

    Matter.Body.setVelocity(body, { x: vx, y: vy });
    Matter.Body.setAngularVelocity(body, random(-0.08, 0.08));

    body.plugin = {
      seed: this,
      // 이 시간 동안은 인력 없이 떠내려간다
      ignoreUntil: millis() + random(1800, 2800),
      phase: random(TWO_PI)
    };

    Matter.Composite.add(this.dandelion.world, body);
    this.dandelion.addAttracted([body]);

    this.body = body;
    this.attached = false;
  }

  // 자석에 끌려온 홀씨를 다시 솜털로 되돌린다.
  reattach() {
    if (this.attached || !this.body) return;

    const b = this.body;
    const dx = b.position.x - this.dandelion.position.x;
    const dy = b.position.y - this.dandelion.position.y;
    const d = Math.hypot(dx, dy);

    this.baseAngle =
      Math.atan2(dy, dx) - this.dandelion.tilt + random(-0.03, 0.03);

    this.depth = random(-1, 1);
    this.size = 0.8 + 0.4 * (this.depth * 0.5 + 0.5);
    this.r0 = 16 + random(0, 8);
    this.reach = constrain(d, this.dandelion.r * 0.2, this.dandelion.r + 6);

    this.dandelion.removeAttracted(b);
    Matter.Composite.remove(this.dandelion.world, b);

    // 다시 붙는 순간 소리
    if (typeof sound !== 'undefined' && sound) {
      sound.playAttach(b.position.x, b.position.y);
    }

    this.body = null;
    this.attached = true;
  }
}
