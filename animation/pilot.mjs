const layer = (id, z, parallax) => ({ asset: { id, version: 1 }, position: { x: 0, y: 0, z }, parallax });
const backgrounds = [layer('forest-far', -4, 0.15), layer('forest-mid', -2, 0.45), layer('forest-near', -0.8, 0.8)];

export const PILOT = Object.freeze({
  schemaVersion: 1,
  id: 'yung-ep01-pilot',
  title: 'ยุ้งทำได้ EP.01 — การก่อไฟ',
  fps: 30,
  durationFrames: 450,
  width: 1080,
  height: 1920,
  rig: { id: 'yung-rig', version: 12 },
  scenes: [
    { id: 'promise', durationFrames: 150, backgroundLayers: backgrounds, prop: { id: 'wood', version: 1 }, camera: { startX: -0.08, endX: 0.04 }, fire: 0, caption: 'ก่อไฟแบบคนป่า? ง่ายมาก!' },
    { id: 'drill', durationFrames: 150, backgroundLayers: backgrounds, prop: { id: 'wood', version: 1 }, camera: { startX: 0.04, endX: 0.3 }, fire: 0, caption: 'ปั่นไม้... ปั่นอีก... ยังไม่ติด' },
    { id: 'punchline', durationFrames: 150, backgroundLayers: backgrounds, prop: { id: 'torch', version: 1 }, camera: { startX: 0.3, endX: -0.1 }, fire: 1, caption: 'ทฤษฎีโบราณ... ใช้หัวพ่นไฟ' },
  ],
});
