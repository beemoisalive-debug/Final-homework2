// 1단계: 무대
// - 800 x 600
// - 중앙에 사람 얼굴 (마우스를 따라 보고, 가끔 깜빡임)
// - 바닥 / 천장 / 좌우 벽
// - 마우스로 얼굴 잡아끌기
//
// 2단계: 긴 침 1000개
// - 얇고 긴 사각형 바디 1000개
// - 얼굴의 인력으로 끌려와 얼굴 둘레에 털뭉치처럼 붙는다
// - 얼굴은 침 위에 그려서 침이 얼굴을 덮지 않게 한다

let engine;
let world;
let face;
let walls = [];
let needles = [];
let dragging = false;
let dragOffset = { x: 0, y: 0 };

const NEEDLE_COUNT = 1000;

function setup() {
  createCanvas(800, 600);
  pixelDensity(1);

  // Matter 엔진 (중력은 켜 둔다 — 3단계에서 침이 떨어져야 하니까)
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

  // 긴 침 1000개: 화면 전체에 흩뿌린 뒤 인력으로 끌어온다
  for (let i = 0; i < NEEDLE_COUNT; i++) {
    let x, y, tries = 0;
    do {
      x = random(60, width - 60);
      y = random(60, height - 60);
      tries++;
    } while (dist(x, y, face.position.x, face.position.y) < face.r + 30 && tries < 100);

    needles.push(new Needle(world, x, y, random(TWO_PI)));
  }

  face.addAttracted(needles.map(n => n.body));

  // 인력은 렌더 프레임이 아니라 물리 업데이트마다 적용한다
  Matter.Events.on(engine, 'beforeUpdate', () => face.attract());

  // 첫 화면부터 어느 정도 붙어 있도록 미리 시뮬레이션
  for (let i = 0; i < 120; i++) {
    Matter.Engine.update(engine, 1000 / 60);
  }

  Matter.Runner.run(engine);
}

function draw() {
  background(18, 20, 24);

  dragFace();
  face.updateMotion();

  drawWalls();

  // 침을 먼저 그리고, 얼굴을 그 위에 올린다
  for (const needle of needles) {
    needle.draw();
  }
  face.draw();

  drawHint();
  drawCursor();
  drawFps();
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
  text('얼굴을 마우스로 잡아끌어 봐', width / 2, height - 26);
}

function drawFps() {
  noStroke();
  fill(120, 130, 145, 160);
  textAlign(LEFT, TOP);
  textSize(12);
  text('fps ' + nf(frameRate(), 3, 1) + '  /  needles ' + needles.length, 12, 10);
}

function drawCursor() {
  noFill();
  stroke(255, 80, 200, 160);
  strokeWeight(1.5);
  circle(mouseX, mouseY, 16);
}
