// 1단계: 무대
// - 800 x 600
// - 중앙에 사람 얼굴 (마우스를 따라 보고, 가끔 깜빡임)
// - 바닥 / 천장 / 좌우 벽
// - 마우스로 얼굴 잡아끌기
//
// 2단계: 긴 침 1000개
// - 얼굴 둘레에 뭉치(cluster) 단위로 붙어 있는 긴 선 1000개
// - 얼굴을 움직이면 침도 같이 따라오고, 살짝 흔들린다
// - 붙어 있을 때는 물리 바디를 만들지 않아서 60fps 유지

let engine;
let world;
let face;
let walls = [];
let needles = [];
let dragging = false;
let dragOffset = { x: 0, y: 0 };

const NEEDLE_COUNT = 1000;
const NEEDLE_CLUSTERS = 30;

function setup() {
  createCanvas(800, 600);
  pixelDensity(1);

  // Matter 엔진 (3단계에서 떨어진 침의 낙하/충돌에 사용)
  engine = Matter.Engine.create();
  world = engine.world;
  engine.gravity.y = 1;

  // 벽: 화면 밖에 두꺼운 정적 사각형을 세운다
  const wallOptions = {
    isStatic: true,
    friction: 0.5,
    restitution: 0.45,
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

  // 긴 침 1000개를 30개의 뭉치로 나눠 얼굴 둘레에 배치.
  // 뭉치마다 개수/길이/방향을 다르게 해서 불규칙한 털뭉치를 만든다.
  const clusterAngles = [];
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
    // 뭉치별 가중치로 침을 배분한다 (어떤 뭉치는 빽빽하고, 어떤 뭉치는 성기게)
    let pick = random(weightSum);
    let cluster = 0;
    while (pick > clusterWeights[cluster] && cluster < NEEDLE_CLUSTERS - 1) {
      pick -= clusterWeights[cluster];
      cluster++;
    }

    const angle = clusterAngles[cluster] + randomGaussian() * 0.06;

    // 안쪽에 더 많이 몰리도록 layer 분포를 치우치게
    const layer = pow(random(1), 1.5);

    const needle = new Needle(face, angle, layer);
    needle.length *= clusterScales[cluster];
    needles.push(needle);
  }

  Matter.Runner.run(engine);
}

function draw() {
  background(255);

  dragFace();
  face.updateMotion();

  face.drawShadow();
  drawFur();
  face.draw();

  drawHint();
  drawCursor();
}

// 얼굴 중심을 원점으로 하는 좌표계에서 침을 그린다.
// 그래서 얼굴이 기울면 침도 같이 기운다.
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

function dragFace() {
  if (!dragging) return;

  // 목표 지점으로 부드럽게 따라가게 해서 "묵직한 얼굴" 느낌을 준다
  const targetX = mouseX + dragOffset.x;
  const targetY = mouseY + dragOffset.y;
  const p = face.position;

  face.moveTo(
    p.x + (targetX - p.x) * 0.4,
    p.y + (targetY - p.y) * 0.4
  );
}

function mousePressed() {
  if (!face) return;

  const p = face.position;
  if (dist(mouseX, mouseY, p.x, p.y) < face.r + 30) {
    dragging = true;
    dragOffset = { x: p.x - mouseX, y: p.y - mouseY };
  }
}

function mouseReleased() {
  dragging = false;
}

function drawWalls() {
  // 흰 배경에서는 벽을 그리지 않는다.
  // (물리 벽은 3단계의 충돌/사운드를 위해 그대로 살아 있음)
}

function drawHint() {
  noStroke();
  fill(105, 100, 95, 170);
  textAlign(CENTER, CENTER);
  textSize(14);
  text('얼굴을 마우스로 잡아끌어 봐', width / 2, height - 26);
}

function drawCursor() {
  noFill();
  stroke(0, 0, 0, 55);
  strokeWeight(1.5);
  circle(mouseX, mouseY, 16);
}
