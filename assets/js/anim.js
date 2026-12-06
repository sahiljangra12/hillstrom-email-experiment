/* Step-by-step animations of the techniques. Uses the helpers defined in app.js; called from its boot code. */
"use strict";

/* ---------- 1. Randomization: flip, then drop the customer into a box ---------- */
function animRandomize(P) {
  const cv = $("#randCv"), ctx = cv.getContext("2d"), r = rngFrom(77), hist = P.columns.find(c => c.name === "history");
  const shares = hist.edges.slice(0, -1).map((_, i) => ARMS.reduce((s, a) => s + hist.by_arm[a][i], 0) / 3);
  const person = () => { let u = r(), i = 0; while (i < shares.length - 1 && u > shares[i]) u -= shares[i++]; const lo = Math.max(30, hist.edges[i]), hi = Math.min(hist.edges[i + 1], 2200); return { nw: r() < 0.502, h: lo + r() * (hi - lo) }; };
  const S = { n: [0, 0, 0], nw: [0, 0, 0], h: [0, 0, 0], fly: null, queue: 0, fast: 0, spin: 0, face: -1 };
  let W = 0, H = 0, raf = 0;
  const size = () => { const d = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); };
  const add = (k, p) => { S.n[k]++; S.nw[k] += p.nw; S.h[k] += p.h; };
  const total = () => S.n[0] + S.n[1] + S.n[2];
  const geo = () => { const narrow = W < 620, x0 = narrow ? 8 : W * 0.4, bw = (W - x0 - 8) / 3 - 8, top = narrow ? 150 : 46, bot = H - 74; return { narrow, x0, bw, top, bot, coin: narrow ? [W / 2, 84] : [W * 0.25, H * 0.42], src: narrow ? [40, 84] : [W * 0.06, H * 0.42], box: k => x0 + k * (bw + 8) }; };
  function readout() { const t = total(), pc = k => S.n[k] ? S.nw[k] / S.n[k] : NaN, hs = k => S.n[k] ? S.h[k] / S.n[k] : NaN, ok = S.n.every(v => v > 0);
    const g1 = ok ? (Math.max(...[0, 1, 2].map(pc)) - Math.min(...[0, 1, 2].map(pc))) * 100 : NaN, g2 = ok ? Math.max(...[0, 1, 2].map(hs)) - Math.min(...[0, 1, 2].map(hs)) : NaN;
    $("#randRead").innerHTML = `<div><b>${t.toLocaleString()}</b><span>Customers assigned</span></div><div><b>${ok ? fmt(g1, 1) + " pts" : "–"}</b><span>Largest gap between boxes: share of new customers</span></div><div><b>${ok ? "$" + fmt(g2, 0) : "–"}</b><span>Largest gap between boxes: average past spend</span></div>`; }
  function draw(now) { const g = geo(); ctx.clearRect(0, 0, W, H); ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    // boxes
    ARMS.forEach((a, k) => { const x = g.box(k); ctx.strokeStyle = COL[a]; ctx.lineWidth = 1.5; ctx.strokeRect(x, g.top, g.bw, g.bot - g.top);
      ctx.fillStyle = COL[a]; ctx.font = "600 12px Barlow, Arial"; ctx.fillText(NAME[a].toUpperCase(), x + g.bw / 2, g.top - 10);
      const cols = Math.max(4, Math.floor((g.bw - 8) / 7)), rows = Math.floor((g.bot - g.top - 8) / 7), cap = cols * rows, per = Math.max(1, Math.ceil(S.n[k] / cap)), shown = Math.floor(S.n[k] / per);
      for (let i = 0; i < shown; i++) { ctx.beginPath(); ctx.arc(x + 7 + (i % cols) * 7, g.bot - 7 - Math.floor(i / cols) * 7, 2.4, 0, 6.3); ctx.fill(); }
      ctx.fillStyle = INK; ctx.font = "500 26px 'Barlow Condensed', Arial"; ctx.fillText(S.n[k].toLocaleString(), x + g.bw / 2, g.bot + 28);
      ctx.fillStyle = INK2; ctx.font = "500 12px Barlow, Arial"; ctx.fillText(S.n[k] ? `new ${fmt(100 * S.nw[k] / S.n[k], 1)}% · past $${fmt(S.h[k] / S.n[k], 0)}` : "new – · past –", x + g.bw / 2, g.bot + 46);
      if (per > 1) { ctx.fillStyle = INK3; ctx.fillText(`1 dot = ${per} customers`, x + g.bw / 2, g.bot + 62); } });
    // waiting customers
    ctx.fillStyle = INK2; ctx.font = "600 11px Barlow, Arial"; ctx.fillText("NEXT CUSTOMER", g.src[0] + 14, g.src[1] - 34);
    for (let i = 0; i < 4; i++) { ctx.globalAlpha = 0.9 - i * 0.2; ctx.fillStyle = "#8a8f99"; ctx.beginPath(); ctx.arc(g.src[0] + (g.narrow ? 0 : 0) + 14, g.src[1] + (g.narrow ? 0 : i * 22), 7, 0, 6.3); ctx.fill(); if (g.narrow) break; } ctx.globalAlpha = 1;
    // the coin
    const [cx, cy] = g.coin, spinning = S.fast > 0 || (S.fly && S.fly.t < 0.62), ph = spinning ? (now / 70) % (2 * Math.PI) : 0, sy = Math.abs(Math.cos(ph)) * 0.92 + 0.08, face = spinning ? Math.floor(now / 110) % 3 : S.face;
    ctx.save(); ctx.translate(cx, cy); ctx.scale(1, sy); ctx.beginPath(); ctx.arc(0, 0, 34, 0, 6.3); ctx.fillStyle = face < 0 ? "#2a2d35" : COL[ARMS[face]]; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = face < 0 ? INK2 : "#000"; ctx.font = "600 24px 'Barlow Condensed', Arial"; ctx.textBaseline = "middle"; ctx.fillText(face < 0 ? "?" : ["–", "M", "W"][face], 0, 1); ctx.restore(); ctx.textBaseline = "alphabetic";
    ctx.fillStyle = INK2; ctx.font = "600 11px Barlow, Arial"; ctx.fillText("CHANCE DECIDES", cx, cy + 58); ctx.fillStyle = INK3; ctx.font = "500 11px Barlow, Arial"; ctx.fillText("one third each", cx, cy + 73);
    // the customer in flight
    if (S.fly) { const f = S.fly, a = ARMS[f.k], bx = g.box(f.k) + g.bw / 2, by = (g.top + g.bot) / 2; let x, y, col = "#8a8f99";
      if (f.t < 0.3) { const u = f.t / 0.3; x = g.src[0] + 14 + (cx - g.src[0] - 14) * u; y = g.src[1] + (cy - 52 - g.src[1]) * u; }
      else if (f.t < 0.62) { x = cx; y = cy - 52; }
      else { const u = (f.t - 0.62) / 0.38, e = u * u * (3 - 2 * u); x = cx + (bx - cx) * e; y = cy - 52 + (by - cy + 52) * e - Math.sin(u * Math.PI) * 40; col = COL[a]; }
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, 8, 0, 6.3); ctx.fill(); if (f.p.nw) { ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 11, 0, 6.3); ctx.stroke(); }
      ctx.fillStyle = INK; ctx.font = "500 12px Barlow, Arial"; ctx.fillText(`${f.p.nw ? "new" : "returning"} · past $${fmt(f.p.h, 0)}`, Math.max(80, Math.min(W - 80, x)), y - 18); }
  }
  let last = 0;
  function tick(now) { const dt = Math.min(60, now - (last || now)); last = now; let busy = false;
    if (S.fast > 0) { const k = Math.min(S.fast, S.fast > 2000 ? 700 : 3); for (let i = 0; i < k; i++) add(Math.floor(r() * 3), person()); S.fast -= k; busy = true; if (!S.fast) S.face = Math.floor(r() * 3); }
    else if (S.fly) { S.fly.t += dt / (reduce ? 1 : 1500); if (S.fly.t >= 0.62) S.face = S.fly.k; if (S.fly.t >= 1) { add(S.fly.k, S.fly.p); S.fly = null; } busy = true; }
    else if (S.queue > 0) { S.queue--; S.fly = { t: 0, k: Math.floor(r() * 3), p: person() }; S.face = -1; busy = true; }
    draw(now); readout(); if (busy) raf = requestAnimationFrame(tick); else raf = 0; }
  const go = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };
  $("#randOne").onclick = () => { S.queue += 1; go(); }; $("#randTen").onclick = () => { S.queue += 5; go(); };
  $("#randAll").onclick = () => { S.queue = 0; S.fly = null; S.fast = Math.max(0, 64000 - total()); go(); };
  $("#randReset").onclick = () => { S.n = [0, 0, 0]; S.nw = [0, 0, 0]; S.h = [0, 0, 0]; S.queue = 0; S.fast = 0; S.fly = null; S.face = -1; go(); };
  new ResizeObserver(() => { size(); draw(performance.now()); }).observe(cv); size(); draw(0); readout();
  let auto = false; new IntersectionObserver((es, ob) => { if (es[0].isIntersecting && !auto) { auto = true; S.queue += 3; go(); ob.disconnect(); } }, { threshold: 0.5 }).observe(cv);
}

/* ---------- 2. What luck alone can do: shuffle the labels ---------- */
function animShuffle(D, R) {
  const arm = seg($("#nullArm"), [[MEN, "Men's email"], [WOM, "Women's email"]], MEN, () => reset()), r = rngFrom(2024);
  let reps = [], lastGap = null, timer = 0;
  const obs = a => R.welch[a === MEN ? 0 : 1].diff;
  function one() { const a = arm.get(), nT = D.arms[a].n, nC = D.arms[CTRL].n, share = nT / (nT + nC); let sT = 0, sC = 0;
    for (const v of D.buyer_spend[a]) (r() < share ? (sT += v) : (sC += v)); for (const v of D.buyer_spend[CTRL]) (r() < share ? (sT += v) : (sC += v));
    lastGap = { t: sT / nT, c: sC / nC }; reps.push(lastGap.t - lastGap.c); }
  const redraw = chart($("#nullCh"), (W, H) => { const a = arm.get(), m = { l: 16, r: 16, t: 26, b: 36 }, x0 = -0.7, x1 = 1.0, X = sc(x0, x1, m.l, W - m.r), nb = 68, bins = new Array(nb).fill(0);
    for (const v of reps) { const b = Math.floor((v - x0) / (x1 - x0) * nb); if (b >= 0 && b < nb) bins[b]++; }
    const mx = Math.max(6, ...bins), Y = sc(0, mx * 1.1, H - m.b, m.t), bw = (W - m.l - m.r) / nb; let s = `<line class="axis" x1="${m.l}" x2="${W - m.r}" y1="${Y(0)}" y2="${Y(0)}"/>`;
    for (const t of [-0.6, -0.3, 0, 0.3, 0.6, 0.9]) s += `<text x="${X(t)}" y="${H - m.b + 18}" text-anchor="middle">${t < 0 ? "−" : t > 0 ? "+" : ""}$${fmt(Math.abs(t), 2)}</text>`;
    bins.forEach((c, b) => { if (c) s += `<rect x="${m.l + b * bw + 0.5}" y="${Y(c)}" width="${Math.max(1, bw - 1)}" height="${Y(0) - Y(c)}" fill="${INK2}"/>`; });
    if (lastGap && reps.length) { const g = lastGap.t - lastGap.c; s += `<circle cx="${X(Math.max(x0, Math.min(x1, g)))}" cy="${Y(0) - 7}" r="6" fill="${GOLD}" stroke="#000" stroke-width="2"/>`; }
    const o = obs(a); s += `<line x1="${X(o)}" x2="${X(o)}" y1="${m.t - 4}" y2="${Y(0)}" stroke="${COL[a]}" stroke-width="2.5"/><text class="t1" x="${X(o) - 8}" y="${m.t + 8}" text-anchor="end" font-weight="600">what really happened: +${usd(o)}</text>`;
    s += `<text x="${X(0)}" y="${m.t + 8}" text-anchor="middle" fill="${INK3}">gaps made by luck alone</text><text class="lab" x="${(m.l + W - m.r) / 2}" y="${H - 2}" text-anchor="middle">Gap in average spend between the two shuffled halves</text>`; return s; });
  function read() { const a = arm.get(), o = obs(a), big = reps.filter(v => Math.abs(v) >= o).length, mx = reps.length ? Math.max(...reps.map(Math.abs)) : NaN;
    $("#nullRead").innerHTML = `<div><b>${reps.length.toLocaleString()}</b><span>Shuffles</span></div><div><b>${reps.length ? "$" + fmt(mx) : "–"}</b><span>Largest gap luck produced</span></div><div><b style="color:${big ? GOLD : css("--ok")}">${reps.length ? big : "–"}</b><span>Shuffles with a gap as large as ours</span></div>`;
    $("#nullText").innerHTML = lastGap ? `Last shuffle: pretend “email” half averaged <b>${usd(lastGap.t)}</b>, pretend “no email” half <b>${usd(lastGap.c)}</b>, gap <b>${lastGap.t >= lastGap.c ? "+" : "−"}${usd(Math.abs(lastGap.t - lastGap.c))}</b> (gold dot).` : "Press a button: we mix the customers of both groups together and deal them out again at random, so the label “email” means nothing."; }
  function reset() { clearInterval(timer); reps = []; lastGap = null; redraw(); read(); }
  $("#nullOne").onclick = () => { clearInterval(timer); one(); redraw(); read(); };
  $("#nullMany").onclick = () => { clearInterval(timer); let left = 2000; timer = setInterval(() => { const k = reduce ? left : Math.min(left, reps.length < 40 ? 1 : 40); for (let i = 0; i < k; i++) one(); left -= k; redraw(); read(); if (left <= 0) clearInterval(timer); }, reps.length < 40 ? 60 : 30); };
  reset();
}

/* ---------- 3. Central Limit Theorem: averages of n customers ---------- */
function animCLT(D, R) {
  const all = ARMS.flatMap(a => D.buyer_spend[a]), N = ARMS.reduce((s, a) => s + D.arms[a].n, 0), theta = all.length / N, mu = all.reduce((s, v) => s + v, 0) / N, sd = Math.sqrt(all.reduce((s, v) => s + v * v, 0) / N - mu * mu), r = rngFrom(515);
  const nSeg = seg($("#cltN"), [["200", "n = 200"], ["1000", "n = 1,000"], ["5000", "n = 5,000"], ["21306", "n = 21,306"]], "200", () => run()); let means = [], raf = 0;
  const redraw = chart($("#cltCh"), (W, H) => { const n = +nSeg.get(), se = sd / Math.sqrt(n), m = { l: 16, r: 16, t: 22, b: 36 }, x0 = Math.max(0, mu - 4 * se) - (mu - 4 * se < 0 ? se * 0.15 : 0), x1 = mu + 5 * se, X = sc(x0, x1, m.l, W - m.r), nb = 60, bins = new Array(nb).fill(0), wbin = (x1 - x0) / nb;
    for (const v of means) { const b = Math.floor((v - x0) / wbin); if (b >= 0 && b < nb) bins[b]++; }
    const peak = means.length * wbin * normPdf(0) / se, mx = Math.max(4, peak * 1.15, ...bins), Y = sc(0, mx, H - m.b, m.t), bw = (W - m.l - m.r) / nb; let s = `<line class="axis" x1="${m.l}" x2="${W - m.r}" y1="${Y(0)}" y2="${Y(0)}"/>`;
    for (const t of ticks(Math.max(0, x0), x1, 5)) s += `<text x="${X(t)}" y="${H - m.b + 18}" text-anchor="middle">$${fmt(t, se < 0.3 ? 2 : 1)}</text>`;
    bins.forEach((c, b) => { if (c) s += `<rect x="${m.l + b * bw + 0.5}" y="${Y(c)}" width="${Math.max(1, bw - 1)}" height="${Y(0) - Y(c)}" fill="${COL[MEN]}" opacity=".85"/>`; });
    if (means.length > 30) { const pts = []; for (let i = 0; i <= 120; i++) { const x = x0 + (x1 - x0) * i / 120; pts.push([X(x), Y(means.length * wbin * normPdf((x - mu) / se) / se)]); } s += `<path d="${pathOf(pts)}" fill="none" stroke="${GOLD}" stroke-width="2" stroke-dasharray="6 4"/><text x="${W - m.r}" y="${m.t + 6}" text-anchor="end" fill="${GOLD}">dashed: the bell curve the CLT promises</text>`; }
    s += `<line x1="${X(mu)}" x2="${X(mu)}" y1="${m.t + 14}" y2="${Y(0)}" stroke="${INK}" stroke-dasharray="3 4" opacity=".6"/><text class="lab" x="${(m.l + W - m.r) / 2}" y="${H - 2}" text-anchor="middle">Average spend in one sample of n customers</text>`; return s; });
  function sample(n) { const k = binomialDraw(r, n, theta); let t = 0; for (let i = 0; i < k; i++) t += all[Math.floor(r() * all.length)]; return [t / n, k]; }
  let zero = 0;
  function read() { const n = +nSeg.get(); $("#cltRead").innerHTML = `<div><b>${means.length.toLocaleString()}</b><span>Samples drawn</span></div><div><b>${fmt(n * theta, 1)}</b><span>Buyers expected per sample</span></div><div><b>${means.length ? pct(zero / means.length, 0) : "–"}</b><span>Samples with no buyer at all</span></div>`;
    $("#cltText").innerHTML = n <= 200 ? "With 200 customers a sample has about 2 buyers, often none. The averages pile up at $0 and in a few lumps: nothing like the dashed bell curve." : n <= 1000 ? "With 1,000 customers the lumps are fading but the histogram still leans to the right of the bell curve." : n <= 5000 ? "With 5,000 customers the histogram is close to the bell curve, with a slightly longer right tail." : "At the size of one of our arms the histogram sits on the bell curve. This is why the test in this section is trustworthy."; }
  function run() { cancelAnimationFrame(raf); means = []; zero = 0; const n = +nSeg.get(), B = 3000;
    const step = () => { const k = reduce ? B : means.length < 60 ? 2 : 60; for (let i = 0; i < k && means.length < B; i++) { const [v, c] = sample(n); means.push(v); if (!c) zero++; } redraw(); read(); if (means.length < B) raf = requestAnimationFrame(step); }; step(); }
  $("#cltRun").onclick = run; read();
  let started = false; new IntersectionObserver((es, ob) => { if (es[0].isIntersecting && !started) { started = true; run(); ob.disconnect(); } }, { threshold: 0.4 }).observe($("#cltCh"));
}

/* ---------- 4. One bootstrap resample, slowly ---------- */
function animBootStrip(D, getArm, push) {
  const r = rngFrom(909); let counts = null, info = null;
  const redraw = chart($("#bsStrip"), (W, H) => { const a = getArm(), sp = [...D.buyer_spend[a]].sort((p, q) => p - q), n = sp.length, m = { l: 8, r: 8, t: 6, b: 4 }, bw = (W - m.l - m.r) / n, Y = sc(0, 500, H - m.b, m.t); let s = "";
    sp.forEach((v, i) => { const c = counts ? counts[i] : 1; s += `<rect x="${m.l + i * bw}" y="${Y(v)}" width="${Math.max(1, bw - 0.6)}" height="${Y(0) - Y(v)}" fill="${c === 0 ? "#2a2d35" : c === 1 ? COL[a] : "#fff"}" opacity="${c === 0 ? 1 : c === 1 ? 0.75 : 1}"/>`; }); return s; });
  function one() { const a = getArm(), o = {}; for (const arm of [CTRL, a]) { const n = D.arms[arm].n, k = binomialDraw(r, n, D.arms[arm].h / n), sp = [...D.buyer_spend[arm]].sort((p, q) => p - q), c = new Array(sp.length).fill(0); let t = 0; for (let i = 0; i < k; i++) { const j = Math.floor(r() * sp.length); c[j]++; t += sp[j]; } o[arm] = { rate: k / n, bas: t / Math.max(1, k), k, c }; }
    counts = o[a].c; const buy = o[a].rate / o[CTRL].rate, bas = o[a].bas / o[CTRL].bas; info = { k: o[a].k, none: counts.filter(c => c === 0).length, multi: counts.filter(c => c > 1).length, buy, bas };
    push({ buy, bas, rev: buy * bas }); redraw(); text(); }
  function text() { const a = getArm(), n = D.buyer_spend[a].length; $("#bsStripText").innerHTML = info ? `This resample has <b>${info.k}</b> buyers. Of the ${n} real buyers, <b>${info.none}</b> were not drawn (dark) and <b>${info.multi}</b> were drawn twice or more (white). Buyers ×<b>${fmt(info.buy)}</b>, spend per buyer ×<b>${fmt(info.bas)}</b>: one more block in each histogram.` : `Each bar is one of the ${n} real buyers in this arm, by dollars spent. Press “One resample, slowly” to redraw the arm with replacement.`; }
  $("#bsOne").onclick = one; text();
  return { reset: () => { counts = null; info = null; redraw(); text(); } };
}

/* ---------- 5. Newton–Raphson, one step at a time ---------- */
function animNewton(D) {
  const n = ARMS.map(a => D.arms[a].n), h = ARMS.map(a => D.arms[a].h), Xr = [[1, 0, 0], [1, 1, 0], [1, 0, 1]];
  const solve3 = (A, b) => { const M = A.map((row, i) => [...row, b[i]]); for (let i = 0; i < 3; i++) { let p = i; for (let j = i + 1; j < 3; j++) if (Math.abs(M[j][i]) > Math.abs(M[p][i])) p = j; [M[i], M[p]] = [M[p], M[i]]; for (let j = i + 1; j < 3; j++) { const f = M[j][i] / M[i][i]; for (let k = i; k < 4; k++) M[j][k] -= f * M[i][k]; } } const x = [0, 0, 0]; for (let i = 2; i >= 0; i--) { let s = M[i][3]; for (let k = i + 1; k < 3; k++) s -= M[i][k] * x[k]; x[i] = s / M[i][i]; } return x; };
  const probs = b => Xr.map(x => 1 / (1 + Math.exp(-(x[0] * b[0] + x[1] * b[1] + x[2] * b[2]))));
  const ll = b => probs(b).reduce((s, p, a) => s + h[a] * Math.log(p) + (n[a] - h[a]) * Math.log(1 - p), 0);
  const path = [{ b: [0, 0, 0], step: NaN }]; for (let it = 0; it < 40; it++) { const b = path[path.length - 1].b, p = probs(b), g = [0, 0, 0], Hm = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (let a = 0; a < 3; a++) { const res = h[a] - n[a] * p[a], w = n[a] * p[a] * (1 - p[a]); for (let i = 0; i < 3; i++) { g[i] += Xr[a][i] * res; for (let j = 0; j < 3; j++) Hm[i][j] += w * Xr[a][i] * Xr[a][j]; } }
    const st = solve3(Hm, g), nb = b.map((v, i) => v + st[i]), size = Math.max(...st.map(Math.abs)); path.push({ b: nb, step: size }); if (size < 1e-10) break; }
  path.forEach(o => { o.p = probs(o.b); o.ll = ll(o.b); }); const last = path.length - 1; let cur = 0, timer = 0, disp = path[0].p.slice(), tw = 0;
  $("#nwIters").textContent = last;
  const redraw = chart($("#nwCh"), (W, H) => { const split = W > 620, lw = split ? W * 0.56 : W, m = { l: 118, r: 60, t: 26, b: 34 }, lg = v => Math.log10(v), X = sc(lg(0.002), lg(0.6), m.l, lw - m.r), o = { p: disp }, rh = (H - m.t - m.b) / 3; let s = "";
    for (const t of [0.005, 0.02, 0.1, 0.5]) s += `<line class="grid" x1="${X(lg(t))}" x2="${X(lg(t))}" y1="${m.t}" y2="${H - m.b}"/><text x="${X(lg(t))}" y="${H - m.b + 18}" text-anchor="middle">${fmt(t * 100, t < 0.01 ? 1 : 0)}%</text>`;
    ARMS.forEach((a, i) => { const y = m.t + rh * i + rh * 0.24, hh = rh * 0.52, tx = X(lg(h[i] / n[i])), w = Math.max(2, X(lg(o.p[i])) - m.l);
      s += `<text class="t1" x="${m.l - 12}" y="${y + hh / 2 + 4}" text-anchor="end">${NAME[a]}</text><rect x="${m.l}" y="${y}" width="${w}" height="${hh}" fill="${COL[a]}"/><text class="t1" x="${m.l + w + 8}" y="${y + hh / 2 + 5}" font-weight="600">${pct(o.p[i], o.p[i] < 0.1 ? 2 : 0)}</text>` +
        `<line x1="${tx}" x2="${tx}" y1="${y - 5}" y2="${y + hh + 5}" stroke="#fff" stroke-width="2.5"/>`; });
    s += `<text x="${m.l}" y="14" fill="${INK2}">Bars: the model's guess · white lines: the data</text><text class="lab" x="${(m.l + lw - m.r) / 2}" y="${H - 2}" text-anchor="middle">Predicted chance of buying</text>`;
    if (split) { const a0 = lw + 50, a1 = W - 14, XI = sc(0, last, a0, a1), lo = path[1].ll, hi = path[last].ll, Y = sc(lo - (hi - lo) * 0.12, hi + (hi - lo) * 0.1, H - m.b, m.t), yc = v => Math.min(H - m.b, Y(v));
      s += `<line class="axis" x1="${a0}" x2="${a1}" y1="${H - m.b}" y2="${H - m.b}"/><text x="${a0}" y="14" fill="${INK2}">Log-likelihood: height on the hill</text>`;
      for (let i = 0; i <= last; i += last > 12 ? 3 : 2) s += `<text x="${XI(i)}" y="${H - m.b + 18}" text-anchor="middle">${i}</text>`;
      s += `<path d="${pathOf(path.slice(0, cur + 1).map((p, i) => [XI(i), yc(p.ll)]))}" fill="none" stroke="${INK}" stroke-width="2"/>`;
      path.slice(0, cur + 1).forEach((p, i) => s += `<circle cx="${XI(i)}" cy="${yc(p.ll)}" r="${i === cur ? 6 : 3.5}" fill="${i === cur ? GOLD : INK}" stroke="#000" stroke-width="1.5"/>`);
      s += `<line x1="${a0}" x2="${a1}" y1="${Y(hi)}" y2="${Y(hi)}" stroke="${css("--ok")}" stroke-dasharray="4 4"/><text x="${a1}" y="${Y(hi) - 6}" text-anchor="end" fill="${css("--ok")}">the top</text><text class="lab" x="${(a0 + a1) / 2}" y="${H - 2}" text-anchor="middle">Step</text>`; }
    return s; });
  function read() { const o = path[cur]; $("#nwRead").innerHTML = `<div><b>${cur}</b><span>Steps taken</span></div><div><b>${cur ? (o.step < 0.001 ? o.step.toExponential(1) : fmt(o.step, 3)) : "–"}</b><span>Size of the last step</span></div><div><b>${fmt(o.ll, 1)}</b><span>Log-likelihood</span></div>`;
    $("#nwText").innerHTML = cur === 0 ? "Start: every coefficient is 0, so the model says every customer has a 50% chance of buying. The data (white lines) say about 1%." : cur === last ? `Step ${cur}: the last step moved the coefficients by less than 0.0000000001. Slope is zero: we are at the top, and the bars sit on the data.` : path[cur].step > 0.5 ? `Step ${cur}: the slope says “far too high”, so the step is large and all three bars drop.` : `Step ${cur}: close to the top now. The hill is flattening, so each step is much smaller than the one before.`; }
  const set = i => { cur = Math.max(0, Math.min(last, i)); cancelAnimationFrame(tw); const from = disp.slice(), to = path[cur].p, t0 = performance.now(); read();
    const f = now => { const u = reduce ? 1 : Math.min(1, (now - t0) / 550), e = u * u * (3 - 2 * u); disp = from.map((v, k) => Math.exp(Math.log(v) + (Math.log(to[k]) - Math.log(v)) * e)); redraw(); if (u < 1) tw = requestAnimationFrame(f); }; tw = requestAnimationFrame(f); };
  $("#nwStep").onclick = () => { clearInterval(timer); set(cur >= last ? 0 : cur + 1); };
  $("#nwRun").onclick = () => { clearInterval(timer); set(0); timer = setInterval(() => { set(cur + 1); if (cur >= last) clearInterval(timer); }, reduce ? 0 : 750); };
  $("#nwReset").onclick = () => { clearInterval(timer); set(0); }; set(0);
}
