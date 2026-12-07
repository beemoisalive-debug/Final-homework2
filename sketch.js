// 시점: 하늘에서 내려다본 사람의 정수리.
// 정수리를 마우스로 잡고 흔들면 머리카락이 관성으로 따라 흔들린다.

let head;
let floorImg;
let hintAlpha = 1;
let sweats = [];
let sweatAccum = 0;
let sweatSound;
let pointerInside = false;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  noCursor();
  textFont('"Apple SD Gothic Neo", "Noto Sans KR", sans-serif');
  buildScene();
  sweatSound = new SoundEngine();

  document.documentElement.addEventListener('mouseleave', () => {
    pointerInside = false;
    head.release();
  });
  document.documentElement.addEventListener('mouseenter', () => {
    pointerInside = true;
  });
}

function buildScene() {
  const r = Math.max(60, Math.min(105, Math.min(width, height) * 0.17));
  head = new Head(width / 2, height / 2, r);
  buildFloor();
}

// 나무바닥
function buildFloor() {
  if (floorImg) floorImg.remove();

  floorImg = createGraphics(width, height);
  floorImg.pixelDensity(1);
  floorImg.noStroke();

  const tones = ['#a97b4e', '#9e7044', '#b38558', '#96693f', '#ab7e51'];
  const plankH = Math.max(44, Math.min(66, height * 0.08));
  const plankW = Math.max(190, Math.min(340, width * 0.46));

  let row = 0;
  for (let y = -plankH; y < height + plankH; y += plankH) {
    const offset = (row % 2) * plankW * 0.5;

    for (let x = -plankW; x < width + plankW; x += plankW) {
      const px = x + offset;
      const tone = tones[(row * 3 + Math.round(x / plankW) + 5) % tones.length];

      floorImg.fill(tone);
      floorImg.rect(px, y, plankW, plankH);

      // 나뭇결
      floorImg.noFill();
      floorImg.stroke(86, 56, 30, 26);
      floorImg.strokeWeight(1);
      for (let g = 0; g < 4; g++) {
        const gy = y + 10 + g * (plankH / 5);
        floorImg.bezier(
          px + 12, gy,
          px + plankW * 0.33, gy + random(-5, 5),
          px + plankW * 0.66, gy + random(-5, 5),
          px + plankW - 12, gy
        );
      }

      // 이음매
      floorImg.noStroke();
      floorImg.fill(72, 46, 24, 65);
      floorImg.rect(px, y, 2, plankH);
      floorImg.rect(px, y, plankW, 2);
    }
    row++;
  }

  // 위에서 비추는 빛
  const ctx = floorImg.drawingContext;
  const g = ctx.createRadialGradient(
    width * 0.5, height * 0.3, 40,
    width * 0.5, height * 0.55, Math.max(width, height) * 0.75
  );
  g.addColorStop(0, 'rgba(255, 246, 226, 0.22)');
  g.addColorStop(0.6, 'rgba(255, 240, 215, 0.04)');
  g.addColorStop(1, 'rgba(35, 20, 8, 0.24)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  buildScene();
}

function draw() {
  image(floorImg, 0, 0);

  const t = millis();
  head.update(t);
  head.draw();

  spawnSweat();
  updateSweat();
  drawSweat();

  if (head.grabbed) hintAlpha = Math.max(0, hintAlpha - 0.045);

  drawHint();
  drawCursor();
}

function drawHint() {
  if (hintAlpha <= 0) return;

  noStroke();
  fill(62, 42, 24, 200 * hintAlpha);
  textAlign(CENTER, CENTER);
  textSize(14);
  text('정수리를 잡고 흔들어 봐', width / 2, height - 30);
}

function drawCursor() {
  if (!pointerInside) return;

  const hover = head.hovering(mouseX, mouseY);

  noFill();
  stroke(62, 42, 24, hover ? 110 : 55);
  strokeWeight(1.4);
  circle(mouseX, mouseY, hover ? 23 : 16);

  if (head.grabbed) {
    noStroke();
    fill(62, 42, 24, 150);
    circle(mouseX, mouseY, 7);

    stroke(62, 42, 24, 120);
    strokeWeight(2);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.35;
      line(
        mouseX + Math.cos(a) * 7, mouseY + Math.sin(a) * 7,
        mouseX + Math.cos(a) * 12, mouseY + Math.sin(a) * 12
      );
    }
  }
}

function mousePressed() {
  pointerInside = true;
  sweatSound.start();
  head.grab(mouseX, mouseY);
}

function mouseMoved() {
  pointerInside = true;
}

function mouseDragged() {
  pointerInside = true;
  head.dragTo(mouseX, mouseY);
}

function mouseReleased() {
  head.release();
}

// ------------------------------------------------------------------
// 땀: 머리를 흔드는 속도에 비례해서 사방으로 튀어 나간다
// ------------------------------------------------------------------
function spawnSweat() {
  const speed = Math.sqrt(head.vel.x * head.vel.x + head.vel.y * head.vel.y);
  if (speed < 5) {
    sweatAccum = Math.max(0, sweatAccum - 0.1);
    return;
  }

  sweatAccum += speed * 0.14;

  while (sweatAccum >= 1) {
    sweatAccum -= 1;

    const a = random(Math.PI * 2);
    const rr = head.r * random(0.82, 1.08);
    const x = head.pos.x + Math.cos(a) * rr;
    const y = head.pos.y + Math.sin(a) * rr;

    const out = random(2.5, 6) + speed * 0.18;
    const vx = head.vel.x * 0.75 + Math.cos(a) * out + random(-1.5, 1.5);
    const vy = head.vel.y * 0.75 + Math.sin(a) * out + random(-1.5, 1.5);

    sweats.push(new Sweat(x, y, vx, vy, random(2.6, 4.8)));

    if (sweats.length > 240) sweats.shift();
  }
}

function updateSweat() {
  for (let i = sweats.length - 1; i >= 0; i--) {
    const s = sweats[i];

    // 벽에 닿으면 소리와 함께 사라진다
    if (s.update()) {
      sweatSound.playDrop(s.x, s.y, s.speed);
      sweats.splice(i, 1);
    }
  }
}

function drawSweat() {
  for (const s of sweats) s.draw();
}
