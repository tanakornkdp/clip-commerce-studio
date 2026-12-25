import * as THREE from '/vendor/three.module.js';
import { PILOT } from './pilot.mjs';
import { evaluateFrame } from './engine.mjs';
import { resolveAsset } from './registry.mjs';

const rect = (w, h, color, z = 0, material = THREE.MeshLambertMaterial) => {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new material({ color, side: THREE.DoubleSide, transparent: true }));
  mesh.position.z = z;
  return mesh;
};
const circle = (radius, color, z = 0) => {
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(radius, 32), new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide }));
  mesh.position.z = z; return mesh;
};
function triangle(w, h, color, z) {
  const shape = new THREE.Shape(); shape.moveTo(-w / 2, -h / 2); shape.lineTo(0, h / 2); shape.lineTo(w / 2, -h / 2); shape.closePath();
  const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })); mesh.position.z = z; return mesh;
}
function limb(parent, x, y, length, width, color, z) {
  const joint = new THREE.Group(); joint.position.set(x, y, z); parent.add(joint);
  const part = rect(width, length, color); part.position.y = -length / 2; joint.add(part);
  const pivot = circle(width * 0.53, color, 0.005); joint.add(pivot);
  return joint;
}

const rotate2 = (x, y, angle) => ({ x: x * Math.cos(angle) - y * Math.sin(angle), y: x * Math.sin(angle) + y * Math.cos(angle) });
function armGeometry(start, elbow, wrist, extraWidth = 0) {
  const positions = []; const indices = [];
  const nearUpper = { x: elbow.x * 0.85 + start.x * 0.15, y: elbow.y * 0.85 + start.y * 0.15 };
  const nearLower = { x: elbow.x * 0.85 + wrist.x * 0.15, y: elbow.y * 0.85 + wrist.y * 0.15 };
  const mix = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  const point = t => {
    if (t < 0.43) return mix(start, nearUpper, t / 0.43);
    if (t > 0.57) return mix(nearLower, wrist, (t - 0.57) / 0.43);
    const u = (t - 0.43) / 0.14;
    return { x: (1 - u) ** 2 * nearUpper.x + 2 * (1 - u) * u * elbow.x + u ** 2 * nearLower.x, y: (1 - u) ** 2 * nearUpper.y + 2 * (1 - u) * u * elbow.y + u ** 2 * nearLower.y };
  };
  for (let i = 0; i <= 20; i++) {
    const t = i / 20, p = point(t), before = point(Math.max(0, t - 0.01)), after = point(Math.min(1, t + 0.01));
    const dx = after.x - before.x, dy = after.y - before.y, len = Math.hypot(dx, dy) || 1;
    const sleeveOverlap = Math.min(1, 0.22 + t / 0.14 * 0.78);
    const anatomyWidth = t < 0.5 ? 0.18 - 0.035 * (t / 0.5) : 0.145 + 0.018 * Math.sin((t - 0.5) * Math.PI * 2) - 0.035 * ((t - 0.5) / 0.5);
    const radius = (anatomyWidth + extraWidth) / 2 * sleeveOverlap;
    const z = 0.045 + 0.12 * t;
    positions.push(p.x - dy / len * radius, p.y + dx / len * radius, z, p.x + dy / len * radius, p.y - dx / len * radius, z);
    if (i < 20) { const n = i * 2; indices.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); }
  }
  const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); geometry.setIndex(indices); geometry.computeVertexNormals(); return geometry;
}

async function loadPart(id, version = 1) {
  const asset = resolveAsset(id, version);
  const picture = new Image();
  picture.src = asset.src;
  await picture.decode();
  const source = document.createElement('canvas'); source.width = picture.naturalWidth; source.height = picture.naturalHeight;
  const context = source.getContext('2d', { willReadFrequently: true }); context.drawImage(picture, 0, 0);
  const pixels = context.getImageData(0, 0, source.width, source.height).data;
  let left = source.width, top = source.height, right = 0, bottom = 0;
  for (let y = 0; y < source.height; y++) for (let x = 0; x < source.width; x++) {
    if (pixels[(y * source.width + x) * 4 + 3] < 16) continue;
    left = Math.min(left, x); top = Math.min(top, y); right = Math.max(right, x); bottom = Math.max(bottom, y);
  }
  if (left > right) throw new Error(`Empty character asset: ${id}`);
  const cropped = document.createElement('canvas'); cropped.width = right - left + 1; cropped.height = bottom - top + 1;
  cropped.getContext('2d').drawImage(source, left, top, cropped.width, cropped.height, 0, 0, cropped.width, cropped.height);
  const texture = new THREE.CanvasTexture(cropped); texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function sprite(texture, width, height, z) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshLambertMaterial({ map: texture, transparent: true, alphaTest: 0.01, depthWrite: false, side: THREE.DoubleSide }));
  mesh.position.z = z; return mesh;
}

export async function createRenderer(canvas, { width = 360, height = 640 } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, alpha: false });
  renderer.setPixelRatio(1); renderer.setSize(width, height, false); renderer.setClearColor('#122b3b');
  const world = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1.6875, 1.6875, 3, -3, 0.1, 20); camera.position.z = 8;
  world.add(new THREE.AmbientLight('#d7e8ef', 1.5));
  const fireLight = new THREE.PointLight('#ff9d35', 0, 4); fireLight.position.set(0.7, -1.8, 1.5); world.add(fireLight);

  const layers = [new THREE.Group(), new THREE.Group(), new THREE.Group()];
  layers.forEach(g => world.add(g));
  layers[0].add(rect(5, 7, '#294c60', -4, THREE.MeshBasicMaterial));
  for (let i = 0; i < 5; i++) { const m = triangle(2.2, 2.2 + i % 2 * 0.6, i % 2 ? '#486678' : '#3f5c70', -3.9); m.position.set(-3.2 + i * 1.5, -0.6, -3.9); layers[0].add(m); }
  layers[1].add(rect(5, 2.3, '#325953', -2, THREE.MeshBasicMaterial)); layers[1].children[0].position.y = -2.45;
  for (let i = 0; i < 8; i++) { const m = triangle(0.7, 2.2 + i % 3 * 0.3, '#204a4e', -1.9); m.position.set(-2.5 + i * 0.72, -0.7, -1.9); layers[1].add(m); }
  layers[2].add(rect(5, 1.8, '#173d3d', -0.8, THREE.MeshBasicMaterial)); layers[2].children[0].position.y = -2.75;
  for (let i = 0; i < 6; i++) { const m = triangle(0.55, 1.4, '#163937', -0.75); m.position.set(-2.5 + i * 1.02, -1.3, -0.75); layers[2].add(m); }

  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.82, 40), new THREE.MeshBasicMaterial({ color: '#0a1a1a', transparent: true, opacity: 0.38, depthWrite: false })); shadow.scale.y = 0.22; shadow.position.set(0, -2.22, 0.03); world.add(shadow);
  const [headTexture, torsoTexture, handTexture, rubTexture, gripTexture, torchHandTexture, torchTexture, thighTexture, shinTexture, bootTexture] = await Promise.all([
    loadPart('yung-head-front'), loadPart('yung-torso-front'), loadPart('yung-hand-open'),
    loadPart('yung-hand-rub'),
    loadPart('yung-hand-grip', 2), loadPart('yung-torch-hand'), loadPart('yung-gas-torch'),
    loadPart('yung-thigh'), loadPart('yung-shin'), loadPart('yung-boot'),
  ]);
  const person = new THREE.Group(); person.position.set(0, -0.35, 0.2); person.scale.setScalar(1.13); world.add(person);
  function makeLeg(side, z) {
    const hip = new THREE.Group(); hip.position.set(side * 0.23, -0.42, z); person.add(hip);
    const thigh = sprite(thighTexture, 0.35, 0.56, 0); thigh.position.y = -0.27; thigh.scale.x = side < 0 ? 1 : -1; hip.add(thigh);
    const knee = new THREE.Group(); knee.position.set(0, -0.52, 0.01); hip.add(knee);
    const shin = sprite(shinTexture, 0.29, 0.51, 0); shin.position.y = -0.23; shin.scale.x = side < 0 ? 1 : -1; knee.add(shin);
    const ankle = new THREE.Group(); ankle.position.set(0, -0.46, 0.01); knee.add(ankle);
    const boot = sprite(bootTexture, 0.35, 0.29, 0); boot.position.y = -0.15; boot.scale.x = side < 0 ? 1 : -1; ankle.add(boot);
    return { hip, knee, ankle };
  }
  const leftLeg = makeLeg(-1, 0.03); const rightLeg = makeLeg(1, 0.04);
  const torso = sprite(torsoTexture, 1.27, 1.31, 0.08); torso.position.y = 0.07; person.add(torso);
  function makeArm(side) {
    const shoulder = new THREE.Group(); shoulder.position.set(side * 0.48, 0.42, 0.05); person.add(shoulder);
    const outline = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#38271f', side: THREE.DoubleSide })); person.add(outline);
    const skin = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#eab38f', side: THREE.DoubleSide })); person.add(skin);
    const elbow = new THREE.Group(); elbow.position.set(side * 0.13, -0.42, 0.1); shoulder.add(elbow);
    const wrist = new THREE.Group(); wrist.position.set(side * 0.14, -0.42, 0.01); elbow.add(wrist);
    const wristBridge = circle(0.055, '#eab38f', 0.004); wrist.add(wristBridge);
    const handOpen = sprite(handTexture, 0.21, 0.27, 0.012); handOpen.position.set(side * 0.01, -0.105, 0.012); handOpen.scale.x = side < 0 ? 1 : -1; wrist.add(handOpen);
    const handRub = sprite(rubTexture, 0.28, 0.16, side < 0 ? 0.018 : 0.021);
    handRub.position.set(-side * 0.09, side < 0 ? 0.055 : -0.055, side < 0 ? 0.018 : 0.021);
    handRub.scale.x = side < 0 ? 1 : -1; wrist.add(handRub);
    const handGrip = sprite(gripTexture, 0.19, 0.22, 0.015); handGrip.position.set(side * 0.01, 0.085, 0.015); handGrip.scale.x = side < 0 ? 1 : -1; wrist.add(handGrip);
    const handTorch = sprite(torchHandTexture, 0.25, 0.17, 0.06); handTorch.position.set(0.065, 0.055, 0.06); wrist.add(handTorch);
    return { shoulder, elbow, wrist, handOpen, handRub, handGrip, handTorch, skin, outline };
  }
  const left = makeArm(-1); const right = makeArm(1);
  const watchBand = rect(0.13, 0.045, '#343739', 0.005); watchBand.position.set(0, -0.075, 0.005); right.wrist.add(watchBand);
  const watchFace = circle(0.035, '#d7d6cc', 0.008); watchFace.position.set(0, -0.075, 0.008); right.wrist.add(watchFace);
  const head = new THREE.Group(); head.position.set(0, 1.08, 0.18); person.add(head);
  const headImage = sprite(headTexture, 0.93, 1.02, 0); headImage.position.y = 0.09; head.add(headImage);
  const woodGroup = new THREE.Group(); woodGroup.position.set(0, -0.64, 0.16); person.add(woodGroup);
  const wood = rect(0.09, 0.76, '#9b6e42', 0); woodGroup.add(wood);
  const woodBase = rect(0.55, 0.11, '#67472f', 0.01); woodBase.position.set(0, -0.42, 0.01); woodGroup.add(woodBase);
  const torchGroup = new THREE.Group(); left.wrist.add(torchGroup);
  const torchImage = sprite(torchTexture, 0.55, 0.46, 0.018); torchImage.position.set(0.12, -0.105, 0.018); torchGroup.add(torchImage);
  const torchFlame = triangle(0.11, 0.22, '#ffb62d', 0.024); torchFlame.rotation.z = -Math.PI / 2; torchFlame.position.set(0.46, 0.045, 0.024); torchGroup.add(torchFlame);
  const flame = new THREE.Group(); flame.position.set(0.7, -1.65, 0.3); world.add(flame);
  const flameBody = triangle(0.55, 0.95, '#ffb52c', 0); flame.add(flameBody);
  const flameCore = triangle(0.29, 0.62, '#fff1a0', 0.01); flameCore.position.y = -0.08; flame.add(flameCore);
  const smoke = Array.from({ length: 5 }, () => { const m = circle(0.11, '#a6b5ac', 0.4); m.material.transparent = true; world.add(m); return m; });

  function deformArm(arm, side, shoulderAngle, elbowAngle) {
    const shoulder = { x: side * 0.48, y: 0.42 };
    const upper = rotate2(side * 0.13, -0.42, shoulderAngle);
    const elbow = { x: shoulder.x + upper.x, y: shoulder.y + upper.y };
    const lower = rotate2(side * 0.14, -0.42, shoulderAngle + elbowAngle);
    const wrist = { x: elbow.x + lower.x, y: elbow.y + lower.y };
    const start = { x: shoulder.x + upper.x * 0.12, y: shoulder.y + upper.y * 0.12 };
    arm.skin.geometry.dispose(); arm.outline.geometry.dispose();
    arm.skin.geometry = armGeometry(start, elbow, wrist);
    arm.outline.geometry = armGeometry(start, elbow, wrist, 0.025);
    const outlinePositions = arm.outline.geometry.attributes.position;
    for (let i = 0; i < outlinePositions.count; i++) outlinePositions.setZ(i, outlinePositions.getZ(i) - 0.002);
    outlinePositions.needsUpdate = true;
  }

  function renderFrame(frame) {
    const s = evaluateFrame(PILOT, frame);
    camera.position.x = s.camera.position.x; camera.position.y = s.camera.position.y; camera.updateProjectionMatrix();
    s.backgroundLayers.forEach((layer, i) => { layers[i].position.x = -s.camera.position.x * layer.parallax; layers[i].position.z = layer.position.z; });
    head.rotation.z = s.rig.joints.head;
    left.shoulder.rotation.z = s.rig.joints.leftShoulder; right.shoulder.rotation.z = s.rig.joints.rightShoulder;
    left.elbow.rotation.z = s.rig.joints.leftElbow; right.elbow.rotation.z = s.rig.joints.rightElbow;
    left.wrist.rotation.z = -s.rig.joints.leftShoulder - s.rig.joints.leftElbow;
    right.wrist.rotation.z = -s.rig.joints.rightShoulder - s.rig.joints.rightElbow;
    deformArm(left, -1, s.rig.joints.leftShoulder, s.rig.joints.leftElbow);
    deformArm(right, 1, s.rig.joints.rightShoulder, s.rig.joints.rightElbow);
    left.handOpen.visible = s.hands.left === 'open'; left.handRub.visible = s.hands.left === 'rub'; left.handGrip.visible = s.hands.left === 'grip'; left.handTorch.visible = s.hands.left === 'torch';
    right.handOpen.visible = s.hands.right === 'open'; right.handRub.visible = s.hands.right === 'rub'; right.handGrip.visible = s.hands.right === 'grip'; right.handTorch.visible = false;
    watchBand.visible = right.handOpen.visible; watchFace.visible = right.handOpen.visible;
    leftLeg.hip.rotation.z = s.rig.joints.leftHip; rightLeg.hip.rotation.z = s.rig.joints.rightHip;
    leftLeg.knee.rotation.z = s.rig.joints.leftKnee; rightLeg.knee.rotation.z = s.rig.joints.rightKnee;
    woodGroup.visible = s.prop.asset.id === 'wood'; torchGroup.visible = s.prop.asset.id === 'torch'; torchFlame.visible = torchGroup.visible && s.fire.intensity > 0;
    woodGroup.position.set(s.prop.attachment === 'ground' ? 0.82 : 0, s.prop.attachment === 'ground' ? -1.37 : -0.64 + 0.025 * Math.sin(s.localFrame * 0.42), 0.16);
    woodGroup.rotation.z = s.prop.attachment === 'ground' ? 0.55 : 0.07 * Math.sin(s.localFrame * 0.42);
    woodBase.visible = s.prop.attachment === 'twoHands';
    flame.visible = s.fire.intensity > 0; fireLight.intensity = s.fire.intensity * (4.2 + 0.4 * Math.sin(frame * 0.27));
    flame.scale.set(0.85 + 0.07 * Math.sin(frame * 0.25), 0.8 + 0.16 * Math.sin(frame * 0.32), 1);
    smoke.forEach((m, i) => { m.visible = s.smoke.intensity > 0; const t = (frame * 0.025 + i / smoke.length) % 1; m.position.set(Math.sin(i * 11 + frame * 0.07) * 0.09, -1.6 + t * 1.5, 0.4); m.material.opacity = s.smoke.intensity * (1 - t) * 0.45; m.scale.setScalar(0.5 + t * 2); });
    renderer.render(world, camera);
    return s;
  }
  function resize(w, h) { renderer.setSize(w, h, false); }
  function dispose() { for (const texture of [headTexture, torsoTexture, handTexture, rubTexture, gripTexture, torchHandTexture, torchTexture, thighTexture, shinTexture, bootTexture]) texture.dispose(); renderer.dispose(); }
  renderFrame(0);
  return { renderFrame, resize, dispose, canvas, assetCount: 10 };
}
