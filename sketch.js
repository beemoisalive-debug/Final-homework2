// 민들레
// - 800 x 600, 어두운 화면에 떠 있는 민들레
// - 솜털(홀씨) 520개가 둥글게 붙어 있다
// - 마우스로 민들레를 잡아끌 수 있다
//
// 흔들기 / 낙하 / 소리 / 재부착
// - 민들레를 앞뒤로 세게 흔들면 홀씨가 흩날린다
// - 떨어진 홀씨는 천천히 떠내려가고, 벽에 부딪히면 소리가 난다
// - 잠시 뒤 자석처럼 민들레 쪽으로 끌려와 다시 붙는다

let engine;
let world;
let dandelion;
let walls = [];
let seeds = [];
let sound;

let dragging = false;
let dragOffset = { x: 0, y: 0 };
let lastDetachAt = 0;
let shakeDir = null;
let shakeFlips = 0;
let lastReverseAt = 0;

const SEED_COUNT = 520;
const HEAD_R = 92;

function setup() {
  createCanvas(800, 600);
  pixelDensity(1);

  engine = Matter.Engine.create();
  world = engine.world;
  engine.gravity.y = 1;

  // 벽: 화면 밖에 두꺼운 정적 사각형을 세운다
  const wallOptions = {
    isStatic: true,
    friction: 0.5,
    restitution: 0.45,
    label: 'wall',
    collisionFilter: { category: 0x0004, mask: 0x0002 }
  };
  const t = 80;
  walls = [
    Matter.Bodies.rectangle(width / 2, height + t / 2, width * 2, t, wallOptions),
    Matter.Bodies.rectangle(width / 2, -t / 2, width * 2, t, wallOptions),
    Matter.Bodies.rectangle(-t / 2, height / 2, t, height * 2, wallOptions),
    Matter.Bodies.rectangle(width + t / 2, height / 2, t, height * 2, wallOptions)
  ];
  Matter.Composite.add(world, walls);

  // 민들레
  dandelion = new Dandelion(world, width / 2, 272, HEAD_R);

  // 홀씨를 둥글게 배치
  seeds = [];
  for (let i = 0; i < SEED_COUNT; i++) {
    const angle = (i / SEED_COUNT) * TWO_PI + random(-0.05, 0.05);
    const depth = random(-1, 1);
    seeds.push(new Seed(dandelion, angle, depth));
  }

  sound = new SoundEngine();

  // 떨어진 홀씨를 민들레 쪽으로 끌어당긴다
  Matter.Events.on(engine, 'beforeUpdate', () => dandelion.attract());

  // 홀씨가 벽에 부딪히면 소리
  Matter.Events.on(engine, 'collisionStart', handleCollision);

  Matter.Runner.run(engine);
}

function draw() {
  background(14, 17, 20);

  const now = millis();

  dragDandelion();
  dandelion.updateMotion();

  handleShake(now);
  updateReattach(now);

  dandelion.drawGlow();

  // 줄기 (솜털 뒤에)
  push();
  translate(dandelion.position.x, dandelion.position.y);
  rotate(dandelion.tilt);
  dandelion.drawStem(now);
  pop();

  drawDetachedSeeds(now);

  // 솜털 + 중심
  push();
  translate(dandelion.position.x, dandelion.position.y);
  rotate(dandelion.tilt);
  drawFluff(now);
  dandelion.drawCore();
  pop();

  drawFloor();
  drawHint();
  drawCursor();
}

// ------------------------------------------------------------------
// 흔들기: 앞뒤로 빠르게 흔들면 뒤처지는 쪽 홀씨부터 흩날린다
// ------------------------------------------------------------------
function handleShake(now) {
  const speed = Math.hypot(dandelion.velocity.x, dandelion.velocity.y);
  if (speed < 7) return;

  const dir = Math.atan2(dandelion.velocity.y, dandelion.velocity.x);

  if (shakeDir !== null) {
    const turn = Math.abs(
      Math.atan2(Math.sin(dir - shakeDir), Math.cos(dir - shakeDir))
    );

    if (turn > 2.0) {
      if (now - lastReverseAt < 500) shakeFlips++;
      else shakeFlips = 1;

      lastReverseAt = now;
    }
  }

  shakeDir = dir;

  if (shakeFlips < 2) return;
  if (now - lastDetachAt < 130) return;

  const trailing = Math.atan2(-dandelion.velocity.y, -dandelion.velocity.x);
  const count = speed > 20 ? 55 : 38;

  const n = detachNear(trailing, count, now);
  if (n > 0) {
    lastDetachAt = now;
    shakeFlips = 0;
  }
}

// 뒤처지는 방향 근처의 홀씨를 무작위로 골라 떼어낸다.
function detachNear(trailing, count, now) {
  const candidates = [];

  for (const seed of seeds) {
    if (!seed.attached) continue;

    const a = seed.baseAngle + dandelion.tilt;
    const d = Math.abs(
      Math.atan2(Math.sin(a - trailing), Math.cos(a - trailing))
    );

    if (d < 0.9) candidates.push(seed);
  }

  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = candidates[i];
    candidates[i] = candidates[j];
    candidates[j] = tmp;
  }

  const n = Math.min(count, candidates.length);
  for (let i = 0; i < n; i++) candidates[i].detach(now);

  return n;
}

// ------------------------------------------------------------------
// 자석에 끌려온 홀씨가 민들레에 닿으면 다시 붙인다
// ------------------------------------------------------------------
function updateReattach(now) {
  for (const seed of seeds) {
    if (seed.attached || !seed.body) continue;

    const b = seed.body;
    if (now < b.plugin.ignoreUntil) continue;

    const d = Math.hypot(
      b.position.x - dandelion.position.x,
      b.position.y - dandelion.position.y
    );

    if (d < dandelion.r + 22) seed.reattach();
  }
}

// ------------------------------------------------------------------
// 벽 충돌 -> 소리
// ------------------------------------------------------------------
function handleCollision(event) {
  for (const pair of event.pairs) {
    const a = pair.bodyA;
    const b = pair.bodyB;

    if (a.label === 'seed' && b.label === 'wall') {
      sound.playWallHit(a);
    } else if (b.label === 'seed' && a.label === 'wall') {
      sound.playWallHit(b);
    }
  }
}

// ------------------------------------------------------------------
// 그리기
// ------------------------------------------------------------------
function drawDetachedSeeds(now) {
  for (const seed of seeds) {
    if (!seed.attached) seed.drawDetached(now);
  }
}

// 붙어 있는 솜털은 한 번의 경로로 모아 그린다 (성능)
// 깊이에 따라 3겹으로 나눠 그려서 공처럼 보이게 한다.
function drawFluff(now) {
  const ctx = drawingContext;
  ctx.save();
  ctx.lineCap = 'round';

  // [줄기 색, 줄기 굵기, 솜털 색, 솜털 굵기]
  const styles = [
    ['rgba(226, 234, 224, 0.10)', 0.55, 'rgba(236, 242, 234, 0.20)', 0.55],
    ['rgba(230, 237, 228, 0.17)', 0.65, 'rgba(240, 245, 237, 0.33)', 0.65],
    ['rgba(240, 246, 238, 0.28)', 0.80, 'rgba(250, 252, 246, 0.50)', 0.80]
  ];

  for (let pass = 0; pass < 3; pass++) {
    const s = styles[pass];

    ctx.beginPath();
    for (const seed of seeds) {
      if (!seed.attached) continue;
      const g = seed.depth < -0.33 ? 0 : seed.depth > 0.33 ? 2 : 1;
      if (g !== pass) continue;
      seed.pathStalk(ctx, now);
    }
    ctx.strokeStyle = s[0];
    ctx.lineWidth = s[1];
    ctx.stroke();

    ctx.beginPath();
    for (const seed of seeds) {
      if (!seed.attached) continue;
      const g = seed.depth < -0.33 ? 0 : seed.depth > 0.33 ? 2 : 1;
      if (g !== pass) continue;
      seed.pathHairs(ctx, now);
    }
    ctx.strokeStyle = s[2];
    ctx.lineWidth = s[3];
    ctx.stroke();
  }

  ctx.restore();
}

// ------------------------------------------------------------------
// 마우스
// ------------------------------------------------------------------
function dragDandelion() {
  if (!dragging) return;

  const targetX = constrain(
    mouseX + dragOffset.x,
    dandelion.r + 12,
    width - dandelion.r - 12
  );
  const targetY = constrain(
    mouseY + dragOffset.y,
    dandelion.r + 12,
    height - dandelion.r - 12
  );

  const p = dandelion.position;
  dandelion.moveTo(
    p.x + (targetX - p.x) * 0.4,
    p.y + (targetY - p.y) * 0.4
  );
}

function mousePressed() {
  if (!sound || !dandelion) return;

  // Web Audio는 사용자 제스처 안에서 시작해야 한다
  sound.start();

  const p = dandelion.position;
  if (dist(mouseX, mouseY, p.x, p.y) < dandelion.r + 25) {
    dragging = true;
    dragOffset = { x: p.x - mouseX, y: p.y - mouseY };
  }
}

function mouseReleased() {
  dragging = false;
}

// ------------------------------------------------------------------
// 화면 장식
// ------------------------------------------------------------------
function drawFloor() {
  noStroke();
  fill(255, 255, 255, 10);
  rect(0, height - 2, width, 2);
}

function drawHint() {
  noStroke();
  fill(235, 238, 230, 95);
  textAlign(CENTER, CENTER);
  textSize(14);
  text(
    '민들레를 흔들면 홀씨가 날아가 · 잠시 뒤 자석처럼 다시 붙어',
    width / 2,
    height - 26
  );
}

function drawCursor() {
  noFill();
  stroke(255, 255, 255, 55);
  strokeWeight(1.5);
  circle(mouseX, mouseY, 16);
}
