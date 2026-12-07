// 하늘에서 내려다본 머리카락 한 가닥.
//
// 뿌리는 가마(정수리) 근처에 고정되고, 끝점만 물리적으로 움직인다.
// 끝점은 "머리를 따라간 자리"를 향해 스프링으로 돌아오지만,
// 머리를 흔들면 관성 때문에 늦게 따라오면서 머리카락이 크게 휘어진다.

class Strand {
  constructor(head, angle, rootDist, tipDist, swirl, bow, stiffness, damping, phase, swayAmp) {
    this.head = head;
    this.stiffness = stiffness;
    this.damping = damping;
    this.phase = phase;
    this.swayAmp = swayAmp;

    const whorl = head.whorl;

    // 뿌리: 가마 주변. 끝보다 살짝 뒤쪽 각도에서 시작해 소용돌이를 만든다.
    const rootAng = angle - swirl;
    this.root = {
      x: whorl.x + Math.cos(rootAng) * rootDist,
      y: whorl.y + Math.sin(rootAng) * rootDist
    };

    // 끝: 머리 바깥쪽
    this.restTip = {
      x: Math.cos(angle) * tipDist,
      y: Math.sin(angle) * tipDist
    };

    // 뿌리 -> 끝을 잇는 부드러운 곡선의 제어점
    const dx = this.restTip.x - this.root.x;
    const dy = this.restTip.y - this.root.y;
    const d = Math.hypot(dx, dy) || 1;
    const mx = (this.root.x + this.restTip.x) * 0.5;
    const my = (this.root.y + this.restTip.y) * 0.5;
    this.ctrl = {
      x: mx + (-dy / d) * bow * d,
      y: my + (dx / d) * bow * d
    };

    this.len = d;

    // 끝점의 현재 위치/속도 (월드 좌표)
    this.tip = {
      x: head.pos.x + this.restTip.x,
      y: head.pos.y + this.restTip.y
    };
    this.vel = { x: 0, y: 0 };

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

    // 뿌리와 목표 끝점을 머리 회전에 맞춰 월드로 변환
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

    // 스프링-감쇠: 목표점을 향해 돌아오되 관성으로 늦게 따라온다
    this.vel.x += (restWx - this.tip.x) * this.stiffness;
    this.vel.y += (restWy - this.tip.y) * this.stiffness;
    this.vel.x *= this.damping;
    this.vel.y *= this.damping;

    this.tip.x += this.vel.x;
    this.tip.y += this.vel.y;

    // 머리카락 길이보다 멀어지지 않게 (끝이 뿌리 둘레를 맴돈다)
    const dx = this.tip.x - rootWx;
    const dy = this.tip.y - rootWy;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;

    if (dist > this.len) {
      const nx = dx / dist;
      const ny = dy / dist;
      this.tip.x = rootWx + nx * this.len;
      this.tip.y = rootWy + ny * this.len;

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

  path(ctx) {
    ctx.moveTo(this.rootW.x, this.rootW.y);
    ctx.quadraticCurveTo(this.ctrlW.x, this.ctrlW.y, this.tip.x, this.tip.y);
  }
}
