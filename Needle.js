// 얼굴에 붙어 있는 긴 침 하나.
//
// 붙어 있을 때(attached):
//   물리 바디 없이, 얼굴 중심 기준의 각도/길이만 갖고 있다가 얼굴과 함께 그려진다.
//   -> 1000개를 그려도 매우 가볍고, 얼굴을 덮지 않는다.
//
// 떨어질 때(detached):
//   3단계에서 이 부분을 채운다. 그 순간에만 물리 바디를 만들어 낙하시킨다.
class Needle {
  constructor(face, angle, layer) {
    this.face = face;

    this.baseAngle = angle;
    this.layer = layer;              // 0 = 얼굴에 가까운 안쪽, 1 = 바깥쪽
    this.innerGap = random(-6, 26);  // 얼굴 테두리에서 살짝 떨어진 정도
    this.length = random(24, 52) * (1.1 - layer * 0.35);

    this.phase = random(TWO_PI);     // 흔들림 위상
    this.tint = random(1);

    this.attached = true;
    this.body = null;
  }

  // 얼굴 중심을 원점으로 하는 좌표계 안에서 호출된다.
  drawAttached(time) {
    // 미세한 흔들림 + 얼굴이 움직일 때 뒤로 처지는 느낌
    const sway = Math.sin(time * 0.0016 + this.phase) * 0.012;
    const drag = -this.face.velocity.x * 0.0016 * (0.6 + this.layer);
    const a = this.baseAngle + sway + drag;

    const r0 = this.face.r + this.innerGap;
    const r1 = r0 + this.length;
    const ca = Math.cos(a);
    const sa = Math.sin(a);

    // 바깥 레이어일수록 어둡고 얇게 -> 털뭉치의 깊이감
    stroke(
      205 + this.tint * 45,
      228,
      255,
      105 + (1 - this.layer) * 115
    );
    strokeWeight(1.6 + (1 - this.layer) * 0.7);
    line(ca * r0, sa * r0, ca * r1, sa * r1);
  }

  drawDetached() {
    // 3단계에서 구현
  }
}
