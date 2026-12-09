/* Image PNG du billet (vol) ou du bon de réservation (hôtel), pour « Télécharger ».
   Tout est dessiné sur un canvas, sans librairie, donc ça marche hors ligne.
   bookingImage() est le dessin de secours ; snapshotTicket() reproduit le billet affiché. */
const FONT = "'DM Sans', system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";
const INK = '#0f1f38';
const SUB = '#6c7890';

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}
function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function text(ctx, str, x, y, { size = 30, weight = 600, color = INK, align = 'left', max } = {}) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  let s = String(str ?? '');
  if (max) while (s.length > 1 && ctx.measureText(s).width > max) s = s.slice(0, -2) + '…';
  ctx.fillText(s, x, y);
}

/**
 * model = { kind, badge:{text,color}, title, sub, ref, legs:[{label,from,fromCity,to,toCity,dep,depDate,arr,arrDate,mid}],
 *           rows:[[label,value]], people:[{name,seat,cls}], code, total, note, barcode:[[x,w]...] }
 */
export async function bookingImage(model, { logo = 'assets/logo-original.png' } = {}) {
  const W = 1080;
  const cardX = 60;
  const cardW = W - 120;
  const legH = 250;
  const rowH = 74;
  const contentH =
    170 + // en-tête compagnie
    (model.legs || []).length * legH +
    (model.rows || []).length * rowH +
    (model.people?.length ? 70 + model.people.length * 66 : 0) +
    110 + // découpe
    250; // code-barres et mentions
  const cardY = 330;
  const H = cardY + contentH + 120;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Fond ciel bleu
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#4b98ff');
  bg.addColorStop(0.55, '#1667f0');
  bg.addColorStop(1, '#0b47bf');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const img = await loadImage(logo);
  if (img) ctx.drawImage(img, W / 2 - 150, 40, 300, 225);
  else text(ctx, 'DZ FLY', W / 2, 190, { size: 90, weight: 800, color: '#fff', align: 'center' });

  // Carte blanche
  ctx.save();
  ctx.shadowColor = 'rgba(0, 25, 80, .28)';
  ctx.shadowBlur = 60;
  ctx.shadowOffsetY = 24;
  rounded(ctx, cardX, cardY, cardW, contentH, 56);
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.restore();

  let y = cardY + 80;
  const L = cardX + 56;
  const R = cardX + cardW - 56;
  // Badge compagnie / hôtel
  ctx.beginPath();
  ctx.arc(L + 34, y - 12, 34, 0, Math.PI * 2);
  ctx.fillStyle = model.badge?.color || '#1667f0';
  ctx.fill();
  text(ctx, model.badge?.text || '', L + 34, y, { size: 24, weight: 800, color: '#fff', align: 'center' });
  text(ctx, model.title, L + 88, y - 14, { size: 34, weight: 700, max: 520 });
  text(ctx, model.sub || '', L + 88, y + 26, { size: 24, weight: 500, color: SUB, max: 520 });
  text(ctx, `#${model.ref}`, R, y, { size: 34, weight: 800, align: 'right' });
  y += 90;

  for (const leg of model.legs || []) {
    ctx.strokeStyle = '#e2e7ee';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(L, y - 30); ctx.lineTo(R, y - 30); ctx.stroke();
    text(ctx, leg.label.toUpperCase(), L, y + 14, { size: 22, weight: 700, color: SUB });
    text(ctx, leg.fromCity, L, y + 60, { size: 24, weight: 500, color: SUB, max: 300 });
    text(ctx, leg.toCity, R, y + 60, { size: 24, weight: 500, color: SUB, align: 'right', max: 300 });
    text(ctx, leg.from, L, y + 120, { size: 64, weight: 800 });
    text(ctx, leg.to, R, y + 120, { size: 64, weight: 800, align: 'right' });
    // arc + avion
    ctx.setLineDash([8, 10]);
    ctx.strokeStyle = '#b9c6d8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 150, y + 110);
    ctx.quadraticCurveTo(W / 2, y + 40, W / 2 + 150, y + 110);
    ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, '✈', W / 2, y + 86, { size: 38, weight: 400, color: '#1667f0', align: 'center' });
    text(ctx, leg.mid, W / 2, y + 140, { size: 22, weight: 700, color: SUB, align: 'center' });
    text(ctx, `${leg.dep} · ${leg.depDate}`, L, y + 176, { size: 28, weight: 700 });
    text(ctx, `${leg.arr} · ${leg.arrDate}`, R, y + 176, { size: 28, weight: 700, align: 'right' });
    y += legH;
  }

  for (const [label, value] of model.rows || []) {
    text(ctx, label, L, y, { size: 24, weight: 500, color: SUB });
    text(ctx, value, R, y, { size: 30, weight: 700, align: 'right', max: 560 });
    y += rowH;
  }

  if (model.people?.length) {
    text(ctx, 'PASSAGER', L, y, { size: 22, weight: 700, color: SUB });
    text(ctx, 'SIÈGE', L + 520, y, { size: 22, weight: 700, color: SUB });
    text(ctx, 'CLASSE', R, y, { size: 22, weight: 700, color: SUB, align: 'right' });
    y += 54;
    for (const p of model.people) {
      text(ctx, p.name, L, y, { size: 30, weight: 700, max: 480 });
      text(ctx, p.seat || '—', L + 520, y, { size: 30, weight: 700 });
      text(ctx, p.cls, R, y, { size: 30, weight: 700, align: 'right' });
      y += 66;
    }
  }

  // Découpe pointillée avec encoches
  y += 20;
  ctx.setLineDash([12, 12]);
  ctx.strokeStyle = '#d7dee8';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(L - 10, y); ctx.lineTo(R + 10, y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#1b60e4';
  ctx.beginPath(); ctx.arc(cardX, y, 26, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cardX + cardW, y, 26, 0, Math.PI * 2); ctx.fill();
  y += 70;

  text(ctx, `Code : ${model.code}${model.total ? `   ·   Total : ${model.total}` : ''}`, W / 2, y, { size: 26, weight: 600, color: SUB, align: 'center' });
  y += 26;
  ctx.fillStyle = INK;
  const bars = model.barcode || [];
  const span = bars.length ? bars[bars.length - 1][0] + bars[bars.length - 1][1] : 1;
  const scale = (R - L) / span;
  for (const [x, w] of bars) ctx.fillRect(L + x * scale, y, Math.max(2, w * scale), 120);
  y += 170;
  text(ctx, model.note || '', W / 2, y, { size: 22, weight: 700, color: '#e5383f', align: 'center' });
  return canvas.toDataURL('image/png');
}

/* ---------------------------------------------------------------------------------------------
   Copie du billet affiché dans l'application : on relit chaque élément à l'écran (position,
   police, couleur) et on le redessine en haute définition, icônes, encoches et code-barres compris.
   --------------------------------------------------------------------------------------------- */
const px = (v) => parseFloat(v) || 0;
const visibleColor = (c) => c && c !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(c);
function rr(ctx, x, y, w, h, r) {
  const k = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.arcTo(x + w, y, x + w, y + h, k);
  ctx.arcTo(x + w, y + h, x, y + h, k);
  ctx.arcTo(x, y + h, x, y, k);
  ctx.arcTo(x, y, x + w, y, k);
  ctx.closePath();
}
function svgImage(svg, scale) {
  const r = svg.getBoundingClientRect();
  const cs = getComputedStyle(svg);
  const clone = svg.cloneNode(true);
  const w = Math.max(1, Math.round(r.width * scale));
  const h = Math.max(1, Math.round(r.height * scale));
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', w);
  clone.setAttribute('height', h);
  clone.removeAttribute('class');
  clone.style.color = cs.color;
  // traits « non-scaling » : on multiplie leur épaisseur pour qu'ils restent pareils en haute définition
  clone.querySelectorAll('[vector-effect]').forEach((n) => {
    const sw = px(n.getAttribute('stroke-width') || 1);
    n.setAttribute('stroke-width', sw * scale);
  });
  let src = new XMLSerializer().serializeToString(clone).replace(/currentColor/g, cs.color);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ img, r });
    img.onerror = () => resolve(null);
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(src)}`;
  });
}
function drawWords(ctx, node) {
  const el = node.parentElement;
  const cs = getComputedStyle(el);
  if (cs.visibility === 'hidden' || +cs.opacity === 0) return;
  let txt = node.textContent;
  ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  ctx.fillStyle = cs.color;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  try { ctx.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing; } catch (e) {}
  const m = ctx.measureText('Hg');
  const asc = m.fontBoundingBoxAscent ?? px(cs.fontSize) * 0.8;
  const desc = m.fontBoundingBoxDescent ?? px(cs.fontSize) * 0.2;
  const range = document.createRange();
  const re = /\S+/g;
  let mm;
  while ((mm = re.exec(txt))) {
    range.setStart(node, mm.index);
    range.setEnd(node, mm.index + mm[0].length);
    const rect = range.getClientRects()[0];
    if (!rect || !rect.width) continue;
    let word = mm[0];
    if (cs.textTransform === 'uppercase') word = word.toUpperCase();
    const y = rect.top + (rect.height - (asc + desc)) / 2 + asc;
    ctx.fillText(word, rect.left, y);
  }
}
async function paintElement(ctx, el, scale, jobs) {
  const cs = getComputedStyle(el);
  if (cs.display === 'none' || cs.visibility === 'hidden') return;
  const r = el.getBoundingClientRect();
  if (el instanceof SVGElement) { jobs.push(svgImage(el, scale)); return; }
  // logo de la compagnie (image chargée avec crossorigin, donc le canvas reste exportable)
  if (el instanceof HTMLImageElement) {
    if (!el.complete || !el.naturalWidth) return;
    await flush(ctx, jobs);
    ctx.save();
    rr(ctx, r.left, r.top, r.width, r.height, Math.min(px(cs.borderTopLeftRadius) || 0, r.width / 2));
    ctx.clip();
    ctx.drawImage(el, r.left, r.top, r.width, r.height);
    ctx.restore();
    return;
  }
  const radius = px(cs.borderTopLeftRadius);
  if (visibleColor(cs.backgroundColor) && el !== ctx.__root) {
    await flush(ctx, jobs);
    rr(ctx, r.left, r.top, r.width, r.height, radius);
    ctx.fillStyle = cs.backgroundColor;
    ctx.fill();
  }
  const sides = ['Top', 'Right', 'Bottom', 'Left'].map((s) => [s, px(cs[`border${s}Width`]), cs[`border${s}Color`], cs[`border${s}Style`]]);
  const all = sides.every(([, w, c, st]) => w === sides[0][1] && c === sides[0][2] && st === sides[0][3]);
  if (all && sides[0][1] > 0 && sides[0][3] !== 'none') {
    await flush(ctx, jobs);
    const w = sides[0][1];
    rr(ctx, r.left + w / 2, r.top + w / 2, r.width - w, r.height - w, Math.max(0, radius - w / 2));
    ctx.lineWidth = w; ctx.strokeStyle = sides[0][2];
    ctx.setLineDash(sides[0][3] === 'dashed' ? [w * 3, w * 3] : []);
    ctx.stroke(); ctx.setLineDash([]);
  } else {
    for (const [s, w, c, st] of sides) {
      if (!w || st === 'none') continue;
      await flush(ctx, jobs);
      ctx.beginPath(); ctx.lineWidth = w; ctx.strokeStyle = c;
      ctx.setLineDash(st === 'dashed' ? [w * 3, w * 3] : []);
      if (s === 'Top') { ctx.moveTo(r.left, r.top + w / 2); ctx.lineTo(r.right, r.top + w / 2); }
      if (s === 'Bottom') { ctx.moveTo(r.left, r.bottom - w / 2); ctx.lineTo(r.right, r.bottom - w / 2); }
      if (s === 'Left') { ctx.moveTo(r.left + w / 2, r.top); ctx.lineTo(r.left + w / 2, r.bottom); }
      if (s === 'Right') { ctx.moveTo(r.right - w / 2, r.top); ctx.lineTo(r.right - w / 2, r.bottom); }
      ctx.stroke(); ctx.setLineDash([]);
    }
  }
  // ligne pointillée des découpes du billet (dessinée par ::before)
  if (el.classList.contains('tk-cut')) {
    const b = getComputedStyle(el, '::before');
    const w = px(b.borderTopWidth) || 1.5;
    ctx.beginPath(); ctx.lineWidth = w; ctx.strokeStyle = b.borderTopColor || '#cfd7e2';
    ctx.setLineDash([w * 3, w * 3]);
    ctx.moveTo(r.left + px(b.left), r.top + r.height / 2); ctx.lineTo(r.right - px(b.right), r.top + r.height / 2);
    ctx.stroke(); ctx.setLineDash([]);
  }
  const clip = cs.overflow === 'hidden' || cs.overflowX === 'hidden';
  if (clip) { await flush(ctx, jobs); ctx.save(); ctx.beginPath(); ctx.rect(r.left, r.top, r.width, r.height); ctx.clip(); }
  for (const n of el.childNodes) {
    if (n.nodeType === 3) { if (n.textContent.trim()) { await flush(ctx, jobs); drawWords(ctx, n); } }
    else if (n.nodeType === 1) await paintElement(ctx, n, scale, jobs);
  }
  if (clip) { await flush(ctx, jobs); ctx.restore(); }
}
async function flush(ctx, jobs) {
  if (!jobs.length) return;
  const done = await Promise.all(jobs.splice(0));
  for (const d of done) if (d) ctx.drawImage(d.img, d.r.left, d.r.top, d.r.width, d.r.height);
}

/**
 * Image du billet tel qu'il est affiché : fond ciel, logo DZ FLY, puis le billet avec ses encoches et son ombre.
 * root : l'élément .tk. notch : rayon des encoches, en px.
 */
export async function snapshotTicket(root, { scale = 3, notch = 12, bg = 'assets/account-sky.webp', logo = 'assets/logo-original.png' } = {}) {
  await document.fonts?.ready;
  const R = root.getBoundingClientRect();
  const pad = 24; const top = 96;
  const W = R.width + pad * 2; const H = R.height + top + pad + 8;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(W * scale); canvas.height = Math.round(H * scale);
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);

  // fond : le même ciel que l'écran du billet
  const sky = await loadImage(bg);
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#6fa6e6'); g.addColorStop(1, '#2f7be8');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (sky) { const k = Math.max(W / sky.width, H / sky.height); ctx.drawImage(sky, (W - sky.width * k) / 2, 0, sky.width * k, sky.height * k); }
  // logo blanc
  const lg = await loadImage(logo);
  if (lg) {
    const lh = 64; const lw = lg.width * (lh / lg.height);
    const off = document.createElement('canvas'); off.width = Math.round(lw * scale); off.height = Math.round(lh * scale);
    const o = off.getContext('2d'); o.drawImage(lg, 0, 0, off.width, off.height); o.globalCompositeOperation = 'source-in'; o.fillStyle = '#fff'; o.fillRect(0, 0, off.width, off.height);
    ctx.save(); ctx.shadowColor = 'rgba(0, 30, 80, .3)'; ctx.shadowBlur = 10;
    ctx.drawImage(off, (W - lw) / 2, 16, lw, lh); ctx.restore();
  }

  // billet dessiné à part (avec ses encoches découpées), puis posé avec son ombre
  const tc = document.createElement('canvas'); tc.width = canvas.width; tc.height = canvas.height;
  const t = tc.getContext('2d');
  t.scale(scale, scale);
  t.translate(pad - R.left, top - R.top);
  const cs = getComputedStyle(root);
  rr(t, R.left, R.top, R.width, R.height, px(cs.borderTopLeftRadius));
  t.fillStyle = '#fff'; t.fill();
  t.save(); rr(t, R.left, R.top, R.width, R.height, px(cs.borderTopLeftRadius)); t.clip();
  t.__root = root;
  const jobs = [];
  await paintElement(t, root, scale, jobs);
  await flush(t, jobs);
  t.restore();
  t.globalCompositeOperation = 'destination-out';
  for (const c of root.querySelectorAll('.tk-cut')) {
    const r = c.getBoundingClientRect(); const y = r.top + r.height / 2;
    for (const x of [R.left, R.right]) { t.beginPath(); t.arc(x, y, notch, 0, Math.PI * 2); t.fill(); }
  }
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.shadowColor = 'rgba(0, 30, 80, .22)'; ctx.shadowBlur = 30 * scale; ctx.shadowOffsetY = 14 * scale;
  ctx.drawImage(tc, 0, 0);
  ctx.restore();
  return canvas.toDataURL('image/png');
}
