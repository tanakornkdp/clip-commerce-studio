import { PILOT } from './pilot.mjs';
import { validatePilot } from './engine.mjs';
import { createRenderer } from './renderer.mjs';

let active;
export async function mount(root) {
  active?.dispose();
  validatePilot(PILOT);
  const canvas = root.querySelector('#animation-canvas');
  if (!canvas) return;
  const player = await createRenderer(canvas);
  if (!canvas.isConnected) { player.dispose(); return; }
  const slider = root.querySelector('#animation-frame');
  const label = root.querySelector('#animation-time');
  const caption = root.querySelector('#animation-caption');
  const playButton = root.querySelector('#animation-play');
  const status = root.querySelector('#animation-render-status');
  let frame = 0; let playing = false; let timer;
  const show = n => {
    frame = Math.max(0, Math.min(PILOT.durationFrames - 1, n));
    const state = player.renderFrame(frame);
    slider.value = String(frame);
    label.textContent = `${(frame / PILOT.fps).toFixed(1)} / 15.0 วินาที`;
    caption.textContent = state.caption;
  };
  slider.addEventListener('input', () => show(Number(slider.value)));
  playButton.addEventListener('click', () => {
    playing = !playing; playButton.textContent = playing ? 'หยุดชั่วคราว' : 'เล่น Preview';
    clearInterval(timer);
    if (playing) timer = setInterval(() => show((frame + 1) % PILOT.durationFrames), 1000 / PILOT.fps);
  });
  root.querySelector('#animation-export').addEventListener('click', async event => {
    event.currentTarget.disabled = true;
    status.textContent = 'กำลังเริ่มส่งออก MP4...';
    try {
      const response = await fetch('/api/animation/render', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}'});
      const job = await response.json();
      if (!response.ok) throw new Error(job.error || 'เริ่ม Render ไม่สำเร็จ');
      const poll = setInterval(async () => {
        const r = await fetch(`/api/animation/render/${job.id}`); const j = await r.json();
        status.textContent = j.status === 'running' ? `กำลัง Render ${j.progress || 0}%` : j.status;
        if (j.status === 'done' || j.status === 'failed') {
          clearInterval(poll); event.currentTarget.disabled = false;
          if (j.status === 'done') { status.innerHTML = ''; const a = document.createElement('a'); a.href = `/api/animation/render/${job.id}/download`; a.textContent = 'ดาวน์โหลด MP4'; a.download = 'yung-ep01-pilot.mp4'; status.append(a); }
          else status.textContent = `Render ไม่สำเร็จ: ${j.error || 'unknown error'}`;
        }
      }, 1000);
    } catch (error) { status.textContent = error.message; event.currentTarget.disabled = false; }
  });
  show(0);
  window.__animationPilot = { renderFrame: show, resize: player.resize, canvas, getFrame: () => frame, assetCount: player.assetCount };
  active = { dispose() { clearInterval(timer); delete window.__animationPilot; player.dispose(); } };
}
