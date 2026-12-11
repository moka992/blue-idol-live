/* The stage projects a rigid spatial chain onto the 2D illustration. */
const ArmMotion = (() => {
  const radians = degrees => degrees * Math.PI / 180;
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const limits = Object.freeze({
    elbow: radians(145),
    shoulderElevation: radians(115),
    shoulderBackward: radians(34),
    forearmRoll: radians(80),
    wristDeviation: radians(19),
  });

  const dot = (a, b) => a.reduce((sum, value, i) => sum + value * b[i], 0);
  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const scaled = (v, value) => v.map(component => component * value);
  const plus = (a, b) => a.map((value, i) => value + b[i]);
  const normalized = v => scaled(v, 1 / Math.hypot(...v));
  const projectAcross = (v, axis) => plus(v, scaled(axis, -dot(v, axis)));

  function lengths(arm) {
    return {
      upper: Math.hypot(arm.elbow[0] - arm.socket[0], arm.elbow[1] - arm.socket[1]),
      lower: Math.hypot(arm.wrist[0] - arm.elbow[0], arm.wrist[1] - arm.elbow[1]),
    };
  }

  function directionFromGuide(from, to, length) {
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    const reach = Math.hypot(dx, dy);
    const scale = 1 / Math.max(length, reach);
    const x = dx * scale;
    const y = dy * scale;
    return [x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y))];
  }

  function shoulderFrame(upper, across) {
    const depth = cross(across, upper);
    const [m00, m10, m20] = across;
    const [m01, m11, m21] = upper;
    const [m02, m12, m22] = depth;
    const trace = m00 + m11 + m22;
    if (trace > 0) {
      const s = Math.sqrt(trace + 1) * 2;
      return [(m21 - m12) / s, (m02 - m20) / s, (m10 - m01) / s, s / 4];
    }
    if (m00 > m11 && m00 > m22) {
      const s = Math.sqrt(1 + m00 - m11 - m22) * 2;
      return [s / 4, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s];
    }
    if (m11 > m22) {
      const s = Math.sqrt(1 + m11 - m00 - m22) * 2;
      return [(m01 + m10) / s, s / 4, (m12 + m21) / s, (m02 - m20) / s];
    }
    const s = Math.sqrt(1 + m22 - m00 - m11) * 2;
    return [(m02 + m20) / s, (m12 + m21) / s, s / 4, (m10 - m01) / s];
  }

  function rotate(frame, vector) {
    const axis = frame.slice(0, 3);
    const t = scaled(cross(axis, vector), 2);
    return plus(vector, plus(scaled(t, frame[3]), cross(axis, t)));
  }

  function blendFrame(from, to, weight) {
    const cosine = dot(from, to);
    const end = cosine < 0 ? scaled(to, -1) : to;
    if (Math.abs(cosine) > .9995) {
      return normalized(plus(scaled(from, 1 - weight), scaled(end, weight)));
    }
    const angle = Math.acos(clamp(Math.abs(cosine), -1, 1));
    const denominator = Math.sin(angle);
    return plus(scaled(from, Math.sin((1 - weight) * angle) / denominator),
      scaled(end, Math.sin(weight * angle) / denominator));
  }

  function fromGuide(arm, pose) {
    const size = lengths(arm);
    const elbow = pose.elbow ?? arm.elbow;
    const upper = directionFromGuide(arm.socket, elbow, size.upper);
    const forearm = directionFromGuide(elbow, pose.wrist ?? arm.wrist, size.lower);
    const perpendicular = projectAcross(forearm, upper);
    const neutral = projectAcross(Math.abs(upper[2]) < .9 ? [0, 0, 1] : [1, 0, 0], upper);
    const across = normalized(Math.hypot(...perpendicular) > .0001 ? perpendicular : neutral);
    return {
      frame: normalized(shoulderFrame(upper, across)),
      flex: clamp(Math.acos(clamp(dot(upper, forearm), -1, 1)), 0, limits.elbow),
    };
  }

  function blend(from, to, weight) {
    return { frame: blendFrame(from.frame, to.frame, weight), flex: from.flex + (to.flex - from.flex) * weight };
  }

  function safeShoulder(axis) {
    const upLimit = Math.cos(limits.shoulderElevation);
    const behind = Math.sin(limits.shoulderBackward);
    let [x, y, z] = axis;
    if (y < upLimit) {
      const factor = Math.sin(limits.shoulderElevation) / Math.hypot(x, z);
      x *= factor;
      z *= factor;
      y = upLimit;
    }
    if (z < -behind) {
      const factor = Math.cos(limits.shoulderBackward) / Math.hypot(x, y);
      x *= factor;
      y *= factor;
      z = -behind;
    }
    return [x, y, z];
  }

  function solve(arm, pose, socketLift = 0) {
    const size = lengths(arm);
    const upper = safeShoulder(rotate(pose.frame, [0, 1, 0]));
    const across = normalized(projectAcross(rotate(pose.frame, [1, 0, 0]), upper));
    const flex = clamp(pose.flex, 0, limits.elbow);
    const forearm = plus(scaled(upper, Math.cos(flex)), scaled(across, Math.sin(flex)));
    const shoulder = [arm.socket[0], arm.socket[1] - socketLift, 0];
    const elbow = plus(shoulder, scaled(upper, size.upper));
    const wrist = plus(elbow, scaled(forearm, size.lower));
    return { shoulder, elbow, wrist, flex };
  }

  return { fromGuide, blend, solve, lengths, limits };
})();
