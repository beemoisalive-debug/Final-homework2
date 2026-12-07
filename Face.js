// 화면 중앙의 얼굴.
// 물리적으로는 원형 정적 바디라서, 2단계부터 침(needle)을 끌어당기는 역할을 한다.
// 얼굴은 마우스를 바라보고, 가끔 깜빡인다.
class Face {
  constructor(world, x, y, r) {
    this.world = world;
    this.r = r;
    this.attracted = [];
    this.prevPosition = { x, y };
    this.velocity = { x: 0, y: 0 };
    this.tilt = 0;
    this.pull = 0.006;        // 떨어진 머리카락을 끌어당기는 세기
    this.attractRange = 280;  // 이 거리 안에 있을 때만 끌어당긴다

    this.nextBlinkAt = 1200;
    this.blinkStarted = -1;

    this.body = Matter.Bodies.circle(x, y, r, {
      isStatic: true,
      friction: 0.4,
      restitution: 0.2,
      label: 'face',
      collisionFilter: { category: 0x0001, mask: 0x0002 }
    });

    Matter.Composite.add(world, this.body);
  }

  get position() {
    return this.body.position;
  }

  addAttracted(bodies) {
    this.attracted.push(...bodies);
  }

  removeAttracted(body) {
    const i = this.attracted.indexOf(body);
    if (i >= 0) this.attracted.splice(i, 1);
  }

  moveTo(x, y) {
    Matter.Body.setPosition(this.body, { x, y });
  }

  // 한 프레임 동안 얼굴이 얼마나 움직였는지 (3단계 "흔들기" 감지에 사용)
  updateMotion() {
    const p = this.body.position;
    this.velocity = {
      x: p.x - this.prevPosition.x,
      y: p.y - this.prevPosition.y
    };
    this.prevPosition = { x: p.x, y: p.y };

    // 드래그 속도에 따라 고개를 살짝 기울인다
    this.tilt = constrain(this.velocity.x * 0.012, -0.16, 0.16);
  }

  attract() {
    const cx = this.body.position.x;
    const cy = this.body.position.y;
    const now = millis();

    for (const body of this.attracted) {
      // 떨어진 직후에는 잠깐 인력을 무시해서 바닥까지 떨어질 수 있게 한다
      if (body.plugin && now < body.plugin.ignoreUntil) continue;

      const dx = cx - body.position.x;
      const dy = cy - body.position.y;
      const distance = Math.hypot(dx, dy) || 1;

      // 너무 멀면 힘을 주지 않는다 (바닥에 쌓인 머리카락 유지)
      if (distance > this.attractRange) continue;

      // 가까울수록 강하게 끌어당긴다
      const falloff = 100 / Math.max(distance, 70);
      const accel = this.pull * falloff;

      Matter.Body.applyForce(body, body.position, {
        x: (dx / distance) * accel * body.mass,
        y: (dy / distance) * accel * body.mass
      });
    }
  }

  draw() {
    const p = this.body.position;

    // 드래그 속도에 따라 고개를 살짝 기울인다
    const tilt = this.tilt;

    push();
    translate(p.x, p.y);
    rotate(tilt);

    this.drawEars();
    this.drawHead();
    this.drawHairCap();
    this.drawFeatures();

    pop();
  }

  // 흰 배경 위에서 얼굴이 떠 보이도록 아주 옅은 회색 그림자
  drawShadow() {
    const p = this.body.position;
    noStroke();

    for (let i = 8; i >= 1; i--) {
      fill(35, 30, 26, 2.4);
      ellipse(p.x, p.y + 10, (this.r + i * 9) * 2, (this.r + i * 9) * 2);
    }

    fill(0, 0, 0, 10);
    ellipse(p.x, p.y + this.r + 6, this.r * 1.7, 20);
  }

  // 이마 위쪽을 덮는 머리카락 덩어리 (헤어라인)
  drawHairCap() {
    const r = this.r;
    const ctx = drawingContext;

    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = '#1d1a1e';
    ctx.beginPath();
    ctx.moveTo(-r - 2, -r - 2);
    ctx.lineTo(r + 2, -r - 2);
    ctx.lineTo(r + 2, -r * 0.48);
    ctx.bezierCurveTo(
      r * 0.62, -r * 0.54,
      r * 0.34, -r * 0.47,
      0, -r * 0.55
    );
    ctx.bezierCurveTo(
      -r * 0.34, -r * 0.63,
      -r * 0.62, -r * 0.50,
      -r - 2, -r * 0.48
    );
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  drawEars() {
    const r = this.r;
    noStroke();

    // 바깥 귀
    fill(232, 182, 151);
    ellipse(-r + 2, 8, 32, 44);
    ellipse(r - 2, 8, 32, 44);

    // 안쪽 귀
    fill(205, 145, 122, 150);
    ellipse(-r + 1, 8, 15, 24);
    ellipse(r - 1, 8, 15, 24);
  }

  drawHead() {
    const r = this.r;
    const ctx = drawingContext;

    // 얼굴 피부 (왼쪽 위가 밝고 아래로 갈수록 어두운 그라데이션)
    ctx.save();
    const g = ctx.createRadialGradient(
      -r * 0.32, -r * 0.38, r * 0.08,
      0, 0, r * 1.08
    );
    g.addColorStop(0, '#ffe3cd');
    g.addColorStop(0.55, '#f3cdb2');
    g.addColorStop(1, '#dfa98a');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 턱 아래 은은한 그늘
    noStroke();
    fill(198, 140, 116, 26);
    ellipse(0, r * 0.58, r * 1.15, r * 0.62);
  }

  drawFeatures() {
    const r = this.r;

    // --- 눈 ---
    const eyeY = -16;
    const eyeDX = 37;
    const open = this.blinkAmount();

    // 마우스 쪽을 바라보는 눈동자 오프셋
    const dx = typeof mouseX === 'number' ? mouseX - this.position.x : 0;
    const dy = typeof mouseY === 'number' ? mouseY - this.position.y : 0;
    const lookX = constrain(dx * 0.018, -4, 4);
    const lookY = constrain(dy * 0.018, -3, 3);

    // 눈 흰자
    noStroke();
    fill(255, 252, 248);
    ellipse(-eyeDX, eyeY, 34, 27 * open);
    ellipse(eyeDX, eyeY, 34, 27 * open);

    if (open > 0.35) {
      // 눈동자
      fill(48, 40, 44);
      ellipse(-eyeDX + lookX, eyeY + lookY, 14, 16);
      ellipse(eyeDX + lookX, eyeY + lookY, 14, 16);

      // 반짝임
      fill(255, 240, 230, 230);
      ellipse(-eyeDX + lookX - 3.5, eyeY + lookY - 4, 4, 4);
      ellipse(eyeDX + lookX - 3.5, eyeY + lookY - 4, 4, 4);
    } else {
      // 감은 눈꺼풀
      stroke(120, 80, 70);
      strokeWeight(3);
      noFill();
      arc(-eyeDX, eyeY, 32, 10, PI + 0.15, TWO_PI - 0.15);
      arc(eyeDX, eyeY, 32, 10, PI + 0.15, TWO_PI - 0.15);
    }

    // --- 눈썹 ---
    stroke(150, 105, 86);
    strokeWeight(3.6);
    noFill();
    arc(-eyeDX, eyeY - 19, 30, 12, PI + 0.30, TWO_PI - 0.20);
    arc(eyeDX, eyeY - 19, 30, 12, PI + 0.20, TWO_PI - 0.30);

    // --- 코 ---
    stroke(191, 136, 108);
    strokeWeight(3.4);
    noFill();
    beginShape();
    vertex(0, -4);
    vertex(-4, 14);
    vertex(3, 19);
    endShape();
    fill(191, 136, 108, 120);
    noStroke();
    ellipse(-7, 19, 5, 3.5);
    ellipse(7, 19, 5, 3.5);

    // --- 입 ---
    stroke(163, 82, 88);
    strokeWeight(4);
    noFill();
    arc(0, 34, 46, 26, 0.12 * PI, 0.88 * PI);

    // --- 볼터치 ---
    noStroke();
    fill(233, 128, 128, 58);
    ellipse(-r * 0.58, 24, 30, 17);
    ellipse(r * 0.58, 24, 30, 17);
  }

  blinkAmount() {
    const now = millis();

    if (now > this.nextBlinkAt && this.blinkStarted < 0) {
      this.blinkStarted = now;
      this.nextBlinkAt = now + random(2600, 6500);
    }

    if (this.blinkStarted >= 0) {
      const t = (now - this.blinkStarted) / 140;
      if (t >= 1) {
        this.blinkStarted = -1;
        return 1;
      }
      return 1 - sin(t * PI) * 0.95;
    }

    return 1;
  }
}
