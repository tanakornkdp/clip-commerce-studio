const STORE_KEY = 'clip-commerce-studio-research-v1';
const PLATFORM_LABELS = { tiktok: 'TikTok Shop', shopee: 'Shopee', lazada: 'Lazada' };
const PLATFORM_ICONS = { tiktok: 'tiktok', shopee: 'shopee' };
const initialState = { trends: [], offers: [], selected: [], activeTrend: null, route: 'research', filter: 'all', query: '' };
let state;
try { state = { ...initialState, ...JSON.parse(localStorage.getItem(STORE_KEY) || '{}') }; }
catch { state = structuredClone(initialState); }
const app = document.getElementById('app');
const toast = document.getElementById('toast');
let clipUrls = [];
let keyStatus = null;

function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); return true; }
  catch { notify('บันทึกลงเบราว์เซอร์ไม่สำเร็จ พื้นที่อาจเต็ม ข้อมูลล่าสุดจะหายเมื่อปิดหน้า'); return false; }
}
// Re-importing the same item updates it and keeps its id, so selections and clips stay linked.
function mergeBy(list, items, keyOf) {
  let added = 0, updated = 0;
  for (const item of items) {
    const at = list.findIndex(existing => keyOf(existing) === keyOf(item));
    if (at < 0) { list.push(item); added++; }
    else { list[at] = { ...item, id: list[at].id }; updated++; }
  }
  return { added, updated };
}
const offerKey = offer => `${offer.platform}|${offer.url}`;
const trendKey = trend => trend.name.toLowerCase();
function esc(value) { return String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]); }
function formatNumber(value) { return new Intl.NumberFormat('th-TH', { maximumFractionDigits: 2 }).format(Number(value) || 0); }
function money(value) { return `฿${formatNumber(value)}`; }
function dateLabel(value) { return new Date(value).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' }); }
function validHttps(value) { try { return new URL(value).protocol === 'https:'; } catch { return false; } }
function uid() { return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`; }
function notify(message) { toast.textContent = message; toast.classList.add('show'); clearTimeout(notify.timer); notify.timer = setTimeout(() => toast.classList.remove('show'), 3000); }
function header(title, subtitle, action = '') { return `<div class="page-head"><div><h1>${title}</h1><p>${subtitle}</p></div>${action ? `<div class="head-actions">${action}</div>` : ''}</div>`; }
function platformName(id) { return PLATFORM_LABELS[id] || id; }
function platformBadge(id) { return `<span class="platform">${PLATFORM_ICONS[id] ? `<img src="assets/brands/${PLATFORM_ICONS[id]}.svg" alt="">` : ''}${esc(platformName(id))}</span>`; }
function trendLink(keyword) { return `https://trends.google.com/trends/explore?date=today%2012-m&geo=TH&q=${encodeURIComponent(keyword)}`; }
function selectedTrend() { return state.trends.find(item => item.id === state.activeTrend) || state.trends[0] || null; }
function setRoute(route) { state.route = ['research', 'compare', 'saved', 'clips', 'animation', 'sources', 'settings'].includes(route) ? route : 'research'; save(); render(); if (state.route === 'settings') loadKeyStatus(); document.getElementById('sidebar').classList.remove('open'); document.getElementById('scrim').classList.remove('open'); }

function renderAnimation() { return `<section class="animation-studio"><div class="animation-copy"><span class="eyebrow">2.5D Skeletal Animation Pilot</span><h1>ยุ้งทำได้ EP.01</h1><p>การก่อไฟสไตล์คนป่า · 15 วินาที · 30 FPS</p><p>ตัวละครประกอบจากชิ้นภาพ 10 ชนิดและแขนแบบ Mesh ต่อเนื่อง ขยับศีรษะ ไหล่ ศอก ข้อมือ สะโพก และเข่าผ่าน Joint Rig พร้อม IK ให้มือจับไม้และหัวพ่นไฟ เปลี่ยนอุปกรณ์ตามฉาก พร้อมกล้อง Parallax ควัน แสงไฟ และเงา</p><p class="animation-note">ชิ้นตัวละครเป็น Asset รุ่นทดลองจากภาพอ้างอิงยุ้ง ฉากและอุปกรณ์ยังเป็นภาพทดสอบ ต้องปรับรอยต่อและสัดส่วนก่อนผลิตตอนจริง</p><p><a href="/library" style="color:inherit;font-weight:700">คลังแอนิเมชัน 3D ↗</a></p><div class="animation-controls"><button id="animation-play" class="primary-button" type="button">เล่น Preview</button><button id="animation-export" type="button">ส่งออก MP4</button></div><input id="animation-frame" type="range" min="0" max="449" value="0" aria-label="เลื่อนเฟรม"><div id="animation-time">0.0 / 15.0 วินาที</div><p id="animation-render-status" role="status"></p></div><div class="animation-view"><canvas id="animation-canvas" width="360" height="640" aria-label="ภาพตัวอย่างแอนิเมชัน"></canvas><div id="animation-caption"></div></div></section>`; }

function csvRows(text) {
  const rows = []; let row = []; let cell = ''; let quoted = false;
  const source = String(text).replace(/^\uFEFF/, '');
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (c === '"') { if (quoted && source[i + 1] === '"') { cell += '"'; i++; } else quoted = !quoted; }
    else if (c === ',' && !quoted) { row.push(cell.trim()); cell = ''; }
    else if ((c === '\n' || c === '\r') && !quoted) {
      if (c === '\r' && source[i + 1] === '\n') i++;
      row.push(cell.trim()); if (row.some(Boolean)) rows.push(row);
      row = []; cell = '';
    } else cell += c;
  }
  row.push(cell.trim()); if (row.some(Boolean)) rows.push(row);
  return rows;
}

function readTrends(text) {
  const rows = csvRows(text);
  const headerIndex = rows.findIndex((row, i) => row.length > 1 && i < rows.length - 1 &&
    /^(week|month|day|date|time|สัปดาห์|เดือน|วัน|วันที่)$/i.test(row[0]) && rows[i + 1].slice(1).some(value => /^<?\d+(?:\.\d+)?$/.test(value)));
  if (headerIndex < 0) throw new Error('ไม่พบตารางวันที่และค่าความสนใจในไฟล์ Google Trends');
  const header = rows[headerIndex]; const output = [];
  for (let column = 1; column < header.length; column++) {
    const points = rows.slice(headerIndex + 1).map(row => {
      const raw = row[column] || '';
      if (!row[0] || !/^<?\d+(?:\.\d+)?$/.test(raw)) return null;
      return { period: row[0], value: Math.min(100, Math.max(0, Number(raw.replace('<', '')))) };
    }).filter(Boolean);
    if (points.length < 2) continue;
    const term = header[column].replace(/:\s*\([^)]*\)$/, '').trim();
    output.push({ id: uid(), name: term || `หัวข้อ ${column}`, points, source: 'Google Trends CSV', importedAt: new Date().toISOString() });
  }
  if (!output.length) throw new Error('ไฟล์ต้องมีข้อมูลอย่างน้อย 2 ช่วงเวลา');
  return output;
}

function normalizePlatform(raw) {
  const text = String(raw || '').toLowerCase();
  if (text.includes('tiktok') || text.includes('ติ๊กต็อก')) return 'tiktok';
  if (text.includes('shopee') || text.includes('ช้อปปี้')) return 'shopee';
  if (text.includes('lazada') || text.includes('ลาซาด้า')) return 'lazada';
  return '';
}
function headerValue(row, names) { for (const name of names) if (row[name] !== undefined) return row[name]; return ''; }
function readOffers(text) {
  const rows = csvRows(text);
  if (rows.length < 2) throw new Error('ไฟล์สินค้าต้องมีหัวตารางและอย่างน้อย 1 รายการ');
  const headers = rows[0].map(header => header.toLowerCase().replace(/\s+/g, '_'));
  const offers = []; const skipped = [];
  for (const [index, cells] of rows.slice(1).entries()) {
    const row = Object.fromEntries(headers.map((name, position) => [name, cells[position] || '']));
    const platform = normalizePlatform(headerValue(row, ['platform', 'แพลตฟอร์ม', 'ช่องทาง']));
    const title = headerValue(row, ['title', 'product_name', 'name', 'ชื่อสินค้า']).trim();
    const price = Number(String(headerValue(row, ['price', 'ราคา'])).replace(/[฿,\s]/g, ''));
    const rawRate = String(headerValue(row, ['commission_rate', 'commission', 'rate', 'ค่าคอม', 'เปอร์เซ็นต์ค่าคอม'])).replace(/[%\s]/g, '');
    const rate = rawRate === '' ? NaN : Number(rawRate);
    const url = headerValue(row, ['affiliate_url', 'product_url', 'url', 'link', 'ลิงก์']).trim();
    if (!platform || !title || !Number.isFinite(price) || price <= 0 || !Number.isFinite(rate) || rate < 0 || rate > 100 || !validHttps(url)) { skipped.push(index + 2); continue; }
    offers.push({ id: uid(), platform, title, price, rate, url,
      category: headerValue(row, ['category', 'หมวดหมู่']).trim(),
      shop: headerValue(row, ['shop', 'seller', 'ร้านค้า']).trim(),
      rating: headerValue(row, ['rating', 'คะแนน']).trim(),
      sold: headerValue(row, ['sold', 'ยอดขาย']).trim(),
      stock: headerValue(row, ['stock', 'สต็อก']).trim(),
      description: headerValue(row, ['description', 'details', 'รายละเอียด']).trim(),
      updatedAt: headerValue(row, ['updated_at', 'อัปเดตเมื่อ']).trim(),
      source: headerValue(row, ['source', 'แหล่งข้อมูล']).trim() || 'ไฟล์นำเข้า',
      importedAt: new Date().toISOString(), verified: false });
  }
  if (!offers.length) throw new Error(`ไม่พบรายการที่ครบ: platform, title, price, commission_rate และลิงก์ https (แถวที่ข้าม: ${skipped.join(', ')})`);
  return { offers, skipped };
}

function chartSvg(trend) {
  const points = trend.points; const width = 760, height = 260, left = 34, right = 15, top = 15, bottom = 35;
  const x = index => left + index * (width - left - right) / Math.max(1, points.length - 1);
  const y = value => top + (100 - value) * (height - top - bottom) / 100;
  const line = points.map((point, index) => `${index ? 'L' : 'M'}${x(index).toFixed(1)},${y(point.value).toFixed(1)}`).join(' ');
  const area = `${line} L${x(points.length - 1).toFixed(1)},${height - bottom} L${left},${height - bottom} Z`;
  const ticks = [0, 25, 50, 75, 100].map(tick => `<line class="axis" x1="${left}" x2="${width - right}" y1="${y(tick)}" y2="${y(tick)}"></line><text x="0" y="${y(tick) + 4}">${tick}</text>`).join('');
  const labels = [0, Math.floor((points.length - 1) / 2), points.length - 1].filter((n, i, list) => list.indexOf(n) === i).map(index => `<text x="${x(index)}" y="${height - 7}" text-anchor="${index === 0 ? 'start' : index === points.length - 1 ? 'end' : 'middle'}">${esc(points[index].period)}</text>`).join('');
  const last = points.at(-1);
  return `<svg class="chart" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" role="img" aria-label="กราฟความสนใจของ ${esc(trend.name)} จาก ${esc(points[0].period)} ถึง ${esc(last.period)}"><title>ความสนใจในการค้นหา ${esc(trend.name)}</title>${ticks}<path class="area" d="${area}"></path><path class="line" d="${line}"></path><circle class="point" cx="${x(points.length - 1)}" cy="${y(last.value)}" r="4"></circle>${labels}</svg>`;
}

function renderResearch() {
  const trend = selectedTrend();
  const latest = trend?.points.at(-1)?.value ?? null;
  const previous = trend?.points.at(-2)?.value ?? null;
  return `${header('สำรวจความต้องการ','ดูการเปลี่ยนแปลงของความสนใจ ก่อนเลือกสินค้าที่จะทำคลิป',`<a class="button" href="https://trends.google.com/trends/explore?geo=TH" target="_blank" rel="noopener noreferrer">เปิด Google Trends ↗</a>`)}
    <div class="metrics"><div class="metric"><small>หัวข้อที่นำเข้า</small><strong>${state.trends.length}</strong></div><div class="metric"><small>ค่าล่าสุดของหัวข้อที่เลือก</small><strong>${latest ?? '—'}${latest === null ? '' : ' / 100'}</strong></div><div class="metric"><small>เปลี่ยนจากช่วงก่อน</small><strong>${latest === null ? '—' : `${latest - previous > 0 ? '+' : ''}${latest - previous}`}</strong></div></div>
    <div class="grid-2"><div class="stack"><section class="panel"><div class="panel-head"><h2>แนวโน้มการค้นหาในไทย</h2><small>ข้อมูลจากไฟล์ Google Trends ที่นำเข้า</small></div><div class="panel-body">${trend ? `<div class="topic-tabs">${state.trends.map(item => `<button class="topic-tab ${item.id === trend.id ? 'active' : ''}" data-trend="${esc(item.id)}">${esc(item.name)}</button>`).join('')}</div><div class="chart-wrap">${chartSvg(trend)}</div><div class="chart-hint"><span>0–100 คือดัชนีความสนใจสัมพัทธ์ ไม่ใช่จำนวนค้นหาหรือยอดขาย</span><span>${trend.points.length} ช่วงเวลา · นำเข้า ${dateLabel(trend.importedAt)}</span></div>` : `<div class="empty"><strong>ยังไม่มีข้อมูลแนวโน้ม</strong>เลือกคำค้นสินค้าใน Google Trends ประเทศไทย แล้วดาวน์โหลด CSV เพื่อนำเข้ากราฟจริง</div>`}</div></section>
    ${trend ? `<section class="panel"><div class="panel-head"><h2>ตีความก่อนตัดสินใจ</h2></div><div class="panel-body"><div class="subpanel"><strong>${esc(trend.name)} · ${latest} / 100</strong><p>ค่าล่าสุด ${latest > previous ? 'สูงกว่า' : latest < previous ? 'ต่ำกว่า' : 'เท่ากับ'}ช่วงก่อน ${Math.abs(latest - previous)} จุด ตรวจหลายช่วงเวลาและเทียบราคากับค่าคอมก่อนเลือกสินค้า</p></div><div class="source-links"><a href="${trendLink(trend.name)}" target="_blank" rel="noopener noreferrer">ดูคำค้นนี้ใน Google Trends ↗</a><button class="button small" data-action="compare-trend">ดูสินค้าที่นำเข้า</button><button class="button text small" data-action="delete-trend" data-id="${esc(trend.id)}">ลบหัวข้อนี้</button></div></div></section>` : ''}</div>
    <div class="stack"><section class="panel"><div class="panel-head"><h2>นำเข้าข้อมูล Google Trends</h2></div><div class="panel-body"><div class="field"><label for="trend-file">ไฟล์ CSV ที่ดาวน์โหลดจาก Google Trends</label><input id="trend-file" class="input" type="file" accept=".csv,text/csv"></div><button class="button primary" data-action="import-trend">นำเข้ากราฟ</button><p class="field" style="margin-top:12px"><small>รองรับกราฟรายวัน รายสัปดาห์ หรือรายเดือน พร้อมหลายคำค้นในไฟล์เดียว</small></p></div></section><div class="notice"><strong>ข้อมูลที่ต้องใช้ตัดสินใจ:</strong> ความสนใจในการค้นหาเป็นเพียงสัญญาณหนึ่ง ต้องดูสินค้าจริง ราคา ค่าคอม และเงื่อนไขบัญชีประกอบ</div></div></div>`;
}

function offerMatchesTrend(offer, trend) { if (!trend) return true; const words = trend.name.toLowerCase().split(/\s+/).filter(word => word.length > 1); return words.some(word => `${offer.title} ${offer.category}`.toLowerCase().includes(word)); }
function filteredOffers() {
  const query = state.query.trim().toLowerCase();
  return state.offers.filter(offer => (state.filter === 'all' || offer.platform === state.filter) && (!query || `${offer.title} ${offer.category} ${offer.shop}`.toLowerCase().includes(query)));
}
function offerCard(offer, compact = false) {
  const checked = state.selected.includes(offer.id); const commission = offer.price * offer.rate / 100;
  return `<article class="product-card"><div><h3>${esc(offer.title)}</h3><p>${platformBadge(offer.platform)} · ${esc(offer.shop || 'ไม่ระบุร้าน')} · ${esc(offer.category || 'ไม่ระบุหมวดหมู่')}</p>${offer.description ? `<p class="product-description">${esc(offer.description)}</p>` : ''}<div class="details"><span>ราคา <b>${money(offer.price)}</b></span><span>ค่าคอม <b>${formatNumber(offer.rate)}%</b></span>${offer.rating ? `<span>คะแนน <b>${esc(offer.rating)}</b></span>` : ''}${offer.sold ? `<span>ยอดขาย <b>${esc(offer.sold)}</b></span>` : ''}${offer.stock ? `<span>สต็อก <b>${esc(offer.stock)}</b></span>` : ''}</div><p>แหล่งข้อมูล: ${esc(offer.source)} · ${offer.updatedAt ? `ข้อมูล ณ ${esc(offer.updatedAt)} · ` : ''}นำเข้า ${dateLabel(offer.importedAt)} · ${offer.verified ? 'คุณยืนยันค่าคอมแล้ว' : 'รอคุณตรวจค่าคอมในบัญชี'}</p></div><div class="right"><strong>${money(commission)}</strong><small>ค่าคอมประมาณต่อ 1 คำสั่งซื้อที่เข้าเงื่อนไข</small><div class="actions"><a class="button small" href="${esc(offer.url)}" target="_blank" rel="noopener noreferrer">ดูสินค้า ↗</a><button class="button small ${checked ? '' : 'primary'}" data-action="${checked ? 'unselect' : 'select'}" data-id="${esc(offer.id)}">${checked ? 'นำออก' : 'เลือกสินค้า'}</button><button class="button text small" data-action="delete-offer" data-id="${esc(offer.id)}">ลบสินค้า</button></div>${compact ? `<div class="actions"><button class="button text small" data-action="upload-for" data-id="${esc(offer.id)}">อัปโหลดคลิปภายหลัง →</button></div>` : ''}</div></article>`;
}
function renderCompare() {
  const offers = filteredOffers(); const trend = selectedTrend(); const matching = trend ? offers.filter(offer => offerMatchesTrend(offer, trend)).length : 0;
  return `${header('เทียบสินค้าที่มีค่าคอม','ดูรายละเอียดและผลตอบแทนประมาณการจากข้อมูลของบัญชีคุณ',`<button class="button primary" data-action="go-sources">นำเข้าสินค้า</button>`)}
    <div class="metrics"><div class="metric"><small>สินค้าที่นำเข้า</small><strong>${state.offers.length}</strong></div><div class="metric"><small>ตรงกับหัวข้อ ${trend ? esc(trend.name) : 'ที่เลือก'}</small><strong>${trend ? matching : '—'}</strong></div><div class="metric"><small>เลือกไว้ทำคลิป</small><strong>${state.selected.length}</strong></div></div>
    <div class="toolbar"><input id="offer-search" class="input" type="search" placeholder="ค้นหาสินค้า หมวดหมู่ หรือร้านค้า" value="${esc(state.query)}" aria-label="ค้นหาสินค้า"><select id="platform-filter" class="select" aria-label="กรองแพลตฟอร์ม"><option value="all" ${state.filter === 'all' ? 'selected' : ''}>ทุกแพลตฟอร์ม</option>${Object.entries(PLATFORM_LABELS).map(([id, label]) => `<option value="${id}" ${state.filter === id ? 'selected' : ''}>${label}</option>`).join('')}</select></div>
    <div class="notice"><strong>ค่าคอมที่เห็นเป็นประมาณการ:</strong> ราคา × เปอร์เซ็นต์ที่นำเข้า ยอดจ่ายจริงขึ้นกับส่วนลด คำสั่งซื้อที่เข้าเงื่อนไข การคืนสินค้า และกติกา Affiliate ของแต่ละช่องทาง</div>
    <div id="compare-results">${compareResults(offers)}</div>`;
}
function compareResults(offers) {
  return `<div style="height:14px"></div>${offers.length ? `<section class="panel compare-table"><div class="panel-head"><h2>เปรียบเทียบตัวเลขข้างกัน</h2><small>${offers.length} รายการที่ตรงกับตัวกรอง</small></div><div class="panel-body"><table class="data-table"><thead><tr><th>สินค้า</th><th>แพลตฟอร์ม</th><th>ราคา</th><th>ค่าคอม</th><th>ประมาณต่อออเดอร์</th></tr></thead><tbody>${offers.map(offer => `<tr><td><span class="product-title">${esc(offer.title)}</span><span class="product-meta">${esc(offer.shop || offer.category || '')}</span></td><td>${platformBadge(offer.platform)}</td><td>${money(offer.price)}</td><td>${formatNumber(offer.rate)}%</td><td><strong>${money(offer.price * offer.rate / 100)}</strong></td></tr>`).join('')}</tbody></table></div></section><div style="height:14px"></div>${offers.map(offer => offerCard(offer)).join('')}` : `<div class="panel empty"><strong>${state.offers.length ? 'ไม่พบสินค้าที่ตรงกับตัวกรอง' : 'ยังไม่มีสินค้ามาเทียบ'}</strong>${state.offers.length ? 'ลองเปลี่ยนคำค้นหรือแพลตฟอร์ม' : 'นำเข้ารายการสินค้าจากบัญชี Affiliate ที่คุณมี แล้วระบบจะแสดงราคาและค่าคอมคู่กัน'}<br><button class="button primary" data-action="go-sources">ไปที่แหล่งข้อมูล</button></div>`}`;
}

function renderSaved() {
  const offers = state.selected.map(id => state.offers.find(item => item.id === id)).filter(Boolean);
  return `${header('สินค้าที่เลือก','เก็บสินค้าที่คุณจะนำไปทำคลิปเอง แล้วกลับมาอัปโหลดภายหลัง',`<button class="button" data-action="go-compare">เลือกเพิ่ม</button>`)}
    ${offers.length ? offers.map(offer => offerCard(offer, true)).join('') : `<div class="panel empty"><strong>ยังไม่ได้เลือกสินค้า</strong>ไปที่หน้าเทียบสินค้าเพื่อดูรายละเอียดและค่าคอม ก่อนเลือกเก็บไว้ทำคลิป<br><button class="button primary" data-action="go-compare">เทียบสินค้า</button></div>`}`;
}

function renderClips() {
  const choices = state.selected.map(id => state.offers.find(item => item.id === id)).filter(Boolean);
  return `${header('คลิปของฉัน','อัปโหลดคลิปที่คุณสร้างจากที่อื่น แล้วจับคู่กับสินค้าที่เลือก')}
    <div class="grid-2"><section class="panel"><div class="panel-head"><h2>อัปโหลดคลิป</h2><small>บันทึกในเบราว์เซอร์เครื่องนี้</small></div><div class="panel-body"><div class="field"><label for="clip-offer">จับคู่กับสินค้า</label><select id="clip-offer" class="select"><option value="">เลือกสินค้า</option>${choices.map(offer => `<option value="${esc(offer.id)}">${esc(offer.title)} · ${esc(platformName(offer.platform))}</option>`).join('')}</select></div><div class="field"><label for="clip-file">ไฟล์วิดีโอ</label><div class="upload-box"><input id="clip-file" type="file" accept="video/mp4,video/webm,video/quicktime"></div><small>แนะนำ MP4 แนวตั้ง 9:16 ตรวจขนาดและคุณภาพตามช่องทางก่อนโพสต์</small></div><button class="button primary" data-action="upload-clip" ${choices.length ? '' : 'disabled'}>บันทึกคลิป</button>${choices.length ? '' : '<p class="warning">เลือกสินค้าก่อนจึงจะอัปโหลดคลิปได้</p>'}</div></section>
    <div class="notice"><strong>ขั้นตอนปัจจุบัน:</strong> คุณทำคลิปในเครื่องมือที่ถนัด แล้วอัปโหลดไฟล์มาเก็บคู่กับสินค้า ระบบยังไม่ส่งคลิปไปยังแพลตฟอร์มและยังไม่ปักตะกร้าอัตโนมัติ</div></div>
    <section class="panel" style="margin-top:16px"><div class="panel-head"><h2>คลิปที่บันทึก</h2><small id="clip-count">กำลังโหลด…</small></div><div class="panel-body" id="clip-list"><div class="empty">กำลังอ่านคลิปในเบราว์เซอร์</div></div></section>`;
}

function renderSources() {
  return `${header('แหล่งข้อมูล','นำเข้าตัวเลขจริงจากบริการที่คุณมีสิทธิ์ เพื่อให้เปรียบเทียบได้ในที่เดียว')}
    <div class="grid-2"><div class="stack"><section class="panel"><div class="panel-head"><h2>Google Trends</h2><span class="tag amber">API alpha ต้องขอสิทธิ์</span></div><div class="panel-body"><p>เลือกประเทศไทยและช่วงเวลาใน Google Trends ดาวน์โหลด CSV จากกราฟ แล้วนำเข้าที่หน้า “สำรวจความต้องการ” ระบบจะแสดงค่าจริงแบบ 0–100 พร้อมช่วงเวลาและแหล่งที่มา</p><div class="source-links"><a href="https://trends.google.com/trends/explore?geo=TH" target="_blank" rel="noopener noreferrer">เปิด Google Trends ↗</a><a href="https://developers.google.com/search/apis/trends" target="_blank" rel="noopener noreferrer">ข้อมูล API alpha ↗</a></div></div></section>
      <section class="panel"><div class="panel-head"><h2>รายการสินค้าค่าคอม</h2><small>รองรับ TikTok Shop, Shopee, Lazada</small></div><div class="panel-body"><p>นำข้อมูลจากบัญชี Affiliate ของคุณมารวมเป็น CSV ตามหัวคอลัมน์ด้านล่าง โดยใช้ลิงก์ Affiliate ของบัญชีคุณเอง ระบบไม่สร้างลิงก์หรือเปอร์เซ็นต์ค่าคอมขึ้นมาเอง</p><div class="subpanel"><strong>คอลัมน์ที่ต้องมี</strong><p>platform, title, price, commission_rate, affiliate_url</p><strong style="margin-top:8px">คอลัมน์เพิ่มเติม</strong><p>category, shop, rating, sold, stock, source</p></div><div class="field" style="margin-top:13px"><label for="offer-file">นำเข้าไฟล์ CSV สินค้า</label><input id="offer-file" class="input" type="file" accept=".csv,text/csv"></div><button class="button primary" data-action="import-offers">นำเข้าสินค้า</button></div></section></div>
      <div class="stack"><div class="notice success"><strong>ช่องทางของคุณ</strong><br>TikTok Shop และ Shopee สมัคร Affiliate แล้วตามข้อมูลที่คุณแจ้ง · ยังต้องตรวจสิทธิ์ API ของแต่ละบัญชี<br>Lazada ยังไม่ระบุว่ามีบัญชี Affiliate</div><section class="panel"><div class="panel-head"><h2>สถานะการเชื่อมอัตโนมัติ</h2></div><div class="panel-body"><ul class="callout-list"><li><b>Google Trends:</b> ใช้ CSV จริงได้ตอนนี้; API ยังต้องได้รับสิทธิ์ alpha</li><li><b>TikTok Shop:</b> ต้องอนุญาตแอปและสิทธิ์ข้อมูล Creator/Affiliate</li><li><b>Shopee:</b> ต้องขอ Affiliate Open API และใช้สิทธิ์ของบัญชี</li><li><b>Lazada:</b> ต้องมีบัญชี Affiliate และตรวจการเข้าถึง API</li></ul></div></section><section class="panel"><div class="panel-head"><h2>ตัวอย่างรูปแบบ CSV</h2></div><div class="panel-body"><button class="button" data-action="download-template">ดาวน์โหลดแม่แบบสินค้า CSV</button><p style="font-size:11px;color:var(--muted)">แม่แบบมีเฉพาะหัวตาราง ไม่มีข้อมูลหรือค่าคอมสมมติ</p></div></section></div></div>`;
}

function renderSettings() {
  const cards = [ ['openai', 'OpenAI'], ['gemini', 'Gemini'] ].map(([id, name]) => {
    const status = keyStatus?.providers?.[id];
    const label = status ? (status.configured ? 'ตั้งค่าแล้ว' : 'ยังไม่ตั้งค่า') : 'กำลังตรวจสอบ';
    const checked = status?.lastCheck ? (status.lastCheck.ok ? ' · ตรวจการเชื่อมต่อผ่าน' : ' · ตรวจการเชื่อมต่อไม่ผ่าน') : '';
    return `<section class="panel key-card"><div class="panel-head"><h2>${name}</h2><span class="tag ${status?.configured ? '' : 'amber'}" id="key-status-${id}">${name}: ${label}${checked}</span></div><div class="panel-body"><div class="field"><label for="key-${id}">${name} API key</label><input id="key-${id}" class="input" type="password" autocomplete="off" spellcheck="false" placeholder="วาง API key ของคุณ" aria-describedby="key-help-${id}"><small id="key-help-${id}">คีย์จะถูกส่งไปยังเซิร์ฟเวอร์ในเครื่องเท่านั้นเมื่อกดบันทึก</small></div><div class="key-actions"><button class="button primary" data-action="save-key" data-provider="${id}">บันทึก ${name} key</button><button class="button" data-action="test-key" data-provider="${id}" ${status?.configured ? '' : 'disabled'}>ตรวจการเชื่อมต่อ ${name}</button><button class="button" data-action="remove-key" data-provider="${id}" ${status?.configured ? '' : 'disabled'}>ลบ ${name} key</button></div></div></section>`;
  }).join('');
  return `${header('ตั้งค่า API ของ AI','ใช้คีย์ของคุณเองสำหรับบริการ AI ที่จะเชื่อมเข้าระบบ')}
    <div class="notice"><strong>คีย์อยู่เฉพาะระหว่างเปิดแอป:</strong> ระบบเก็บไว้ในหน่วยความจำของเซิร์ฟเวอร์ในเครื่อง ไม่บันทึกลงเบราว์เซอร์หรือไฟล์ เมื่อปิดเซิร์ฟเวอร์ต้องกรอกใหม่ การเพิ่มคีย์ยังไม่เปิดฟังก์ชันสร้างวิดีโอ AI</div>
    <div class="key-grid">${cards}</div><p class="key-note">ปุ่มตรวจการเชื่อมต่อจะส่งคีย์ไปยังบริการ OpenAI หรือ Gemini โดยตรงผ่านเซิร์ฟเวอร์ในเครื่อง เพื่อขอรายการโมเดล ไม่มีคำสั่งสร้างเนื้อหาในขั้นนี้</p>`;
}

async function loadKeyStatus() {
  try {
    const response = await fetch('/api/keys/status', { cache: 'no-store' });
    if (response.status === 403) return notify('จัดการ API key ได้เฉพาะจากเครื่องที่รันเซิร์ฟเวอร์ (http://127.0.0.1)');
    if (!response.ok) throw new Error();
    keyStatus = await response.json();
    if (state.route === 'settings') render();
  } catch { if (state.route === 'settings') notify('อ่านสถานะ API key ไม่สำเร็จ'); }
}

async function changeKey(action, provider) {
  if (!['openai', 'gemini'].includes(provider)) return;
  const names = { openai: 'OpenAI', gemini: 'Gemini' };
  const input = document.getElementById(`key-${provider}`);
  let path = `/api/keys/${provider}`;
  let options = {};
  if (action === 'save-key') {
    const key = input?.value || '';
    if (key.length < 8 || key.length > 512 || key.trim() !== key) return notify('กรุณากรอก API key ที่ถูกต้อง');
    options = { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key }) };
  } else if (action === 'test-key') { path += '/test'; options = { method: 'POST' }; }
  else if (action === 'remove-key') options = { method: 'DELETE' };
  else return;
  try {
    const response = await fetch(path, options);
    if (!response.ok) throw new Error(action === 'test-key' ? 'ตรวจการเชื่อมต่อไม่ผ่าน กรุณาตรวจคีย์และอินเทอร์เน็ต' : 'ดำเนินการกับคีย์ไม่สำเร็จ');
    if (input) input.value = '';
    await loadKeyStatus();
    notify(action === 'save-key' ? `บันทึก ${names[provider]} key สำหรับรอบนี้แล้ว` : action === 'remove-key' ? `ลบ ${names[provider]} key แล้ว` : `เชื่อมต่อ ${names[provider]} สำเร็จ`);
  } catch (error) { if (input) input.value = ''; notify(error.message); await loadKeyStatus(); }
}

function render() {
  clipUrls.forEach(url => URL.revokeObjectURL(url)); clipUrls = [];
  const route = state.route;
  document.getElementById('crumb').textContent = { research: 'สำรวจความต้องการ', compare: 'เทียบสินค้าค่าคอม', saved: 'สินค้าที่เลือก', clips: 'คลิปของฉัน', animation: 'สตูดิโอ 2.5D', sources: 'แหล่งข้อมูล', settings: 'ตั้งค่า API ของ AI' }[route];
  document.querySelectorAll('[data-route]').forEach(link => link.classList.toggle('active', link.dataset.route === route));
  document.getElementById('saved-count').textContent = String(state.selected.length);
  app.innerHTML = { research: renderResearch, compare: renderCompare, saved: renderSaved, clips: renderClips, animation: renderAnimation, sources: renderSources, settings: renderSettings }[route]();
  if (route === 'clips') showClips();
  if (route === 'animation') import('/animation/studio.mjs').then(module => module.mount(app)).catch(() => notify('เปิดสตูดิโอ 2.5D ไม่สำเร็จ'));
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('clip-commerce-studio', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('clips', { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function storeClip(clip) {
  const db = await openDatabase();
  try { await new Promise((resolve, reject) => { const tx = db.transaction('clips', 'readwrite'); tx.objectStore('clips').put(clip); tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); }); }
  finally { db.close(); }
}
async function deleteClip(id) {
  const db = await openDatabase();
  try { await new Promise((resolve, reject) => { const tx = db.transaction('clips', 'readwrite'); tx.objectStore('clips').delete(id); tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); }); }
  finally { db.close(); }
}
function inspectVideo(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file); const video = document.createElement('video'); let settled = false;
    const timer = setTimeout(() => finish(new Error('อ่านไฟล์วิดีโอไม่สำเร็จ')), 12000);
    function finish(error, metadata) { if (settled) return; settled = true; clearTimeout(timer); video.onloadedmetadata = null; video.onerror = null; video.removeAttribute('src'); video.load(); URL.revokeObjectURL(url); error ? reject(error) : resolve(metadata); }
    video.preload = 'metadata';
    video.onloadedmetadata = () => finish(null, { duration: video.duration, width: video.videoWidth, height: video.videoHeight });
    video.onerror = () => finish(new Error('ไฟล์นี้เปิดเป็นวิดีโอไม่ได้'));
    video.src = url;
  });
}
async function listClips() {
  const db = await openDatabase();
  try { return await new Promise((resolve, reject) => { const request = db.transaction('clips', 'readonly').objectStore('clips').getAll(); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); }); }
  finally { db.close(); }
}
async function showClips() {
  const list = document.getElementById('clip-list'); if (!list) return;
  try {
    const clips = (await listClips()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (state.route !== 'clips') return;
    document.getElementById('clip-count').textContent = `${clips.length} คลิป`;
    list.innerHTML = clips.length ? clips.map(clip => {
      const url = URL.createObjectURL(clip.blob); clipUrls.push(url);
      const offer = state.offers.find(item => item.id === clip.offerId);
      return `<div class="clip-item"><video controls preload="metadata" src="${url}" aria-label="${esc(clip.fileName)}"></video><span class="clip-details"><strong>${esc(clip.fileName)}</strong><small>${esc(offer?.title || 'ไม่พบสินค้า')} · ${dateLabel(clip.createdAt)} · ${(clip.size / 1048576).toFixed(1)} MB</small></span><a class="button small" download="${esc(clip.fileName)}" href="${url}">ดาวน์โหลด</a><button class="button text small" data-action="delete-clip" data-id="${esc(clip.id)}">ลบ</button></div>`;
    }).join('') : `<div class="empty"><strong>ยังไม่มีคลิปที่อัปโหลด</strong>เลือกสินค้าแล้วอัปโหลดคลิปที่คุณสร้างจากที่อื่น</div>`;
  } catch { list.innerHTML = `<div class="empty warning">เบราว์เซอร์นี้ไม่อนุญาตให้เก็บไฟล์วิดีโอในเครื่อง</div>`; }
}

async function handleAction(action, element) {
  if (['save-key', 'test-key', 'remove-key'].includes(action)) return changeKey(action, element.dataset.provider);
  if (action === 'go-sources') { location.hash = 'sources'; return; }
  if (action === 'go-compare' || action === 'compare-trend') { location.hash = 'compare'; return; }
  if (action === 'select') { if (!state.selected.includes(element.dataset.id)) state.selected.push(element.dataset.id); save(); render(); notify('เลือกสินค้าไว้ทำคลิปแล้ว'); return; }
  if (action === 'unselect') { state.selected = state.selected.filter(id => id !== element.dataset.id); save(); render(); notify('นำสินค้าออกจากรายการแล้ว'); return; }
  if (action === 'upload-for') { location.hash = 'clips'; setTimeout(() => { const select = document.getElementById('clip-offer'); if (select) select.value = element.dataset.id; }, 0); return; }
  if (action === 'delete-offer') {
    if (!confirm('ลบสินค้านี้ออกจากรายการ?')) return;
    state.offers = state.offers.filter(item => item.id !== element.dataset.id); state.selected = state.selected.filter(id => id !== element.dataset.id); save(); render(); return;
  }
  if (action === 'delete-trend') {
    if (!confirm('ลบกราฟหัวข้อนี้?')) return;
    state.trends = state.trends.filter(item => item.id !== element.dataset.id); state.activeTrend = state.trends[0]?.id ?? null; save(); render(); return;
  }
  if (action === 'delete-clip') {
    if (!confirm('ลบคลิปนี้ออกจากเบราว์เซอร์? กู้คืนไม่ได้')) return;
    try { await deleteClip(element.dataset.id); render(); } catch { notify('ลบคลิปไม่สำเร็จ'); } return;
  }
  if (action === 'import-trend') {
    const file = document.getElementById('trend-file')?.files?.[0]; if (!file) return notify('กรุณาเลือกไฟล์ Google Trends CSV');
    try { const items = readTrends(await file.text()); const { added, updated } = mergeBy(state.trends, items, trendKey); state.activeTrend = state.trends.find(item => trendKey(item) === trendKey(items[0])).id; const saved = save(); render(); if (saved) notify(`นำเข้ากราฟใหม่ ${added} หัวข้อ${updated ? ` · อัปเดต ${updated}` : ''}`); }
    catch (error) { notify(error.message); } return;
  }
  if (action === 'import-offers') {
    const file = document.getElementById('offer-file')?.files?.[0]; if (!file) return notify('กรุณาเลือกไฟล์สินค้า CSV');
    try { const { offers, skipped } = readOffers(await file.text()); const { added, updated } = mergeBy(state.offers, offers, offerKey); const saved = save(); render(); if (saved) notify(`นำเข้าสินค้า ${added} รายการ${updated ? ` · อัปเดต ${updated}` : ''}${skipped.length ? ` · ข้าม ${skipped.length} แถว` : ''}`); }
    catch (error) { notify(error.message); } return;
  }
  if (action === 'download-template') {
    const blob = new Blob(['platform,title,price,commission_rate,affiliate_url,category,shop,rating,sold,stock,description,updated_at,source\r\n'], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'affiliate-products-template.csv'; anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); return;
  }
  if (action === 'upload-clip') {
    const offerId = document.getElementById('clip-offer')?.value; const file = document.getElementById('clip-file')?.files?.[0];
    if (!offerId || !file) return notify('เลือกสินค้าและไฟล์วิดีโอก่อน');
    if (!file.type.startsWith('video/')) return notify('ไฟล์นี้ไม่ใช่วิดีโอ');
    if (file.size > 250 * 1048576) return notify('ไฟล์ใหญ่เกิน 250 MB สำหรับพื้นที่เก็บในเบราว์เซอร์');
    try {
      const metadata = await inspectVideo(file);
      if (!metadata.width || !metadata.height) throw new Error('ไม่พบขนาดภาพในวิดีโอ');
      await storeClip({ id: uid(), offerId, fileName: file.name, size: file.size, type: file.type, createdAt: new Date().toISOString(), width: metadata.width, height: metadata.height, duration: metadata.duration, blob: file });
      await showClips(); notify('บันทึกคลิปไว้ในเบราว์เซอร์แล้ว');
    } catch (error) { notify(error.message || 'บันทึกคลิปไม่สำเร็จ อาจมีพื้นที่เบราว์เซอร์ไม่พอ'); } return;
  }
}

document.addEventListener('click', event => {
  const action = event.target.closest('[data-action]'); if (action) { event.preventDefault(); handleAction(action.dataset.action, action); }
  const trend = event.target.closest('[data-trend]'); if (trend) { state.activeTrend = trend.dataset.trend; save(); render(); }
});
document.addEventListener('input', event => { if (event.target.id === 'offer-search') { state.query = event.target.value; save(); const results = document.getElementById('compare-results'); if (results) results.innerHTML = compareResults(filteredOffers()); } });
document.addEventListener('change', event => { if (event.target.id === 'platform-filter') { state.filter = event.target.value; save(); render(); } });
document.getElementById('menu-button').addEventListener('click', () => { document.getElementById('sidebar').classList.toggle('open'); document.getElementById('scrim').classList.toggle('open'); });
document.getElementById('scrim').addEventListener('click', () => { document.getElementById('sidebar').classList.remove('open'); document.getElementById('scrim').classList.remove('open'); });
window.addEventListener('hashchange', () => setRoute(location.hash.slice(1)));
setRoute(location.hash.slice(1) || state.route);



