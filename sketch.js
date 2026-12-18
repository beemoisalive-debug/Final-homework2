// 시점: 하늘에서 내려다본 사람의 정수리.
// 정수리를 마우스로 잡고 흔들면 머리카락이 관성으로 따라 흔들린다.

let head;
let floorImg;
let hintAlpha = 1;
let sweatSystem;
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

  // 땀도 ParticleSystem으로 관리한다. 벽에 닿아 사라질 때 소리를 낸다.
  sweatSystem = new ParticleSystem();
  sweatSystem.onRemove = (s) => {
    sweatSound.playDrop(s.pos.x, s.pos.y, s.speed);
  };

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

// 검정 바닥
function buildFloor() {
  if (floorImg) floorImg.remove();

  floorImg = createGraphics(width, height);
  floorImg.pixelDensity(1);
  floorImg.background(5);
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
  fill(235, 228, 216, 210 * hintAlpha);
  textAlign(CENTER, CENTER);
  textSize(14);
  text('정수리를 잡고 흔들어 봐', width / 2, height - 30);
}

function drawCursor() {
  if (!pointerInside) return;

  const hover = head.hovering(mouseX, mouseY);

  noFill();
  stroke(235, 228, 216, hover ? 110 : 55);
  strokeWeight(1.4);
  circle(mouseX, mouseY, hover ? 23 : 16);

  if (head.grabbed) {
    noStroke();
    fill(235, 228, 216, 150);
    circle(mouseX, mouseY, 7);

    stroke(235, 228, 216, 120);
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

    sweatSystem.add(new Sweat(x, y, vx, vy, random(2.6, 4.8)));

    if (sweatSystem.particles.length > 240) sweatSystem.particles.shift();
  }
}

function updateSweat() {
  // 벽에 닿은 땀은 ParticleSystem이 지우고, onRemove에서 소리를 낸다
  sweatSystem.update();
}

function drawSweat() {
  sweatSystem.draw();
}
