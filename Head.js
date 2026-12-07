// 하늘에서 내려다본 사람의 머리.
//
// - 정수리(가마)를 중심으로 머리카락이 사방으로 뻗어 있다.
// - 마우스로 머리를 잡고 흔들면 몸통은 살짝 따라오고,
//   머리카락 끝은 관성 때문에 한 박자 늦게 휘어진다.

class Head {
  constructor(x, y, r) {
    this.home = { x, y };
    this.pos = { x, y };
    this.vel = { x: 0, y: 0 };
    this.smoothVel = { x: 0, y: 0 };
    this.target = { x, y };
    this.r = r;

    this.angle = 0;
    this.angleVel = 0;
    this.cosA = 1;
    this.sinA = 0;

    // 가마는 정수리 가운데보다 살짝 뒤쪽(위쪽)에 있다
    this.whorl = { x: r * 0.02, y: -r * 0.13 };

    this.grabbed = false;
    this.grabOffset = { x: 0, y: 0 };

    this.bodyPos = { x, y: y + r * 0.55 };
    this.bodyAngle = 0;

    this.strands = [];
    this.buckets = [];
    this.buildHair();
  }

  buildHair() {
    const r = this.r;
    const count = 5400;
    const bucketMap = new Map();

    for (let i = 0; i < count; i++) {
      // 끝점 각도는 고르게, 뿌리는 가마 주변에 모이게
      const a = (i / count) * Math.PI * 2 + random(-0.012, 0.012);
      const rootDist = r * 0.5 * Math.sqrt(random());

      // 가끔 더 길게 삐져나온 잔머리
      const flyaway = random() < 0.04;
      const tipDist = flyaway
        ? r * (1.16 + random() * 0.08)
        : r * (1.0 + random() * 0.14);

      const swirl = 0.18 + random() * 0.62;
      const bow = 0.12 + random() * 0.16;

      // 색/투명도/굵기를 몇 단계로 양자화해서 한 번에 그린다
      const shadeLv = Math.floor(random(5));
      const alphaLv = Math.floor(random(3));
      const weightLv = Math.floor(random(3));
      const key = `${shadeLv}-${alphaLv}-${weightLv}`;

      const tones = [
        [172, 150, 120],
        [189, 167, 137],
        [205, 184, 155],
        [221, 202, 174],
        [236, 221, 198]
      ];

      if (!bucketMap.has(key)) {
        const tone = tones[shadeLv];
        const alpha = 90 + alphaLv * 45;
        bucketMap.set(key, {
          alpha,
          color: `rgba(${tone[0]}, ${tone[1]}, ${tone[2]}, ${alpha / 255})`,
          weight: (1.05 + weightLv * 0.5) * (flyaway ? 0.9 : 1.0),
          strands: []
        });
      }

      const strand = new Strand(
        this,
        a,
        rootDist,
        tipDist,
        swirl,
        bow,
        0.05 + random() * 0.05,   // stiffness
        0.9 + random() * 0.035,   // damping
        random(Math.PI * 2),      // phase
        0.4 + random() * 1.4      // swayAmp
      );

      this.strands.push(strand);
      bucketMap.get(key).strands.push(strand);
    }

    // 넓고 흐린 가닥을 먼저, 얇고 진한 가닥을 나중에 그린다
    this.buckets = [...bucketMap.values()].sort(
      (a, b) => b.weight - a.weight || a.alpha - b.alpha
    );
  }

  update(t) {
    // 잡고 있으면 손을 부드럽게 따라가고, 놓으면 제자리로 돌아온다
    if (this.grabbed) {
      const ease = 0.34;
      const nx = this.pos.x + (this.target.x - this.pos.x) * ease;
      const ny = this.pos.y + (this.target.y - this.pos.y) * ease;
      this.vel.x = nx - this.pos.x;
      this.vel.y = ny - this.pos.y;
      this.pos.x = nx;
      this.pos.y = ny;
    } else {
      this.vel.x += (this.home.x - this.pos.x) * 0.055;
      this.vel.y += (this.home.y - this.pos.y) * 0.055;
      this.vel.x *= 0.9;
      this.vel.y *= 0.9;
      this.pos.x += this.vel.x;
      this.pos.y += this.vel.y;
    }

    this.smoothVel.x += (this.vel.x - this.smoothVel.x) * 0.35;
    this.smoothVel.y += (this.vel.y - this.smoothVel.y) * 0.35;

    // 고개 회전: 흔드는 방향에 따라 살짝 돌아간다
    const targetAngle = this.grabbed
      ? constrain(-this.smoothVel.x * 0.016, -0.22, 0.22)
      : 0;

    this.angleVel += (targetAngle - this.angle) * 0.09;
    this.angleVel *= 0.85;
    this.angle += this.angleVel;

    this.cosA = Math.cos(this.angle);
    this.sinA = Math.sin(this.angle);

    // 몸통은 머리를 살짝 늦게 따라온다
    const bx = this.home.x + (this.pos.x - this.home.x) * 0.32;
    const by = this.home.y + this.r * 0.55 + (this.pos.y - this.home.y) * 0.32;
    this.bodyPos.x += (bx - this.bodyPos.x) * 0.14;
    this.bodyPos.y += (by - this.bodyPos.y) * 0.14;
    this.bodyAngle += (this.angle * 0.35 - this.bodyAngle) * 0.1;

    for (const s of this.strands) s.update(t);
  }

  hovering(mx, my) {
    return Math.hypot(mx - this.pos.x, my - this.pos.y) < this.r * 1.38;
  }

  grab(mx, my) {
    if (!this.hovering(mx, my)) return false;

    this.grabbed = true;
    this.grabOffset.x = this.pos.x - mx;
    this.grabOffset.y = this.pos.y - my;
    this.target.x = this.pos.x;
    this.target.y = this.pos.y;
    return true;
  }

  dragTo(mx, my) {
    if (!this.grabbed) return;

    const m = this.r * 1.38;
    this.target.x = constrain(mx + this.grabOffset.x, m, width - m);
    this.target.y = constrain(my + this.grabOffset.y, m, height - m);
  }

  release() {
    this.grabbed = false;
  }

  draw() {
    this.drawBody();
    this.drawHeadShadow();
    this.drawEars();
    this.drawHairBase();
    this.drawStrands();
    this.drawWhorl();
  }

  drawBody() {
    push();
    translate(this.bodyPos.x, this.bodyPos.y);
    rotate(this.bodyAngle);

    // 바닥 그림자
    noStroke();
    for (let i = 8; i >= 1; i--) {
      fill(60, 48, 40, 1.3);
      ellipse(3, 8, this.r * 3.15 + i * 7, this.r * 2.0 + i * 7);
    }

    // 양쪽 어깨/팔
    fill(88, 102, 114);
    push();
    rotate(-0.2);
    ellipse(-this.r * 1.2, this.r * 0.12, this.r * 1.05, this.r * 1.4);
    pop();
    push();
    rotate(0.2);
    ellipse(this.r * 1.2, this.r * 0.12, this.r * 1.05, this.r * 1.4);
    pop();

    // 몸통
    fill(101, 116, 128);
    ellipse(0, 0, this.r * 3.15, this.r * 2.0);

    // 어깨 솔기
    noFill();
    stroke(55, 66, 78, 55);
    strokeWeight(2.2);
    arc(-this.r * 1.15, this.r * 0.1, this.r * 1.5, this.r * 1.6, -1.0, 0.9);
    arc(this.r * 1.15, this.r * 0.1, this.r * 1.5, this.r * 1.6, Math.PI - 0.9, Math.PI + 1.0);

    pop();
  }

  drawHeadShadow() {
    const p = this.pos;
    noStroke();
    for (let i = 9; i >= 1; i--) {
      fill(52, 40, 32, 1.4);
      const s = (this.r * 1.14 + i * 5) * 2;
      ellipse(p.x + 5, p.y + 9, s, s);
    }
  }

  drawEars() {
    const r = this.r;
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.angle);

    noStroke();
    fill(238, 193, 166);
    ellipse(-r * 0.97, r * 0.09, 27, 45);
    ellipse(r * 0.97, r * 0.09, 27, 45);

    fill(210, 153, 131, 150);
    ellipse(-r * 0.98, r * 0.09, 12, 25);
    ellipse(r * 0.98, r * 0.09, 12, 25);

    pop();
  }

  drawHairBase() {
    const r = this.r;
    const ctx = drawingContext;

    ctx.save();
    ctx.translate(this.pos.x, this.pos.y);
    ctx.rotate(this.angle);

    const g = ctx.createRadialGradient(
      -r * 0.12, -r * 0.2, r * 0.05,
      0, 0, r * 1.08
    );
    g.addColorStop(0, '#c6a87f');
    g.addColorStop(0.55, '#a98b62');
    g.addColorStop(1, '#836847');

    ctx.fillStyle = g;
    ctx.beginPath();
    const steps = 64;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const rr = r * (0.98 + 0.035 * Math.sin(a * 5 + 1.2) + 0.02 * Math.sin(a * 9 + 0.4));
      const px = Math.cos(a) * rr;
      const py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawStrands() {
    const ctx = drawingContext;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const bucket of this.buckets) {
      ctx.beginPath();
      for (const s of bucket.strands) s.path(ctx);
      ctx.strokeStyle = bucket.color;
      ctx.lineWidth = bucket.weight;
      ctx.stroke();
    }

    ctx.restore();
  }

  drawWhorl() {
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.angle);
    translate(this.whorl.x, this.whorl.y);

    // 가마의 살갗이 살짝 보이는 느낌
    noStroke();
    fill(168, 141, 108, 70);
    ellipse(0, 0, 11, 9);

    // 소용돌이
    noFill();
    strokeWeight(1.3);
    for (let i = 0; i < 4; i++) {
      stroke(246, 232, 209, 80 - i * 14);
      arc(0, 0, 13 + i * 8, 11 + i * 7, i * 1.2 + 0.4, i * 1.2 + 3.8);
    }

    pop();
  }
}
