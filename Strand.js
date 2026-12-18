// 하늘에서 내려다본 머리카락 한 가닥.
//
// Strand도 Particle이다. 끝점(pos)이 입자처럼 움직이고,
// 뿌리는 가마 근처에 고정되어 있다.
// 끝점은 "머리를 따라간 자리"를 향해 스프링 힘을 받는다.
// 머리를 흔들면 관성 때문에 늦게 따라오면서 머리카락이 크게 휘어진다.

class Strand extends Particle {
  constructor(head, opt) {
    const whorl = head.whorl;

    // 뿌리: 가마 주변. 끝보다 살짝 뒤쪽 각도에서 시작해 소용돌이를 만든다.
    const rootAng = opt.angle - opt.swirl;
    const root = {
      x: whorl.x + Math.cos(rootAng) * opt.rootDist,
      y: whorl.y + Math.sin(rootAng) * opt.rootDist
    };

    // 끝: 머리 바깥쪽
    const restTip = {
      x: Math.cos(opt.angle) * opt.tipDist,
      y: Math.sin(opt.angle) * opt.tipDist
    };

    super(head.pos.x + restTip.x, head.pos.y + restTip.y);

    this.head = head;
    this.root = root;
    this.restTip = restTip;
    this.stiffness = opt.stiffness;
    this.damping = opt.damping;
    this.phase = opt.phase;
    this.swayAmp = opt.swayAmp;
    this.color = opt.color;
    this.weight = opt.weight;

    // 뿌리 -> 끝을 잇는 부드러운 곡선의 제어점
    const dx = restTip.x - root.x;
    const dy = restTip.y - root.y;
    const d = Math.hypot(dx, dy) || 1;
    const mx = (root.x + restTip.x) * 0.5;
    const my = (root.y + restTip.y) * 0.5;
    this.ctrl = {
      x: mx + (-dy / d) * opt.bow * d,
      y: my + (dx / d) * opt.bow * d
    };
    this.len = d;

    // 그리기용 월드 좌표 캐시
    this.rootW = { x: 0, y: 0 };
    this.ctrlW = { x: 0, y: 0 };
  }

  update(t) {
    const h = this.head;
    const cx = h.pos.x;
    const cy = h.pos.y;
    const ca = h.cosA;
    const sa = h.sinA;

    // 뿌리와 목표 끝점을 머리 회전에 맞춰 월드 좌표로 바꾼다
    const rootWx = cx + this.root.x * ca - this.root.y * sa;
    const rootWy = cy + this.root.x * sa + this.root.y * ca;

    let restWx = cx + this.restTip.x * ca - this.restTip.y * sa;
    let restWy = cy + this.restTip.x * sa + this.restTip.y * ca;

    // 아주 약한 바람
    const sway = Math.sin(t * 0.0011 + this.phase) * this.swayAmp;
    const rx = restWx - cx;
    const ry = restWy - cy;
    const rl = Math.sqrt(rx * rx + ry * ry) || 1;
    restWx += (-ry / rl) * sway;
    restWy += (rx / rl) * sway;

    // 목표점을 향하는 스프링 힘
    const force = createVector(restWx - this.pos.x, restWy - this.pos.y);
    force.mult(this.stiffness);
    this.applyForce(force);

    // 감쇠를 곱한 뒤 Particle.update()로 적분한다
    this.vel.mult(this.damping);
    super.update();

    // 머리카락 길이보다 멀어지지 않게 (끝이 뿌리 둘레를 맴돈다)
    const dx = this.pos.x - rootWx;
    const dy = this.pos.y - rootWy;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;

    if (dist > this.len) {
      const nx = dx / dist;
      const ny = dy / dist;
      this.pos.x = rootWx + nx * this.len;
      this.pos.y = rootWy + ny * this.len;

      const vn = this.vel.x * nx + this.vel.y * ny;
      if (vn > 0) {
        this.vel.x -= nx * vn;
        this.vel.y -= ny * vn;
      }
    }

    this.rootW.x = rootWx;
    this.rootW.y = rootWy;
    this.ctrlW.x = cx + this.ctrl.x * ca - this.ctrl.y * sa;
    this.ctrlW.y = cy + this.ctrl.x * sa + this.ctrl.y * ca;
  }

  draw() {
    noFill();
    stroke(this.color);
    strokeWeight(this.weight);

    beginShape();
    vertex(this.rootW.x, this.rootW.y);
    quadraticVertex(this.ctrlW.x, this.ctrlW.y, this.pos.x, this.pos.y);
    endShape();
  }
}
