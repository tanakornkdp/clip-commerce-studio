import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PILOT } from '../animation/pilot.mjs';
import { evaluateFrame, validatePilot, solveArmIK } from '../animation/engine.mjs';
import { resolveAsset } from '../animation/registry.mjs';

test('pilot is three scenes and 450 deterministic frames', () => {
  assert.equal(PILOT.fps, 30);
  assert.equal(PILOT.durationFrames, 450);
  assert.equal(PILOT.scenes.length, 3);
  assert.deepEqual(PILOT.scenes.map(scene => scene.durationFrames), [150, 150, 150]);
  assert.deepEqual(evaluateFrame(PILOT, 175), evaluateFrame(PILOT, 175));
  assert.equal(evaluateFrame(PILOT, 449).frame, 449);
  assert.throws(() => evaluateFrame(PILOT, 450), /frame/i);
});

test('registry requires pinned asset versions and all pilot references resolve', () => {
  assert.equal(resolveAsset('forest-far', 1).id, 'forest-far');
  assert.throws(() => resolveAsset('forest-far', 99), /asset/i);
  assert.equal(validatePilot(PILOT), true);
  const missing = structuredClone(PILOT);
  missing.scenes[0].backgroundLayers[0].asset.version = 99;
  assert.throws(() => validatePilot(missing), /asset/i);
});

test('arm, head, prop and camera change independently across scenes', () => {
  const confident = evaluateFrame(PILOT, 10);
  const drilling = evaluateFrame(PILOT, 210);
  const ending = evaluateFrame(PILOT, 390);
  assert.notEqual(confident.rig.joints.head, drilling.rig.joints.head);
  assert.notEqual(drilling.rig.joints.rightShoulder, drilling.rig.joints.leftShoulder);
  assert.equal(drilling.prop.asset.id, 'wood');
  assert.equal(ending.prop.asset.id, 'torch');
  assert.notEqual(drilling.camera.position.x, evaluateFrame(PILOT, 225).camera.position.x);
  assert.ok(ending.fire.intensity > 0);
  assert.ok(ending.backgroundLayers[0].position.z < ending.backgroundLayers[1].position.z);
  assert.equal(ending.rig.rootScale, 1);
  assert.equal(drilling.hands.left, 'rub');
  assert.equal(drilling.hands.right, 'rub');
  assert.equal(ending.hands.left, 'torch');
  assert.equal(drilling.prop.attachment, 'twoHands');
  assert.equal(ending.prop.attachment, 'leftHand');
});

test('two-bone IK reaches both hand targets deterministically', () => {
  for (const side of [-1, 1]) {
    const target = { x: side * 0.15, y: -0.33 };
    const solution = solveArmIK(side, target);
    assert.equal(solution.reached, true);
    assert.ok(Math.abs(solution.wrist.x - target.x) < 1e-6);
    assert.ok(Math.abs(solution.wrist.y - target.y) < 1e-6);
    assert.ok(Number.isFinite(solution.shoulder));
    assert.ok(Number.isFinite(solution.elbow));
    const rotate = (x, y, angle) => ({ x: x * Math.cos(angle) - y * Math.sin(angle), y: x * Math.sin(angle) + y * Math.cos(angle) });
    const upper = rotate(side * 0.13, -0.42, solution.shoulder);
    const lower = rotate(side * 0.14, -0.42, solution.shoulder + solution.elbow);
    assert.ok(Math.abs(side * 0.48 + upper.x + lower.x - target.x) < 1e-6);
    assert.ok(Math.abs(0.42 + upper.y + lower.y - target.y) < 1e-6);
  }
  assert.throws(() => solveArmIK(1, { x: NaN, y: 0 }), /IK target/);
});
