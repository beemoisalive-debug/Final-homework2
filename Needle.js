// 머리카락 한 가닥.
//
// 붙어 있을 때(attached):
//   물리 바디 없이, 얼굴 중심 기준의 각도/길이만 갖고 있다가 얼굴과 함께 그려진다.
//   -> 1000개를 그려도 매우 가볍고, 얼굴을 덮지 않는다.
//
// 떨어질 때(detached):
//   그 순간에만 물리 바디를 만들어 낙하시킨다.
//   벽에 부딪히면 소리가 나고, 얼굴 가까이 오면 다시 붙는다.
class Needle {
  constructor(face, angle, layer, cluster) {
    this.face = face;

    this.baseAngle = angle;
    this.layer = layer;              // 0 = 얼굴에 가까운 안쪽, 1 = 바깥쪽
    this.innerGap = random(-6, 26);  // 얼굴 테두리에서 살짝 떨어진 정도
    this.length = random(24, 52) * (1.1 - layer * 0.35);

    this.phase = random(TWO_PI);     // 흔들림 위상
    this.tint = random(1);
    this.cluster = cluster;

    this.attached = true;
    this.body = null;
  }

  // 얼굴 중심 기준의 현재 각도 (흔들림 + 처짐 포함)
  localAngle(time) {
    const sway = Math.sin(time * 0.0016 + this.phase) * 0.012;
    const drag = -this.face.velocity.x * 0.0016 * (0.6 + this.layer);
    let a = this.baseAngle + sway + drag;

    // 옆쪽 머리카락은 아래로 살짝 처지게 (정수리는 그대로)
    const side = Math.sign(Math.cos(a));
    const droop = Math.abs(Math.cos(a)) * 0.35;
    a += side * droop;

    return a;
  }

  // 얼굴 중심을 원점으로 하는 좌표계 안에서 호출된다.
  drawAttached(time) {
    const a = this.localAngle(time);
    const r0 = this.face.r + this.innerGap;
    const r1 = r0 + this.length;
    const ca = Math.cos(a);
    const sa = Math.sin(a);

    // 바깥 레이어일수록 연하고 얇게 -> 검은 머리카락의 깊이감
    const shade = 22 + this.tint * 30;
    stroke(
      shade,
      shade - 3,
      shade + 4,
      95 + (1 - this.layer) * 140
    );
    strokeWeight(1.5 + (1 - this.layer) * 0.7);
    line(ca * r0, sa * r0, ca * r1, sa * r1);
  }

  drawDetached() {
    if (!this.body) return;

    const b = this.body;
    const hx = Math.cos(b.angle) * this.length * 0.5;
    const hy = Math.sin(b.angle) * this.length * 0.5;

    const shade = 22 + this.tint * 30;
    stroke(shade, shade - 3, shade + 4, 225);
    strokeWeight(2);
    line(
      b.position.x - hx, b.position.y - hy,
      b.position.x + hx, b.position.y + hy
    );
  }

  // 붙어 있던 가닥을 물리 바디로 바꿔 떨어뜨린다.
  detach(time) {
    if (!this.attached) return;

    const a = this.localAngle(time);
    const tilt = this.face.tilt;
    const r0 = this.face.r + this.innerGap;
    const midR = r0 + this.length * 0.5;

    const lx = Math.cos(a) * midR;
    const ly = Math.sin(a) * midR;
    const cosT = Math.cos(tilt);
    const sinT = Math.sin(tilt);

    const x = this.face.position.x + lx * cosT - ly * sinT;
    const y = this.face.position.y + lx * sinT + ly * cosT;
    const worldAngle = a + tilt;

    const body = Matter.Bodies.rectangle(x, y, this.length, 4, {
      angle: worldAngle,
      density: 0.0012,
      friction: 0.35,
      frictionAir: 0.012,
      restitution: 0.35,
      label: 'needle',
      // 머리카락끼리는 충돌하지 않고, 얼굴/벽에만 부딪힌다
      collisionFilter: { category: 0x0002, mask: 0x0001 | 0x0004 }
    });

    // 얼굴이 움직이던 속도를 이어받고 + 바깥쪽으로 살짝 튕겨 나간다
    const fv = this.face.velocity;
    const out = 2 + random(3);
    let vx = fv.x * 0.75 + Math.cos(worldAngle) * out + random(-2, 2);
    let vy = fv.y * 0.75 + Math.sin(worldAngle) * out + random(-2, 2);

    // 너무 빠르면 벽을 뚫을 수 있어서 제한
    vx = Math.max(-28, Math.min(28, vx));
    vy = Math.max(-28, Math.min(28, vy));

    Matter.Body.setVelocity(body, { x: vx, y: vy });
    Matter.Body.setAngularVelocity(body, random(-0.25, 0.25));

    body.plugin = {
      needle: this,
      // 떨어진 직후 1~1.8초는 인력을 무시하고 낙하
      ignoreUntil: millis() + random(1000, 1800)
    };

    Matter.Composite.add(this.face.world, body);
    this.face.addAttracted([body]);

    this.body = body;
    this.attached = false;
  }

  // 떨어진 가닥이 얼굴 가까이 오면 다시 머리카락으로 되돌린다.
  reattach() {
    if (this.attached || !this.body) return;

    const b = this.body;
    const dx = b.position.x - this.face.position.x;
    const dy = b.position.y - this.face.position.y;
    const d = Math.hypot(dx, dy);

    // 다시 붙을 때는 머리카락이 자라는 범위(정수리~귀 아래)로만 붙인다.
    // 얼굴 아래에서 올라온 가닥이 수염처럼 붙는 것을 막는다.
    let a = Math.atan2(dy, dx) - this.face.tilt;
    a = ((a % TWO_PI) + TWO_PI) % TWO_PI;

    if (this.face.hairStart !== undefined) {
      const start = this.face.hairStart;
      const end = this.face.hairEnd;

      if (a < start || a > end) {
        const dStart = Math.abs(
          Math.atan2(Math.sin(a - start), Math.cos(a - start))
        );
        const dEnd = Math.abs(
          Math.atan2(Math.sin(a - end), Math.cos(a - end))
        );

        // 가장 가까운 귀 쪽 끝으로 붙이되, 한 곳에 뭉치지 않게 안쪽으로 흩뿌린다
        a = dStart < dEnd
          ? start + random(0, 0.55)
          : end - random(0, 0.55);
      }
    }

    this.baseAngle = a;
    this.innerGap = Math.max(-6, Math.min(26, d - this.face.r));
    this.layer = random(0.15, 0.9);

    this.face.removeAttracted(b);
    Matter.Composite.remove(this.face.world, b);

    this.body = null;
    this.attached = true;
  }
}
