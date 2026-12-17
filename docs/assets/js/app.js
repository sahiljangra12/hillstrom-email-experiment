/* Hillstrom email experiment: all figures are drawn from the analysis output in assets/data */
"use strict";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const fmt = (x, d = 2) => Number.isFinite(x) ? x.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }) : "–";
const usd = x => "$" + fmt(x, 2), pct = (x, d = 1) => fmt(100 * x, d) + "%";
const ARMS = ["No E-Mail", "Mens E-Mail", "Womens E-Mail"], [CTRL, MEN, WOM] = ARMS;
const NAME = { [CTRL]: "No email", [MEN]: "Men's email", [WOM]: "Women's email" };
const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const COL = { [CTRL]: css("--ctrl"), [MEN]: css("--men"), [WOM]: css("--women") }, INK = css("--ink"), INK2 = css("--ink2"), INK3 = css("--ink3"), GOLD = css("--gold"),
  HI = css("--hi"), BGC = css("--bg"), ON = css("--on"), LINE2 = css("--line2");   // brightest mark, page background, text on a filled shape, strong rule
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- random numbers ---------- */
function rngFrom(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function normal(r) { let u = 0; while (u === 0) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); }
function gammaDraw(r, k) { if (k < 1) return gammaDraw(r, k + 1) * Math.pow(r() || 1e-12, 1 / k); const d = k - 1 / 3, c = 1 / Math.sqrt(9 * d);
  for (;;) { let x, v; do { x = normal(r); v = 1 + c * x; } while (v <= 0); v = v * v * v; const u = r(); if (u < 1 - 0.0331 * x ** 4 || Math.log(u || 1e-300) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v; } }
const betaDraw = (r, a, b) => { const x = gammaDraw(r, a); return x / (x + gammaDraw(r, b)); };
function binomialDraw(r, n, p) { const lq = Math.log(1 - p); let pos = 0, k = 0; for (;;) { pos += Math.floor(Math.log(r() || 1e-300) / lq) + 1; if (pos > n) return k; k++; } }
function lgamma(x) { const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lgamma(1 - x); x -= 1; let a = c[0]; const t = x + 7.5; for (let i = 1; i < 9; i++) a += c[i] / (x + i); return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a); }
const betaPdf = (x, a, b) => Math.exp((a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x) - (lgamma(a) + lgamma(b) - lgamma(a + b)));
const normPdf = x => Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
function pTwoSided(t) { t = Math.abs(t); if (t > 3) return 2 * normPdf(t) / t * (1 - 1 / t ** 2 + 3 / t ** 4); const k = 1 / (1 + 0.2316419 * t), poly = k * (0.31938153 + k * (-0.356563782 + k * (1.781477937 + k * (-1.821255978 + k * 1.330274429)))); return 2 * normPdf(t) * poly; }

/* ---------- small chart kit ---------- */
const sc = (d0, d1, r0, r1) => v => r0 + (v - d0) / (d1 - d0) * (r1 - r0);
const pathOf = pts => pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + "," + p[1].toFixed(1)).join("");
function chart(svg, draw) { const f = () => { const W = svg.clientWidth, H = svg.clientHeight; if (W && H) { svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.innerHTML = draw(W, H); } }; new ResizeObserver(f).observe(svg); f(); return f; }
function ticks(a, b, n = 5) { const s0 = (b - a) / n, p = 10 ** Math.floor(Math.log10(s0)), e = s0 / p, st = (e >= 5 ? 10 : e >= 2 ? 5 : e >= 1 ? 2 : 1) * p, out = []; for (let t = Math.ceil(a / st - 1e-9) * st; t <= b + st * 1e-9; t += st) out.push(+t.toFixed(10)); return out; }
const tipEl = document.createElement("div"); tipEl.className = "tip"; document.body.appendChild(tipEl);
document.addEventListener("mousemove", e => { const t = e.target.closest && e.target.closest("[data-tip]"); if (!t) { tipEl.style.opacity = 0; return; } tipEl.innerHTML = t.dataset.tip; tipEl.style.opacity = 1;
  tipEl.style.left = Math.min(e.clientX + 14, innerWidth - tipEl.offsetWidth - 8) + "px"; tipEl.style.top = Math.min(e.clientY + 14, innerHeight - tipEl.offsetHeight - 8) + "px"; });
function seg(el, options, init, onChange) { let cur = init; el.setAttribute("role", "group");
  el.innerHTML = options.map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${v === init}">${l}</button>`).join("");
  el.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; cur = b.dataset.v; $$("button", el).forEach(x => x.setAttribute("aria-pressed", x === b)); onChange(cur); });
  return { get: () => cur }; }
const table = (el, head, rows) => el.innerHTML = (head ? "<tr>" + head.map((h, i) => `<th${i ? ' class="n"' : ""}>${h}</th>`).join("") + "</tr>" : "") + rows.map(r => "<tr>" + r.map((c, i) => `<td${i ? ' class="n"' : ""}>${c}</td>`).join("") + "</tr>").join("");
const dot = a => `<span class="sw" style="background:${COL[a]};margin:0 8px 0 0"></span>`;

/* ---------- page chrome ---------- */
function chrome() {
  const nav = $(".nav"), on = () => nav.classList.toggle("scrolled", scrollY > 30); addEventListener("scroll", on, { passive: true }); on();
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.08 }); $$(".rv").forEach(el => io.observe(el));
  const secs = $$("section"), rail = document.createElement("nav"); rail.className = "rail"; rail.setAttribute("aria-label", "Section progress");
  rail.innerHTML = secs.map(s => `<a href="#${s.id}" title="${s.dataset.title}" aria-label="${s.dataset.title}"></a>`).join(""); document.body.appendChild(rail);
  const links = $$(".nav-links a"), so = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; const i = secs.indexOf(e.target); $$("a", rail).forEach((a, j) => a.classList.toggle("on", i === j)); links.forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#" + e.target.id)); }), { rootMargin: "-45% 0px -45% 0px" });
  secs.forEach(s => so.observe(s));
  const cio = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; const el = e.target, to = +el.dataset.to, d = +(el.dataset.d || 0); cio.unobserve(el); if (reduce) return;
    const t0 = performance.now(), step = t => { const k = Math.min(1, (t - t0) / 1400), e2 = 1 - (1 - k) ** 3; el.textContent = fmt(to * e2, d); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }), { threshold: 0.6 });
  $$(".cu").forEach(el => cio.observe(el));
}

/* ---------- hero: 3,200 dots (one per 20 customers) are randomized into three arms ---------- */
function hero(D) {
  // Opening: emails drift across the screen; a few get opened, almost none lead to a purchase.
  const cv = $("#heroCanvas"), ctx = cv.getContext("2d"), r = rngFrom(20261207), N = 54, E = [];
  let W = 0, H = 0, raf = 0, last = 0;
  const fresh = (e, anywhere) => { const u = r(); e.x = r(); e.y = anywhere ? r() : 1.08; e.s = 17 + r() * 22; e.v = 0.012 + r() * 0.02; e.ph = r() * 6.28; e.col = [COL[MEN], COL[WOM], COL[CTRL]][Math.floor(r() * 3)]; e.kind = u < 0.03 ? 2 : u < 0.21 ? 1 : 0; return e; };
  for (let i = 0; i < N; i++) E.push(fresh({}, true));
  const size = () => { const dpr = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  function envelope(x, y, w, col, kind, alpha) { const h = w * 0.66; ctx.globalAlpha = alpha; ctx.lineWidth = 1.4; ctx.lineJoin = "round"; ctx.strokeStyle = kind === 2 ? GOLD : col;
    if (kind) { ctx.fillStyle = kind === 2 ? GOLD : col; ctx.globalAlpha = alpha * 0.16; ctx.fillRect(x - w / 2, y - h / 2, w, h); ctx.globalAlpha = alpha; }
    ctx.strokeRect(x - w / 2, y - h / 2, w, h); ctx.beginPath();
    if (kind) { ctx.moveTo(x - w / 2, y - h / 2); ctx.lineTo(x, y - h * 1.05); ctx.lineTo(x + w / 2, y - h / 2); ctx.moveTo(x - w / 2, y - h / 2); ctx.lineTo(x, y + h * 0.08); ctx.lineTo(x + w / 2, y - h / 2); }
    else { ctx.moveTo(x - w / 2, y - h / 2); ctx.lineTo(x, y + h * 0.1); ctx.lineTo(x + w / 2, y - h / 2); }
    ctx.stroke();
    if (kind === 2) { ctx.fillStyle = GOLD; ctx.font = `600 ${Math.round(w * 0.5)}px Barlow, Arial`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("$", x, y + h * 0.16); } }
  function draw(now) { const dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now; ctx.clearRect(0, 0, W, H);
    for (const e of E) { e.y -= e.v * dt * (reduce ? 0 : 1); if (e.y < -0.08) fresh(e, false);
      const x = W * (0.03 + 0.94 * e.x) + Math.sin(now / 1700 + e.ph) * 9, y = H * e.y, edge = Math.min(1, e.y / 0.14, (1.08 - e.y) / 0.2);
      envelope(x, y, e.s, e.col, e.kind, Math.max(0, edge) * (e.kind ? 0.95 : 0.5)); }
    ctx.globalAlpha = 1; if (!reduce && !document.hidden) raf = requestAnimationFrame(draw); }
  size(); addEventListener("resize", () => { size(); if (reduce) draw(performance.now()); });
  const vis = new IntersectionObserver(es => { cancelAnimationFrame(raf); last = 0; if (es[0].isIntersecting) raf = requestAnimationFrame(draw); }); vis.observe(cv);

  // The inbox: promotional emails keep arriving. Senders and subjects are made up.
  const MAIL = [["Corner Clothing Co.", "Men's jackets: 20% off this week"], ["City Shoe Store", "Your size is back in stock"], ["Weekend Outdoor Gear", "Last chance: free shipping ends tonight"], ["Corner Clothing Co.", "New in: women's spring collection"],
    ["Daily Coffee Club", "Double points on every order today"], ["Home and Garden Deals", "Up to 40% off, this weekend only"], ["City Shoe Store", "We picked these for you"], ["Travel Bag Outlet", "Flash sale starts now"],
    ["Corner Clothing Co.", "Still thinking it over? Your cart is waiting"], ["Book Corner", "New arrivals you may like"], ["Weekend Outdoor Gear", "Members get early access"], ["Daily Coffee Club", "A treat for your Monday"]];
  const list = $("#ibList"), tints = [COL[MEN], COL[WOM], GOLD, COL[CTRL]]; let got = 0, opened = 0, bought = 0, timer = 0, seen = false;
  const count = () => { $("#ibGot").textContent = got; $("#ibOpen").textContent = opened; $("#ibBuy").textContent = bought; $("#ibNew").textContent = (got - opened) + " new"; };
  function arrive() { const [from, subj] = MAIL[got % MAIL.length], k = ++got, row = document.createElement("div"); row.className = "ib-row";
    row.innerHTML = `<i style="background:${tints[k % 4]}">${from[0]}</i><div><b>${from}</b><span>${subj}</span></div><em></em>`; list.prepend(row); while (list.children.length > 7) list.lastChild.remove();
    const willBuy = k % 40 === 11, willOpen = willBuy || k % 6 === 4;
    if (willOpen) setTimeout(() => { opened++; row.classList.add("op"); row.lastChild.textContent = "Opened"; count(); }, reduce ? 0 : 900);
    if (willBuy) setTimeout(() => { bought++; row.classList.remove("op"); row.classList.add("buy"); row.lastChild.textContent = "Bought"; count(); }, reduce ? 0 : 2100);
    count(); }
  const play = () => { clearInterval(timer); list.innerHTML = ""; got = opened = bought = 0; count(); if (reduce) { for (let i = 0; i < 12; i++) arrive(); return; } arrive(); timer = setInterval(arrive, 1100); };
  new IntersectionObserver(es => { if (es[0].isIntersecting) { if (!seen) { seen = true; play(); } else if (!reduce) { clearInterval(timer); timer = setInterval(arrive, 1100); } } else clearInterval(timer); }, { threshold: 0.25 }).observe($("#intro"));
  const replay = () => { const h = $("#hook"), c = h.cloneNode(true); h.replaceWith(c); play(); }; window.replayOpening = replay;
  $("#heroFlip").onclick = () => { $("#intro").scrollIntoView({ behavior: "instant" }); replay(); };
}

/* ---------- 01 design ---------- */
function design(R) {
  const vars = [["recency", "Months since last purchase"], ["history", "Past spend"], ["newbie", "New customer"], ["mens", "Bought men's before"], ["womens", "Bought women's before"]];
  chart($("#balCh"), (W, H) => { const m = { l: Math.min(240, W * 0.45), r: 16, t: 14, b: 34 }, X = sc(-2.6, 2.6, m.l, W - m.r), rh = (H - m.t - m.b) / vars.length; let s = "";
    s += `<rect x="${X(-1.96)}" y="${m.t}" width="${X(1.96) - X(-1.96)}" height="${H - m.t - m.b}" fill="${HI}" opacity=".04"/>`;
    for (const v of [-1.96, 0, 1.96]) s += `<line class="${v ? "axis" : "grid"}" x1="${X(v)}" x2="${X(v)}" y1="${m.t}" y2="${H - m.b}" ${v ? 'stroke-dasharray="4 4"' : ""}/><text x="${X(v)}" y="${H - m.b + 18}" text-anchor="middle">${v}</text>`;
    vars.forEach(([k, lab], i) => { const y = m.t + rh * (i + 0.5); s += `<text class="t1" x="${m.l - 14}" y="${y + 4}" text-anchor="end">${lab}</text><line class="grid" x1="${m.l}" x2="${W - m.r}" y1="${y}" y2="${y}"/>`;
      for (const a of [MEN, WOM]) { const t = R.balance_t[`${k}|${a}`]; s += `<circle cx="${X(t)}" cy="${y + (a === MEN ? -5 : 5)}" r="6" fill="${COL[a]}" stroke="${BGC}" stroke-width="2" data-tip="<b>${NAME[a]}</b> vs no email<br>${lab}: T = ${fmt(t, 2)}"/>`; } });
    s += `<text class="lab" x="${(m.l + W - m.r) / 2}" y="${H - 2}" text-anchor="middle">T statistic</text>`; return s; });
  table($("#armTable"), ["Arm", "Customers", "Visited", "Bought", "Buyers", "Revenue / customer", "Spend / buyer"], ARMS.map(a => { const x = R.arms[a]; return [dot(a) + NAME[a], x.n.toLocaleString(), pct(x.visit_rate), pct(x.conv_rate, 2), x.conversions, usd(x.revenue_per_customer), usd(x.basket)]; }));
}

/* ---------- 02 revenue test ---------- */
function q1(R, D) {
  const w = R.welch;
  chart($("#bellCh"), (W, H) => { const m = { l: 14, r: 14, t: 26, b: 34 }, X = sc(-4, 6.2, m.l, W - m.r), Y = sc(0, 0.42, H - m.b, m.t); let s = "";
    const curve = (a, b) => { const p = []; for (let x = a; x <= b + 1e-9; x += 0.05) p.push([X(x), Y(normPdf(x))]); return p; };
    for (const [a, b] of [[-4, -1.96], [1.96, 6.2]]) { const p = curve(a, b); s += `<path d="${pathOf(p)}L${X(b)},${Y(0)}L${X(a)},${Y(0)}Z" fill="${css("--bad")}" opacity=".28"/>`; }
    s += `<path d="${pathOf(curve(-4, 6.2))}" fill="none" stroke="${INK}" stroke-width="2"/><line class="axis" x1="${m.l}" x2="${W - m.r}" y1="${Y(0)}" y2="${Y(0)}"/>`;
    for (const t of [-4, -2, 0, 2, 4, 6]) s += `<text x="${X(t)}" y="${H - m.b + 18}" text-anchor="middle">${t}</text>`;
    s += `<text x="${X(0)}" y="${Y(0.1)}" text-anchor="middle" class="lab">95% of luck</text><text x="${X(-3)}" y="${Y(0.06)}" text-anchor="middle" class="lab" fill="${css("--bad")}">reject</text>`;
    [[w[1], WOM, 0.19], [w[0], MEN, 0.31]].forEach(([r, a, h]) => { s += `<line x1="${X(r.t)}" x2="${X(r.t)}" y1="${Y(0)}" y2="${Y(h)}" stroke="${COL[a]}" stroke-width="2"/><circle cx="${X(r.t)}" cy="${Y(h)}" r="6" fill="${COL[a]}" stroke="${BGC}" stroke-width="2"/><text class="t1" x="${X(r.t) - 10}" y="${Y(h) + 4}" text-anchor="end">${NAME[a]} · T = ${fmt(r.t, 2)}</text>`; });
    s += `<text class="lab" x="${(m.l + W - m.r) / 2}" y="${H - 2}" text-anchor="middle">Test statistic, in standard errors</text>`; return s; });
  const full = R.arms[CTRL].n, wi = $("#wiN"), nAt = v => Math.round(Math.exp(Math.log(500) + (Math.log(full) - Math.log(500)) * v / 100)); let nNow = full;
  const at = r => { const se = r.se * Math.sqrt(full / nNow); return { diff: r.diff, se, t: r.diff / se, lo: r.diff - 1.96 * se, hi: r.diff + 1.96 * se }; };
  const drawCi = chart($("#ciCh"), (W, H) => { const rows = [[at(w[0]), MEN], [at(w[1]), WOM]], lo = Math.min(-0.1, ...rows.map(r => r[0].lo)) - 0.05, hi = Math.max(1.2, ...rows.map(r => r[0].hi)) + 0.05;
    const m = { l: 150, r: 80, t: 12, b: 36 }, X = sc(lo, hi, m.l, W - m.r); let s = "";
    for (const t of ticks(lo, hi, 5)) s += `<text x="${X(t)}" y="${H - m.b + 18}" text-anchor="middle">$${fmt(t, 2)}</text><line class="grid" x1="${X(t)}" x2="${X(t)}" y1="${m.t}" y2="${H - m.b}"/>`;
    s += `<line x1="${X(0)}" x2="${X(0)}" y1="${m.t}" y2="${H - m.b}" stroke="${INK}" stroke-width="1.5"/>`;
    rows.forEach(([r, a], i) => { const y = m.t + (H - m.t - m.b) * (i + 0.5) / 2, sig = r.lo > 0; s += `<text class="t1" x="${m.l - 14}" y="${y + 4}" text-anchor="end">${NAME[a]}</text><line x1="${X(r.lo)}" x2="${X(r.hi)}" y1="${y}" y2="${y}" stroke="${COL[a]}" stroke-width="2" ${sig ? "" : 'stroke-dasharray="5 4"'}/>` +
      `<circle cx="${X(r.diff)}" cy="${y}" r="7" fill="${COL[a]}" stroke="${BGC}" stroke-width="2" data-tip="<b>${NAME[a]}</b><br>lift ${usd(r.diff)} · SE ${fmt(r.se, 3)}<br>95% CI [${fmt(r.lo)}, ${fmt(r.hi)}]<br>T = ${fmt(r.t)}"/><text class="t1" x="${X(r.hi) + 10}" y="${y + 4}">${sig ? "+" + usd(r.diff) : "not significant"}</text>`; });
    s += `<text class="lab" x="${(m.l + W - m.r) / 2}" y="${H - 2}" text-anchor="middle">Extra revenue per customer vs no email</text>`; return s; });
  const wiUpd = () => { nNow = nAt(+wi.value); const a = at(w[0]), b = at(w[1]), k = (a.lo > 0) + (b.lo > 0); $("#wiNv").textContent = nNow.toLocaleString(); $("#wiTm").textContent = fmt(a.t); $("#wiTw").textContent = fmt(b.t); $("#wiV").textContent = k === 2 ? "Both" : k === 1 ? "Men's only" : "Neither"; $("#wiV").style.color = k === 2 ? css("--ok") : k ? GOLD : css("--bad"); drawCi(); };
  wi.oninput = wiUpd; $("#wiReset").onclick = () => { wi.value = 100; wiUpd(); }; wiUpd();
  const cov = D.foundations.coverage, ns = Object.keys(cov).map(Number).sort((a, b) => a - b);
  chart($("#covCh"), (W, H) => { const m = { l: 44, r: 14, t: 26, b: 36 }, Y = sc(0, 1, H - m.b, m.t), bw = (W - m.l - m.r) / ns.length; let s = "";
    for (const t of [0, 0.5, 1]) s += `<line class="grid" x1="${m.l}" x2="${W - m.r}" y1="${Y(t)}" y2="${Y(t)}"/><text x="${m.l - 8}" y="${Y(t) + 4}" text-anchor="end">${t * 100}%</text>`;
    ns.forEach((n, i) => { const v = cov[n], x = m.l + bw * i + bw * 0.5 - 12; s += `<path d="M${x},${Y(0)}V${Y(v) + 4}q0,-4 4,-4h16q4,0 4,4V${Y(0)}Z" fill="${v > 0.93 ? css("--ok") : INK2}" data-tip="n = ${n.toLocaleString()}<br>covers the truth ${pct(v, 0)} of the time"/><text class="t1" x="${x + 12}" y="${Y(v) - 8}" text-anchor="middle">${pct(v, 0)}</text><text x="${x + 12}" y="${H - m.b + 18}" text-anchor="middle">n = ${n.toLocaleString()}</text>`; });
    s += `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(0.95)}" y2="${Y(0.95)}" stroke="${GOLD}" stroke-dasharray="5 4"/><text x="${m.l + 6}" y="${Y(0.95) - 6}" fill="${GOLD}" class="lab">promised 95%</text>`; return s; });
}

/* ---------- 03 multiple testing ---------- */
function alarms(D) {
  const M = D.multiple_tests, P = M.p, K = M.labels.length; let i = -1, seen = 0, any = 0, timer = 0;
  $("#mtRate").textContent = pct(M.per_test_rate); $("#mtInd").textContent = pct(M.fwer_independent, 0); $("#mtFwer").textContent = pct(M.fwer, 0); $("#mtBon").textContent = pct(M.bonferroni_fwer);
  const lx = p => Math.log10(Math.max(p, 0.001));
  const redraw = chart($("#mtCh"), (W, H) => { const m = { l: Math.min(250, W * 0.46), r: 16, t: 22, b: 34 }, X = sc(-3, 0, m.l, W - m.r), rh = (H - m.t - m.b) / K, ps = i < 0 ? null : P[i]; let s = "";
    s += `<rect x="${m.l}" y="${m.t}" width="${X(lx(0.05)) - m.l}" height="${H - m.t - m.b}" fill="${COL[WOM]}" opacity=".09"/><line x1="${X(lx(0.05))}" x2="${X(lx(0.05))}" y1="${m.t - 6}" y2="${H - m.b}" stroke="${COL[WOM]}" stroke-width="2"/><text x="${X(lx(0.05))}" y="${m.t - 10}" text-anchor="middle" fill="${COL[WOM]}" font-weight="600">p = 0.05</text>`;
    for (const t of [0.001, 0.01, 0.1, 1]) s += `<text x="${X(lx(t))}" y="${H - m.b + 18}" text-anchor="middle">${t}</text>`;
    M.labels.forEach((lab, k) => { const y = m.t + rh * (k + 0.5), hit = ps && ps[k] < 0.05; s += `<text x="${m.l - 12}" y="${y + 4}" text-anchor="end" ${hit ? `class="t1" font-weight="600"` : ""}>${lab}</text><line class="grid" x1="${m.l}" x2="${W - m.r}" y1="${y}" y2="${y}"/>`;
      if (ps) s += `<circle cx="${X(lx(ps[k]))}" cy="${y}" r="${hit ? 6.5 : 4.5}" fill="${hit ? COL[WOM] : INK2}" stroke="${BGC}" stroke-width="2" data-tip="${lab}<br>p = ${fmt(ps[k], 3)}${hit ? "<br><b>False alarm</b>" : ""}"/>`; });
    s += `<text class="lab" x="${(m.l + W - m.r) / 2}" y="${H - 2}" text-anchor="middle">p-value (log scale)</text>`; return s; });
  const next = () => { i = (i + 1) % P.length; const hits = P[i].filter(p => p < 0.05).length; seen++; if (hits) any++; $("#mtHits").textContent = hits; $("#mtSeen").textContent = seen; $("#mtAny").textContent = pct(any / seen, 0); redraw(); };
  $("#mtNew").onclick = () => { clearInterval(timer); next(); };
  $("#mtAuto").onclick = () => { clearInterval(timer); i = -1; seen = 0; any = 0; let c = 0; timer = setInterval(() => { next(); if (++c >= P.length) clearInterval(timer); }, reduce ? 0 : 70); };
  next();
  const fk = $("#fwK"), fa = $("#fwA");
  const drawFw = chart($("#fwCh"), (W, H) => { const k = +fk.value, a = +fa.value / 100, m = { l: 46, r: 16, t: 14, b: 36 }, X = sc(1, 50, m.l, W - m.r), Y = sc(0, 1, H - m.b, m.t), f = j => 1 - (1 - a) ** j; let s = "";
    for (const t of [0, 0.5, 1]) s += `<line class="grid" x1="${m.l}" x2="${W - m.r}" y1="${Y(t)}" y2="${Y(t)}"/><text x="${m.l - 8}" y="${Y(t) + 4}" text-anchor="end">${t * 100}%</text>`;
    for (const t of [1, 10, 20, 30, 40, 50]) s += `<text x="${X(t)}" y="${H - m.b + 18}" text-anchor="middle">${t}</text>`;
    const pts = []; for (let j = 1; j <= 50; j++) pts.push([X(j), Y(f(j))]);
    s += `<path d="${pathOf(pts)}" fill="none" stroke="${INK}" stroke-width="2"/><line x1="${X(k)}" x2="${X(k)}" y1="${Y(0)}" y2="${Y(f(k))}" stroke="${COL[WOM]}" stroke-width="2"/><circle cx="${X(k)}" cy="${Y(f(k))}" r="7" fill="${COL[WOM]}" stroke="${BGC}" stroke-width="2"/>`;
    s += `<circle cx="${X(20)}" cy="${Y(M.fwer)}" r="6" fill="${GOLD}" stroke="${BGC}" stroke-width="2" data-tip="Our 20 correlated tests<br>measured ${pct(M.fwer, 0)} over 1,000 splits (at α = 0.05)"/><text x="${X(20) + 10}" y="${Y(M.fwer) + 16}" fill="${GOLD}">ours, measured</text>`;
    s += `<text class="lab" x="${(m.l + W - m.r) / 2}" y="${H - 2}" text-anchor="middle">Number of tests</text>`; return s; });
  const fwUpd = () => { const k = +fk.value, a = +fa.value / 100; $("#fwKv").textContent = k; $("#fwAv").textContent = fmt(a, 2); $("#fwP").textContent = pct(1 - (1 - a) ** k, 0); $("#fwB").textContent = (a / k).toPrecision(2); drawFw(); };
  fk.oninput = fa.oninput = fwUpd; fwUpd();
}

/* ---------- 04 bootstrap ---------- */
function q2(R, D) {
  const dec = R.bootstrap, row = (a, k, lab) => { const o = dec[a][k]; return [lab, "×" + fmt(o.obs), `[${fmt(o.lo)}, ${fmt(o.hi)}]`]; };
  $("#decTable").innerHTML = [MEN, WOM].map(a => `<tr><th colspan="3" style="padding-top:12px">${dot(a)}${NAME[a]} vs no email</th></tr>` + [row(a, "revenue_ratio", "Revenue per customer"), row(a, "buyer_ratio", "<b>Buyers</b>"), row(a, "basket_ratio", "Spend per buyer")].map(r => `<tr><td>${r[0]}</td><td class="n">${r[1]}</td><td class="n">${r[2]}</td></tr>`).join("")).join("");
  const spend = D.buyer_spend, armSeg = seg($("#bsArm"), [[MEN, "Men's email"], [WOM, "Women's email"]], MEN, () => run());
  let reps = { rev: [], buy: [], bas: [] }, raf = 0, seed = 1, strip = null;
  const KEYS = [["rev", "Revenue per customer"], ["buy", "Buyers"], ["bas", "Spend per buyer"]];
  const redraw = chart($("#bsCh"), (W, H) => { const a = armSeg.get(), m = { l: 16, r: 16, t: 8, b: 30 }, ph = (H - m.t - m.b) / 3, x0 = 0.5, x1 = 3.3, X = sc(x0, x1, m.l, W - m.r), nb = 70; let s = "";
    KEYS.forEach(([k, lab], j) => { const top = m.t + ph * j, base = top + ph - 14, v = reps[k], bins = new Array(nb).fill(0); for (const x of v) { const b = Math.floor((x - x0) / (x1 - x0) * nb); if (b >= 0 && b < nb) bins[b]++; }
      const mx = Math.max(1, ...bins), bw = (W - m.l - m.r) / nb;
      s += `<line class="axis" x1="${m.l}" x2="${W - m.r}" y1="${base}" y2="${base}"/><line x1="${X(1)}" x2="${X(1)}" y1="${top + 8}" y2="${base}" stroke="${INK}" stroke-dasharray="4 4" opacity=".7"/>`;
      bins.forEach((c, b) => { if (c) { const h = c / mx * Math.max(6, ph - 44); s += `<rect x="${m.l + b * bw + 0.5}" y="${base - h}" width="${Math.max(1, bw - 1)}" height="${h}" fill="${k === "bas" ? INK2 : COL[a]}"/>`; } });
      s += `<text class="lab t1" x="${W - m.r}" y="${top + 20}" text-anchor="end">${lab}</text>`;
      if (v.length > 50) { const so = [...v].sort((p, q) => p - q), lo = so[Math.floor(0.025 * so.length)], hi = so[Math.floor(0.975 * so.length)]; s += `<line x1="${X(lo)}" x2="${X(hi)}" y1="${base + 5}" y2="${base + 5}" stroke="${GOLD}" stroke-width="3"/><text x="${W - m.r}" y="${top + 38}" text-anchor="end" fill="${GOLD}">95%: ${fmt(lo)} to ${fmt(hi)}</text>`; } });
    for (const t of [0.5, 1, 1.5, 2, 2.5, 3]) s += `<text x="${X(t)}" y="${H - 8}" text-anchor="middle">×${t}</text>`; return s; });
  function one(r, a) { const o = {}; for (const arm of [CTRL, a]) { const n = D.arms[arm].n, k = binomialDraw(r, n, D.arms[arm].h / n), sp = spend[arm]; let t = 0; for (let i = 0; i < k; i++) t += sp[Math.floor(r() * sp.length)]; o[arm] = { rate: k / n, bas: t / Math.max(1, k) }; }
    const buy = o[a].rate / o[CTRL].rate, bas = o[a].bas / o[CTRL].bas; return { buy, bas, rev: buy * bas }; }
  function read() { const a = armSeg.get(), n = reps.rev.length, med = k => { const s = [...reps[k]].sort((p, q) => p - q); return s.length ? s[Math.floor(s.length / 2)] : NaN; };
    $("#bsRead").innerHTML = `<div><b>${n.toLocaleString()}</b><span>Resamples</span></div><div><b>×${fmt(med("rev"))}</b><span>Revenue</span></div><div><b style="color:${COL[a]}">×${fmt(med("buy"))}</b><span>Buyers</span></div><div><b>×${fmt(med("bas"))}</b><span>Spend per buyer</span></div>`; }
  function run() { cancelAnimationFrame(raf); if (strip) strip.reset(); const a = armSeg.get(), r = rngFrom(4242 + 31 * seed++), B = 2000; reps = { rev: [], buy: [], bas: [] };
    const step = () => { const chunk = reduce ? B : 40; for (let i = 0; i < chunk && reps.rev.length < B; i++) { const o = one(r, a); reps.rev.push(o.rev); reps.buy.push(o.buy); reps.bas.push(o.bas); } redraw(); read(); if (reps.rev.length < B) raf = requestAnimationFrame(step); }; step(); }
  $("#bsRun").onclick = run;
  strip = animBootStrip(D, () => armSeg.get(), o => { cancelAnimationFrame(raf); reps.rev.push(o.rev); reps.buy.push(o.buy); reps.bas.push(o.bas); redraw(); read(); });
  let started = false; new IntersectionObserver((es, ob) => { if (es[0].isIntersecting && !started) { started = true; run(); ob.disconnect(); } }, { threshold: 0.3 }).observe($("#bsCh"));
  const rb = D.spend_robustness, keys = ["all data", "drop top 5 each", "drop top 10 each", "drop top 25 each", "cap at $300", "cap at $200", "cap at $100"];
  chart($("#robCh"), (W, H) => { const m = { l: 46, r: 12, t: 30, b: 56 }, Y = sc(0, 0.85, H - m.b, m.t), gw = (W - m.l - m.r) / keys.length, bw = Math.min(26, gw * 0.3); let s = "";
    for (const t of [0, 0.2, 0.4, 0.6, 0.8]) s += `<line class="grid" x1="${m.l}" x2="${W - m.r}" y1="${Y(t)}" y2="${Y(t)}"/><text x="${m.l - 8}" y="${Y(t) + 4}" text-anchor="end">$${fmt(t, 1)}</text>`;
    keys.forEach((k, i) => { const cx = m.l + gw * (i + 0.5); [MEN, WOM].forEach((a, j) => { const v = rb[a][k], x = cx + (j ? 1 : -bw - 1); s += `<path d="M${x},${Y(0)}V${Y(v) + 4}q0,-4 4,-4h${bw - 8}q4,0 4,4V${Y(0)}Z" fill="${COL[a]}" data-tip="<b>${NAME[a]}</b> · ${k}<br>lift ${usd(v)} per customer"/>`; if (W > 560) s += `<text x="${x + bw / 2}" y="${Y(v) - 6}" text-anchor="middle" font-size="11">${fmt(v, 2)}</text>`; });
      const [l1, l2] = k.replace(" each", "").replace("drop top", "drop top|").replace("cap at", "cap at|").replace("all data", "all|data").split("|"); s += `<text x="${cx}" y="${H - m.b + 18}" text-anchor="middle">${l1}</text><text x="${cx}" y="${H - m.b + 33}" text-anchor="middle">${l2 || ""}</text>`; });
    s += `<circle cx="${m.l + 6}" cy="12" r="5" fill="${COL[MEN]}"/><text class="t1" x="${m.l + 18}" y="16">Men's email</text><circle cx="${m.l + 116}" cy="12" r="5" fill="${COL[WOM]}"/><text class="t1" x="${m.l + 128}" y="16">Women's email</text>`; return s; });
}

/* ---------- 05 posteriors ---------- */
function q3(R, D) {
  const po = R.posterior, ps = R.prior_sensitivity, key = "Mens E-Mail > Womens E-Mail";
  table($("#postTable"), ["Arm", "Posterior", "Mean rate", "95% credible"], ARMS.map(a => [dot(a) + NAME[a], `Beta(${po[a].a}, ${po[a].b})`, pct(po[a].mean, 2), `[${pct(po[a].lo, 2)}, ${pct(po[a].hi, 2)}]`]));
  $("#postTable").insertAdjacentHTML("beforeend", `<tr><th colspan="4" style="padding-top:16px">P(men's &gt; women's) under each prior</th></tr>` + Object.entries(ps).map(([p, v]) => `<tr><td colspan="3">${p}</td><td class="n">${fmt(v[key], 4)}</td></tr>`).join(""));
  const prior = seg($("#poPrior"), [["u", "Flat prior"], ["s", "Sceptical prior"]], "u", () => upd()), slider = $("#poN"), full = D.arms[CTRL].n;
  const nAt = v => Math.round(Math.exp(Math.log(50) + (Math.log(full) - Math.log(50)) * v / 100)); let P = {};
  const redraw = chart($("#poCh"), (W, H) => { if (!P[CTRL]) return ""; const m = { l: 16, r: 16, t: 18, b: 40 }, x1 = 0.03, X = sc(0, x1, m.l, W - m.r), G = 400, curves = {}; let mx = 0;
    for (const a of ARMS) { const [al, be] = P[a]; curves[a] = []; for (let i = 1; i < G; i++) { const x = x1 * i / G, y = betaPdf(x, al, be); curves[a].push([x, y]); if (y > mx) mx = y; } }
    const Y = sc(0, mx * 1.08, H - m.b, m.t); let s = `<line class="axis" x1="${m.l}" x2="${W - m.r}" y1="${Y(0)}" y2="${Y(0)}"/>`;
    for (const t of [0, 0.005, 0.01, 0.015, 0.02, 0.025, 0.03]) s += `<text x="${X(t)}" y="${H - m.b + 18}" text-anchor="middle">${fmt(t * 100, 1)}%</text><line class="grid" x1="${X(t)}" x2="${X(t)}" y1="${m.t}" y2="${H - m.b}"/>`;
    for (const a of ARMS) { const pts = curves[a].map(([x, y]) => [X(x), Y(y)]), pk = curves[a].reduce((b, c) => c[1] > b[1] ? c : b); s += `<path d="${pathOf(pts)}L${X(x1)},${Y(0)}L${X(0)},${Y(0)}Z" fill="${COL[a]}" opacity=".16"/><path d="${pathOf(pts)}" fill="none" stroke="${COL[a]}" stroke-width="2"/><text class="t1 lab" x="${Math.min(W - m.r - 4, X(pk[0]) + 8)}" y="${Math.max(m.t + 10, Y(pk[1]) - 6)}" fill="${COL[a]}">${NAME[a]}</text>`; }
    s += `<text class="lab" x="${(m.l + W - m.r) / 2}" y="${H - 2}" text-anchor="middle">θ, the chance that a customer buys</text>`; return s; });
  function upd() { const n = nAt(+slider.value), [a0, b0] = prior.get() === "u" ? [1, 1] : [29, 4971];
    for (const a of ARMS) { const N = Math.round(D.arms[a].n * n / full), h = Math.round(D.arms[a].h * n / full); P[a] = [a0 + h, b0 + N - h]; }
    const r = rngFrom(99), M = 20000; let mw = 0, mc = 0; for (let i = 0; i < M; i++) { const m = betaDraw(r, ...P[MEN]); if (m > betaDraw(r, ...P[WOM])) mw++; if (m > betaDraw(r, ...P[CTRL])) mc++; }
    const show = p => p >= 0.99995 ? "> 0.9999" : fmt(p, p > 0.99 ? 4 : 2);
    $("#poNv").textContent = n.toLocaleString(); $("#poP").textContent = show(mw / M); $("#poPc").textContent = show(mc / M); redraw(); }
  slider.oninput = upd; let timer = 0;
  $("#poPlay").onclick = () => { clearInterval(timer); let v = 0; slider.value = 0; upd(); timer = setInterval(() => { v += 2; slider.value = v; upd(); if (v >= 100) clearInterval(timer); }, 90); };
  upd();
}

/* ---------- 06 logistic ---------- */
function q4(R, D, A) {
  const ho = R.logistic_holdout; $("#hoAcc").textContent = pct(ho.accuracy_model, 2); $("#hoLL").textContent = fmt(ho.logloss_model, 4); $("#hoLL0").textContent = fmt(ho.logloss_baseline, 4); $("#hoAuc").textContent = fmt(ho.auc_model, 2); $("#hoRec").textContent = pct(ho.top10_recall, 0); $("#hoLift").textContent = fmt(ho.top10_lift, 1) + "×";
  const show = ["men's email", "women's email", "new customer", "log(1 + past spend)", "recency (months)", "women's email x men's only", "women's email x women's only"];
  table($("#orTable"), ["Term", "Odds ratio", "95% interval"], R.logistic.coef.filter(c => show.includes(c.term)).map(c => [c.term.replace(" x ", " × "), fmt(c.odds_ratio), `[${fmt(c.or_lo)}, ${fmt(c.or_hi)}]`]));
  const be = Object.fromEntries(D.logistic.names.map((n, i) => [n, D.logistic.beta[i]]));
  const past = seg($("#lgPast"), [["m", "Men's only"], ["w", "Women's only"], ["b", "Both"]], "m", () => upd()), nw = seg($("#lgNew"), [["0", "Returning"], ["1", "New"]], "0", () => upd()), ch = seg($("#lgChan"), [["phone", "Phone"], ["web", "Web"], ["multi", "Multichannel"]], "web", () => upd());
  const rec = $("#lgRec"), hist = $("#lgHist"); let probs = {};
  const predict = arm => { let z = be.intercept + (past.get() === "m" ? be["past: men's only"] : past.get() === "w" ? be["past: women's only"] : 0) + (+nw.get()) * be["new customer"] + Math.log(1 + +hist.value) * be["log(1 + past spend)"] + (+rec.value) * be["recency (months)"] + (ch.get() === "web" ? be["channel: web"] : ch.get() === "multi" ? be["channel: multichannel"] : 0);
    if (arm === MEN) z += be["men's email"] + (past.get() === "m" ? be["men's email x men's only"] : past.get() === "w" ? be["men's email x women's only"] : 0);
    if (arm === WOM) z += be["women's email"] + (past.get() === "m" ? be["women's email x men's only"] : past.get() === "w" ? be["women's email x women's only"] : 0);
    return 1 / (1 + Math.exp(-z)); };
  const redraw = chart($("#lgCh"), (W, H) => { if (!(CTRL in probs)) return ""; const m = { l: 140, r: 90, t: 10, b: 14 }, mx = Math.max(0.03, ...Object.values(probs)) * 1.1, X = sc(0, mx, m.l, W - m.r), rh = (H - m.t - m.b) / 3; let s = `<line class="axis" x1="${m.l}" x2="${m.l}" y1="${m.t}" y2="${H - m.b}"/>`;
    ARMS.forEach((a, i) => { const y = m.t + rh * i + rh * 0.25, h = rh * 0.5, w = Math.max(2, X(probs[a]) - m.l); s += `<text class="t1" x="${m.l - 14}" y="${y + h / 2 + 4}" text-anchor="end">${NAME[a]}</text><path d="M${m.l},${y}h${Math.max(0, w - 4)}q4,0 4,4v${h - 8}q0,4 -4,4H${m.l}Z" fill="${COL[a]}"/><text class="t1" x="${m.l + w + 10}" y="${y + h / 2 + 5}" font-size="15" font-weight="600">${pct(probs[a], 2)}</text>`; }); return s; });
  function upd() { for (const a of ARMS) probs[a] = predict(a); if (window.onCustomer) window.onCustomer(probs); $("#lgRecV").textContent = rec.value; $("#lgHistV").textContent = "$" + (+hist.value).toLocaleString(); redraw();
    $("#lgText").innerHTML = `Predicted chance of buying in two weeks. For this customer the men's email multiplies it by <b>${fmt(probs[MEN] / probs[CTRL], 1)}</b> and the women's email by <b>${fmt(probs[WOM] / probs[CTRL], 1)}</b>. These are model predictions for a type of customer, not forecasts for one person.`; }
  rec.oninput = hist.oninput = upd; upd();
  const pred = D.logistic.pred, groups = [...new Set(pred.map(p => p.group))];
  chart($("#grpCh"), (W, H) => { const m = { l: 46, r: 12, t: 30, b: 34 }, mx = Math.max(...pred.map(p => p.p_hi)) * 1.08, Y = sc(0, mx, H - m.b, m.t), gw = (W - m.l - m.r) / groups.length, bw = Math.min(40, gw * 0.2); let s = "";
    for (const t of ticks(0, mx, 4)) s += `<line class="grid" x1="${m.l}" x2="${W - m.r}" y1="${Y(t)}" y2="${Y(t)}"/><text x="${m.l - 8}" y="${Y(t) + 4}" text-anchor="end">${fmt(t * 100, 1)}%</text>`;
    groups.forEach((g, i) => { const cx = m.l + gw * (i + 0.5); s += `<text class="t1" x="${cx}" y="${H - m.b + 20}" text-anchor="middle">Past: ${g.toLowerCase()}</text>`;
      ARMS.forEach((a, j) => { const p = pred.find(q => q.group === g && q.arm === a), x = cx + (j - 1.5) * (bw + 2) + 1; s += `<path d="M${x},${Y(0)}V${Y(p.p) + 4}q0,-4 4,-4h${bw - 8}q4,0 4,4V${Y(0)}Z" fill="${COL[a]}" data-tip="<b>${NAME[a]}</b> · past: ${g}<br>${pct(p.p, 2)} [${pct(p.p_lo, 2)}, ${pct(p.p_hi, 2)}]"/><line x1="${x + bw / 2}" x2="${x + bw / 2}" y1="${Y(p.p_lo)}" y2="${Y(p.p_hi)}" stroke="${INK}" stroke-width="1.5"/>`;
        const raw = A.q4.raw_rates.find(q => q.group === g && q.arm === a), ry = Y(raw.rate), rx = x + bw / 2; s += `<path d="M${rx},${ry - 6}l6,6l-6,6l-6,-6Z" fill="${HI}" stroke="${BGC}" stroke-width="1.5" data-tip="<b>Raw data</b> · ${NAME[a]} · past: ${g}<br>${raw.buyers} buyers of ${raw.n.toLocaleString()} = ${pct(raw.rate, 2)}"/>`; }); });
    s += `<path d="M${W - 150},6l6,6l-6,6l-6,-6Z" fill="${HI}"/><text class="t1" x="${W - 138}" y="16">raw rate in the data</text>`;
    ARMS.forEach((a, j) => s += `<circle cx="${m.l + 6 + j * 118}" cy="12" r="5" fill="${COL[a]}"/><text class="t1" x="${m.l + 18 + j * 118}" y="16">${NAME[a]}</text>`); return s; });
}

/* ---------- 07 deep dive ---------- */
function deep(D) {
  const F = D.foundations, A = F.arms;
  table($("#ddModels"), ["", "No email", "Men's", "Women's"], [["θ̂", ...ARMS.map(a => pct(A[a].theta, 2))], ["SD of buyers, Binomial", ...ARMS.map(a => fmt(A[a].sd_binom, 1))], ["SD of buyers, Poisson", ...ARMS.map(a => fmt(A[a].sd_poisson, 1))], ["Customers until first buyer", ...ARMS.map(a => fmt(A[a].geom_mean, 0))]]);
  table($("#ddBayes"), ["Arm", "P(arm)", "P(arm | bought)"], ARMS.map(a => [dot(a) + NAME[a], pct(F.p_arm[a]), `<b>${pct(F.bayes_rule[a])}</b>`]));
  table($("#ddTails"), ["Event", "Bound", "Actual"], [...F.tails.markov.slice(0, 3).map(r => [`Spend ≥ $${r.a}`, "≤ " + pct(r.bound, 2), pct(r.actual, 2)]), ...F.tails.chebyshev.slice(0, 2).map(r => [`|X − μ| ≥ ${r.k} SD`, "≤ " + pct(r.bound, 1), pct(r.actual, 2)])]);
  const L = F.lln;
  chart($("#llnCh"), (W, H) => { const m = { l: 46, r: 16, t: 14, b: 34 }, X = sc(Math.log10(L.n[0]), Math.log10(L.n[L.n.length - 1]), m.l, W - m.r), mx = Math.max(...L.mean) * 1.05, Y = sc(0, mx, H - m.b, m.t); let s = "";
    for (const t of ticks(0, mx, 3)) s += `<line class="grid" x1="${m.l}" x2="${W - m.r}" y1="${Y(t)}" y2="${Y(t)}"/><text x="${m.l - 8}" y="${Y(t) + 4}" text-anchor="end">$${t}</text>`;
    for (const t of [10, 100, 1000, 10000]) s += `<text x="${X(Math.log10(t))}" y="${H - m.b + 18}" text-anchor="middle">${t.toLocaleString()}</text>`;
    s += `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(L.mu)}" y2="${Y(L.mu)}" stroke="${GOLD}" stroke-dasharray="5 4"/><text x="${W - m.r}" y="${Y(L.mu) - 6}" text-anchor="end" fill="${GOLD}">mean = $${fmt(L.mu)}</text><path d="${pathOf(L.n.map((n, i) => [X(Math.log10(n)), Y(L.mean[i])]))}" fill="none" stroke="${INK}" stroke-width="2"/><text class="lab" x="${(m.l + W - m.r) / 2}" y="${H - 2}" text-anchor="middle">Customers averaged (log scale)</text>`; return s; });
  const B = F.basket;
  table($("#ddGamma"), ["Fit", "Shape k", "Scale s", "Log-lik."], [["Method of moments", fmt(B.mom.k), fmt(B.mom.s, 1), fmt(B.mom.loglik, 1)], ["Maximum likelihood", fmt(B.mle.k), fmt(B.mle.s, 1), `<b>${fmt(B.mle.loglik, 1)}</b>`]]);
  table($("#ddFisher"), ["Men's email", ""], [["θ̂ = x / n", pct(A[MEN].theta, 3)], ["Fisher information per customer", fmt(A[MEN].fisher, 1)], ["Cramér–Rao SE = √(1 / nI)", fmt(A[MEN].se_mle, 5)], ["95% interval", `[${pct(A[MEN].ci_lo, 2)}, ${pct(A[MEN].ci_hi, 2)}]`], ["Posterior SD (flat prior)", fmt(A[MEN].post_sd, 5)]]);
  table($("#ddBoot"), ["SE of", "Formula", "Resample data", "Simulate Gamma"], [["Mean basket", usd(B.se_formula), usd(B.se_nonparam), usd(B.se_param)], ["Median basket", "none", usd(B.se_median_nonparam), usd(B.se_median_param)]]);
  const P = F.power;
  chart($("#powCh"), (W, H) => { const m = { l: 46, r: 16, t: 28, b: 34 }, g = P.grid, X = sc(Math.log10(g[0]), Math.log10(g[g.length - 1]), m.l, W - m.r), Y = sc(0, 1, H - m.b, m.t); let s = "";
    for (const t of [0, 0.5, 0.8, 1]) s += `<line class="grid" x1="${m.l}" x2="${W - m.r}" y1="${Y(t)}" y2="${Y(t)}"/><text x="${m.l - 8}" y="${Y(t) + 4}" text-anchor="end">${t * 100}%</text>`;
    for (const t of [1000, 3000, 10000, 30000].filter(t => t >= g[0] && t <= g[g.length - 1])) s += `<text x="${X(Math.log10(t))}" y="${H - m.b + 18}" text-anchor="middle">${t.toLocaleString()}</text>`;
    const xn = X(Math.log10(P.n_arm)); s += `<line x1="${xn}" x2="${xn}" y1="${m.t}" y2="${H - m.b}" stroke="${GOLD}" stroke-dasharray="5 4"/><text x="${xn - 6}" y="${m.t + 12}" text-anchor="end" fill="${GOLD}" class="lab">ours: 21,306</text>`;
    [["curve_mc", COL[MEN], "Men's vs no email", P.men_vs_control], ["curve_mw", INK2, "Men's vs women's", P.men_vs_women]].forEach(([k, c, lab, o], j) => { s += `<path d="${pathOf(g.map((n, i) => [X(Math.log10(n)), Y(P[k][i])]))}" fill="none" stroke="${c}" stroke-width="2"/><circle cx="${m.l + 6 + j * 250}" cy="10" r="5" fill="${c}"/><text class="t1" x="${m.l + 18 + j * 250}" y="14">${lab} (80% at n = ${o.n80.toLocaleString()})</text>`; });
    s += `<text class="lab" x="${(m.l + W - m.r) / 2}" y="${H - 2}" text-anchor="middle">Customers per arm (log scale)</text>`; return s; });
  table($("#ddMap"), ["n", "Buyers", "MLE", "MAP"], F.map_vs_mle.rows.map(r => [r.n.toLocaleString(), r.k, pct(r.mle, 2), pct(r.map, 2)]));
  const T = F.bayes_test_priors, [pu, pr] = Object.keys(T), lab = { men_vs_control: "Men's vs no email", women_vs_control: "Women's vs no email", men_vs_women: "Men's vs women's" };
  table($("#ddBT"), ["P(different)", "Flat Beta(1,1)", "Beta(1,99)"], Object.keys(lab).map(k => [lab[k], pct(T[pu][k], 1), pct(T[pr][k], 1)]));
}

/* ---------- 01 the data: raw rows, dictionary, column explorer, descriptive statistics ---------- */
const sci = p => { if (p >= 1e-4) return fmt(p, p < 0.01 ? 4 : 3); const e = Math.floor(Math.log10(p)); return `${fmt(p / 10 ** e, 1)} × 10<sup>${String(e).replace("-", "−")}</sup>`; };
function dataSection(P) {
  const role = r => r === "treatment" ? "treat" : r === "outcome" ? "out" : "before", cols = P.columns, byName = Object.fromEntries(cols.map(c => [c.name, c]));
  const spend = byName.spend, money = new Set(["history", "spend"]);
  $("#facts").innerHTML = [[P.n_rows.toLocaleString(), "Rows, one per customer"], [P.n_cols, "Columns"], [P.missing_cells, "Missing cells"], [spend.n_buyers, "Buyers (0.9%)"], [pct(spend.share_zero), "Spent $0"], ["$" + spend.max, "Spend cap"]].map(([v, l]) => `<div class="stat"><div class="v">${v}</div><div class="l">${l}</div></div>`).join("");
  $("#headTable").innerHTML = "<tr>" + cols.map(c => `<th class="${role(c.role)}">${c.name}</th>`).join("") + "</tr>" + P.head.map(r => "<tr>" + cols.map(c => `<td>${r[c.name]}</td>`).join("") + "</tr>").join("") + `<tr>${cols.map(() => "<td>…</td>").join("")}</tr>`;
  $("#dictTable").innerHTML = "<tr><th>Column</th><th>Type</th><th>Unit</th><th>Role</th><th>Meaning</th></tr>" + cols.map(c => `<tr data-c="${c.name}" tabindex="0" role="button" aria-label="Explore ${c.name}"><td><code>${c.name}</code></td><td>${c.kind}</td><td>${c.unit}</td><td><span class="role ${role(c.role)}">${c.role}</span></td><td>${c.desc}</td></tr>`).join("");
  const num = ["recency", "history", "mens", "womens", "newbie", "visit", "conversion", "spend"], f = (c, v) => money.has(c) ? "$" + fmt(v, 2) : fmt(v, v % 1 || Math.abs(v) < 1 ? (v === 0 || v === 1 ? 0 : 3) : 0);
  const drow = (lab, o, c) => [lab, f(c, o.mean), f(c, o.sd), f(c, o.min), f(c, o.q25), f(c, o.median), f(c, o.q75), f(c, o.max)];
  table($("#descTable"), ["Column", "Mean", "SD", "Min", "25%", "Median", "75%", "Max"], [...num.map(c => drow(`<code>${c}</code>`, byName[c], c)), drow("<code>spend</code>, buyers only", spend.buyers, "spend")]);
  const lab = (c, lv) => { if (c.name === "segment") return NAME[lv]; if (c.name === "history_segment") return String(lv).replace(/^\d\) /, "").replace(/ /g, ""); if (lv === "Surburban") return "Suburban"; if (["mens", "womens", "newbie", "visit", "conversion"].includes(c.name)) return lv ? "Yes" : "No"; return lv; };
  let cur = byName.spend;
  const redraw = chart($("#exCh"), (W, H) => { const c = cur, m = { l: 50, r: 12, t: 30, b: 44 }; let s = "", labels, series;
    if (c.name === "segment") { labels = c.levels.map(l => NAME[l]); const tot = c.counts.reduce((a, b) => a + b, 0); series = null;
      const Y = sc(0, 0.4, H - m.b, m.t), gw = (W - m.l - m.r) / 3; for (const t of [0, 0.1, 0.2, 0.3, 0.4]) s += `<line class="grid" x1="${m.l}" x2="${W - m.r}" y1="${Y(t)}" y2="${Y(t)}"/><text x="${m.l - 8}" y="${Y(t) + 4}" text-anchor="end">${t * 100}%</text>`;
      c.levels.forEach((l, i) => { const v = c.counts[i] / tot, x = m.l + gw * (i + 0.5) - 30; s += `<path d="M${x},${Y(0)}V${Y(v) + 4}q0,-4 4,-4h52q4,0 4,4V${Y(0)}Z" fill="${COL[l]}" data-tip="<b>${NAME[l]}</b><br>${c.counts[i].toLocaleString()} customers (${pct(v)})"/><text class="t1" x="${x + 30}" y="${Y(v) - 8}" text-anchor="middle">${c.counts[i].toLocaleString()}</text><text x="${x + 30}" y="${H - m.b + 18}" text-anchor="middle">${NAME[l]}</text>`; });
      return s + `<text class="lab" x="${(m.l + W - m.r) / 2}" y="${H - 2}" text-anchor="middle">Share of all customers</text>`; }
    if (c.chart === "hist") labels = c.edges.slice(0, -1).map((e, i) => "$" + e + (i === c.edges.length - 2 && c.name === "history" ? "+" : "")); else labels = c.levels.map(l => lab(c, l));
    const n = labels.length, mx = Math.max(...ARMS.flatMap(a => c.by_arm[a])) * 1.12, Y = sc(0, mx, H - m.b, m.t), gw = (W - m.l - m.r) / n, bw = Math.max(2, Math.min(22, gw * 0.26)), skip = Math.ceil(n * 62 / (W - m.l - m.r));
    for (const t of ticks(0, mx, 4)) s += `<line class="grid" x1="${m.l}" x2="${W - m.r}" y1="${Y(t)}" y2="${Y(t)}"/><text x="${m.l - 8}" y="${Y(t) + 4}" text-anchor="end">${fmt(t * 100, mx < 0.05 ? 1 : 0)}%</text>`;
    labels.forEach((l, i) => { const cx = m.l + gw * (i + 0.5); if (i % skip === 0) s += `<text x="${c.chart === "hist" ? cx - gw / 2 : cx}" y="${H - m.b + 18}" text-anchor="middle">${l}</text>`;
      ARMS.forEach((a, j) => { const v = c.by_arm[a][i], x = cx + (j - 1.5) * (bw + 1) + 0.5, r = bw >= 10 ? 3 : 0; s += `<path d="M${x},${Y(0)}V${Y(v) + r}q0,-${r} ${r},-${r}h${bw - 2 * r}q${r},0 ${r},${r}V${Y(0)}Z" fill="${COL[a]}" data-tip="<b>${NAME[a]}</b> · ${c.chart === "hist" ? "$" + c.edges[i] + " to $" + c.edges[i + 1] : l}<br>${pct(v, v < 0.05 ? 2 : 1)} of ${c.name === "spend" ? "its buyers" : "the arm"}"/>`; }); });
    ARMS.forEach((a, j) => s += `<circle cx="${m.l + 6 + j * 118}" cy="12" r="5" fill="${COL[a]}"/><text class="t1" x="${m.l + 18 + j * 118}" y="16">${NAME[a]}</text>`);
    return s + `<text class="lab" x="${(m.l + W - m.r) / 2}" y="${H - 2}" text-anchor="middle">${c.name === "spend" ? "Dollars spent, buyers only · share of each arm's buyers" : c.unit + " · share of each arm"}</text>`; });
  function pick(name) { cur = byName[name]; const c = cur; $$("#dictTable tr").forEach(r => r.classList.toggle("sel", r.dataset.c === name)); $("#exTitle").innerHTML = `<code>${c.name}</code> · ${c.desc}`;
    let r; if (c.name === "spend") r = [[pct(c.share_zero), "Spent $0"], [c.n_buyers, "Buyers"], ["$" + fmt(c.buyers.median, 0), "Median, buyers"], ["$" + fmt(c.buyers.mean, 0), "Mean, buyers"], [c.n_at_cap, "At the $499 cap"]];
    else if (c.mean !== undefined && c.unique > 2) r = [[f(c.name, c.mean), "Mean"], [f(c.name, c.sd), "SD"], [f(c.name, c.median), "Median"], [f(c.name, c.min) + " to " + f(c.name, c.max), "Range"]];
    else if (c.mean !== undefined) r = [[pct(c.mean, c.mean < 0.05 ? 2 : 1), "Share “yes”"], [c.counts[1].toLocaleString(), "Yes"], [c.counts[0].toLocaleString(), "No"]];
    else { const i = c.counts.indexOf(Math.max(...c.counts)); r = [[c.unique, "Levels"], [lab(c, c.levels[i]), "Most common"], [pct(c.counts[i] / P.n_rows, 0), "Its share"]]; }
    $("#exRead").innerHTML = r.map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join(""); $("#exNote").innerHTML = COLNOTE[c.name] || ""; redraw(); }
  const dt = $("#dictTable"); dt.addEventListener("click", e => { const r = e.target.closest("tr[data-c]"); if (r) pick(r.dataset.c); }); dt.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { const r = e.target.closest("tr[data-c]"); if (r) { e.preventDefault(); e.stopPropagation(); pick(r.dataset.c); } } });
  pick("spend");
}

/* ---------- annotated code ---------- */
function codeBlocks() {
  const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const hl = s => esc(s).replace(/(#.*)$/, '<span class="c">$1</span>').replace(/\b(for|in|if|return|assert|def|import|from|break|and|or|not)\b(?![^<]*<\/span>)/g, '<span class="k">$1</span>');
  $$(".code[data-code]").forEach(box => { let n = 0; box.innerHTML = CODE[box.dataset.code].map(([code, note]) => code.startsWith("#file") ? `<div class="cfile">${esc(code.slice(6))}</div>` : `<div class="crow"><span class="ln">${++n}</span><pre>${hl(code)}</pre><p>${note}</p></div>`).join(""); });
}

/* ---------- the five stages ---------- */
function pipeline() {
  const el = $("#pipe"); el.innerHTML = PIPE.map((p, i) => `<button type="button" data-i="${i}" aria-pressed="${i === 0}"><i>${i + 1}</i>${p.t}</button>`).join("");
  const show = i => { $$("button", el).forEach((b, j) => b.setAttribute("aria-pressed", i === j)); $("#pipeTitle").textContent = `Stage ${i + 1} of ${PIPE.length} · ${PIPE[i].h}`; $("#pipeBody").innerHTML = "<ul>" + PIPE[i].b.map(x => `<li>${x}</li>`).join("") + "</ul>"; };
  el.addEventListener("click", e => { const b = e.target.closest("button"); if (b) show(+b.dataset.i); }); show(0);
}

/* ---------- what else we ran ---------- */
function alternatives(A, R) {
  const m = A.q1[MEN], w = A.q1[WOM], tp = o => `T = ${fmt(o.stat)}, p = ${sci(o.p)}`, ours = '<span class="pill">reported</span>';
  $("#altQ1").innerHTML = `<tr><th>Method</th><th>What it tests</th><th>What it assumes</th><th>Men's email</th><th>Women's email</th><th>Verdict</th></tr>` + [
    [`Unequal-variance t test ${ours}`, "Difference in mean dollars", "Large samples (CLT)", tp(m.welch), tp(w.welch), "Targets revenue per customer and gives an interval.", 1],
    ["Pooled t test", "Difference in mean dollars", "CLT and equal variances", tp(m.pooled_t), tp(w.pooled_t), `Same answer, because the arms are equal in size. But its assumption is false here: variance ratio ${fmt(m.variance_ratio)} and ${fmt(w.variance_ratio)}.`],
    [`Permutation test, ${m.permutation.B.toLocaleString()} shuffles`, "Difference in mean dollars", "Only the random assignment", `p &lt; 0.0001`, `p = ${fmt(w.permutation.p, 4)}`, "No CLT needed, same p-value. Confirms the CLT was safe to use."],
    ["Mann–Whitney rank test", "Whether spend in one arm tends to be larger", "Nothing about shape", `p = ${sci(m.mann_whitney.p)}`, `p = ${sci(w.mann_whitney.p)}`, `A different question. With 99% ties at $0 it mostly detects who bought, and ignores how many dollars: P(email customer spends more) is ${pct(m.mann_whitney.prob_superiority)} and ${pct(w.mann_whitney.prob_superiority)}.`],
    ["t test on log(1 + spend)", "Difference in mean log-dollars", "CLT", tp(m.welch_log1p), tp(w.welch_log1p), "A different question. The shop banks dollars, not log-dollars."],
  ].map(r => `<tr${r[6] ? ' class="ours"' : ""}>${r.slice(0, 6).map(c => `<td>${c}</td>`).join("")}</tr>`).join("");
  const iv = v => `[${fmt(v[0])}, ${fmt(v[1])}]`, RN = { revenue_ratio: "Revenue per customer", buyer_ratio: "Buyers", basket_ratio: "Spend per buyer" };
  $("#altQ2").innerHTML = `<tr><th>Email</th><th>Ratio vs no email</th><th class="n">Estimate</th><th class="n">Delta method 95%</th><th class="n">Bootstrap 95% <span class="pill">reported</span></th><th class="n">Largest gap</th></tr>` + [MEN, WOM].flatMap(a => Object.keys(RN).map(k => { const o = A.q2[a][k]; return `<tr><td>${dot(a)}${NAME[a]}</td><td>${RN[k]}</td><td class="n">×${fmt(o.est)}</td><td class="n">${iv(o.delta)}</td><td class="n">${iv(o.bootstrap)}</td><td class="n">${fmt(Math.max(Math.abs(o.delta[0] - o.bootstrap[0]), Math.abs(o.delta[1] - o.bootstrap[1])))}</td></tr>`; })).join("");
  const pc = R.posterior_comparisons, Q3 = [[MEN, WOM], [MEN, CTRL], [WOM, CTRL]];
  $("#altQ3").innerHTML = `<tr><th>Comparison of buying rates</th><th class="n">Two-proportion z</th><th class="n">p, z test</th><th class="n">p, Fisher exact</th><th class="n">Bayesian P(first is higher) <span class="pill">reported</span></th></tr>` + Q3.map(([a, b]) => { const o = A.q3[`${a} vs ${b}`], pr = pc[`${a} > ${b}`].prob; return `<tr><td>${NAME[a]} vs ${NAME[b].toLowerCase()}</td><td class="n">${fmt(o.z)}</td><td class="n">${sci(o.p_z)}</td><td class="n">${sci(o.p_fisher)}</td><td class="n">${pr >= 0.99995 ? "&gt; 0.9999" : fmt(pr, 4)}</td></tr>`; }).join("") + `<tr><td colspan="5" style="color:var(--ink2)">χ² test that all three arms share one buying rate: χ² = ${fmt(A.q3.chi_square_3_arms.stat, 1)} on ${A.q3.chi_square_3_arms.df} degrees of freedom, p = ${sci(A.q3.chi_square_3_arms.p)}.</td></tr>`;
  const q = A.q4;
  $("#altQ4").innerHTML = `<tr><th>Model</th><th class="n">AIC, all data</th><th class="n">Held-out AUC</th><th class="n">Held-out log-loss</th><th>What we found</th></tr>` + [
    [`Logistic regression ${ours}`, fmt(q.logistic.aic, 1), fmt(q.logistic.auc_holdout, 3), fmt(q.logistic.logloss_holdout, 5), "Probabilities always between 0 and 1. Coefficients are odds ratios.", 1],
    ["Probit regression", fmt(q.probit.aic, 1), fmt(q.probit.auc_holdout, 3), fmt(q.probit.logloss_holdout, 5), `Same fit: its predictions never differ from the logistic ones by more than ${fmt(q.max_abs_diff_logit_probit * 100, 2)} percentage points. Coefficients are harder to read.`],
    ["Straight line (least squares on 0/1)", "not comparable", fmt(q.linear.auc_holdout, 3), fmt(q.linear.logloss_holdout, 5), `${pct(q.linear.share_fitted_below_zero)} of customers get a <b>negative</b> predicted chance of buying (lowest ${fmt(q.linear.min_fitted * 100, 2)}%).`],
  ].map(r => `<tr${r[5] ? ' class="ours"' : ""}><td>${r[0]}</td><td class="n">${r[1]}</td><td class="n">${r[2]}</td><td class="n">${r[3]}</td><td>${r[4]}</td></tr>`).join("") + `<tr><td colspan="5" style="color:var(--ink2)">Held-out numbers use one common random 70 / 30 split for the three models. It is a different split from the check above, so the AUC differs slightly from ${fmt(R.logistic_holdout.auc_model, 2)}.</td></tr>`;
}

/* ---------- present mode: one idea per screen; the live panels are moved onto a full-screen stage ---------- */
function math(root = document) { if (!window.katex) return;
  $$("[data-tex]", root).forEach(el => { try { katex.render("\\boldsymbol{" + el.dataset.tex.replace(/\\mathrm\{/g, "\\mathbf{").replace(/\\text\{/g, "\\textbf{") + "}", el, { displayMode: el.classList.contains("dx"), throwOnError: false, strict: "ignore" }); } catch (e) { /* keep the fallback text */ } }); }
function present() {
  const el = id => document.getElementById(id);
  const ALL = [
    { name: "Opening", scroll: "intro", core: 1 },
    { name: "Title", scroll: "top", core: 1 },
    { sec: "data", k: "Step 1 · The data", t: "64,000 customers. One row each.", els: ["p-head"], core: 1 },
    { sec: "data", k: "Step 1 · Detail", t: "Every column, its unit and its distribution", els: ["p-dict", "p-explore"], g: "flip" },
    { sec: "data", k: "Step 1 · Detail", t: "Descriptive statistics", els: ["p-desc", "p-arms"], g: "even" },
    { sec: "data", k: "Step 1 · Code", t: "Loading and checking the file", els: ["p-code-load"] },
    { sec: "after", k: "Step 2 · What happened", t: "Two weeks later: who visited, who bought", els: ["p-funnel"], core: 1 },
    { sec: "why", k: "Step 3 · The questions", t: "Four questions, one method each", els: ["p-ask"], core: 1 },
    { sec: "why", k: "Step 3 · Detail", t: "Why this data, and the formal hypotheses", els: ["p-why", "p-questions"], g: "even" },
    { sec: "why", k: "Step 3 · Detail", t: "From the raw file to four answers", els: ["p-pipe"] },
    { sec: "why", k: "Step 3 · Detail", t: "What we transformed, and what we left alone", els: ["p-transform"] },
    { sec: "why", k: "Step 3 · Detail", t: "Each question, its course concept, and why that method", els: ["p-map"] },
    { sec: "approach", k: "Step 4 · Why we can say “caused”", t: "A coin flip makes the groups equal", els: ["p-rand"], core: 1 },
    { sec: "approach", k: "Step 4 · Detail", t: "The balance check: the groups started equal", els: ["p-balance", "p-code-balance"], g: "even" },
    { sec: "q1", k: "Step 5 · Question 1", t: "Did the email bring in more money?", els: ["p-q1-frame"], core: 1 },
    { sec: "q1", k: "Step 5 · Question 1", t: "Is our gap bigger than luck can make?", els: ["p-q1-null"], core: 1 },
    { sec: "q1", k: "Step 5 · Question 1", t: "Yes: both emails brought in more money", els: ["p-q1-ci"], c: "c-q1", core: 1 },
    { sec: "q1", k: "Step 5 · Detail", t: "The test, with its formula and our numbers", els: ["p-q1-form", "p-q1-bell"], g: "even" },
    { sec: "q1", k: "Step 5 · Detail", t: "What a p-value and a 95% interval mean", els: ["p-q1-pval", "p-q1-cover"], g: "even" },
    { sec: "q1", k: "Step 5 · Detail", t: "Averages become a bell curve when the sample is big enough", els: ["p-q1-clt"] },
    { sec: "q1", k: "Step 5 · Detail", t: "Assumptions, checked on our data", els: ["p-q1-assume", "p-q1-cov"] },
    { sec: "q1", k: "Step 5 · Code", t: "How the test is computed", els: ["p-q1-code"] },
    { sec: "q1", k: "Step 5 · Detail", t: "Five tests, one answer", els: ["p-q1-alt"] },
    { sec: "alarms", k: "Step 6 · A check on ourselves", t: "Ask 20 questions where nothing happened", els: ["p-al-demo"], core: 1 },
    { sec: "alarms", k: "Step 6 · Detail", t: "Why we fixed two questions in advance", els: ["p-al-math", "p-al-explore"], g: "even" },
    { sec: "alarms", k: "Step 6 · Detail", t: "False alarm, missed effect and power", els: ["p-al-power"] },
    { sec: "alarms", k: "Step 6 · Code", t: "How the simulation is computed", els: ["p-al-code"] },
    { sec: "q2", k: "Step 7 · Question 2", t: "Where does the extra money come from?", els: ["p-q2-frame"], core: 1 },
    { sec: "q2", k: "Step 7 · Question 2", t: "More buyers, or bigger orders?", els: ["p-q2-area"], core: 1 },
    { sec: "q2", k: "Step 7 · Question 2", t: "More buyers. How sure are we?", els: ["p-q2-boot"], c: "c-q2", core: 1 },
    { sec: "q2", k: "Step 7 · Detail", t: "The bootstrap, step by step, and the result", els: ["p-q2-form", "p-q2-result"], g: "even" },
    { sec: "q2", k: "Step 7 · Detail", t: "Checks: it is not a few huge orders", els: ["p-q2-checks", "p-q2-rob"] },
    { sec: "q2", k: "Step 7 · Code", t: "How the bootstrap is computed", els: ["p-q2-code"] },
    { sec: "q2", k: "Step 7 · Detail", t: "A formula gives the same intervals", els: ["p-q2-alt"] },
    { sec: "q3", k: "Step 8 · Question 3", t: "Which email makes more people buy?", els: ["p-q3-frame"], core: 1 },
    { sec: "q3", k: "Step 8 · Question 3", t: "Which email is better? The men's email.", els: ["p-q3-post"], c: "c-q3", core: 1 },
    { sec: "q3", k: "Step 8 · Detail", t: "The model, the posteriors and the prior check", els: ["p-q3-form", "p-q3-table"], g: "even" },
    { sec: "q3", k: "Step 8 · Code", t: "How the posterior is computed", els: ["p-q3-code"] },
    { sec: "q3", k: "Step 8 · Detail", t: "Classical tests agree", els: ["p-q3-alt"] },
    { sec: "q4", k: "Step 9 · Question 4", t: "Does it work for every kind of customer?", els: ["p-q4-frame"], core: 1 },
    { sec: "q4", k: "Step 9 · Question 4", t: "Who does it work for?", els: ["p-q4-build", "p-q4-grp"], g: "even", c: "c-q4", core: 1 },
    { sec: "q4", k: "Step 9 · Detail", t: "The model and its odds ratios", els: ["p-q4-form", "p-q4-or"], g: "even" },
    { sec: "q4", k: "Step 9 · Detail", t: "Newton–Raphson: climbing to the best fit", els: ["p-q4-newton"] },
    { sec: "q4", k: "Step 9 · Code", t: "How the model is fitted", els: ["p-q4-code"] },
    { sec: "q4", k: "Step 9 · Detail", t: "What the model can and cannot support", els: ["p-q4-checks"] },
    { sec: "q4", k: "Step 9 · Detail", t: "Why logistic, not a straight line", els: ["p-q4-alt"] },
    { sec: "limits", k: "Step 10 · Limits", t: "What we cannot say, and what we would do next", els: ["p-limits", "p-next"], g: "even", core: 1 },
    { name: "The answer", scroll: "verdict", core: 1 },
    { name: "Questions", scroll: "code", core: 1 },
  ];
  ALL.forEach(s => { if (s.els) s.els = s.els.map(el); if (s.c) s.c = el(s.c); });
  let STOPS = ALL.filter(s => s.core), short = true;
  const html = document.documentElement, stage = $("#stage"), body = $("#stBody"), bar = $("#hudBar"); let cur = -1, held = [], t0 = 0, tick = 0;
  const drawBar = () => bar.innerHTML = STOPS.map((s, i) => `<i data-i="${i}" title="${s.name || s.t}"></i>`).join(""); drawBar();
  const setShort = on => { const here = STOPS[cur]; short = on; STOPS = on ? ALL.filter(s => s.core) : ALL; $("#hudShort").textContent = "Details: " + (on ? "off" : "on"); drawBar(); let i = STOPS.indexOf(here); if (i < 0) i = Math.max(0, STOPS.findIndex(s => ALL.indexOf(s) > ALL.indexOf(here)) - 1); go(i); };
  const restore = () => { for (const [el, ph] of held) ph.replaceWith(el); held = []; };
  function go(i) { i = Math.max(0, Math.min(STOPS.length - 1, i)); restore(); cur = i; const s = STOPS[i];
    stage.classList.toggle("hasc", !!s.c);
    if (s.scroll) { stage.classList.remove("on"); $("#" + s.scroll).scrollIntoView({ behavior: "instant" }); if (s.scroll === "intro" && window.replayOpening) window.replayOpening(); }
    else { $("#" + s.sec).scrollIntoView({ behavior: "instant" }); $("#stKick").textContent = s.k; $("#stTitle").textContent = s.t; body.className = "stage-body n" + s.els.length + " " + (s.g || "");
      for (const el of s.els) { const ph = document.createComment("stage"); el.replaceWith(ph); body.appendChild(el); held.push([el, ph]); }
      if (s.c) { const ph = document.createComment("stage"); s.c.replaceWith(ph); stage.appendChild(s.c); held.push([s.c, ph]); } stage.classList.add("on"); }
    $$("i", bar).forEach((b, j) => { b.classList.toggle("on", j === i); b.classList.toggle("done", j < i); });
    $("#hudPos").textContent = `${i + 1} / ${STOPS.length}`; $("#hudName").textContent = s.name || s.k; }
  const clock = () => { const sec = Math.floor((performance.now() - t0) / 1000), el = $("#hudTime"); el.textContent = Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0"); el.classList.toggle("warn", sec >= 540 && sec < 660); el.classList.toggle("over", sec >= 660); };
  const isOn = () => html.classList.contains("present");
  function start(i = 0) { html.classList.add("present"); t0 = performance.now(); clearInterval(tick); tick = setInterval(clock, 1000); clock(); if (html.requestFullscreen) html.requestFullscreen().catch(() => {}); go(i); }
  function stop() { if (!isOn()) return; restore(); stage.classList.remove("on"); html.classList.remove("present"); clearInterval(tick); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); }
  $("#presentBtn").onclick = () => start(0); $("#hudExit").onclick = stop; $("#hudShort").onclick = () => setShort(!short); $("#hudPrev").onclick = () => go(cur - 1); $("#hudNext").onclick = () => go(cur + 1);
  bar.onclick = e => { const b = e.target.closest("i"); if (b) go(+b.dataset.i); };
  addEventListener("keydown", e => { const typing = e.target.closest && e.target.closest("input, select, textarea");
    if (!isOn()) { if ((e.key === "p" || e.key === "P") && !typing && !e.metaKey && !e.ctrlKey) start(0); return; }
    if (e.key === "Escape") { stop(); return; } if ((e.key === "s" || e.key === "S") && !typing) { setShort(!short); return; } if (typing && e.key !== "PageDown" && e.key !== "PageUp") return;
    if (["ArrowRight", "PageDown", " ", "Enter"].includes(e.key) && !(e.target.closest && e.target.closest("button") && (e.key === " " || e.key === "Enter"))) { e.preventDefault(); go(cur + 1); }
    if (["ArrowLeft", "PageUp"].includes(e.key)) { e.preventDefault(); go(cur - 1); } });
  const q = new URLSearchParams(location.search); if (q.has("present")) { start(0); if (q.get("present") === "all") setShort(false); }
}

/* ---------- boot ---------- */
chrome(); codeBlocks(); pipeline(); math();
// a data file that fails to load (a busy server, a network hiccup) is tried again before giving up
const getJSON = (u, tries = 4) => fetch(`assets/data/${u}.json`, { cache: "no-cache" }).then(r => { if (!r.ok) throw new Error(u + " " + r.status); return r.json(); }).catch(e => tries > 1 ? new Promise(ok => setTimeout(ok, 800)).then(() => getJSON(u, tries - 1)) : Promise.reject(e));
Promise.all(["hillstrom_compact", "hillstrom_results", "data_profile", "alternatives"].map(u => getJSON(u))).then(([D, R, P, A]) => {
  hero(D); dataSection(P); design(R); q1(R, D); alarms(D); q2(R, D); q3(R, D); q4(R, D, A); alternatives(A, R); animRandomize(P); animShuffle(D, R); animCLT(D, R); animNewton(D); animFunnel(R); animArea(R); animPvalue(); animCoverage(D); animPower(D); animSigmoid(); present();
}).catch(e => { console.error(e); document.body.insertAdjacentHTML("afterbegin", `<p style="position:fixed;top:70px;left:20px;z-index:99;color:#ff5d5d">Could not load the analysis data. Please reload.</p>`); });
