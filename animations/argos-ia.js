/* Proyecto Argos — recorrido del sistema de IA (procesamiento después del vuelo).
   Vídeo grabado → YOLOv8s detecta personas → recorte + margen → 224×224 → CNN (chaleco / sin chaleco)
   → AUTORIZADO / NO AUTORIZADO → captura guardada en alertas/. Ciclo de 20 s; esquema ilustrativo
   (las personas son siluetas y no se muestran probabilidades inventadas). */
registerAnimation(function (api) {
  const { ctx, W, H, colors: C, hexA, mix, clamp, ease, lerp } = api;
  const text = (s, x, y, o = {}) => api.text(s, x, y, { ...o, alpha: (o.alpha ?? 1) * ctx.globalAlpha });
  const CYC = 20;
  const OK = '#3FB97A', BAD = '#E5484D', VEST = '#E3EE3A', SKIN = '#D9A27E';
  const STEPS = [
    'Vídeo grabado → ordenador',
    'YOLOv8s detecta personas',
    'Recorte + 20 px → 224×224',
    'CNN: ¿chaleco o sin chaleco?',
    'Resultado y evidencia'
  ];
  const T = [0, 3, 6, 10, 14.5];                       // inicio de cada fase
  const V = { x: 110, y: 410, w: 720, h: 520 };        // panel de vídeo
  const CROP = [0, 1, 2].map(i => ({ x: 920, y: 420 + i * 190, s: 160 }));
  const NET = [5, 4, 4, 2], NX = [1190, 1290, 1390, 1490];
  const P = [{ x: 0.24, vest: true }, { x: 0.52, vest: false }, { x: 0.79, vest: true }];   // personas

  const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
  const nodeY = (l, k) => { const n = NET[l]; return 690 + (k - (n - 1) / 2) * (n > 2 ? 92 : 150); };

  // silueta en (cx, pie) con altura h
  function person(cx, foot, h, vest, walk) {
    const u = h / 10, sw = Math.sin(walk) * u * .9;
    ctx.lineCap = 'round'; ctx.strokeStyle = hexA(C.fg, .85); ctx.lineWidth = u * .9;
    ctx.beginPath(); ctx.moveTo(cx, foot - u * 4); ctx.lineTo(cx - sw, foot); ctx.moveTo(cx, foot - u * 4); ctx.lineTo(cx + sw, foot); ctx.stroke();
    rr(cx - u * 1.6, foot - u * 7.6, u * 3.2, u * 3.9, u * .9); ctx.fillStyle = vest ? VEST : hexA(C.fg, .55); ctx.fill();
    if (vest) { ctx.fillStyle = '#F4F6F8'; ctx.fillRect(cx - u * 1.6, foot - u * 5.6, u * 3.2, u * .55); }
    ctx.beginPath(); ctx.arc(cx, foot - u * 8.7, u * 1.05, 0, Math.PI * 2); ctx.fillStyle = SKIN; ctx.fill();
  }
  const box = i => { const p = P[i], h = 300; return { x: V.x + p.x * V.w - 62, y: V.y + V.h - 60 - h - 26, w: 124, h: h + 40 }; };

  function frame(dt, t) {
    t = Math.max(0, t);
    const c = api.static ? 17 : t % CYC;
    const ph = T.filter(x => c >= x).length - 1;
    ctx.clearRect(0, 0, W, H);
    ctx.globalAlpha = c > CYC - .8 ? (CYC - c) / .8 : Math.min(1, c / .5);

    // --- lista de pasos (arriba a la derecha)
    STEPS.forEach((s, i) => {
      const on = i === ph, done = i < ph, y = 150 + i * 42;
      ctx.beginPath(); ctx.arc(980, y - 8, 13, 0, Math.PI * 2);
      ctx.fillStyle = on ? C.brand : done ? hexA(C.brand, .35) : hexA(C.fg, .12); ctx.fill();
      text(String(i + 1), 980, y - 7, { size: 17, weight: 800, align: 'center', base: 'middle', color: on ? C.bg : C.fg });
      text(s, 1006, y, { size: 26, weight: on ? 700 : 500, color: on ? C.fg : C.muted });
    });

    // --- panel de vídeo
    rr(V.x, V.y, V.w, V.h, 18); ctx.fillStyle = hexA(C.fg, .05); ctx.fill();
    ctx.strokeStyle = hexA(C.fg, .25); ctx.lineWidth = 2; ctx.stroke();
    ctx.save(); rr(V.x, V.y, V.w, V.h, 18); ctx.clip();
    ctx.fillStyle = hexA(C.fg, .06); ctx.fillRect(V.x, V.y + V.h - 60, V.w, 60);
    for (let k = 0; k < 6; k++) { ctx.fillStyle = hexA(C.fg, .05); ctx.fillRect(V.x + 30 + k * 120, V.y + 70 + (k % 3) * 30, 80, V.h - 130 - (k % 3) * 30); }
    const play = clamp(c / T[1]), walk = c < T[1] ? c * 7 : 0;
    P.forEach((p, i) => person(V.x + p.x * V.w - (1 - ease(play)) * 70, V.y + V.h - 60, 300, p.vest, walk + i));
    // barrido de YOLO
    if (c >= T[1] && c < T[1] + 1.6) {
      const sx = V.x + (c - T[1]) / 1.6 * V.w;
      const g = ctx.createLinearGradient(sx - 120, 0, sx, 0); g.addColorStop(0, hexA(C.brand, 0)); g.addColorStop(1, hexA(C.brand, .35));
      ctx.fillStyle = g; ctx.fillRect(sx - 120, V.y, 120, V.h);
    }
    ctx.restore();
    const fn = Math.round(lerp(1, 137, play));
    text('frame ' + fn, V.x + 18, V.y + 34, { size: 22, weight: 700, color: C.muted, font: 'ui-monospace,Menlo,monospace' });
    text('vídeo del DVR (microSD), analizado en el ordenador', V.x, V.y + V.h + 40, { size: 22, color: C.muted });

    // --- cajas de detección
    P.forEach((p, i) => {
      const a = clamp((c - T[1] - .4 - i * .35) / .4);
      if (a <= 0) return;
      const b = box(i), res = c >= T[4] + i * .5;
      const col = res ? (p.vest ? OK : BAD) : C.brand;
      ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.strokeRect(b.x, b.y, b.w, b.h);
      const lab = res ? (p.vest ? 'AUTORIZADO' : 'NO AUTORIZADO') : 'person';
      ctx.font = '700 20px Inter,system-ui,sans-serif'; const lw = ctx.measureText(lab).width + 16;
      ctx.fillStyle = col; ctx.fillRect(b.x, b.y - 30, lw, 30);
      text(lab, b.x + 8, b.y - 9, { size: 20, weight: 700, color: '#ffffff' });
      ctx.restore();
    });

    // --- recortes que viajan a 224×224
    P.forEach((p, i) => {
      const k = ease(clamp((c - T[2] - i * .45) / 1.4));
      if (c < T[2]) return;
      const b = box(i), q = CROP[i];
      const x = lerp(b.x, q.x, k), y = lerp(b.y, q.y, k), w = lerp(b.w, q.s, k), h = lerp(b.h, q.s, k);
      ctx.save(); rr(x, y, w, h, 10); ctx.fillStyle = mix(C.bg, C.fg, .08); ctx.fill(); ctx.clip();
      person(x + w / 2, y + h - h * .05, h * .88, p.vest, 0);
      ctx.restore();
      rr(x, y, w, h, 10); ctx.strokeStyle = k >= 1 ? hexA(C.fg, .4) : C.brand; ctx.lineWidth = 3; ctx.stroke();
      if (k >= 1) text('224×224', q.x + q.s / 2, q.y + q.s + 26, { size: 19, weight: 600, align: 'center', color: C.muted });
    });

    // --- CNN
    if (c >= T[2] + 1) {
      const na = clamp((c - T[2] - 1) / 1);
      ctx.save(); ctx.globalAlpha *= na;
      for (let l = 0; l < NET.length - 1; l++) for (let a = 0; a < NET[l]; a++) for (let b = 0; b < NET[l + 1]; b++) {
        ctx.beginPath(); ctx.moveTo(NX[l], nodeY(l, a)); ctx.lineTo(NX[l + 1], nodeY(l + 1, b));
        ctx.strokeStyle = hexA(C.fg, .1); ctx.lineWidth = 1.5; ctx.stroke();
      }
      // pulso de cada recorte (uno tras otro)
      const cur = Math.floor((c - T[3]) / 1.4), u = ((c - T[3]) % 1.4) / 1.4;
      const active = c >= T[3] && cur < 3 ? cur : -1;
      if (active >= 0) {
        const q = CROP[active];
        ctx.beginPath(); ctx.moveTo(q.x + q.s, q.y + q.s / 2); ctx.lineTo(NX[0] - 24, 690);
        ctx.strokeStyle = hexA(C.brand, .6); ctx.lineWidth = 3; ctx.stroke();
        const lx = lerp(NX[0], NX[3], u);
        const g = ctx.createLinearGradient(lx - 80, 0, lx + 10, 0); g.addColorStop(0, hexA(C.brand, 0)); g.addColorStop(1, hexA(C.brand, .5));
        ctx.fillStyle = g; ctx.fillRect(lx - 80, 440, 90, 500);
      }
      for (let l = 0; l < NET.length; l++) for (let a = 0; a < NET[l]; a++) {
        const y = nodeY(l, a); let fill = mix(C.bg, C.fg, .18);
        if (l === 3) {
          const shown = c >= T[3] ? Math.min(2, Math.floor((c - T[3]) / 1.4 - .75)) : -1;
          const who = active >= 0 && u > .75 ? active : shown >= 0 && c < T[4] ? shown : -1;
          if (who >= 0 && (a === 0) === P[who].vest) fill = P[who].vest ? OK : BAD;
        }
        ctx.beginPath(); ctx.arc(NX[l], y, l === 3 ? 22 : 16, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
        ctx.strokeStyle = hexA(C.fg, .35); ctx.lineWidth = 2; ctx.stroke();
      }
      text('chaleco', NX[3] + 36, nodeY(3, 0) + 8, { size: 22, weight: 600 });
      text('sin chaleco', NX[3] + 36, nodeY(3, 1) + 8, { size: 22, weight: 600 });
      text('CNN · TensorFlow / Keras', (NX[0] + NX[3]) / 2, 960, { size: 22, weight: 700, align: 'center', color: C.muted });
      text('argmax → clase', (NX[0] + NX[3]) / 2, 992, { size: 20, align: 'center', color: C.muted });
      ctx.restore();
    }

    // --- resultado por persona
    P.forEach((p, i) => {
      const a = clamp((c - T[3] - 1.4 * (i + 1) + .2) / .4);
      if (a <= 0) return;
      const q = CROP[i], col = p.vest ? OK : BAD, lab = p.vest ? 'AUTORIZADO' : 'NO AUTORIZADO';
      ctx.save(); ctx.globalAlpha *= a;
      rr(1640, q.y + q.s / 2 - 26, 220, 52, 26); ctx.fillStyle = hexA(col, .16); ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke();
      text(lab, 1750, q.y + q.s / 2 + 7, { size: 19, weight: 800, align: 'center', color: col });
      ctx.restore();
    });

    // --- evidencia: la captura del frame vuela a alertas/
    const fx = 1640, fy = 120;
    ctx.save(); ctx.globalAlpha *= clamp((c - T[4]) / .5);
    rr(fx, fy + 18, 220, 150, 14); ctx.fillStyle = hexA(C.fg, .07); ctx.fill(); ctx.strokeStyle = hexA(C.fg, .3); ctx.lineWidth = 2; ctx.stroke();
    rr(fx, fy, 90, 30, 8); ctx.fillStyle = hexA(C.fg, .14); ctx.fill();
    text('alertas/', fx + 110, fy + 192, { size: 20, weight: 700, align: 'center', color: C.muted });
    ctx.restore();
    const e = ease(clamp((c - T[4] - 1.6) / 1.2));
    if (c >= T[4] + 1.6) {
      const x = lerp(V.x, fx + 30, e), y = lerp(V.y, fy + 40, e), w = lerp(V.w, 160, e), h = lerp(V.h, 110, e);
      rr(x, y, w, h, 8); ctx.strokeStyle = BAD; ctx.lineWidth = 3; ctx.stroke(); ctx.fillStyle = hexA(BAD, .1); ctx.fill();
      if (e >= 1) text('no_autorizado_137.jpg', fx + 110, fy + 232, { size: 18, weight: 600, align: 'center', color: BAD, font: 'ui-monospace,Menlo,monospace' });
    }
    if (c >= T[4] + 3) text('máx. 1 captura cada 50 frames', fx + 110, fy + 262, { size: 18, align: 'center', color: C.muted });
    ctx.globalAlpha = 1;
  }
  return { frame };
});
