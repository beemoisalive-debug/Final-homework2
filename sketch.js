// 1단계: 무대
// - 800 x 600, 사람 얼굴, 마우스로 잡아끌기
//
// 2단계: 긴 머리카락 1000가닥
// - 얼굴 둘레에 뭉치(cluster) 단위로 붙어 있는 검은 선 1000개
// - 붙어 있을 때는 물리 바디를 만들지 않아서 60fps 유지
//
// 3단계: 흔들기 / 낙하 / 소리 / 재부착
// - 얼굴을 세게 흔들면 뒤쪽 머리카락 뭉치가 물리 바디가 되어 떨어진다
// - 벽에 부딪히면 Web Audio로 소리가 난다
// - 얼굴을 가까이 대면 떨어진 머리카락이 다시 붙는다

let engine;
let world;
let face;
let walls = [];
let needles = [];
let clusters = [];
let clusterAngles = [];
let sound;

let dragging = false;
let dragOffset = { x: 0, y: 0 };
let lastDetachAt = 0;

const NEEDLE_COUNT = 1000;
const NEEDLE_CLUSTERS = 30;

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
  const t = 80; // 벽 두께 (화면 밖으로 숨김)
  walls = [
    Matter.Bodies.rectangle(width / 2, height + t / 2, width * 2, t, wallOptions), // 바닥
    Matter.Bodies.rectangle(width / 2, -t / 2, width * 2, t, wallOptions),        // 천장
    Matter.Bodies.rectangle(-t / 2, height / 2, t, height * 2, wallOptions),      // 왼쪽
    Matter.Bodies.rectangle(width + t / 2, height / 2, t, height * 2, wallOptions) // 오른쪽
  ];
  Matter.Composite.add(world, walls);

  // 얼굴
  face = new Face(world, width / 2, height / 2, 100);

  // 머리카락 1000가닥을 30개의 뭉치로 나눠 얼굴 둘레에 배치
  clusterAngles = [];
  clusters = Array.from({ length: NEEDLE_CLUSTERS }, () => []);

  const clusterWeights = [];
  const clusterScales = [];
  let weightSum = 0;

  // 머리카락이 자라는 범위: 왼쪽 귀 아래 ~ 정수리 ~ 오른쪽 귀 아래
  const hairStart = PI + 0.18;
  const hairSpan = PI - 0.36;

  for (let c = 0; c < NEEDLE_CLUSTERS; c++) {
    const clusterAngle =
      hairStart +
      (c / (NEEDLE_CLUSTERS - 1)) * hairSpan +
      random(-0.06, 0.06);
    clusterAngles.push(clusterAngle);

    // 정수리 쪽은 길고, 귀 쪽은 살짝 짧게
    const topness = (1 - Math.sin(clusterAngle)) * 0.5;

    const w = random(0.45, 2.2);
    clusterWeights.push(w);
    weightSum += w;

    clusterScales.push(
      (0.82 + 0.3 * topness) * random(0.85, 1.15)
    );
  }

  for (let i = 0; i < NEEDLE_COUNT; i++) {
    // 뭉치별 가중치로 머리카락을 배분한다
    let pick = random(weightSum);
    let cluster = 0;
    while (pick > clusterWeights[cluster] && cluster < NEEDLE_CLUSTERS - 1) {
      pick -= clusterWeights[cluster];
      cluster++;
    }

    const angle = clusterAngles[cluster] + randomGaussian() * 0.06;
    const layer = pow(random(1), 1.5); // 안쪽에 더 많이

    const needle = new Needle(face, angle, layer, cluster);
    needle.length *= clusterScales[cluster];

    needles.push(needle);
    clusters[cluster].push(needle);
  }

  sound = new SoundEngine();

  // 떨어진 머리카락을 얼굴 쪽으로 끌어당긴다
  Matter.Events.on(engine, 'beforeUpdate', () => face.attract());

  // 머리카락이 벽에 부딪히면 소리
  Matter.Events.on(engine, 'collisionStart', handleCollision);

  Matter.Runner.run(engine);
}

function draw() {
  background(255);

  dragFace();
  face.updateMotion();

  handleShake(millis());
  updateReattach(millis());

  face.drawShadow();
  drawDetachedNeedles();
  drawFur();
  face.draw();

  drawHint();
  drawCursor();
}

// ------------------------------------------------------------------
// 흔들기: 얼굴 속도가 빠르면 뒤쪽 뭉치부터 떨어진다
// ------------------------------------------------------------------
function handleShake(now) {
  const speed = Math.hypot(face.velocity.x, face.velocity.y);
  if (speed < 9) return;
  if (now - lastDetachAt < 70) return;

  // 얼굴이 움직이는 반대쪽(뒤처지는 쪽)
  const trailing = Math.atan2(-face.velocity.y, -face.velocity.x);

  const first = pickCluster(trailing, -1);
  if (first < 0) return;

  detachCluster(first, now);
  lastDetachAt = now;

  // 아주 세게 흔들면 한 뭉치 더
  if (speed > 18) {
    const second = pickCluster(trailing, first);
    if (second >= 0) detachCluster(second, now);
  }
}

function pickCluster(trailing, exclude) {
  let best = -1;
  let bestDist = Infinity;

  for (let c = 0; c < clusters.length; c++) {
    if (c === exclude) continue;
    if (!clusters[c].some(n => n.attached)) continue;

    const a = clusterAngles[c] + face.tilt;
    const d = Math.abs(
      Math.atan2(Math.sin(a - trailing), Math.cos(a - trailing))
    );

    if (d < bestDist) {
      bestDist = d;
      best = c;
    }
  }

  return best;
}

function detachCluster(cluster, now) {
  for (const needle of clusters[cluster]) {
    if (needle.attached) needle.detach(now);
  }
}

// ------------------------------------------------------------------
// 떨어진 머리카락이 얼굴 가까이 오면 다시 붙인다
// ------------------------------------------------------------------
function updateReattach(now) {
  for (const needle of needles) {
    if (needle.attached || !needle.body) continue;

    const b = needle.body;
    if (now < b.plugin.ignoreUntil) continue;

    const d = Math.hypot(
      b.position.x - face.position.x,
      b.position.y - face.position.y
    );

    // 가닥의 끝이 얼굴에 닿을 정도로 가까운지
    const reach = d - needle.length * 0.5;
    const speed = Math.hypot(b.velocity.x, b.velocity.y);

    if (reach < face.r + 18 && (speed < 7 || reach < face.r)) {
      needle.reattach();
    }
  }
}

// ------------------------------------------------------------------
// 벽 충돌 -> 소리
// ------------------------------------------------------------------
function handleCollision(event) {
  for (const pair of event.pairs) {
    const a = pair.bodyA;
    const b = pair.bodyB;

    if (a.label === 'needle' && b.label === 'wall') {
      sound.playWallHit(a);
    } else if (b.label === 'needle' && a.label === 'wall') {
      sound.playWallHit(b);
    }
  }
}

// ------------------------------------------------------------------
// 그리기
// ------------------------------------------------------------------
function drawDetachedNeedles() {
  for (const needle of needles) {
    if (!needle.attached) needle.drawDetached();
  }
}

function drawFur() {
  const now = millis();

  push();
  translate(face.position.x, face.position.y);
  rotate(face.tilt);

  for (const needle of needles) {
    if (needle.attached) needle.drawAttached(now);
  }

  pop();
}

// ------------------------------------------------------------------
// 마우스
// ------------------------------------------------------------------
function dragFace() {
  if (!dragging) return;

  // 목표 지점으로 부드럽게 따라가게 해서 "묵직한 얼굴" 느낌을 준다
  const targetX = constrain(mouseX + dragOffset.x, 60, width - 60);
  const targetY = constrain(mouseY + dragOffset.y, 60, height - 60);
  const p = face.position;

  face.moveTo(
    p.x + (targetX - p.x) * 0.4,
    p.y + (targetY - p.y) * 0.4
  );
}

function mousePressed() {
  if (!sound || !face) return;

  // Web Audio는 사용자 제스처 안에서 시작해야 한다
  sound.start();

  const p = face.position;
  if (dist(mouseX, mouseY, p.x, p.y) < face.r + 30) {
    dragging = true;
    dragOffset = { x: p.x - mouseX, y: p.y - mouseY };
  }
}

function mouseReleased() {
  dragging = false;
}

function drawHint() {
  noStroke();
  fill(105, 100, 95, 170);
  textAlign(CENTER, CENTER);
  textSize(14);
  text(
    '얼굴을 잡아끌고 세게 흔들어 봐 · 가까이 대면 다시 붙어',
    width / 2,
    height - 26
  );
}

function drawCursor() {
  noFill();
  stroke(0, 0, 0, 55);
  strokeWeight(1.5);
  circle(mouseX, mouseY, 16);
}
