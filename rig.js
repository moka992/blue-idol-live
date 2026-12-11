/* Canvas rig. Each arm has independent shoulder and elbow rotation. */
const MODEL_WIDTH = 887;
const MODEL_HEIGHT = 1774;
const MODEL_CENTER = MODEL_WIDTH / 2;
const HEAD_SCALE = MODEL_WIDTH / 704;
const TAU = Math.PI * 2;
const TEXTURE_REVISION = new URL(document.currentScript.src).search;
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const lerp = (start, end, weight) => start + (end - start) * weight;
const smoothStep = weight => {
  const t = clamp(weight, 0, 1);
  return t * t * (3 - 2 * t);
};

/* Staging coordinates follow the audience. The character's right arm is on the left. */
const REST_ARM = { elbow: null, wrist: null, hand: null, palm: 0 };
const CHOREOGRAPHY = {
  idle: {
    left: REST_ARM, right: REST_ARM,
    lean: .012, head: -.025, nod: 0, weightShift: .42,
  },
  wave: {
    left: { elbow: [134, 558], wrist: [112, 403], hand: "open", palm: -.06 },
    right: REST_ARM,
    lean: -.025, head: -.049, nod: -.7, weightShift: -.56,
  },
  heart: {
    left: { elbow: [266, 623], wrist: [343, 483], hand: "heart", palm: -.16, front: true },
    right: REST_ARM,
    lean: -.027, head: -.038, nod: -.6, weightShift: -.42,
  },
  spread: {
    left: { elbow: [145, 503], wrist: [1, 477], hand: "open", palm: .06 },
    right: { elbow: [760, 515], wrist: [906, 545], hand: "open", palm: -.09 },
    lean: .036, head: -.025, nod: -1.9, weightShift: -.62,
  },
  mic: {
    left: { elbow: [156, 510], wrist: [16, 487], hand: "open", palm: .08 },
    right: { elbow: [636, 592], wrist: [555, 452], hand: "grip", palm: .07, front: true },
    lean: -.031, head: .039, nod: -.9, weightShift: .49,
  },
};

const SIDES = ["left", "right"];
const EXPRESSION = {
  smile: { eyeL: .86, eyeR: .87, gazeX: 0, gazeY: -.95, iris: .97, cheeks: .12, browL: 0, browR: -.8, tilt: .006, pitch: 0 },
  wink:  { eyeL: .89, eyeR: 0, gazeX: .3, gazeY: -.8, iris: .97, cheeks: .36, browL: -1.1, browR: -2.4, tilt: .006, pitch: -.55 },
  laugh: { eyeL: .037, eyeR: .065, gazeX: 0, gazeY: .4, iris: .97, cheeks: .73, browL: -2.8, browR: -3.5, tilt: .044, pitch: -2.7 },
  shy:   { eyeL: .63, eyeR: .65, gazeX: -4.85, gazeY: 3.9, iris: .94, cheeks: .92, browL: -2.5, browR: -.8, tilt: .093, pitch: 6 },
  pout:  { eyeL: .70, eyeR: .65, gazeX: 1.7, gazeY: -.25, iris: .97, cheeks: .38, browL: 2, browR: 2.1, tilt: -.057, pitch: 1.8 },
  soft:  { eyeL: .71, eyeR: .77, gazeX: 2.15, gazeY: 1.8, iris: .96, cheeks: .31, browL: -1, browR: -.1, tilt: .061, pitch: 2.55 },
};

function turn(from, to) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

function boneBetween([x, y], [endX, endY]) {
  const dx = endX - x;
  const dy = endY - y;
  return { angle: Math.atan2(dy, dx), length: Math.hypot(dx, dy) };
}

function boneEnd([x, y], { angle, length }) {
  return [x + Math.cos(angle) * length, y + Math.sin(angle) * length];
}

function mixBone(previous, next, weight) {
  return {
    angle: previous.angle + turn(previous.angle, next.angle) * weight,
    length: lerp(previous.length, next.length, weight),
  };
}

function bonesFor(arm, pose) {
  const elbow = pose.elbow ?? arm.elbow;
  return {
    upper: boneBetween(arm.socket, elbow),
    lower: boneBetween(elbow, pose.wrist ?? arm.wrist),
  };
}

function loadTexture(name) {
  return new Promise((resolve, reject) => {
    const picture = new Image();
    picture.decoding = "async";
    picture.onload = () => resolve(picture);
    picture.onerror = () => reject(new Error(`Could not load texture ${name}`));
    picture.src = `assets/model/${name}.webp${TEXTURE_REVISION}`;
  });
}

class IdolRig {
  constructor(stage, canvas, poster) {
    this.stage = stage;
    this.canvas = canvas;
    this.poster = poster;
    this.context = canvas.getContext("2d");
    this.frame = 0;
    this.renderNow = false;
    this.clock = 0;
    this.lastTime = 0;
    this.look = [0, 0];
    this.target = [0, 0];
    this.trailingGaze = 0;
    this.trailingPitch = 0;
    this.face = { ...EXPRESSION.smile };
    this.expression = "smile";
    this.priorExpression = "smile";
    this.expressionStart = 0;
    this.eyeBuffers = SIDES.map(() => {
      const buffer = document.createElement("canvas");
      return { buffer, ink: buffer.getContext("2d") };
    });
    this.closeup = 0;
    this.move = "idle";
    this.pose = CHOREOGRAPHY.idle;
    this.previousPose = this.pose;
    this.transitionStart = 0;
    this.visible = true;
    this.images = {};
    this.outfit = "white";
    this.draw = this.draw.bind(this);

    this.resizeObserver = new ResizeObserver(() => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.6);
      this.width = stage.clientWidth;
      this.height = stage.clientHeight;
      canvas.width = Math.round(this.width * ratio);
      canvas.height = Math.round(this.height * ratio);
      this.pixelRatio = ratio;
      const style = getComputedStyle(stage);
      this.actorX = Number.parseFloat(style.getPropertyValue("--actor-x")) / 100;
      this.actorFoot = Number.parseFloat(style.getPropertyValue("--actor-foot")) / 100;
      this.actorHeight = Number.parseFloat(style.getPropertyValue("--actor-height")) / 100;
      this.invalidate(true);
    });
    this.resizeObserver.observe(stage);

    this.visibilityObserver = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      this.lastTime = 0;
      this.invalidate(true);
    });
    this.visibilityObserver.observe(stage);
  }

  async prepare(outfit) {
    if (outfit === "white") {
      const extras = Object.values(rigAssets.props).flatMap(group => Object.values(group).map(({ src }) => src));
      const head = rigAssets.head;
      const faceParts = [
        ...head.veils, head.backHair, head.fringe, ...head.locks, head.whiteBand, head.nightBand,
        head.skin, head.nose, ...Object.values(head.mouths),
        ...head.earrings, ...head.cheeks,
      ];
      const eyes = head.eyes.flatMap(eye => [
        eye.plate.src, eye.mask, eye.brow.src, eye.iris.src,
        ...Object.values(eye.lids).map(part => part.src),
      ]);
      await this.load([...extras, ...faceParts.map(part => part.src), ...eyes]);
    }
    const parts = rigAssets.outfits[outfit];
    const layers = SIDES.flatMap(side => {
      const arm = parts.arms[side];
      const leg = parts.legs[side];
      return [arm.cuff, arm.hand, arm.upper, arm.forearm, arm.joint,
        leg.leg, leg.boot, parts.sleeves[side], parts.sleeveEdges[side], parts.tails[side]];
    });
    await this.load([parts.body, parts.skirt, ...layers].map(part => part.src));
  }

  async load(names) {
    const remaining = [...new Set(names)].filter(name => !this.images[name]);
    for (let i = 0; i < remaining.length; i += 4) {
      await Promise.all(remaining.slice(i, i + 4).map(async name => {
        this.images[name] = await loadTexture(name).catch(() => loadTexture(name));
      }));
    }
  }

  update(state) {
    if (state.motion !== this.move) {
      this.previousPose = this.pose;
      this.transitionStart = this.clock;
      this.move = state.motion;
    }
    if (state.expression !== this.expression) {
      this.priorExpression = this.expression;
      this.expression = state.expression;
      this.expressionStart = this.clock;
    }
    this.state = { ...state };
    this.outfit = state.outfit;
    this.invalidate(true);
  }

  pointAt(x, y) {
    this.target = [clamp(x, -1, 1), clamp(y, -1, 1)];
    this.invalidate();
  }

  invalidate(renderNow = false) {
    this.renderNow ||= renderNow;
    if (!this.frame) this.frame = requestAnimationFrame(this.draw);
  }

  currentPose(t, playing) {
    const selected = CHOREOGRAPHY[this.move];
    const progress = clamp((t - this.transitionStart) / .56, 0, 1);
    const weight = playing ? smoothStep(progress) : 1;
    const tempo = playing ? t - this.transitionStart : 0;
    const pose = { time: tempo };
    for (const name of ["lean", "head", "nod", "weightShift"]) {
      pose[name] = lerp(this.previousPose[name], selected[name], weight);
    }
    for (const side of SIDES) {
      const old = this.previousPose[side];
      const next = selected[side];
      const costumeArm = rigAssets.outfits[this.outfit].arms[side];
      const before = old.bones ?? bonesFor(costumeArm, old);
      const after = bonesFor(costumeArm, next);
      const arm = {
        ...next,
        bones: {
          upper: mixBone(before.upper, after.upper, weight),
          lower: mixBone(before.lower, after.lower, weight),
        },
        priorHand: old.mix < .5 ? old.priorHand : old.hand,
        mix: playing ? smoothStep((progress - .22) / .52) : 1,
        front: weight > .25 ? next.front : old.front,
      };
      arm.palm = lerp(old.palm, next.palm, weight);
      if (this.move === "wave" && side === "left" && playing) {
        const phrase = Math.max(0, tempo - .36) % 3.6;
        const pulse = smoothStep(phrase / .24) * smoothStep((2.28 - phrase) / .51);
        arm.bones.lower.angle += Math.sin(phrase * 8.1) * .09 * pulse;
        arm.palm += Math.sin(phrase * 8.9 + .23) * .18 * pulse;
      }
      if (this.move !== "idle" && next.hand && playing) {
        arm.bones.upper.angle += Math.sin(tempo * 2.5) * .011 * weight;
      }
      const { upper, lower } = arm.bones;
      lower.angle = upper.angle + clamp(turn(upper.angle, lower.angle), -2.72, 2.72);
      pose[side] = arm;
    }
    return pose;
  }

  draw(timestamp) {
    this.frame = 0;
    if (!this.state || !this.width || !this.height || !this.context) return;

    const { playing, view } = this.state;
    const auto = playing && this.visible && !document.hidden;
    if (auto && !this.renderNow && this.lastTime && timestamp - this.lastTime < 1000 / 32) {
      this.invalidate();
      return;
    }
    this.renderNow = false;
    const elapsed = this.lastTime && auto ? Math.min((timestamp - this.lastTime) / 1000, .09) : 0;
    this.lastTime = auto ? timestamp : 0;
    this.clock += elapsed;
    const weight = auto ? 1 - Math.exp(-11 * elapsed) : 1;
    this.closeup = lerp(this.closeup, Number(view === "close"), weight);
    this.look[0] = lerp(this.look[0], playing ? this.target[0] : 0, weight);
    this.look[1] = lerp(this.look[1], playing ? this.target[1] : 0, weight);
    this.trailingGaze = lerp(this.trailingGaze, this.look[0], auto ? 1 - Math.exp(-3.6 * elapsed) : 1);
    this.trailingPitch = lerp(this.trailingPitch, this.look[1], auto ? 1 - Math.exp(-4.3 * elapsed) : 1);
    const faceTarget = EXPRESSION[this.state.expression];
    for (const feature of Object.keys(faceTarget)) {
      const rate = feature.startsWith("gaze") ? 19 : feature === "tilt" || feature === "pitch" ? 6.4 : 12;
      const change = auto ? 1 - Math.exp(-rate * elapsed) : 1;
      this.face[feature] = lerp(this.face[feature], faceTarget[feature], change);
    }

    this.pose = this.currentPose(this.clock, playing);
    this.paint(this.clock, this.pose, playing);
    if (auto) this.invalidate();
  }

  paint(t, pose, playing) {
    const ctx = this.context;
    const parts = rigAssets.outfits[this.outfit];
    const body = this.images[parts.body.src];
    const width = this.width;
    const height = this.height;
    const focus = this.closeup;
    const cameraWidth = this.move === "spread" ? 1240 : this.move === "mic" ? 1060 : 603;
    const scale = lerp(
      Math.min(height * this.actorHeight / MODEL_HEIGHT, width / 945),
      Math.min(height / 735, width / cameraWidth),
      focus
    );
    const framing = this.move === "spread" ? lerp(this.actorX, .5, focus) : this.actorX;
    const center = width * framing + pose.weightShift * 6;
    const foot = height * this.actorFoot;
    const top = lerp(foot - MODEL_HEIGHT * scale, height * .096, focus);
    const breathing = playing ? Math.sin(t * 2.25) : 0;
    const performance = playing && this.move !== "idle" ? Math.sin(t * 3.6) * .011 : 0;
    const sway = pose.lean + this.trailingGaze * .012 + breathing * .006 + performance;

    ctx.setTransform(this.pixelRatio, 0, 0, this.pixelRatio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    if (!body) return;
    if (this.state.scene === "stars") this.sparkles(ctx, t, width, height);
    if (focus < .99) this.shadow(ctx, center, foot, scale, 1 - focus);

    ctx.save();
    ctx.translate(center, top + 4 * breathing + 6 * this.look[1]);
    ctx.scale(scale * (1 + breathing * .003), scale * (1 - breathing * .002));
    ctx.translate(0, 870);
    ctx.rotate(sway);
    ctx.translate(-MODEL_CENTER, -870);
    this.headBackground(ctx, t, playing);
    for (const [index, side] of SIDES.entries()) {
      const sign = index === 0 ? 1 : -1;
      const ribbon = parts.tails[side];
      const lowerBody = parts.legs[side];
      const footShift = pose.weightShift * sign * .011;
      const step = footShift + Math.sin(pose.time * 3.6 - index * .88) * .0075;
      this.pivotSprite(ctx, ribbon, [sign === 1 ? 227 : 660, 1010], breathing * .018 + step);
      ctx.save();
      ctx.translate(...lowerBody.hip);
      ctx.rotate(step * .7);
      ctx.translate(-lowerBody.hip[0], -lowerBody.hip[1]);
      this.sprite(ctx, lowerBody.leg);
      this.pivotSprite(ctx, lowerBody.boot, lowerBody.ankle, -step * .37);
      ctx.restore();
    }
    const placements = {};
    for (const side of SIDES) {
      const arm = parts.arms[side];
      placements[side] = this.armPlacement(arm, pose[side], side);
      if (!pose[side].front) this.drawArm(ctx, arm, pose[side], placements[side]);
    }
    this.pivotSprite(ctx, parts.skirt, [MODEL_CENTER, 718], breathing * .009 + performance * .62);
    this.sprite(ctx, parts.body);
    for (const side of SIDES) {
      const arm = parts.arms[side];
      const place = placements[side];
      if (pose[side].front) this.drawArm(ctx, arm, pose[side], place, "under");
      this.drawSleeve(ctx, parts.sleeves[side], parts.sleeveEdges[side], arm, place, breathing);
    }
    this.drawHead(ctx, t, playing);
    for (const side of SIDES) {
      if (pose[side].front) this.drawArm(ctx, parts.arms[side], pose[side], placements[side], "over");
    }
    ctx.restore();
    this.poster.hidden = true;
    this.canvas.dataset.ready = "true";
  }

  armPlacement(arm, move, side) {
    const rest = bonesFor(arm, REST_ARM);
    const { upper, lower } = move.bones;
    const shoulderTurn = turn(rest.upper.angle, upper.angle);
    const normalTurn = turn(rest.lower.angle, lower.angle);
    const initialElbow = boneEnd(arm.socket, upper);
    const sleeveLift = clamp((arm.elbow[1] - initialElbow[1]) * .104, 0, 21);
    const socket = [arm.socket[0], arm.socket[1] - sleeveLift * .34];
    const elbow = boneEnd(socket, upper);
    const wrist = boneEnd(elbow, lower);
    const seam = boneBetween(arm.socket, arm.root);
    const root = boneEnd(socket, {
      angle: seam.angle + shoulderTurn,
      length: Math.min(seam.length * upper.length / rest.upper.length, upper.length - 36),
    });
    const lowerTurn = lower.angle + Math.PI / 2;
    return {
      root, elbow, wrist, shoulderTurn, normalTurn, sleeveLift,
      handTurn: lowerTurn + move.palm,
      anatomicalSide: side === "left" ? "right" : "left",
    };
  }

  sprite(ctx, part) {
    ctx.drawImage(this.images[part.src], ...part.at);
  }

  pivotSprite(ctx, part, [x, y], angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.translate(-x, -y);
    this.sprite(ctx, part);
    ctx.restore();
  }

  drawSleeve(ctx, puff, frill, arm, place, breathing) {
    const roll = clamp(place.shoulderTurn * .71, -.72, .72) + breathing * .012;
    const lift = place.sleeveLift;
    const squash = 1 - lift * .0045;
    ctx.save();
    ctx.translate(arm.socket[0], arm.socket[1] - lift * .48);
    ctx.rotate(roll);
    ctx.scale(1 + lift * .0017, squash);
    ctx.translate(-arm.socket[0], -arm.socket[1]);
    this.sprite(ctx, puff);
    ctx.restore();

    const seam = boneBetween(arm.socket, arm.root);
    const puffRim = boneEnd(arm.socket, { angle: seam.angle + roll, length: seam.length * squash });
    const hemX = lerp(puffRim[0], place.root[0], .72);
    const hemY = lerp(puffRim[1] - lift * .48, place.root[1], .72);
    ctx.save();
    ctx.translate(hemX, hemY);
    ctx.rotate(clamp(place.shoulderTurn * .80, -.81, .81));
    ctx.translate(-arm.root[0], -arm.root[1]);
    this.sprite(ctx, frill);
    ctx.restore();
  }

  rotatedSprite(ctx, part, x, y, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    this.anchoredSprite(ctx, part);
    ctx.restore();
  }

  anchoredSprite(ctx, part) {
    const image = this.images[part.src];
    const scale = part.scale ?? 1;
    ctx.drawImage(image, -part.pivot[0], -part.pivot[1], image.width * scale, image.height * scale);
  }

  drawArm(ctx, arm, move, place, layer = "complete") {
    const angle = place.normalTurn;
    const [left, top] = place.root;
    const [wx, wy] = place.wrist;
    const elbow = place.elbow;
    const jointAngle = Math.atan2(wx - elbow[0], wy - elbow[1]);
    const start = [left - (elbow[0] - left) * .10, top - (elbow[1] - top) * .10];
    const end = [wx + Math.sin(jointAngle) * 13, wy + Math.cos(jointAngle) * 13];
    const shape = thickness => {
      const path = new Path2D();
      this.addTaper(path, start, elbow, 26 - thickness, 24 - thickness);
      this.addTaper(path, elbow, end, 24 - thickness, 15.7 - thickness);
      path.moveTo(start[0] + 26 - thickness, start[1]);
      path.arc(start[0], start[1], 26 - thickness, 0, TAU);
      path.moveTo(elbow[0] + 24 - thickness, elbow[1]);
      path.arc(elbow[0], elbow[1], 24 - thickness, 0, TAU);
      return path;
    };
    ctx.save();
    if (layer === "over") {
      const foreground = new Path2D();
      this.addTaper(foreground, elbow, end, 25.6, 17.1);
      foreground.moveTo(elbow[0] + 25.6, elbow[1]);
      foreground.arc(elbow[0], elbow[1], 25.6, 0, TAU);
      ctx.clip(foreground);
    }
    ctx.fillStyle = "#94695d";
    ctx.fill(shape(0));
    const skin = ctx.createLinearGradient(left - 85, top, elbow[0] + 95, elbow[1] + 82);
    skin.addColorStop(0, "#f1b8a5");
    skin.addColorStop(.35, "#f8cab7");
    skin.addColorStop(.60, "#ffdecc");
    skin.addColorStop(1, "#f0b5a2");
    const surface = shape(1.35);
    ctx.fillStyle = skin;
    ctx.fill(surface);
    ctx.save();
    ctx.clip(surface);
    ctx.globalAlpha = .94;
    this.drawSkinBone(ctx, arm.upper, place.root, elbow, boneBetween(arm.root, arm.elbow).length);
    this.drawSkinBone(ctx, arm.forearm, elbow, place.wrist, boneBetween(arm.elbow, arm.wrist).length);
    ctx.globalAlpha = .48;
    this.rotatedSprite(ctx, arm.joint, elbow[0], elbow[1], place.shoulderTurn + angle * .31);
    ctx.restore();
    ctx.restore();

    if (layer === "under") return;
    if (move.priorHand === move.hand) {
      this.drawWristHand(ctx, arm, move.hand, place, 1);
    } else if (move.priorHand && move.hand && (move.priorHand === "open" || move.hand === "open") && move.mix > 0 && move.mix < 1) {
      // The palm turns through an edge-on view before the opposite surface becomes visible.
      const gesture = move.mix < .5 ? move.priorHand : move.hand;
      const width = 1 - Math.sin(move.mix * Math.PI) * .66;
      this.drawWristHand(ctx, arm, gesture, place, 1, width);
    } else {
      this.drawWristHand(ctx, arm, move.priorHand, place, 1 - move.mix);
      this.drawWristHand(ctx, arm, move.hand, place, move.mix);
    }
    ctx.save();
    ctx.translate(...place.wrist);
    ctx.rotate(angle);
    ctx.translate(-arm.wrist[0], -arm.wrist[1]);
    this.sprite(ctx, arm.cuff);
    ctx.restore();
  }

  drawSkinBone(ctx, part, origin, end, restLength) {
    const bone = boneBetween(origin, end);
    ctx.save();
    ctx.translate(...origin);
    ctx.rotate(bone.angle - Math.PI / 2);
    ctx.scale(1, bone.length / restLength);
    this.anchoredSprite(ctx, part);
    ctx.restore();
  }

  drawWristHand(ctx, arm, gesture, place, opacity, width = 1) {
    if (opacity < .012) return;
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.translate(...place.wrist);
    if (gesture) {
      ctx.rotate(place.handTurn);
      ctx.scale(width, 1);
      this.drawGesture(ctx, place.anatomicalSide, gesture);
    } else {
      ctx.rotate(place.normalTurn);
      ctx.translate(-arm.wrist[0], -arm.wrist[1]);
      this.sprite(ctx, arm.hand);
    }
    ctx.restore();
  }

  drawGesture(ctx, anatomicalSide, gesture) {
    const hand = rigAssets.props[gesture][anatomicalSide];
    if (gesture === "grip") this.anchoredSprite(ctx, rigAssets.props.microphone[anatomicalSide]);
    this.anchoredSprite(ctx, hand);
    if (gesture === "grip") this.anchoredSprite(ctx, rigAssets.props.fingers[anatomicalSide]);
  }

  addTaper(path, a, b, radiusA, radiusB) {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const length = Math.hypot(dx, dy);
    const [nx, ny] = [-dy / length, dx / length];
    const mid = [a[0] + .42 * dx, a[1] + .42 * dy];
    const fullness = lerp(radiusA, radiusB, .42) + 4;
    path.moveTo(a[0] - nx * radiusA, a[1] - ny * radiusA);
    path.quadraticCurveTo(mid[0] - nx * fullness, mid[1] - ny * fullness,
      b[0] - nx * radiusB, b[1] - ny * radiusB);
    path.lineTo(b[0] + nx * radiusB, b[1] + ny * radiusB);
    path.quadraticCurveTo(mid[0] + nx * fullness, mid[1] + ny * fullness,
      a[0] + nx * radiusA, a[1] + ny * radiusA);
    path.closePath();
  }

  headSpace(ctx, t, playing) {
    const bob = playing ? Math.sin(t * 2.35) : 0;
    const angle = this.face.tilt + this.pose.head + this.trailingGaze * .075 + bob * .009;
    const pitch = this.face.pitch + this.pose.nod + this.trailingPitch * 2.9 + bob * .54;
    ctx.scale(HEAD_SCALE, HEAD_SCALE);
    ctx.translate(353 + this.trailingGaze * 6, 250 + pitch * .34);
    ctx.rotate(angle);
    ctx.scale(1 - Math.abs(this.trailingGaze) * .026, 1 - Math.max(0, pitch) * .0026);
    ctx.translate(-353, -250);
  }

  headBackground(ctx, t, playing) {
    const head = rigAssets.head;
    ctx.save();
    this.headSpace(ctx, t, playing);
    if (this.outfit === "white") {
      const drag = (this.look[0] - this.trailingGaze) * .052;
      for (const [index, veil] of head.veils.entries()) {
        const drift = playing ? Math.sin(t * 2.1 - index * .57) * .023 : 0;
        this.pivotSprite(ctx, veil, [353, 55], drag + drift);
      }
    }
    const drag = (this.look[0] - this.trailingGaze) * .031 + (playing ? Math.sin(t * 2.3 - .4) * .013 : 0);
    this.pivotSprite(ctx, head.backHair, [353, 80], drag);
    ctx.restore();
  }

  drawHead(ctx, t, playing) {
    const head = rigAssets.head;
    ctx.save();
    this.headSpace(ctx, t, playing);
    this.sprite(ctx, head.skin);
    ctx.save();
    ctx.globalAlpha = this.face.cheeks;
    if (this.expression === "laugh") ctx.translate(0, -3.2);
    for (const cheek of head.cheeks) this.sprite(ctx, cheek);
    ctx.restore();
    this.sprite(ctx, head.nose);
    const phase = (t + .75) % 4.62;
    const blink = playing ? smoothStep(1 - Math.abs(phase - 3.98) / .128) : 0;
    for (const [side, eye] of head.eyes.entries()) {
      const sign = side === 0 ? 1 : -1;
      const gazeStrength = this.expression === "shy" ? .57 : 1;
      const look = [
        this.face.gazeX + this.look[0] * 5.6 * gazeStrength + sign * .36,
        this.face.gazeY + this.look[1] * 3.2 * gazeStrength,
      ];
      const browAngle = this.expression === "pout" ? sign * .27 : this.expression === "shy" ? -sign * .13 : 0;
      this.rotatedSprite(ctx, eye.brow, eye.center[0] + browAngle * 5,
        139 + (side === 0 ? this.face.browL : this.face.browR), browAngle + this.look[1] * .039);
      this.drawEye(ctx, eye, (1 - blink) * (side === 0 ? this.face.eyeL : this.face.eyeR), look, side);
    }
    this.drawMouth(ctx, t, playing);
    const hairDrag = (this.look[0] - this.trailingGaze) * .029;
    for (const [index, lock] of head.locks.entries()) {
      const swing = playing ? Math.sin(t * 2.7 - index * .6) * .013 : 0;
      this.pivotSprite(ctx, lock, [index === 0 ? 291 : 415, 99], hairDrag + swing);
    }
    this.pivotSprite(ctx, head.fringe, [353, 66], hairDrag * .6);
    this.sprite(ctx, this.outfit === "white" ? head.whiteBand : head.nightBand);
    for (const [index, earring] of head.earrings.entries()) {
      const movement = (this.look[0] - this.trailingGaze) * .42 + (playing ? Math.sin(t * 3.6 - index * .6) * .12 : 0);
      this.rotatedSprite(ctx, earring, earring.at[0] + earring.pivot[0], earring.at[1] + earring.pivot[1], movement);
    }
    ctx.restore();
  }

  drawEye(ctx, eye, openness, [lookX, lookY], side) {
    const [x, y] = eye.center;
    ctx.save();
    ctx.translate(x, y);
    if (openness > .13) {
      const sheet = this.images[eye.plate.src];
      const [baseX, baseY] = eye.plate.at;
      const [originX, originY] = eye.iris.pivot;
      const { buffer, ink: eyeCtx } = this.eyeBuffers[side];
      const textureScale = 2;
      if (buffer.width !== sheet.width * textureScale) {
        buffer.width = sheet.width * textureScale;
        buffer.height = sheet.height * textureScale;
      }
      const hinge = 7.8;
      const lidTop = hinge + (baseY - hinge) * openness;
      const aperture = sheet.height * openness;
      const iris = this.images[eye.iris.src];
      const irisScale = this.face.iris;
      eyeCtx.setTransform(textureScale, 0, 0, textureScale, 0, 0);
      eyeCtx.clearRect(0, 0, sheet.width, sheet.height);
      eyeCtx.drawImage(iris, lookX - baseX - originX * irisScale,
        lookY - baseY - originY * irisScale, iris.width * irisScale, iris.height * irisScale);
      eyeCtx.globalCompositeOperation = "destination-in";
      eyeCtx.drawImage(this.images[eye.mask], 0, lidTop - baseY, sheet.width, aperture);
      eyeCtx.globalCompositeOperation = "source-over";
      ctx.save();
      ctx.globalAlpha = smoothStep((openness - .10) / .24);
      ctx.drawImage(sheet, baseX, lidTop, sheet.width, aperture);
      ctx.drawImage(buffer, baseX, baseY, sheet.width, sheet.height);
      ctx.restore();
    }
    if (openness < .34) {
      ctx.globalAlpha = 1 - smoothStep((openness - .10) / .24);
      const key = this.expression === "laugh" ? "laugh" : this.expression === "wink" && side === 1 ? "wink" : "blink";
      const closed = this.images[eye.lids[key].src];
      const width = key === "laugh" ? 45 : 43;
      const height = clamp(closed.height / closed.width * width, 6, 12);
      ctx.drawImage(closed, -width / 2 + (side === 0 ? -2 : 2), 4 - height * .62, width, height);
    }
    ctx.restore();
  }

  drawMouth(ctx, t, playing) {
    const { mouths } = rigAssets.head;
    const expressionWeight = playing ? smoothStep((t - this.expressionStart) / .20) : 1;
    const inPerformance = this.move === "mic" && playing && expressionWeight > .9 && this.expression !== "wink";
    const syllable = .5 + .5 * Math.sin(t * 9.3 + .55 * Math.sin(t * 3.6));
    const voice = inPerformance ? smoothStep((syllable - .20) / .72) * .78 : 0;
    ctx.save();
    ctx.translate(353 + this.trailingGaze * 1.4, 225 + this.face.pitch * .16);
    this.mouthSprite(ctx, mouths[this.priorExpression], (1 - expressionWeight) * (1 - voice));
    this.mouthSprite(ctx, mouths[this.expression], expressionWeight * (1 - voice));
    this.mouthSprite(ctx, mouths.laugh, voice, .36 + syllable * .42);
    ctx.restore();
  }

  mouthSprite(ctx, part, opacity, stretch = 1) {
    if (opacity < .013) return;
    const image = this.images[part.src];
    const [width, height] = part.size;
    ctx.globalAlpha = opacity;
    ctx.drawImage(image, -width / 2, -height * .42, width, height * stretch);
  }

  shadow(ctx, x, y, scale, strength) {
    ctx.save();
    ctx.translate(x, y + 3);
    ctx.scale(scale, scale * .21);
    ctx.globalAlpha = strength * .73;
    const fill = ctx.createRadialGradient(0, 0, 18, 0, 0, 250);
    fill.addColorStop(0, "#010917");
    fill.addColorStop(1, "#01091700");
    ctx.fillStyle = fill;
    ctx.fillRect(-250, -250, 500, 500);
    ctx.restore();
  }

  sparkles(ctx, t, width, height) {
    ctx.save();
    ctx.fillStyle = "#f1efff";
    for (let i = 0; i < 29; i++) {
      const scale = i % 8 === 0 ? 1.65 : .75;
      const x = width * ((i * .381966 + .145) % 1) + 10 * Math.sin(t * .5 + i);
      const y = height * ((i * .281 + .15 - (t * .011 % 1) + 1) % 1);
      ctx.globalAlpha = (.48 + .38 * Math.sin(i * 1.72 + t * 1.8)) * .64;
      ctx.beginPath();
      ctx.arc(x, y, scale, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

}
