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
  let frame = 0; let playing = false; let timer; let poll; let disposed = false;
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
    const button = event.currentTarget; // null after the first await, so keep it
    button.disabled = true;
    status.textContent = 'กำลังเริ่มส่งออก MP4...';
    const fail = message => { status.textContent = message; button.disabled = false; };
    try {
      const response = await fetch('/api/animation/render', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}'});
      const job = await response.json();
      if (!response.ok) throw new Error(job.error || 'เริ่ม Render ไม่สำเร็จ');
      const check = async () => {
        try {
          const r = await fetch(`/api/animation/render/${job.id}`); const j = await r.json();
          if (disposed) return;
          if (!r.ok) return fail(j.error || 'ไม่พบงาน Render');
          if (j.status === 'running') {
            status.textContent = `กำลัง Render ${j.progress || 0}%`;
            poll = setTimeout(check, 1000);
          } else if (j.status === 'done') {
            const a = document.createElement('a'); a.href = `/api/animation/render/${job.id}/download`; a.textContent = 'ดาวน์โหลด MP4'; a.download = 'yung-ep01-pilot.mp4';
            status.replaceChildren(a); button.disabled = false;
          } else fail(`Render ไม่สำเร็จ: ${j.error || 'unknown error'}`);
        } catch { if (!disposed) fail('ติดต่อเซิร์ฟเวอร์ไม่ได้ กรุณาลองใหม่'); }
      };
      if (!disposed) poll = setTimeout(check, 1000);
    } catch (error) { fail(error.message); }
  });
  show(0);
  window.__animationPilot = { renderFrame: show, resize: player.resize, canvas, getFrame: () => frame, assetCount: player.assetCount };
  active = { dispose() { disposed = true; clearTimeout(poll); clearInterval(timer); delete window.__animationPilot; player.dispose(); } };
}
