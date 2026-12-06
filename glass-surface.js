/* GlassSurface de NStore Football (src/GlassSurface.jsx), version sans React.
 * Réfraction SVG (backdrop-filter: url(#filtre)) sur Chrome / Android WebView,
 * verre dépoli avec reflet et liseré ailleurs (Safari / iPhone), comme dans NStore. */
(() => {
  'use strict';
  let seq = 0;
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

  /* Carte de lentille « verre liquide » : pilule de verre au centre plat et au bord bombé.
     Chaque point du bord montre ce qui se trouve un peu plus vers l'intérieur (comme une vraie lentille
     convexe) : rien n'est pris loin du verre, donc pas d'image parasite ni de cercle à l'intérieur.
     Le déplacement est monotone (aucun contour dédoublé). depth = déplacement max (px) au bord,
     bevel = largeur du bord bombé (px), power = forme du bombé. */
  function lensMap(w, h, L) {
    const q = 2;
    const W = Math.max(2, Math.round(w * q));
    const H = Math.max(2, Math.round(h * q));
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(W, H);
    const px = img.data;
    // Rectangle à coins arrondis (rayon L.radius) ; sans rayon = pilule (rayon = demi-hauteur).
    const R = Math.min(w, h) / 2;
    const cr = Math.min(L.radius != null ? L.radius : R, R);
    const depthX = L.depthX != null ? L.depthX : L.depth; // profondeur aux bouts arrondis
    const S = Math.max(L.depth, depthX) * 2.4; // échelle de base (le décalage reste dans [0,1])
    const hw = w / 2;
    const hh = h / 2;
    for (let j = 0; j < H; j++) {
      const y = (j + 0.5) / q;
      for (let i = 0; i < W; i++) {
        const x = (i + 0.5) / q;
        const ox = x - hw;
        const oy = y - hh;
        const qx = Math.abs(ox) - (hw - cr);
        const qy = Math.abs(oy) - (hh - cr);
        let d; let nx; let ny; // distance au bord (positive dedans) et normale sortante
        if (qx > 0 && qy > 0) {
          const r = Math.hypot(qx, qy);
          d = cr - r;
          nx = (Math.sign(ox) * qx) / (r || 1);
          ny = (Math.sign(oy) * qy) / (r || 1);
        } else if (hw - Math.abs(ox) < hh - Math.abs(oy)) {
          d = hw - Math.abs(ox); nx = Math.sign(ox) || 1; ny = 0;
        } else {
          d = hh - Math.abs(oy); nx = 0; ny = Math.sign(oy) || 1;
        }
        let dx = 0;
        let dy = 0;
        if (d > 0 && d < L.bevel) {
          const A = depthX + (L.depth - depthX) * ny * ny;
          const m = A * Math.pow(1 - d / L.bevel, L.power);
          dx = -nx * m; // vers l'intérieur
          dy = -ny * m;
        }
        const k = (j * W + i) * 4;
        px[k] = Math.round(clamp01(0.5 + dx / S) * 255);
        px[k + 1] = Math.round(clamp01(0.5 + dy / S) * 255);
        px[k + 2] = 128;
        px[k + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return { url: canvas.toDataURL('image/png'), scale: S };
  }

  function supportsSVGFilters(filterId) {
    const isWebkit = /Safari/.test(navigator.userAgent) && !/Chrome/.test(navigator.userAgent);
    const isFirefox = /Firefox/.test(navigator.userAgent);
    if (isWebkit || isFirefox) return false;
    const div = document.createElement('div');
    div.style.backdropFilter = `url(#${filterId})`;
    return div.style.backdropFilter !== '';
  }

  function create(el, options = {}) {
    const o = Object.assign({
      borderRadius: 20,
      borderWidth: 0.07,
      brightness: 50,
      opacity: 0.93,
      blur: 11,
      displace: 0,
      backgroundOpacity: 0,
      saturation: 1,
      distortionScale: -180,
      redOffset: 0,
      greenOffset: 10,
      blueOffset: 20,
      xChannel: 'R',
      yChannel: 'G',
      mixBlendMode: 'difference'
    }, options);

    const uid = 'dzg' + (++seq);
    const filterId = `glass-filter-${uid}`;
    const redGradId = `red-grad-${uid}`;
    const blueGradId = `blue-grad-${uid}`;
    const softId = `soft-${uid}`;
    const refractive = supportsSVGFilters(filterId);

    el.classList.add('glass-surface', refractive ? 'glass-surface--svg' : 'glass-surface--fallback');
    el.style.setProperty('--glass-frost', o.backgroundOpacity);
    el.style.setProperty('--glass-saturation', o.saturation);
    el.style.setProperty('--filter-id', `url(#${filterId})`);

    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'glass-surface__filter');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = `
      <defs>
        <filter id="${filterId}" color-interpolation-filters="sRGB" x="0%" y="0%" width="100%" height="100%">
          <feImage x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="map"/>
          <feDisplacementMap in="SourceGraphic" in2="map" data-c="r" result="dispRed"/>
          <feColorMatrix in="dispRed" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="red"/>
          <feDisplacementMap in="SourceGraphic" in2="map" data-c="g" result="dispGreen"/>
          <feColorMatrix in="dispGreen" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="green"/>
          <feDisplacementMap in="SourceGraphic" in2="map" data-c="b" result="dispBlue"/>
          <feColorMatrix in="dispBlue" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="blue"/>
          <feBlend in="red" in2="green" mode="screen" result="rg"/>
          <feBlend in="rg" in2="blue" mode="screen" result="output"/>
          <feGaussianBlur in="output" stdDeviation="0.7"/>
        </filter>
      </defs>`;
    el.prepend(svg);
    const feImage = svg.querySelector('feImage');
    const offsets = { r: o.redOffset, g: o.greenOffset, b: o.blueOffset };
    const maps = [...svg.querySelectorAll('feDisplacementMap')];
    const setScale = (scale) => maps.forEach((m) => m.setAttribute('scale', String(scale + offsets[m.dataset.c])));
    maps.forEach((m) => {
      m.setAttribute('xChannelSelector', o.xChannel);
      m.setAttribute('yChannelSelector', o.yChannel);
    });
    setScale(o.distortionScale);
    svg.querySelector('feGaussianBlur').setAttribute('stdDeviation', String(o.displace));

    if (!refractive) {
      const sheen = document.createElement('span');
      sheen.className = 'glass-surface__sheen';
      const rim = document.createElement('span');
      rim.className = 'glass-surface__rim';
      el.append(sheen, rim);
    }

    function displacementMap() {
      const w = el.offsetWidth || 400;
      const h = el.offsetHeight || 200;
      const r = Math.min(o.borderRadius, h / 2, w / 2);
      const edge = Math.min(w, h) * (o.borderWidth * 0.5);
      const content = `
        <svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="${redGradId}" x1="100%" y1="0%" x2="0%" y2="0%">
              <stop offset="0%" stop-color="#0000"/><stop offset="100%" stop-color="red"/>
            </linearGradient>
            <linearGradient id="${blueGradId}" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#0000"/><stop offset="100%" stop-color="blue"/>
            </linearGradient>
            <filter id="${softId}" filterUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}" color-interpolation-filters="sRGB">
              <feGaussianBlur stdDeviation="${o.blur}"/>
            </filter>
          </defs>
          <rect x="0" y="0" width="${w}" height="${h}" fill="black"/>
          <rect x="0" y="0" width="${w}" height="${h}" rx="${r}" fill="url(#${redGradId})"/>
          <rect x="0" y="0" width="${w}" height="${h}" rx="${r}" fill="url(#${blueGradId})" style="mix-blend-mode:${o.mixBlendMode}"/>
          <rect x="${edge}" y="${edge}" width="${w - edge * 2}" height="${h - edge * 2}" rx="${r}" fill="hsl(0 0% ${o.brightness}% / ${o.opacity})" filter="url(#${softId})"/>
        </svg>`;
      return `data:image/svg+xml,${encodeURIComponent(content)}`;
    }

    /* Mode lentille : dispersion = écart entre rouge, vert et bleu (le bleu est plus dévié, comme dans le verre) */
    const applyLens = () => {
      const L = o.lens;
      const res = lensMap(el.offsetWidth || 120, el.offsetHeight || 80, L);
      feImage.setAttribute('href', res.url);
      const k = { r: 1, g: 1 + L.dispersion, b: 1 + 2 * L.dispersion };
      maps.forEach((m) => m.setAttribute('scale', String(res.scale * k[m.dataset.c])));
    };

    let size = '';
    const update = (force) => {
      const s = `${el.offsetWidth}x${el.offsetHeight}`;
      if (s === size && force !== true) return;
      size = s;
      if (o.lens) applyLens();
      else feImage.setAttribute('href', displacementMap());
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    const setLens = (L) => { o.lens = Object.assign({}, o.lens, L); update(true); };
    return { refractive, update, setScale, setLens, destroy: () => ro.disconnect() };
  }

  window.DZGlass = { create };
})();
