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
  let auto = false; new IntersectionObserver((es, ob) => { if (es[0].isIntersecting && !auto) { auto = true; ob.disconnect(); $("#nullMany").click(); } }, { threshold: 0.5 }).observe($("#nullCh"));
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

/* ====================== second set ====================== */
const Phi = x => x >= 0 ? 1 - pTwoSided(x) / 2 : pTwoSided(-x) / 2;
function tween(ms, onFrame, onDone) { const t0 = performance.now(); let id = 0; const f = now => { const u = reduce ? 1 : Math.min(1, (now - t0) / ms); onFrame(u * u * (3 - 2 * u)); if (u < 1) id = requestAnimationFrame(f); else if (onDone) onDone(); }; id = requestAnimationFrame(f); return () => cancelAnimationFrame(id); }

/* ---------- 6. Two weeks in the shop: 1,000 customers per group go from home to the website to the checkout ---------- */
function animFunnel(R) {
  const cv = $("#fnCh"), ctx = cv.getContext("2d"), r = rngFrom(31), N = 1000, LINE = css("--line2"), ease = u => u * u * (3 - 2 * u), money = v => "$" + Math.round(v).toLocaleString();
  const vis = ARMS.map(a => Math.round(R.arms[a].visit_rate * N)), buy = ARMS.map(a => Math.round(R.arms[a].conv_rate * N)), rev = ARMS.map(a => R.arms[a].revenue_per_customer * N);
  const T_MAIL = 1.3, T_DAYS = 5.4, WALK = 0.7, BROWSE = 0.5, PAY = 0.6, T_END = T_MAIL + T_DAYS + WALK + BROWSE + PAY;
  const shuffled = n => { const v = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [v[i], v[j]] = [v[j], v[i]]; } return v; };
  // Who visits, on which day, and who goes on to buy. The counts and the dollar totals are the data (per 1,000 customers);
  // the day a person arrives and the size of a single order are drawn at random for the picture.
  const lanes = ARMS.map((a, k) => { const people = shuffled(N).slice(0, vis[k]).map(home => ({ home, tl: T_MAIL + r() * T_DAYS, buyer: false })).sort((p, q) => p.tl - q.tl); people.forEach((p, i) => p.slot = i);
    const buyers = shuffled(vis[k]).slice(0, buy[k]).sort((x, y) => x - y).map(i => people[i]), w = buyers.map(() => 0.45 + 1.6 * r() * r()), ws = w.reduce((s, v) => s + v, 0);
    buyers.forEach((p, i) => { p.buyer = true; p.cslot = i; p.amt = rev[k] * w[i] / ws; p.tb = p.tl + WALK + BROWSE; });
    return { a, people, buyers, gone: new Map(people.map(p => [p.home, p])) }; });
  let W = 0, H = 0, T = 0, noBuy = false, raf = 0, t0 = 0, playing = false, shown = -1;
  const size = () => { const d = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); };
  const geo = () => { const narrow = W < 620, top = 48, lh = (H - top - 4) / 3, pad = narrow ? 4 : 10, gap = narrow ? 10 : 28, ax = pad, aw = W * (narrow ? 0.38 : 0.43), bx = ax + aw + gap, bw = W * (narrow ? 0.34 : 0.31), cx = bx + bw + gap, cw = W - cx - pad, zy = 22, zh = lh - zy - 12; let CR = 10, cell = 0; for (const rows of [5, 8, 10, 20, 25, 40]) { const c = Math.min(aw / (N / rows), zh / rows); if (c > cell) { cell = c; CR = rows; } } const CC = N / CR;
    let g = 15; while (g > 3 && Math.floor((bw - 8) / g) * Math.floor((zh - 14) / (g * 1.3)) < Math.max(...vis)) g -= 0.5;
    let gb = 24; while (gb > 5 && Math.floor((cw - 8) / gb) * Math.floor((zh - 14) / (gb * 1.3)) < Math.max(...buy)) gb -= 0.5;
    return { narrow, top, lh, ax, aw, bx, bw, cx, cw, zy, zh, cell, g, gb, CC, CR, gx: ax }; };
  const home = (G, k, i) => [G.gx + (i % G.CC + 0.5) * G.cell, G.top + k * G.lh + G.zy + (G.zh - G.cell * G.CR) / 2 + (Math.floor(i / G.CC) + 0.5) * G.cell];
  const slot = (x0, w, g, G, k, s) => { const cols = Math.floor((w - 8) / g); return [x0 + (w - cols * g) / 2 + (s % cols + 0.5) * g, G.top + k * G.lh + G.zy + 12 + (Math.floor(s / cols) + 0.62) * g * 1.3]; };
  function person(x, y, s, col, bag) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y - s * 0.42, s * 0.2, 0, 6.3); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - s * 0.34, y + s * 0.5); ctx.lineTo(x - s * 0.34, y + s * 0.08); ctx.arc(x, y + s * 0.08, s * 0.34, Math.PI, 0); ctx.lineTo(x + s * 0.34, y + s * 0.5); ctx.closePath(); ctx.fill();
    if (bag) { const b = s * 0.34, bx = x + s * 0.2, by = y + s * 0.16; ctx.fillStyle = INK; ctx.fillRect(bx, by, b, b); ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1, s * 0.06); ctx.beginPath(); ctx.arc(bx + b / 2, by, b * 0.3, Math.PI, 0); ctx.stroke(); } }
  function frameBox(x, y, w, h, bar) { ctx.strokeStyle = LINE; ctx.lineWidth = 1; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, 5); else ctx.rect(x, y, w, h); ctx.stroke();
    if (bar) { ctx.beginPath(); ctx.moveTo(x, y + 9); ctx.lineTo(x + w, y + 9); ctx.stroke(); ctx.fillStyle = LINE; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x + 7 + i * 6, y + 4.5, 1.6, 0, 6.3); ctx.fill(); } } }
  function draw() { const G = geo(), day = T <= T_MAIL ? 0 : Math.min(14, Math.ceil(14 * (T - T_MAIL) / (T_END - T_MAIL - 0.4))), F = G.narrow ? 10 : 12;
    ctx.clearRect(0, 0, W, H); ctx.textBaseline = "alphabetic"; ctx.textAlign = "left"; ctx.globalAlpha = 1;
    // the two weeks, along the top
    ctx.fillStyle = INK; ctx.font = `600 ${F + 1}px Barlow, Arial`; ctx.fillText(day ? `DAY ${day} OF 14` : T > 0 && T < T_MAIL ? "DAY 0 · EMAILS GO OUT" : "DAY 0", G.ax, 14);
    const px = G.ax + (G.narrow ? 150 : 200), pw = W - px - 12; for (let d = 0; d <= 14; d++) { ctx.fillStyle = d <= day && day ? GOLD : LINE; ctx.fillRect(px + pw * d / 14 - 0.5, 5, 1.5, 10); }
    ctx.fillStyle = LINE; ctx.fillRect(px, 9, pw, 2); ctx.fillStyle = GOLD; ctx.fillRect(px, 9, pw * day / 14, 2);
    ctx.font = `600 ${F - 1.5}px Barlow, Arial`; ctx.fillStyle = INK3; ctx.fillText(G.narrow ? "AT HOME" : "1,000 CUSTOMERS AT HOME", G.gx, 38); ctx.fillText(G.narrow ? "WEBSITE" : "VISITED THE WEBSITE", G.bx, 38); ctx.fillText("BOUGHT", G.cx, 38);
    lanes.forEach((L, k) => { const y0 = G.top + k * G.lh, col = COL[L.a], sent = L.a === CTRL ? 0 : Math.min(1, T / T_MAIL), nV = L.people.filter(p => T >= p.tl + WALK).length, done = noBuy ? [] : L.buyers.filter(p => T >= p.tb + PAY);
      ctx.globalAlpha = 1; ctx.textAlign = "left"; ctx.font = `600 ${F}px Barlow, Arial`; ctx.fillStyle = col; ctx.fillText(NAME[L.a].toUpperCase(), G.gx, y0 + 14);
      const tot = `${done.length} bought` + (done.length && !G.narrow ? ` · ${money(done.reduce((s, p) => s + p.amt, 0))}` : ""), last = done[done.length - 1], q = last ? T - last.tb - PAY : 9;
      ctx.fillStyle = INK; ctx.fillText(`${nV} visited`, G.bx, y0 + 14); ctx.fillText(tot, G.cx, y0 + 14);
      if (q < 1 && !G.narrow) { ctx.globalAlpha = 1 - q * q; ctx.fillStyle = GOLD; ctx.fillText("+" + money(last.amt), G.cx + ctx.measureText(tot).width + 10, y0 + 14); ctx.globalAlpha = 1; }
      frameBox(G.bx, y0 + G.zy, G.bw, G.zh, true); frameBox(G.cx, y0 + G.zy, G.cw, G.zh, false);
      // the crowd at home: coloured once the email has reached them, an empty ring once they have left for the site
      for (let i = 0; i < N; i++) { const [x, y] = home(G, k, i), p = L.gone.get(i);
        if (p && T >= p.tl) { ctx.globalAlpha = 0.9; ctx.strokeStyle = LINE; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, G.cell * 0.26, 0, 6.3); ctx.stroke(); continue; }
        const reached = (i % G.CC + 0.5) / G.CC <= sent; ctx.globalAlpha = reached ? 0.75 : 0.5; ctx.fillStyle = reached ? col : COL[CTRL]; ctx.beginPath(); ctx.arc(x, y, G.cell * 0.3, 0, 6.3); ctx.fill(); }
      ctx.globalAlpha = 1;
      if (sent > 0 && sent < 1) for (const f of [0.22, 0.5, 0.78]) { const ex = G.gx + sent * G.cell * G.CC, ey = y0 + G.zy + G.zh * f, ew = 16, eh = 11; ctx.fillStyle = col; ctx.fillRect(ex - ew / 2, ey - eh / 2, ew, eh); ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(ex - ew / 2, ey - eh / 2); ctx.lineTo(ex, ey + 1); ctx.lineTo(ex + ew / 2, ey - eh / 2); ctx.stroke(); }
      // people on the move, on the site, and at the checkout
      L.people.forEach(p => { if (T < p.tl) return; const A = home(G, k, p.home), B = slot(G.bx, G.bw, G.g, G, k, p.slot);
        if (p.buyer && !noBuy && T >= p.tb) { const C = slot(G.cx, G.cw, G.gb, G, k, p.cslot), u = Math.min(1, (T - p.tb) / PAY), e = ease(u);
          ctx.globalAlpha = 0.28; person(B[0], B[1], G.g, col, false); ctx.globalAlpha = 1;
          person(B[0] + (C[0] - B[0]) * e, B[1] + (C[1] - B[1]) * e - Math.sin(Math.PI * u) * 7, G.g + (G.gb - G.g) * e, col, u >= 1); }
        else { const u = Math.min(1, (T - p.tl) / WALK), e = ease(u), s0 = Math.max(4, G.cell); person(A[0] + (B[0] - A[0]) * e, A[1] + (B[1] - A[1]) * e - Math.sin(Math.PI * u) * 9, s0 + (G.g - s0) * e, col, false); } }); });
    ctx.globalAlpha = 1; }
  const perCust = k => usd(R.arms[ARMS[k]].revenue_per_customer);
  function text(s) { if (s === shown) return; shown = s; $$("#fnStage button").forEach((b, j) => b.setAttribute("aria-pressed", j === s));
    $("#fnText").innerHTML = ["Day 0. Each dot is one customer out of every 1,000 in that group. Two groups are sent an email; the third is sent nothing. Apart from that the three groups are alike.",
      `Over the two weeks, ${vis[0]} of the 1,000 came to the website without any email, ${vis[1]} after the men's email and ${vis[2]} after the women's. The email brings people to the site.`,
      `Only ${buy[0]}, ${buy[1]} and ${buy[2]} out of every 1,000 bought. Their orders add up to ${money(rev[0])}, ${money(rev[1])} and ${money(rev[2])} per 1,000 customers, which is ${perCust(0)}, ${perCust(1)} and ${perCust(2)} per customer. The counts and totals are the real rates in our data; the day each person arrives and the size of each single order are drawn at random for the picture.`][s]; }
  const still = s => { cancelAnimationFrame(raf); playing = false; T = s === 0 ? 0 : T_END + 2; noBuy = s === 1; draw(); text(s); };
  seg($("#fnStage"), [["0", "Day 0 · Email sent"], ["1", "Day 14 · Who visited"], ["2", "Day 14 · Who bought"]], "0", v => still(+v));
  const tick = now => { T = (now - t0) / 1000; if (T >= T_END + 1.1) return still(2); draw(); text(T < T_MAIL ? 0 : lanes.some(L => L.buyers.some(p => T >= p.tb + PAY)) ? 2 : 1); raf = requestAnimationFrame(tick); };
  $("#fnPlay").onclick = () => { cancelAnimationFrame(raf); if (reduce) return still(2); noBuy = false; playing = true; t0 = performance.now(); raf = requestAnimationFrame(tick); };
  new ResizeObserver(() => { size(); if (!playing) draw(); }).observe(cv);
  let fnAuto = false; new IntersectionObserver((es, ob) => { if (es[0].isIntersecting && !fnAuto) { fnAuto = true; ob.disconnect(); setTimeout(() => $("#fnPlay").click(), 600); } }, { threshold: 0.5 }).observe(cv);
  size(); still(0);
}

/* ---------- 7. Revenue = buyers × spend per buyer, as an area ---------- */
function animArea(R) {
  const arm = seg($("#arArm"), [[MEN, "Men's email"], [WOM, "Women's email"]], MEN, () => { u = 0; redraw(); read(); }), c = R.arms[CTRL]; let u = 0, stop = null;
  const redraw = chart($("#arCh"), (W, H) => { const a = arm.get(), t = R.arms[a], m = { l: 64, r: 20, t: 16, b: 44 }, X = sc(0, 14, m.l, W - m.r), Y = sc(0, 140, H - m.b, m.t), th0 = c.conv_rate * 1000, th1 = t.conv_rate * 1000, th = th0 + (th1 - th0) * u, ms = c.basket + (t.basket - c.basket) * u; let s = "";
    for (const v of [0, 2, 4, 6, 8, 10, 12, 14]) s += `<line class="grid" x1="${X(v)}" x2="${X(v)}" y1="${m.t}" y2="${H - m.b}"/><text x="${X(v)}" y="${H - m.b + 18}" text-anchor="middle">${v}</text>`;
    for (const v of [0, 50, 100]) s += `<line class="grid" x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${m.l - 8}" y="${Y(v) + 4}" text-anchor="end">$${v}</text>`;
    s += `<rect x="${X(0)}" y="${Y(ms)}" width="${X(th) - X(0)}" height="${Y(0) - Y(ms)}" fill="${u > 0.02 ? COL[a] : COL[CTRL]}" opacity=".45"/><rect x="${X(0)}" y="${Y(ms)}" width="${X(th) - X(0)}" height="${Y(0) - Y(ms)}" fill="none" stroke="${u > 0.02 ? COL[a] : COL[CTRL]}" stroke-width="2"/>`;
    s += `<rect x="${X(0)}" y="${Y(c.basket)}" width="${X(th0) - X(0)}" height="${Y(0) - Y(c.basket)}" fill="none" stroke="#fff" stroke-width="1.5" stroke-dasharray="5 4"/><text x="${X(th0) - 6}" y="${Y(c.basket) + 16}" text-anchor="end" fill="#fff">no email</text>`;
    s += `<text class="t1" x="${X(0) + 2}" y="${Y(ms) - 9}" font-size="15" font-weight="600">area = $${fmt(th * ms / 1000, 2)} per customer</text>`;
    s += `<text class="lab" x="${(m.l + W - m.r) / 2}" y="${H - 4}" text-anchor="middle">Width: buyers per 1,000 customers</text><text class="lab" transform="translate(14 ${(m.t + H - m.b) / 2}) rotate(-90)" text-anchor="middle">Height: dollars per buyer</text>`; return s; });
  function read() { const a = arm.get(), t = R.arms[a], th0 = c.conv_rate * 1000, th = th0 + (t.conv_rate * 1000 - th0) * u, ms = c.basket + (t.basket - c.basket) * u;
    $("#arRead").innerHTML = `<div><b>${fmt(th, 1)}</b><span>Buyers per 1,000 (was ${fmt(th0, 1)})</span></div><div><b>$${fmt(ms, 0)}</b><span>Per buyer (was $${fmt(c.basket, 0)})</span></div><div><b>$${fmt(th * ms / 1000, 2)}</b><span>Revenue per customer (was $${fmt(c.revenue_per_customer, 2)})</span></div><div><b>×${fmt(th / th0)} wide, ×${fmt(ms / c.basket)} tall</b><span>Change in the rectangle</span></div>`; }
  $("#arGo").onclick = () => { if (stop) stop(); const from = u, to = u > 0.5 ? 0 : 1; $("#arGo").textContent = to ? "Take the email away" : "Send the email"; stop = tween(1400, e => { u = from + (to - from) * e; redraw(); read(); }); };
  read();
}

/* ---------- 8. What a p-value is ---------- */
function animPvalue() {
  const sl = $("#pvT"); let T = 0.89, stop = null;
  const redraw = chart($("#pvCh"), (W, H) => { const m = { l: 14, r: 14, t: 22, b: 34 }, X = sc(-6.3, 6.3, m.l, W - m.r), Y = sc(0, 0.42, H - m.b, m.t); let s = "";
    const curve = (a, b) => { const p = []; for (let x = a; x <= b + 1e-9; x += 0.05) p.push([X(x), Y(normPdf(x))]); return p; };
    for (const [a, b] of [[-6.3, -T], [T, 6.3]]) if (b > a) s += `<path d="${pathOf(curve(a, b))}L${X(b)},${Y(0)}L${X(a)},${Y(0)}Z" fill="${GOLD}" opacity=".8"/>`;
    s += `<path d="${pathOf(curve(-6.3, 6.3))}" fill="none" stroke="${INK}" stroke-width="2"/><line class="axis" x1="${m.l}" x2="${W - m.r}" y1="${Y(0)}" y2="${Y(0)}"/>`;
    for (const t of [-6, -4, -2, 0, 2, 4, 6]) s += `<text x="${X(t)}" y="${H - m.b + 18}" text-anchor="middle">${t}</text>`;
    for (const t of [-1.96, 1.96]) s += `<line x1="${X(t)}" x2="${X(t)}" y1="${Y(0)}" y2="${Y(0.1)}" stroke="${css("--bad")}" stroke-dasharray="4 3"/>`;
    s += `<text x="${X(1.96) + 4}" y="${Y(0.1) - 4}" fill="${css("--bad")}">1.96</text>`;
    for (const t of [-T, T]) s += `<line x1="${X(t)}" x2="${X(t)}" y1="${Y(0)}" y2="${Y(0.36)}" stroke="${GOLD}" stroke-width="2"/>`;
    s += `<circle cx="${X(T)}" cy="${Y(0.36)}" r="6" fill="${GOLD}" stroke="#000" stroke-width="2"/><text class="t1" x="${X(T) + (T > 4 ? -10 : 10)}" y="${Y(0.36) + 4}" text-anchor="${T > 4 ? "end" : "start"}" font-weight="600">T = ${fmt(T)}</text>`;
    s += `<text class="lab" x="${(m.l + W - m.r) / 2}" y="${H - 2}" text-anchor="middle">Where T lands if there is no effect · gold area = p-value</text>`; return s; });
  function read() { const p = pTwoSided(T), sig = p < 0.05; $("#pvRead").innerHTML = `<div><b>${fmt(T)}</b><span>Test statistic T</span></div><div><b>${p >= 1e-4 ? fmt(p, p < 0.01 ? 4 : 3) : p.toExponential(1)}</b><span>p-value (gold area)</span></div><div><b>1 in ${p > 0.5 ? "1" : Math.round(1 / p).toLocaleString()}</b><span>How often luck does this</span></div><div><b style="color:${sig ? css("--ok") : css("--bad")}">${sig ? "Reject H₀" : "Cannot reject"}</b><span>Decision at the 5% level</span></div>`; }
  const set = v => { T = v; sl.value = v; redraw(); read(); };
  sl.oninput = () => { if (stop) stop(); set(+sl.value); };
  $$("#pvPre button").forEach(b => b.onclick = () => { if (stop) stop(); const from = T, to = +b.dataset.t; stop = tween(900, e => set(from + (to - from) * e)); });
  set(0.89);
}

/* ---------- 9. One hundred confidence intervals ---------- */
function animCoverage(D) {
  const all = ARMS.flatMap(a => D.buyer_spend[a]), N = ARMS.reduce((s, a) => s + D.arms[a].n, 0), theta = all.length / N, mu = all.reduce((s, v) => s + v, 0) / N, sd = Math.sqrt(all.reduce((s, v) => s + v * v, 0) / N - mu * mu), r = rngFrom(1212);
  const nSeg = seg($("#cvN"), [["200", "n = 200"], ["1000", "n = 1,000"], ["5000", "n = 5,000"], ["21306", "n = 21,306"]], "21306", () => run()); let ivs = [], timer = 0;
  const redraw = chart($("#cvCh"), (W, H) => { const n = +nSeg.get(), se = sd / Math.sqrt(n), m = { l: 14, r: 14, t: 20, b: 34 }, x0 = Math.min(-0.15 * se, mu - 6 * se), x1 = mu + 7 * se, X = sc(x0, x1, m.l, W - m.r), rh = (H - m.t - m.b) / 100; let s = "";
    for (const t of ticks(Math.max(0, x0), x1, 5)) s += `<text x="${X(t)}" y="${H - m.b + 18}" text-anchor="middle">$${fmt(t, se < 0.3 ? 2 : 1)}</text>`;
    ivs.forEach((iv, i) => { const y = m.t + rh * (i + 0.5), col = iv.hit ? INK2 : css("--bad"), a = X(Math.max(x0, iv.lo)), b = X(Math.min(x1, iv.hi)); s += b - a < 2 ? `<circle cx="${a}" cy="${y}" r="2.5" fill="${col}"/>` : `<line x1="${a}" x2="${b}" y1="${y}" y2="${y}" stroke="${col}" stroke-width="${iv.hit ? 1.5 : 2.5}"/>`; });
    s += `<line x1="${X(mu)}" x2="${X(mu)}" y1="${m.t - 4}" y2="${H - m.b}" stroke="${GOLD}" stroke-width="2"/><text x="${X(mu) + 6}" y="${m.t + 4}" fill="${GOLD}">true mean $${fmt(mu)}</text><text class="lab" x="${(m.l + W - m.r) / 2}" y="${H - 2}" text-anchor="middle">One 95% interval per sample · red = missed the truth</text>`; return s; });
  function one(n) { const k = binomialDraw(r, n, theta); let t = 0, ss = 0; for (let i = 0; i < k; i++) { const v = all[Math.floor(r() * all.length)]; t += v; ss += v * v; } const mean = t / n, se = Math.sqrt(Math.max(0, (ss - n * mean * mean) / (n - 1)) / n), lo = mean - 1.96 * se, hi = mean + 1.96 * se; return { lo, hi, hit: lo <= mu && mu <= hi }; }
  function read() { const hit = ivs.filter(i => i.hit).length; $("#cvRead").innerHTML = `<div><b>${ivs.length}</b><span>Samples drawn</span></div><div><b style="color:${css("--ok")}">${hit}</b><span>Intervals that contain the truth</span></div><div><b style="color:${css("--bad")}">${ivs.length - hit}</b><span>Intervals that miss</span></div>`; }
  function run() { clearInterval(timer); ivs = []; const n = +nSeg.get(); timer = setInterval(() => { const k = reduce ? 100 : 2; for (let i = 0; i < k && ivs.length < 100; i++) ivs.push(one(n)); redraw(); read(); if (ivs.length >= 100) clearInterval(timer); }, 40); }
  $("#cvRun").onclick = run; read();
  let started = false; new IntersectionObserver((es, ob) => { if (es[0].isIntersecting && !started) { started = true; run(); ob.disconnect(); } }, { threshold: 0.4 }).observe($("#cvCh"));
}

/* ---------- 10. Type I error, Type II error and power in one picture ---------- */
function animPower(D) {
  const arm = seg($("#pwArm"), [[WOM, "Women's vs no email"], [MEN, "Men's vs no email"]], WOM, () => upd()), sl = $("#pwN"), full = D.arms[CTRL].n, nAt = v => Math.round(Math.exp(Math.log(300) + (Math.log(full) - Math.log(300)) * v / 100)), t0 = D.arms[CTRL].h / D.arms[CTRL].n; let delta = 0, n = full;
  const redraw = chart($("#pwCh"), (W, H) => { const a = arm.get(), m = { l: 14, r: 14, t: 26, b: 34 }, X = sc(-4, 11, m.l, W - m.r), Y = sc(0, 0.44, H - m.b, m.t), c = 1.96; let s = "";
    const curve = (mu, a0, b0) => { const p = []; for (let x = a0; x <= b0 + 1e-9; x += 0.05) p.push([X(x), Y(normPdf(x - mu))]); return p; }, area = (mu, a0, b0, col, op) => b0 > a0 ? `<path d="${pathOf(curve(mu, a0, b0))}L${X(b0)},${Y(0)}L${X(a0)},${Y(0)}Z" fill="${col}" opacity="${op}"/>` : "";
    s += area(delta, c, 11, COL[a], 0.45) + area(delta, -4, c, GOLD, 0.55) + area(0, c, 11, css("--bad"), 0.8) + area(0, -4, -c, css("--bad"), 0.8);
    s += `<path d="${pathOf(curve(0, -4, 11))}" fill="none" stroke="${INK2}" stroke-width="2"/><path d="${pathOf(curve(delta, -4, 11))}" fill="none" stroke="${COL[a]}" stroke-width="2"/><line class="axis" x1="${m.l}" x2="${W - m.r}" y1="${Y(0)}" y2="${Y(0)}"/>`;
    s += `<line x1="${X(c)}" x2="${X(c)}" y1="${m.t}" y2="${Y(0)}" stroke="${INK}" stroke-dasharray="4 4"/><text class="t1" x="${X(c)}" y="${m.t - 8}" text-anchor="middle">reject beyond 1.96</text>`;
    for (const t of [-4, -2, 0, 2, 4, 6, 8, 10]) s += `<text x="${X(t)}" y="${H - m.b + 18}" text-anchor="middle">${t}</text>`;
    s += `<text x="${X(0)}" y="${Y(0.41)}" text-anchor="middle" fill="${INK2}">if the email does nothing</text><text x="${X(Math.max(2.6, delta))}" y="${Y(0.41) + (delta < 2.4 ? 16 : 0)}" text-anchor="middle" fill="${COL[a]}">if the effect is real</text>`;
    s += `<text class="lab" x="${(m.l + W - m.r) / 2}" y="${H - 2}" text-anchor="middle">Test statistic · red = false alarm · gold = missed effect · colour = power</text>`; return s; });
  function upd() { const a = arm.get(); n = nAt(+sl.value); const t1 = D.arms[a].h / D.arms[a].n; delta = (t1 - t0) / Math.sqrt((t1 * (1 - t1) + t0 * (1 - t0)) / n); const power = 1 - Phi(1.96 - delta) + Phi(-1.96 - delta);
    $("#pwRead").innerHTML = `<div><b>${n.toLocaleString()}</b><span>Customers per arm</span></div><div><b style="color:${css("--bad")}">5%</b><span>False alarm rate (alpha), fixed by us</span></div><div><b style="color:${GOLD}">${pct(1 - power, 1)}</b><span>Chance of missing the effect (beta)</span></div><div><b style="color:${COL[a]}">${pct(power, 1)}</b><span>Power = 1 − beta</span></div>`; redraw(); }
  sl.oninput = upd; let stop = null; $("#pwPlay").onclick = () => { if (stop) stop(); stop = tween(4500, e => { sl.value = 100 * e; upd(); }); };
  upd();
}

/* ---------- 11. The S-curve of logistic regression ---------- */
function animSigmoid() {
  let probs = null; const logit = p => Math.log(p / (1 - p));
  const redraw = chart($("#sgCh"), (W, H) => { if (!probs) return ""; const m = { l: 46, r: 14, t: 14, b: 34 }, X = sc(-8, 5, m.l, W - m.r), Y = sc(0, 1, H - m.b, m.t), pts = []; let s = "";
    for (let x = -8; x <= 5.001; x += 0.1) pts.push([X(x), Y(1 / (1 + Math.exp(-x)))]);
    for (const t of [0, 0.5, 1]) s += `<line class="grid" x1="${m.l}" x2="${W - m.r}" y1="${Y(t)}" y2="${Y(t)}"/><text x="${m.l - 8}" y="${Y(t) + 4}" text-anchor="end">${t * 100}%</text>`;
    for (const t of [-8, -6, -4, -2, 0, 2, 4]) s += `<text x="${X(t)}" y="${H - m.b + 18}" text-anchor="middle">${t}</text>`;
    s += `<path d="${pathOf(pts)}" fill="none" stroke="${INK}" stroke-width="2"/>`;
    ARMS.forEach((a, i) => { const x = logit(probs[a]); s += `<line x1="${X(x)}" x2="${X(x)}" y1="${Y(0)}" y2="${Y(0.3 + i * 0.18)}" stroke="${COL[a]}" stroke-width="1.5"/><circle cx="${X(x)}" cy="${Y(probs[a])}" r="6" fill="${COL[a]}" stroke="#000" stroke-width="2"/><text class="t1" x="${X(x) + 8}" y="${Y(0.3 + i * 0.18) + 4}">${NAME[a]}: log-odds ${fmt(x, 2)} → ${pct(probs[a], 2)}</text>`; });
    s += `<text class="lab" x="${(m.l + W - m.r) / 2}" y="${H - 2}" text-anchor="middle">Log-odds x⊤β (the sum the model adds up) → chance of buying</text>`; return s; });
  window.onCustomer = p => { probs = { ...p }; redraw(); }; $("#lgRec").dispatchEvent(new Event("input"));
}

/* ---------- 12. Small ones for the remaining course ideas ---------- */
function animSmall(D) {
  // law of large numbers: draw the running average from left to right
  $("#llnPlay").onclick = () => { const p = $$("#llnCh path").pop(); if (!p) return; const L = p.getTotalLength(); p.style.transition = "none"; p.style.strokeDasharray = L; p.style.strokeDashoffset = L; p.getBoundingClientRect(); p.style.transition = `stroke-dashoffset ${reduce ? 0 : 6}s linear`; p.style.strokeDashoffset = 0; };
  // Bayes' rule: pick a buyer at random
  const r = rngFrom(88), counts = ARMS.map(a => D.arms[a].h), tot = counts.reduce((a, b) => a + b, 0), armOf = i => i < counts[0] ? 0 : i < counts[0] + counts[1] ? 1 : 2; let tally = [0, 0, 0], pick = -1, timer = 0;
  const redraw = chart($("#bpCh"), (W, H) => { const cols = 34, rows = Math.ceil(tot / cols), cell = Math.min(W / cols, H / rows); let s = ""; for (let i = 0; i < tot; i++) { const cx = (i % cols + 0.5) * cell + (W - cols * cell) / 2, cy = (Math.floor(i / cols) + 0.5) * cell; s += `<circle cx="${cx}" cy="${cy}" r="${i === pick ? cell * 0.55 : cell * 0.32}" fill="${i === pick ? "#fff" : COL[ARMS[armOf(i)]]}" ${i === pick ? `stroke="${COL[ARMS[armOf(i)]]}" stroke-width="3"` : ""}/>`; } return s; });
  const bpRead = () => { const n = tally[0] + tally[1] + tally[2]; $("#bpText").innerHTML = n ? `Picked ${n.toLocaleString()} buyers: ${ARMS.map((a, k) => `<b style="color:${COL[a]}">${pct(tally[k] / n, 0)}</b> ${NAME[a].toLowerCase()}`).join(", ")}.` : `All ${tot} buyers, coloured by the email they got.`; };
  const doPick = () => { pick = Math.floor(r() * tot); tally[armOf(pick)]++; redraw(); bpRead(); };
  $("#bpOne").onclick = () => { clearInterval(timer); doPick(); }; $("#bpMany").onclick = () => { clearInterval(timer); let k = 0; timer = setInterval(() => { for (let i = 0; i < 5; i++) doPick(); if ((k += 5) >= 500) clearInterval(timer); }, 25); }; bpRead();
  // Geometric: wait for the first buyer
  const th = ARMS.map(a => D.arms[a].h / D.arms[a].n), sum = [0, 0, 0]; let tries = 0, stop = null;
  $("#gmGo").onclick = () => { if (stop) stop(); const w = th.map(t => Math.floor(Math.log(r() || 1e-12) / Math.log(1 - t)) + 1); tries++; w.forEach((v, k) => sum[k] += v);
    stop = tween(1100, e => { $("#gmText").innerHTML = ARMS.map((a, k) => `<span style="color:${COL[a]}">${NAME[a]}</span>: customer <b>#${Math.round(w[k] * e).toLocaleString()}</b>${e >= 1 ? " bought" : " …"}`).join("<br>") + (e >= 1 ? `<br><span style="color:var(--ink3)">Average wait over ${tries} ${tries === 1 ? "try" : "tries"}: ${sum.map(v => Math.round(v / tries)).join(" / ")} (theory: ${th.map(t => Math.round(1 / t)).join(" / ")})</span>` : ""); }); };
}
