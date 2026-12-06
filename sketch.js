// 1단계: 무대
// - 800 x 600
// - 중앙에 자석 원
// - 바닥 / 천장 / 좌우 벽
// - 마우스로 자석 잡아끌기

let engine;
let world;
let magnet;
let walls = [];
let dragging = false;
let dragOffset = { x: 0, y: 0 };

function setup() {
  createCanvas(800, 600);
  pixelDensity(1);

  // Matter 엔진 (중력은 켜 둔다 — 3단계에서 침이 떨어져야 하니까)
  engine = Matter.Engine.create();
  world = engine.world;
  engine.gravity.y = 1;

  // 벽: 화면 밖에 두꺼운 정적 사각형을 세운다
  const wallOptions = { isStatic: true, friction: 0.5, restitution: 0.45 };
  const t = 80; // 벽 두께 (화면 밖으로 숨김)
  walls = [
    Matter.Bodies.rectangle(width / 2, height + t / 2, width * 2, t, wallOptions), // 바닥
    Matter.Bodies.rectangle(width / 2, -t / 2, width * 2, t, wallOptions),        // 천장
    Matter.Bodies.rectangle(-t / 2, height / 2, t, height * 2, wallOptions),      // 왼쪽
    Matter.Bodies.rectangle(width + t / 2, height / 2, t, height * 2, wallOptions) // 오른쪽
  ];
  Matter.Composite.add(world, walls);

  // 자석
  magnet = new Magnet(world, width / 2, height / 2, 100);

  Matter.Runner.run(engine);
}

function draw() {
  background(18, 20, 24);

  dragMagnet();
  magnet.updateMotion();

  drawWalls();
  magnet.draw();
  drawHint();
  drawCursor();
}

function dragMagnet() {
  if (!dragging) return;

  // 목표 지점으로 부드럽게 따라가게 해서 "묵직한 자석" 느낌을 준다
  const targetX = mouseX + dragOffset.x;
  const targetY = mouseY + dragOffset.y;
  const p = magnet.position;

  magnet.moveTo(
    p.x + (targetX - p.x) * 0.4,
    p.y + (targetY - p.y) * 0.4
  );
}

function mousePressed() {
  if (!magnet) return;

  const p = magnet.position;
  if (dist(mouseX, mouseY, p.x, p.y) < magnet.r + 30) {
    dragging = true;
    dragOffset = { x: p.x - mouseX, y: p.y - mouseY };
  }
}

function mouseReleased() {
  dragging = false;
}

function drawWalls() {
  noStroke();
  fill(36, 40, 48);
  rect(0, height - 6, width, 6);
  rect(0, 0, 6, height);
  rect(width - 6, 0, 6, height);
}

function drawHint() {
  noStroke();
  fill(150, 160, 175, 170);
  textAlign(CENTER, CENTER);
  textSize(14);
  text('자석을 마우스로 잡아끌어 봐', width / 2, height - 26);
}

function drawCursor() {
  noFill();
  stroke(255, 80, 200, 160);
  strokeWeight(1.5);
  circle(mouseX, mouseY, 16);
}
