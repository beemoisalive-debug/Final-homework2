// 시점: 하늘에서 내려다본 사람의 정수리.
// 정수리를 마우스로 잡고 흔들면 머리카락이 관성으로 따라 흔들린다.

let head;
let bg;
let hintAlpha = 1;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  noCursor();
  textFont('"Apple SD Gothic Neo", "Noto Sans KR", sans-serif');
  buildScene();
}

function buildScene() {
  const r = Math.max(60, Math.min(105, Math.min(width, height) * 0.17));
  head = new Head(width / 2, height / 2, r);

  bg = drawingContext.createRadialGradient(
    width * 0.5, height * 0.38, 40,
    width * 0.5, height * 0.5, Math.max(width, height) * 0.7
  );
  bg.addColorStop(0, '#fffdf9');
  bg.addColorStop(1, '#e9e2d7');
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  buildScene();
}

function draw() {
  drawingContext.fillStyle = bg;
  drawingContext.fillRect(0, 0, width, height);

  const t = millis();
  head.update(t);
  head.draw();

  if (head.grabbed) hintAlpha = Math.max(0, hintAlpha - 0.045);

  drawHint();
  drawCursor();
}

function drawHint() {
  if (hintAlpha <= 0) return;

  noStroke();
  fill(122, 113, 101, 190 * hintAlpha);
  textAlign(CENTER, CENTER);
  textSize(14);
  text('정수리를 잡고 흔들어 봐', width / 2, height - 30);
}

function drawCursor() {
  const hover = head.hovering(mouseX, mouseY);

  noFill();
  stroke(52, 45, 52, hover ? 90 : 42);
  strokeWeight(1.4);
  circle(mouseX, mouseY, hover ? 23 : 16);

  if (head.grabbed) {
    noStroke();
    fill(52, 45, 52, 140);
    circle(mouseX, mouseY, 7);

    stroke(52, 45, 52, 110);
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
  head.grab(mouseX, mouseY);
}

function mouseDragged() {
  head.dragTo(mouseX, mouseY);
}

function mouseReleased() {
  head.release();
}
