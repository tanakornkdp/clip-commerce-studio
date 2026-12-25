import { resolveAsset } from './registry.mjs';

const upper = { x: 0.13, y: -0.42 };
const lower = { x: 0.14, y: -0.42 };
const upperLength = Math.hypot(upper.x, upper.y);
const lowerLength = Math.hypot(lower.x, lower.y);

export function solveArmIK(side, target) {
  if (![-1, 1].includes(side) || !Number.isFinite(target?.x) || !Number.isFinite(target?.y)) throw new Error('Invalid IK target');
  const shoulder = { x: side * 0.48, y: 0.42 };
  const dx = target.x - shoulder.x, dy = target.y - shoulder.y;
  const distance = Math.hypot(dx, dy);
  const limited = Math.max(Math.abs(upperLength - lowerLength) + 0.0001, Math.min(distance, upperLength + lowerLength - 0.0001));
  const nx = dx / (distance || 1), ny = dy / (distance || 1);
  const projected = { x: shoulder.x + nx * limited, y: shoulder.y + ny * limited };
  const along = (upperLength ** 2 - lowerLength ** 2 + limited ** 2) / (2 * limited);
  const perpendicular = Math.sqrt(Math.max(0, upperLength ** 2 - along ** 2));
  const elbow = { x: shoulder.x + nx * along + side * -ny * perpendicular, y: shoulder.y + ny * along + side * nx * perpendicular };
  const shoulderAngle = Math.atan2(elbow.y - shoulder.y, elbow.x - shoulder.x) - Math.atan2(upper.y, side * upper.x);
  const elbowAngle = Math.atan2(projected.y - elbow.y, projected.x - elbow.x) - Math.atan2(lower.y, side * lower.x) - shoulderAngle;
  return { shoulder: shoulderAngle, elbow: elbowAngle, wrist: projected, reached: Math.abs(distance - limited) < 0.001 };
}

export function validatePilot(pilot) {
  if (pilot?.schemaVersion !== 1 || pilot.fps !== 30 || pilot.width !== 1080 || pilot.height !== 1920) throw new Error('Invalid scene schema');
  if (!Array.isArray(pilot.scenes) || pilot.scenes.reduce((sum, scene) => sum + scene.durationFrames, 0) !== pilot.durationFrames) throw new Error('Invalid scene duration');
  const rig = resolveAsset(pilot.rig?.id, pilot.rig?.version);
  for (const ref of rig.parts || []) {
    const [id, version] = ref.split('@');
    resolveAsset(id, Number(version));
  }
  for (const scene of pilot.scenes) {
    if (!Number.isInteger(scene.durationFrames) || scene.durationFrames < 1 || !Array.isArray(scene.backgroundLayers) || scene.backgroundLayers.length < 2) throw new Error('Invalid scene');
    for (const layer of scene.backgroundLayers) {
      resolveAsset(layer.asset?.id, layer.asset?.version);
      if (!Number.isFinite(layer.position?.z) || !Number.isFinite(layer.parallax)) throw new Error('Invalid depth layer');
    }
    resolveAsset(scene.prop?.id, scene.prop?.version);
    if (!Number.isFinite(scene.camera?.startX) || !Number.isFinite(scene.camera?.endX)) throw new Error('Invalid camera');
  }
  return true;
}

export function evaluateFrame(pilot, frame) {
  if (!Number.isInteger(frame) || frame < 0 || frame >= pilot.durationFrames) throw new RangeError('Invalid frame');
  let offset = 0; let sceneIndex = 0;
  while (frame >= offset + pilot.scenes[sceneIndex].durationFrames) offset += pilot.scenes[sceneIndex++].durationFrames;
  const scene = pilot.scenes[sceneIndex];
  const localFrame = frame - offset;
  const t = localFrame / Math.max(1, scene.durationFrames - 1);
  const drilling = sceneIndex === 1;
  const beat = Math.sin(localFrame * 0.42);
  const cameraX = scene.camera.startX + (scene.camera.endX - scene.camera.startX) * t;
  const leftTarget = drilling ? { x: -0.09, y: -0.33 + 0.035 * beat } : sceneIndex === 2 ? { x: -0.22, y: -0.12 } : null;
  const rightTarget = drilling ? { x: 0.09, y: -0.33 - 0.035 * beat } : null;
  const leftIK = leftTarget && solveArmIK(-1, leftTarget);
  const rightIK = rightTarget && solveArmIK(1, rightTarget);
  return {
    frame, sceneIndex, localFrame, caption: scene.caption,
    backgroundLayers: scene.backgroundLayers,
    camera: { projection: 'orthographic', position: { x: cameraX, y: 0.12 + 0.015 * Math.sin(frame * 0.015), z: 8 } },
    rig: { asset: pilot.rig, rootScale: 1, position: { x: 0, y: -0.4, z: 0 }, joints: {
      head: sceneIndex === 0 ? 0.09 * Math.sin(frame * 0.07) : drilling ? -0.1 + 0.06 * beat : 0.015,
      leftShoulder: leftIK?.shoulder ?? 0.18,
      rightShoulder: rightIK?.shoulder ?? -0.18,
      leftElbow: leftIK?.elbow ?? 0.1, rightElbow: rightIK?.elbow ?? -0.1,
      leftHip: 0.04 * Math.sin(frame * 0.06), rightHip: -0.04 * Math.sin(frame * 0.06),
      leftKnee: 0.015 * Math.sin(frame * 0.06), rightKnee: -0.015 * Math.sin(frame * 0.06),
    } },
    hands: { left: drilling ? 'rub' : sceneIndex === 2 ? 'torch' : 'open', right: drilling ? 'rub' : 'open' },
    ikTargets: { left: leftTarget, right: rightTarget },
    prop: { asset: scene.prop, attachment: sceneIndex === 0 ? 'ground' : drilling ? 'twoHands' : 'leftHand' },
    smoke: { intensity: drilling ? Math.min(1, t * 1.4) : 0, asset: { id: 'smoke', version: 1 } },
    fire: { intensity: scene.fire * Math.min(1, t * 8), asset: { id: 'fire', version: 1 } },
  };
}
