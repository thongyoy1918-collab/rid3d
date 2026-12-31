// สร้างรูปทรงอาคารอัดน้ำ B-2 จากผล compute() ใน calc.js  พิกัด: x ตามน้ำ (0 = ปาก Inlet), y ขวาง, z ระดับ
// คืนค่า {R:[ชื่อ, ชั้น, วัสดุ, หน้า, วัสดุหน้าบน], D:ระยะหลัก, err:[], warn:[]}
const GEO = (() => {
const vol = F => { let v = 0; for (const f of F) for (const l of f) for (let i = 1; i < l.length - 1; i++) { const [a, b, c] = [l[0], l[i], l[i + 1]];
  v += a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]); } return v; };
const clean = l => l.filter((p, i) => { const q = l[(i + 1) % l.length]; return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) > 1e-5; });
// ปริมาตรระหว่างหน้า B กับ T ที่มีจำนวนจุดเท่ากัน (hB,hT = ช่องเปิด)
function loft(B, T, hB = [], hT = []) {
  const F = [[B, ...hB].map(l => [...l].reverse()), [T, ...hT]];
  const side = (b, t) => b.forEach((p, i) => { const j = (i + 1) % b.length, q = clean([p, b[j], t[j], t[i]]); if (q.length > 2) F.push([q]); });
  side(B, T); hB.forEach((h, i) => side(h, hT[i]));
  const G = F.map(f => f.map(clean).filter(l => l.length > 2)).filter(f => f.length);
  return vol(G) < 0 ? G.map(f => f.map(l => [...l].reverse())) : G;
}
const area2 = P => P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
const wind = (P, s) => area2(P) * s < 0 ? [...P].reverse() : P;
function ext(ax, P, a, b, holes = []) {
  const at = v => p => ax == 'x' ? [v, p[0], p[1]] : ax == 'y' ? [p[0], v, p[1]] : [p[0], p[1], v];
  P = wind(P, 1); holes = holes.map(h => wind(h, -1)); return loft(P.map(at(a)), P.map(at(b)), holes.map(h => h.map(at(a))), holes.map(h => h.map(at(b))));
}
const box = (x0, x1, y0, y1, z0, z1) => ext('z', [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z0, z1);
const rod = (p, q, r, n = 10) => { const k = [0, 1, 2].find(i => Math.abs(p[i] - q[i]) > 1e-6), c = Array.from({length: n}, (_, i) => [Math.cos(i * 2 * Math.PI / n) * r, Math.sin(i * 2 * Math.PI / n) * r]);
  const u = (k + 1) % 3, w = (k + 2) % 3, at = o => c.map(([s, t]) => { const v = [...o]; v[u] += s; v[w] += t; return v; }); return loft(at(p), at(q)); };
// แถบดินระหว่างฟังก์ชัน top กับ bot ตามแกน x (เส้นตรงเป็นช่วง ๆ)
function band(xs, top, bot) {
  xs = [...new Set(xs.map(x => +x.toFixed(5)))].sort((a, b) => a - b); const out = []; let U = [], L = []; const e = 1e-6;
  const end = () => { if (U.length > 1) out.push(clean3([...L, ...U.reverse()])); U = []; L = []; };
  for (let i = 0; i < xs.length - 1; i++) { let a = xs[i], b = xs[i + 1]; if (b - a < 1e-4) continue; const f = (g, x) => g(x);
    let ta = f(top, a + e), tb = f(top, b - e), ba = f(bot, a + e), bb = f(bot, b - e), da = ta - ba, db = tb - bb;
    if (da <= 1e-3 && db <= 1e-3) { end(); continue; }
    if (da < 0) { const k = da / (da - db); a += (b - a) * k; ta = ba = ta + (tb - ta) * k; end(); }
    let stop = false; if (db < 0) { const k = da / (da - db); b = a + (b - a) * k; tb = bb = ta + (tb - ta) * k; stop = true; }
    U.push([a, ta], [b, tb]); L.push([a, ba], [b, bb]); if (stop) end(); }
  end(); return out;
}
const clean3 = P => { P = P.filter((p, i) => { const q = P[(i + 1) % P.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 2e-4; });
  return P.filter((p, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length]; return Math.abs((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) > 1e-6; }); };
const clip = (P, f) => { const o = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], a = f(p), b = f(q); if (a >= -1e-9) o.push(p); if ((a > 1e-9 && b < -1e-9) || (a < -1e-9 && b > 1e-9)) { const k = a / (a - b); o.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); } });
  return o.length > 2 && Math.abs(area2(o)) > 1e-4 ? o : null; };

function make(r) {
  const err = [], warn = [], R = [], add = (n, L, m, F, top) => { if (F && F.length) R.push([n, L, m, F, top]); }, f2 = x => x.toFixed(2), S2 = [-1, 1];
  // ---------- ระยะหลัก
  const tm = .2, yi = tm / 2 + r.G, yo = yi + r.Tw, yb = yo - .25, xh = r.L1, xe = xh + r.L2 + r.L3, xL = xe + r.L4, xm = xL - .3, xg1 = xh - r.L8, xg0 = xg1 - .25, x5 = xh - .25 - r.L9, xc1 = (r.eD - r.eK) * r.Z1, xc2 = xc1 + r.W, xcc = xh + r.L2;
  const eB = r.eB, zs = Math.min(eB, r.eC) - r.T1, tr = r.rip / 100, tg = .15, yS = yo + r.H4, eY = r.eY, eCh = r.eCh, sl = (r.eC - r.eJ) / (xe - xh);
  const ok = (c, t) => { if (!c) err.push(t); };
  ok(Object.values({a: xh, b: xe, c: xL, d: xc1, e: yo}).every(Number.isFinite), 'ค่าที่กรอกไม่ครบ');
  ok(r.eK - r.eK === 0 && r.rnk - r.eK >= 1, 'ร.น.ก. ต้องสูงกว่าท้องคลองเหนือน้ำ "ก" อย่างน้อย 1.00 ม.');
  ok(r.rns1 > r.rnk, 'ร.น.ส.1 ต้องสูงกว่า ร.น.ก.');
  ok(r.eD - r.rnk >= .9 && r.eD >= eY, 'หลังทำนบ "ด" ต้องสูงกว่า ร.น.ก. อย่างน้อย 0.90 ม. และสูงกว่า ร.น.ส.1 + 0.50');
  ok(r.eK >= r.eN && r.eC >= r.eJ, 'ระดับด้านท้ายน้ำต้องไม่สูงกว่าด้านเหนือน้ำ');
  ok(r.eD > r.eF + .3, 'หลังทำนบ "ด" ต้องสูงกว่ากำแพงปลายท่อ "ฉ"'); ok(r.rns2 > r.eN + .2, 'ระดับน้ำท้ายอาคาร ต้องสูงกว่าท้องคลองท้ายน้ำ "ง"');
  ok(x5 >= r.T5 + .5, 'ทางเข้า L1 สั้นเกินไป ให้ลด L9 หรือเพิ่มลาด Z1 / ระดับ ร.น.ก.'); ok(r.L9 >= r.L8 + 1.2 && r.L8 >= .4, 'L9 ต้องยาวกว่า L8 อย่างน้อย 1.20 ม.');
  ok(r.H3 <= r.G - .35, 'ช่องท่อ G ต้องกว้างกว่าบานระบาย H3 อย่างน้อย 0.35 ม.'); ok(r.rnk - r.eC > r.H3 + .7, 'กำแพงบานเตี้ยเกินไปสำหรับบานระบาย H3'); ok(r.L4 >= 3, 'Outlet transition L4 ต้องยาวอย่างน้อย 3.00 ม.');
  ok(r.eC + r.H + r.T3 < r.eD - .3, 'หลังท่อสูงถึงหลังทำนบ'); ok(r.H1 >= r.T1 + .3, 'H1 ต้องลึกกว่าความหนาพื้น T1');
  for (const [k, a, b] of [['G', .8, 6], ['H', .8, 5], ['H3', .4, 5], ['H4', .6, 5], ['Tw', .15, 1], ['T1', .15, 2], ['T2', .15, 2], ['T3', .15, 2], ['T4', .15, 2], ['T5', .2, 2], ['H1', .5, 6], ['H2', .1, 2], ['W', 2, 30], ['Z1', 1, 6], ['Z2', .5, 6], ['Z3', .5, 6], ['Z4', 1, 6], ['L4', 3, 40], ['L6', 2, 50], ['rip', 10, 150], ['B3', 1, 40], ['B6', 1, 40], ['L9', 1, 15], ['L8', .4, 4]]) ok(r[k] >= a && r[k] <= b, `${k} ต้องอยู่ระหว่าง ${a} ถึง ${b}`);
  ok(xL < 150 && r.L5 < 60, 'อาคารยาวเกินช่วงที่โมเดลรองรับ');
  if (err.length) return {err, warn, R};
  let eF = r.eF; const pr = r.eJ + r.H + r.T3; if (eF < pr + .2) { eF = pr + .2; warn.push(`กำแพงปลายท่อ "ฉ" ${f2(r.eF)} ต่ำกว่าหลังท่อ โมเดลยกเป็น ${f2(eF)}`); }
  const dam = x => x < xc1 ? r.eK + x / r.Z1 : x < xc2 ? r.eD : Math.max(eF, r.eD - (x - xc2) / r.Z4), xt = xc2 + (r.eD - eF) * r.Z4;
  const bot = x => r.eC - r.T2 - sl * (x - xh), top = x => r.eC + r.H + r.T3 - sl * (x - xh);
  if (xt > xe - .3) warn.push('ตีนลาดทำนบท้ายน้ำเลยกำแพงปลายท่อ ให้ตรวจ Z4 หรือระดับ "ฉ"');
  const zb = Math.min(r.eK - r.H1, r.eJ - 1, r.eJ - r.T2 - 1.1) - 1.5;
  // ---------- ทางเข้าและอาคารรับน้ำ
  const h1 = r.B1 / 2, yA = x => h1 + (yo - h1) * x / x5, zA = x => r.eK + (eB - r.eK) * x / x5;
  const ap = [[0, r.eK - r.H1], [r.T5, r.eK - r.H1], [r.T5, zA(r.T5) - r.T1], [x5, eB - r.T1], [x5, eB], [0, r.eK]];
  add('พื้นทางเข้าและ CUTOFF', 'con', 'con', loft(ap.map(([x, z]) => [x, -yA(x), z]), ap.map(([x, z]) => [x, yA(x), z])));
  add('พื้นอาคารรับน้ำ ระดับ "ข" ' + f2(eB), 'con', 'con', ext('y', [[x5, zs], [xh, zs], [xh, r.eC], [xg0, r.eC], [xg0, eB], [x5, eB]], -yo, yo));
  const arc = (cx, cy, q, a0, a1) => Array.from({length: 7}, (_, i) => { const a = (a0 + (a1 - a0) * i / 6) * Math.PI / 180; return [cx + q * Math.cos(a), cy + q * Math.sin(a)]; });
  const bean = (off, rad) => { const xa = x5 - off, xb = xh + .25 + off, y1 = yS + .25 + off; return [[xa, yo], ...arc(xa + rad, y1 - rad, rad, 180, 90), ...arc(xb - rad, y1 - rad, rad, 90, 0), [xb, yo]]; };
  const oT = bean(0, .55), oB = bean(.15, .7), inn = bean(-.25, .3).reverse();
  for (const s of S2) {
    const sd = P => P.map(([x, y]) => [x, s * y]), z = v => p => [p[0], p[1], v], nm = s < 0 ? 'ช่องหน้า' : 'ช่องหลัง';
    add('พื้นช่องน้ำล้นข้าง', 'con', 'con', box(x5 - .15, xh + .4, Math.min(s * yo, s * (yS + .4)), Math.max(s * yo, s * (yS + .4)), zs, r.eC));
    add(`กำแพงน้ำล้นรูปฝักถั่ว H4 ${f2(r.H4)} L9 ${f2(r.L9)} สัน +${f2(r.rnk)}`, 'con', 'con', loft(sd([...oB, ...inn]).map(z(r.eC)), sd([...oT, ...inn]).map(z(r.rnk))));
    const q = [[0, h1], [x5, yo], [x5, yo - .2], [0, h1 - .2]], w = q.map(([x, y]) => [x, s * y]);
    add('กำแพงข้างทางเข้า', 'con', 'con', loft(w.map(p => [...p, zA(p[0])]), w.map(p => [...p, Math.min(dam(p[0]) + .02, r.rnk)])));
    const a = x5 + .45, b = x5 + .57; add('กำแพงนำน้ำข้าง มีร่องไม้อัดน้ำ', 'con', 'con', ext('z', sd([[x5, yo], [xg0, yo], [xg0, yb], [b, yb], [b, yb + .05], [a, yb + .05], [a, yb], [x5, yb]]), eB, r.rnk));
    for (const k of [0, 1]) { const x = a - .01 + k * .13; add('เหล็กฉาก 50x50x6 ร่องไม้อัดน้ำ', 'gate', 'steel', box(x, x + .006, Math.min(s * (yb - .01), s * (yb + .05)), Math.max(s * (yb - .01), s * (yb + .05)), eB, r.rnk)); }
    for (let i = 0, v = eB + .3; v < r.rnk - .2; i++, v += .4) add('บันไดลิง', 'gate', 'steel', box(x5 + .65, x5 + .97, Math.min(s * (yb - .15), s * yb), Math.max(s * (yb - .15), s * yb), v, v + .025));
    // บานระบาย
    const yc = s * (.125 + yb) / 2, hw = r.H3 / 2 + .05, bx = (x0, x1, y0, y1, z0, z1) => box(xg0 + x0, xg0 + x1, yc + y0, yc + y1, z0, z1), zt = r.eC + r.H3 + .07, zr = r.rnk - .4, sz = `${f2(r.H3)}x${f2(r.H3)}`;
    add(`บานระบาย ${sz} ${nm}`, 'gate', 'gate', bx(-.08, -.06, -hw, hw, r.eC - .03, zt)); const nr = Math.max(2, Math.ceil(r.H3 / .5) + 1);
    for (let i = 0; i < nr; i++) { const v = r.eC + .05 + (r.H3 - .12) * i / (nr - 1); add(`คานเสริมบาน ${nm} ${i + 1}`, 'gate', 'gate', bx(-.16, -.08, -hw, hw, v, v + .08)); }
    for (const k of S2) add('รางบาน ' + nm, 'gate', 'steel', bx(-.17, 0, k < 0 ? -hw - .11 : hw + .01, k < 0 ? -hw - .01 : hw + .11, eB, zr)); add('คานหัวราง ' + nm, 'gate', 'steel', bx(-.17, 0, -hw - .01, hw + .01, zr - .1, zr));
    const d = r.eD, sx = xg0 - .12; add('ก้านยกบาน ' + nm, 'gate', 'steel', rod([sx, yc, zt - .07], [sx, yc, d + 1], .03, 12)); add('แท่นเครื่องกว้าน ' + nm, 'gate', 'steel', bx(-.3, .06, -.18, .18, d, d + .6)); add('เครื่องกว้าน ' + nm, 'gate', 'gate', bx(-.35, .11, -.15, .15, d + .6, d + .88));
    add('เพลามือหมุน ' + nm, 'gate', 'steel', rod([xg0 - .53, yc, d + .74], [xg0 - .35, yc, d + .74], .02));
    const ring = (q, n) => Array.from({length: n}, (_, i) => [yc + q * Math.cos(i * 2 * Math.PI / n), d + .74 + q * Math.sin(i * 2 * Math.PI / n)]); add('พวงมาลัย ' + nm, 'gate', 'steel', ext('x', ring(.28, 20), xg0 - .55, xg0 - .52, [ring(.25, 20)]));
    add('ซี่พวงมาลัย ' + nm, 'gate', 'steel', bx(-.54, -.53, -.01, .01, d + .5, d + .98)); add('ซี่พวงมาลัย ' + nm, 'gate', 'steel', bx(-.54, -.53, -.24, .24, d + .73, d + .75));
  }
  add('ตอม่อกลาง', 'con', 'con', ext('z', [[x5 + .62, .07], [x5 + .68, .125], [xg0, .125], [xg0, -.125], [x5 + .68, -.125], [x5 + .62, -.07]], eB, r.rnk));
  for (const [n, a, b, w] of [['ปีกหน้า', .44, .45, .075], ['เอว', .45, .61, .004], ['ปีกหลัง', .61, .62, .075]]) add('เหล็ก WF ' + n, 'gate', 'steel', box(x5 + a, x5 + b, -w, w, eB, r.rnk));
  const col = [-1, 1].map(s => [[.1, r.rnk], [yo - .2, r.rnk], [yo - .2, r.eD - .75], [yo - .35, r.eD - .6], [.25, r.eD - .6], [.1, r.eD - .75]].map(([y, z]) => [s * y, z])), yc = (.125 + yb) / 2, hg = r.H3 / 2;
  add('กำแพงบานระบาย เสา และคาน', 'con', 'con', ext('x', [[-yo, r.eC], [-yc - hg, r.eC], [-yc - hg, r.eC + r.H3], [-yc + hg, r.eC + r.H3], [-yc + hg, r.eC], [yc - hg, r.eC], [yc - hg, r.eC + r.H3], [yc + hg, r.eC + r.H3], [yc + hg, r.eC], [yo, r.eC], [yo, r.eD - .2], [-yo, r.eD - .2]], xg0, xg1, col));
  const hT = Math.min(r.eC + r.H + r.T3, r.rnk - .1); add('กำแพงหน้าท่อ เสา และคาน', 'con', 'con', ext('x', [[-yo, hT], [yo, hT], [yo, r.eD - .2], [-yo, r.eD - .2]], xh, xh + .25, col));
  add('พื้นสะพานบริการ หนา 0.20', 'con', 'con', box(xg0 - 1, xh + .25, -yo, yo, r.eD - .2, r.eD));
  const by = Math.min(.66, yo - 1.9); if (xc1 > xh + 1) { add(`พื้นสะพานเข้า 2 ช่วง L7 ${f2(r.L7)}`, 'con', 'con', box(xh + .27, xc1, by, by + 1.2, r.eD - .2, r.eD));
    for (const [i, x] of [[1, xh + .28 + (xc1 - xh - .27) / 2 - .1], [2, xc1 - .2]]) { add('คานรับสะพาน ' + i, 'con', 'con', box(x, x + .2, 0, yo, r.eD - .6, r.eD - .2)); for (const y of [0, yo - .2]) if (r.eD - .6 > top(x)) add('เสารับสะพาน ' + i, 'con', 'con', box(x, x + .2, y, y + .2, top(x) - .02, r.eD - .6)); } }
  // ---------- ท่อ Collar กำแพงปลายท่อ
  const sec = x => { const o = r.eC - sl * (x - xh), c = .1, H = r.H; return {o: [[-yo, o - r.T2], [yo, o - r.T2], [yo, o + H + r.T3], [-yo, o + H + r.T3]], h: S2.map(s => { const a = s < 0 ? -yi : tm / 2, b = s < 0 ? -tm / 2 : yi; return [[a + c, o], [a, o + c], [a, o + H - c], [a + c, o + H], [b - c, o + H], [b, o + H - c], [b, o + c], [b - c, o]]; })}; };
  const at = (x, l) => l.map(p => [x, ...p]), A = sec(xh), Z = sec(xe); add(`ท่อเหลี่ยมคู่ ${f2(r.G)} x ${f2(r.H)}`, 'con', 'con', loft(at(xh, A.o), at(xe, Z.o), A.h.map(l => at(xh, l)), Z.h.map(l => at(xe, l))));
  const cx = []; for (let k = -30; k <= 30; k++) { const x = xcc + k * r.L6; if (!k || (x > xh + .88 * r.L6 && x < xe - .88 * r.L6)) cx.push(x); }
  cx.forEach((x, i) => { const b = bot(x), t = top(x), y = yo + 1; add(`COLLAR ${i + 1}`, 'con', 'con', ext('x', [[-y, b - 1], [y, b - 1], [y, t + .5], [-y, t + .5]], x - .1, x + .1, [[[-yo, b], [yo, b], [yo, t], [-yo, t]]])); });
  const ye = yo + .2, zp = r.eJ - r.T2; add(`กำแพงปลายท่อ ระดับ "ฉ" +${f2(eF)}`, 'con', 'con', ext('x', [[-ye, zp], [-yo, zp], [-yo, pr], [yo, pr], [yo, zp], [ye, zp], [ye, eF], [-ye, eF]], xe - .2, xe));
  add('WATERSTOP TYPE B', 'con', 'ws', box(xe - .1, xe + .12, -yo + .15, yo - .15, r.eJ - .23, r.eJ - .22)); add('BITUMINOUS JOINT FILLER 1 ซม.', 'con', 'bit', box(xe, xe + .01, -yi, yi, zp, r.eJ - .01));
  // ---------- OUTLET
  const xo = xe + .01, J = r.eJ, tf = Math.min(Math.tan(27.5 * Math.PI / 180), (eCh - .1 - J) * r.Z3 / (xm - xo)), yE = yb + (xm - xo) * tf, zE = J + (yE - yb) / r.Z3, ts = r.T4 * Math.hypot(1, 1 / r.Z3);
  add('พื้น OUTLET TRANSITION', 'con', 'con', ext('y', [[xo, J - r.T4 - .25], [xo + .4, J - r.T4 - .25], [xo + .69, J - r.T4], [xm, J - r.T4], [xm, J], [xo, J]], -yb, yb));
  const l2 = Math.min(2 * r.H2, r.L4 / 3); add(`END SILL H2 ${f2(r.H2)}`, 'con', 'con', loft([[xm - l2, -yb, J], [xm, -yb, J], [xm, -yb - Math.min(r.H2 * r.Z3, yE - yb), J + r.H2]], [[xm - l2, yb, J], [xm, yb, J], [xm, yb + Math.min(r.H2 * r.Z3, yE - yb), J + r.H2]]));
  for (const s of S2) { add(`พื้นลาดข้าง 1:${r.Z3}`, 'con', 'con', loft([[xo, s * yb, J - ts], [xm, s * yb, J - ts], [xm, s * yE, zE - ts]], [[xo, s * yb, J], [xm, s * yb, J], [xm, s * yE, zE]]));
    add('กำแพง OUTLET', 'con', 'con', loft([[xo, s * yb, J - ts], [xm, s * yE, zE - ts], [xm, s * (yE + .225), zE - ts], [xo, s * (yb + .225), J - ts]], [[xo, s * yb, eF], [xm, s * yE, eCh], [xm, s * (yE + .225), eCh], [xo, s * (yb + .225), eF]])); }
  const yk = yb + (eCh - J) * r.Z3, tk = r.T4 * 2.06, hp = [[0, J - 1], [yb + .236, J - 1], [yk + 1, eCh - tk], [yk + 1, eCh], [yk, eCh], [yb + r.H2 * r.Z3, J + r.H2]], cu = [...hp.slice(1), ...hp.slice(1).reverse().map(([y, z]) => [-y, z])];
  add('CUTOFF ปลาย OUTLET', 'con', 'con', ext('x', cu, xm, xL));
  // ---------- ดิน หินเรียง
  const La = Math.max(1.5, r.L), xa = -La - 6, xb = xL + r.L5 + 6, YB = Math.max(18, r.B3 / 2 + (eY - r.eK) * r.Z2 + 4.25, yk + 6), key = 2 * tr;
  const canal = (nm, x0, x1, b, e, Zs, zt, kind) => { const hy = Math.hypot(1, Zs), U = d => [[b / 2 + d * (hy - Zs), e - d], [b / 2 + (zt - e) * Zs + d * hy, zt]], sym = h => [...h, ...[...h].reverse().map(([y, z]) => [-y, z])];
    const layer = (d0, d1) => { const a = U(d0), c = U(d1), P = [...a, c[1], c[0]]; return ext('x', [...P.slice(0, 2), ...P.slice(2), ...[c[0], c[1], a[1], a[0]].map(([y, z]) => [-y, z])], x0, x1); };
    const soil = d => ext('x', [...sym([U(d)[0], U(d)[1], [YB, zt], [YB, zb]])], x0, x1);
    if (kind == 'nat') add('ดินเดิมและคลอง' + nm, 'soil', 'gras', soil(0), 'gras'); else if (kind == 'key') { add('KEY หินก่อ ' + nm, 'soil', 'rip', layer(0, key)); add('ดินใต้ KEY ' + nm, 'soil', 'nat', soil(key)); }
    else { add(`หินเรียง${nm} หนา ${f2(tr)}`, 'soil', 'rip', layer(0, tr)); add(`ทรายหยาบและกรวด ${nm} 0.15`, 'soil', 'grav', layer(tr, tr + tg)); add('ดินใต้หินเรียง' + nm, 'soil', 'nat', soil(tr + tg)); } };
  canal('เหนือน้ำ', xa, -La, r.B3, r.eK, r.Z2, eY, 'nat'); canal('เหนือน้ำ', -La, -La + .5, r.B3, r.eK, r.Z2, eY, 'key'); canal('เหนือน้ำ', -La + .5, 0, r.B3, r.eK, r.Z2, eY, 'rip');
  const xk = xL + r.L5; canal('ท้ายน้ำ', xL, xk - .5, r.B6, r.eN, r.Z3, eCh, 'rip'); canal('ท้ายน้ำ', xk - .5, xk, r.B6, r.eN, r.Z3, eCh, 'key'); canal('ท้ายน้ำ', xk, xb, r.B6, r.eN, r.Z3, eCh, 'nat');
  const v1 = tr * Math.hypot(1, 1 / r.Z1), v2 = (tr + tg) * Math.hypot(1, 1 / r.Z1), xs = xh + .25, step = (g, d) => x => g(x) + (cx.some(c => Math.abs(x - c) < .1) ? d : 0), T = step(top, .5), cc = cx.flatMap(c => [c - .1, c + .1]);
  const bands = (n, m, X, t, b, tk) => band(X.filter(x => x >= X[0] - 1e-9 && x <= X[1] + 1e-9), t, b).forEach(P => add(n, 'soil', m, ext('y', P, -yo, yo), tk));
  const mx = (...g) => x => Math.max(...g.map(f => f(x)));
  bands(`หินเรียงลาดทำนบ หนา ${f2(tr)}`, 'rip', [xs, xc1, ...cc], dam, mx(T, x => dam(x) - v1)); bands('ทรายหยาบและกรวด ลาดทำนบ 0.15', 'grav', [xs, xc1, ...cc], x => dam(x) - v1, mx(T, x => dam(x) - v2));
  bands('ดินลูกรังบดอัด หลังทำนบ หนา 0.25', 'lat', [xc1, xc2, ...cc], dam, mx(T, x => dam(x) - .25));
  bands('ดินถมบดอัดแน่นบนหลังท่อ', 'gras', [xs, xe - .2, xc1, xc2, xt, ...cc], x => x < xc1 ? dam(x) - v2 : x < xc2 ? r.eD - .25 : dam(x), T, 'auto');
  add('คอนกรีตหยาบ ใต้อาคาร', 'con', 'lean', box(x5, xh, -yo, yo, zs - .1, zs)); add('คอนกรีตหยาบ ใต้ท่อ หนา 0.10', 'con', 'lean', ext('y', [[xh, bot(xh)], [xe, bot(xe)], [xe, bot(xe) - .1], [xh, bot(xh) - .1]], -yo, yo));
  const fd = [[0, r.eK - r.H1], [r.T5, r.eK - r.H1], [r.T5, zA(r.T5) - r.T1], [x5, eB - r.T1], [x5, zs - .1], [xh, zs - .1], [xh, bot(xh) - .1]]; for (const c of cx) fd.push([c - .1, bot(c - .1) - .1], [c - .1, bot(c) - 1], [c + .1, bot(c) - 1], [c + .1, bot(c + .1) - .1]);
  fd.push([xe, bot(xe) - .1], [xo, J - r.T4 - .25], [xo + .4, J - r.T4 - .25], [xo + .69, J - r.T4], [xm, J - r.T4], [xm, J - 1], [xL, J - 1], [xL, zb], [0, zb]); add('ดินฐานราก', 'soil', 'nat', ext('y', clean3(fd), -yo, yo));
  const Tn = 'ทำนบดินและตลิ่ง', cell = (P, g, tk) => { for (const s of S2) { const q = P.map(([x, y]) => [x, s * y]); add(Tn, 'soil', 'soil', loft(q.map(([x, y]) => [x, y, zb]), q.map(([x, y]) => [x, y, g(x, Math.abs(y))])), tk); } };
  const dU = x => r.eK + x / r.Z1, bU = y => r.eK + (y - r.B3 / 2) / r.Z2, x52 = x5 - .05, x88 = xh + .3, ys2 = yS + .3;
  const slope = P => { if (!P) return; const hi = clip(P, p => dU(p[0]) - eY), lo = clip(P, p => eY - dU(p[0])); if (hi) cell(hi, x => dU(x), 'rip'); if (!lo) return; const a = clip(lo, p => dU(p[0]) - bU(p[1])), b = clip(lo, p => bU(p[1]) - dU(p[0])); if (a) cell(a, x => dU(x), 'rip'); if (b) { const c = clip(b, p => eY - bU(p[1])), d = clip(b, p => bU(p[1]) - eY); if (c) cell(c, (x, y) => bU(y), 'rip'); if (d) cell(d, () => eY, 'gras'); } };
  slope([[0, h1], [x52, yA(x52)], [x52, YB], [0, YB]]); slope([[x52, ys2], [x88, ys2], [x88, YB], [x52, YB]]); if (xc1 > x88) slope([[x88, yo], [xc1, yo], [xc1, YB], [x88, YB]]);
  cell([[xc1, yo], [xc2, yo], [xc2, YB], [xc1, YB]], () => r.eD, 'lat'); const xt2 = Math.min(xt, xe - .2); cell([[xc2, yo], [xt2, yo], [xt2, YB], [xc2, YB]], dam, 'gras'); if (xe - .2 > xt2 + .01) cell([[xt2, yo], [xe - .2, yo], [xe - .2, YB], [xt2, YB]], () => eF, 'gras'); cell([[xe - .2, ye], [xe, ye], [xe, YB], [xe - .2, YB]], () => eF, 'gras');
  const gE = x => eF + (eCh - eF) * (x - xe) / (xL - xe); cell([[xe, ye], [xm, yE + .225], [xm, YB], [xe, YB]], gE, 'gras'); cell([[xm, yk + 1], [xL, yk + 1], [xL, YB], [xm, YB]], gE, 'gras');
  for (const s of S2) { const a = Math.min(s * yo, s * ys2), b = Math.max(s * yo, s * ys2); add('ดินฐานรากช่องน้ำล้นข้าง', 'soil', 'nat', box(x52, x88, a, b, zb, zs));
    const xw = xo + (yo - yb) / tf, zw = y => J + (y - yb) / r.Z3 - ts, q = [[xw, s * yo], [xm, s * yo], [xm, s * yE]]; add('ดินใต้พื้นลาดข้าง OUTLET', 'soil', 'nat', loft(q.map(p => [...p, zb]), q.map(p => [...p, zw(Math.abs(p[1]))]))); }
  // ---------- น้ำ
  const wu = r.rnk, yW = r.B3 / 2 + (wu - r.eK) * r.Z2, xw = Math.max((wu - r.eK) * r.Z1, xs + .02), half = [[xa, 0], [xg0, 0], [xg0, yb], [x5, yb], ...oT, [xw, yo], [xw, Math.max(yW, yS + .5)], [xa, yW]], yd = r.B6 / 2 + (r.rns2 - r.eN) * r.Z3;
  for (const s of S2) { const m = (P, z) => [[wind(P.map(([x, y]) => [x, s * y]), 1).map(p => [...p, z])]]; add(`น้ำเหนืออาคาร ร.น.ก. +${f2(wu)}`, 'wat', 'wat', m(half, wu)); add(`น้ำท้ายอาคาร +${f2(r.rns2)}`, 'wat', 'wat', m([[xo, 0], [xb, 0], [xb, yd], [xo, yd]], r.rns2)); }
  // ---------- ราวสะพาน
  const rail = (n, ax, a, b, c) => { const k = Math.max(1, Math.round((b - a) / 1.45)), z = r.eD, w = (b - a - .15) / k, B = (u0, u1, d, z0, z1) => ax == 'x' ? box(u0, u1, c - d, c + d, z0, z1) : box(c - d, c + d, u0, u1, z0, z1);
    for (let i = 0; i <= k; i++) { add('เสาราว ' + n, 'rail', 'con', B(a + i * w, a + i * w + .15, .075, z, z + 1)); if (i < k) add('ราวกลาง ' + n, 'rail', 'con', B(a + i * w + .15, a + (i + 1) * w, .05, z + .45, z + .57)); } add('ราวบน ' + n, 'rail', 'con', B(a, b, .09, z + 1, z + 1.12)); };
  const x6 = xg0 - .915, x8 = xh + .16; rail('เหนือน้ำ', 'y', -yo + .02, yo - .02, x6); for (const s of S2) rail(s < 0 ? 'ข้างหน้า' : 'ข้างหลัง', 'x', x6 + .1, x8 + .075, s * (yo - .09));
  rail('ท้าย', 'y', -yo + .19, by - .09, x8); if (yo - .19 - by - 1.18 > .3) rail('ท้าย', 'y', by + 1.18, yo - .19, x8); if (xc1 > xh + 1) for (const y of [by + .09, by + 1.11]) rail('สะพานเข้า', 'x', xh + .32, xc1 - .03, y);
  const o = x => r.eC - sl * (x - xh);
  // ---------- เหล็กเสริม: เส้นกลมตามขนาดจริง ดัดโค้งและงอขอ 180 องศา  R = [ชื่อ, 'bar', {c:สี, d:ขนาด ม., n:เบอร์, k:กลุ่มสี}, เส้นทาง]
  {
  const st = r.st, BC = {out: [52, 104, 200], in: [44, 154, 86], add: [240, 180, 40], ver: [84, 89, 96], dis: [158, 164, 170]};
  const v3 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = a => Math.hypot(...a), uni = a => { const l = len(a) || 1; return a.map(v => v / l); };
  const bend = (P, d, u0, u1, rf = 4 * d) => { P = P.filter((p, i) => !i || len(sub(p, P[i - 1])) > 1e-4); if (P.length < 2 || len(sub(P[0], P.at(-1))) < .02 && P.length < 3) return null; const R = Math.max(.024, 2.5 * d), o = [];
    P = P.map(p => [...p]); for (const [e, f, u] of [[0, 1, u0], [P.length - 1, P.length - 2, u1]]) if (u) { const t = uni(sub(P[f], P[e])), l = len(sub(P[f], P[e])); P[e] = v3(P[e], t, Math.min(R, l * .3)); }
    const hook = (E, F, u) => { const t = uni(sub(E, F)), q = []; for (let i = 1; i <= 6; i++) { const a = Math.PI * i / 6; q.push(v3(v3(E, t, R * Math.sin(a)), u, R * (1 - Math.cos(a)))); } q.push(v3(q.at(-1), t, -Math.max(.05, 4 * d))); return q; };
    if (u0) o.push(...hook(P[0], P[1], u0).reverse()); o.push(P[0]);
    for (let i = 1; i < P.length - 1; i++) { const a = uni(sub(P[i - 1], P[i])), b = uni(sub(P[i + 1], P[i])), c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; if (c < -.999) { o.push(P[i]); continue; }
      const h = Math.acos(Math.max(-1, Math.min(1, c))) / 2, t = Math.min(rf / Math.tan(h), .42 * len(sub(P[i - 1], P[i])), .42 * len(sub(P[i + 1], P[i]))), A = v3(P[i], a, t), B = v3(P[i], b, t); for (let j = 0; j <= 4; j++) { const k = j / 4; o.push([0, 1, 2].map(m => A[m] * (1 - k) ** 2 + 2 * P[i][m] * k * (1 - k) + B[m] * k * k)); } }
    o.push(P.at(-1)); if (u1) o.push(...hook(P.at(-1), P.at(-2), u1)); return o; };
  // รายการเหล็ก: [จุด, ทิศงอขอต้น, ทิศงอขอปลาย]
  const put = (t, d, k, n, F) => { F = F.filter(Boolean).map(f => bend(f[0], d, f[1], f[2], f[3])).filter(p => p && p.flat().every(Number.isFinite)); if (F.length) R.push([t, 'bar', {c: BC[k], d, n, k}, F]); };
  const sp = n => st[n - 1].s, bar = (n, k, F) => put(`เบอร์ ${n} ø${st[n - 1].d} @ ${f2(sp(n))} ${n == 8 ? 'ผิวนอกท่อ เหนือผนังกลาง' : st[n - 1].pos}`, st[n - 1].d / 1000, k, n, F), aux = (t, d, k, F) => put(t, d / 1000, k, 0, F);
  const seq = (a, b, s) => { const o = []; if (b < a) return o; const n = Math.floor((b - a) / s + 1e-6); for (let i = 0; i <= n; i++) o.push(a + i * s); return o; };
  const YY = yo - .05, up = [0, 0, 1], dn = [0, 0, -1], X_ = [1, 0, 0], _X = [-1, 0, 0], Y = s => [0, s, 0], both = f => S2.flatMap(f);
  const stir = (P, c) => { const q = v3(P[0], uni(sub(c, P[0])), .06); return [[q, ...P, P[0], v3(q, uni(sub(P[1], P[0])), .02)], null, null, .018]; };
  // ท่อเหลี่ยมคู่
  const yw = yo - .07, xs = (n, k = 0) => seq(xh + .1 + k, xe - .08, sp(n)), G3 = yi - r.G / 3, G6 = tm / 2 + r.G / 6, mid = x => o(x) + r.H / 2, lap = .38;
  bar(7, 'in', xs(7).flatMap(x => [[[[x, -YY, o(x) + r.H + .05], [x, YY, o(x) + r.H + .05]], up, up], [[[x, -YY, o(x) - .05], [x, YY, o(x) - .05]], dn, dn]]));
  bar(9, 'out', xs(9).flatMap(x => both(s => { const q = x + (s > 0 ? .02 : 0); return [[[[q, -s * lap, top(q) - .07], [q, s * yw, top(q) - .07], [q, s * yw, mid(q) - lap]], dn, Y(-s)], [[[q + .02, -s * lap, bot(q) + .07], [q + .02, s * yw, bot(q) + .07], [q + .02, s * yw, mid(q) + lap]], up, Y(-s)]]; })));
  bar(10, 'add', xs(10, sp(10) / 2).flatMap(x => both(s => [[[[x, s * G3, top(x) - .07], [x, s * yw, top(x) - .07], [x, s * yw, o(x) + r.H * 2 / 3]], dn, Y(-s)], [[[x + .02, s * G3, bot(x) + .07], [x + .02, s * yw, bot(x) + .07], [x + .02, s * yw, o(x) + r.H / 3]], up, Y(-s)]])));
  bar(8, 'add', xs(8, sp(8) / 2).flatMap(x => [[[[x, -G6, top(x) - .07], [x, G6, top(x) - .07]], dn, dn], [[[x, -G6, bot(x) + .07], [x, G6, bot(x) + .07]], up, up]]));
  bar(11, 'ver', xs(11, .05).flatMap(x => [[-yi - .05, -1], [-.05, 1], [.05, -1], [yi + .05, 1]].map(([y, u]) => [[[x, y, bot(x) + .09], [x, y, top(x) - .09]], Y(u), Y(u)])));
  const lx = (y, g, u) => [[[xh + .06, y, g(xh + .06)], [xe - .06, y, g(xe - .06)]], u, u];
  bar(12, 'dis', [...seq(-yo + .15, yo - .12, sp(12)).flatMap(y => [lx(y, x => o(x) + r.H + .067, up), lx(y, x => top(x) - .087, dn), lx(y, x => o(x) - .067, dn), lx(y, x => bot(x) + .087, up)]), ...seq(.12, r.H - .08, sp(12)).flatMap(h => [[-yi - .065, -1], [-yw + .017, 1], [-.035, 1], [.035, -1], [yi + .065, 1], [yw - .017, -1]].map(([y, u]) => lx(y, x => o(x) + h, Y(u))))]);
  // COLLAR
  aux('ø12 @ 0.20 COLLAR', 12, 'dis', cx.flatMap(x => [[x - .05, X_], [x + .05, _X]].flatMap(([q, u]) => { const b = bot(x), t = top(x), y = yo + .95, V = (Y0, a, c) => [[[q, Y0, a], [q, Y0, c]], u, u], h = (z, a, c) => [[[q + u[0] * .012, a, z], [q + u[0] * .012, c, z]], u, u];
    return [...seq(-y, y, .2).flatMap(v => Math.abs(v) > yo + .03 ? [V(v, b - .95, t + .45)] : [V(v, b - .95, b - .04), V(v, t + .04, t + .45)]), ...seq(b - .95, t + .45, .2).flatMap(z => z > b - .03 && z < t + .03 ? both(s => [h(z, s * (yo + .04), s * y)]) : [h(z, -y, y)])]; })));
  // กำแพงน้ำล้นรูปฝักถั่ว
  const pth = (P, s, c = 0) => { const q = []; for (let i = 0; i < P.length - 1; i++) { const [a, b] = [P[i], P[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); while (c <= l) { q.push([a[0] + (b[0] - a[0]) * c / l, a[1] + (b[1] - a[1]) * c / l]); c += s; } c -= l; } return q; };
  const vz = Math.min(r.rnk - r.eC - .1, r.V1 + .5), Lf = Math.min(r.L10 > .3 ? r.L10 : .8, r.H4 * .85), lean = p => { const c = [Math.max(x5 + .2, Math.min(xh + .05, p[0])), Math.min(p[1], yS + .05)], d = Math.hypot(p[0] - c[0], p[1] - c[1]) || 1; return [(c[0] - p[0]) / d, (c[1] - p[1]) / d]; };
  const wal = (p, s, zt, k, dz) => { const n = lean(p), N = [n[0], s * n[1], 0], a = [p[0], s * p[1], zs + dz]; return [[v3(a, N, Lf), a, [p[0] + n[0] * .15 * k, s * (p[1] + n[1] * .15 * k), zt]], up, N]; };
  bar(2, 'out', pth(bean(.1, .65), sp(2)).flatMap(p => S2.map(s => wal(p, s, r.rnk - .05, 1, .07)))); bar(3, 'add', pth(bean(.1, .65), sp(3), sp(3) / 2).flatMap(p => S2.map(s => wal(p, s, r.eC + vz, (vz + r.eC - zs) / (r.rnk - zs), .09))));
  aux('ø12 @ 0.20 กำแพงน้ำล้น ผิวใน', 12, 'in', pth(bean(-.2, .35), .2, .1).flatMap(p => S2.map(s => { const n = lean(p), N = [-n[0], -s * n[1], 0]; return [[[p[0], s * p[1], zs + .1], [p[0], s * p[1], r.rnk - .05]], N, N]; })));
  aux('ø12 @ 0.20 กำแพงน้ำล้น แนวนอน งอตามรูป', 12, 'dis', seq(r.eC + .1, r.rnk - .05, .2).flatMap(z => { const k = (z - r.eC) / (r.rnk - r.eC); return [bean(.085 * (1 - k) - .065 * k, .6), bean(-.185, .36)].flatMap(P => S2.map(s => [[[P[0][0], s * (yo - .12), z], ...P.map(p => [p[0], s * p[1], z]), [P.at(-1)[0], s * (yo - .12), z]], null, null, .01])); }));
  // กำแพงข้างช่องบาน
  bar(4, 'in', seq(eB + .1, r.rnk - .05, sp(4)).flatMap(z => S2.map(s => [[[x5 + .06, s * (yb + .07), z], [x5 + .06, s * YY, z], [xg1 - .06, s * YY, z], [xg1 - .06, s * (yb + .07), z]], X_, _X])));
  aux('ø12 @ 0.20 กำแพงข้างช่องบาน', 12, 'dis', both(s => [...seq(x5 + .12, xg1 - .06, .2).flatMap(x => [[yo - .067, -1], [yb + .06, 1]].map(([y, u]) => [[[x, s * y, zs + .1], [x, s * y, r.rnk - .05]], Y(s * u), Y(s * u)])), ...seq(eB + .15, r.rnk - .05, .2).map(z => [[[x5 + .08, s * (yb + .075), z], [xg0 - .03, s * (yb + .075), z]], Y(s), Y(s)])]));
  // กำแพงหน้าท่อและกำแพงบานระบาย
  if (r.rnk - hT > .25) { bar(5, 'out', seq(-YY, YY, sp(5)).map(y => [[[xh + .2, y, hT - .3], [xh + .2, y, r.rnk - .05]], _X, _X])); aux('ø12 @ 0.20 กำแพงหน้าท่อ', 12, 'dis', [...seq(-YY, YY, .2).map(y => [[[xh + .05, y, hT - .3], [xh + .05, y, r.rnk - .05]], X_, X_]), ...seq(hT + .06, r.rnk - .05, .2).flatMap(z => [[xh + .065, X_], [xh + .185, _X]].map(([x, u]) => [[[x, -YY, z], [x, YY, z]], u, u]))]); }
  const zo = r.eC + r.H3 + .05, gap = [[-YY, -yc - hg - .05], [-yc + hg + .05, yc - hg - .05], [yc + hg + .05, YY]];
  aux('ø12 @ 0.20 กำแพงบานระบาย', 12, 'ver', [[xg0 + .05, X_], [xg1 - .05, _X]].flatMap(([x, u]) => [...seq(-YY, YY, .2).map(y => [[[x, y, gap.some(g => y >= g[0] - .01 && y <= g[1] + .01) ? zs + .1 : zo], [x, y, r.rnk - .05]], u, u]), ...seq(r.eC + .1, r.rnk - .05, .2).flatMap(z => (z > zo ? [[-YY, YY]] : gap.filter(g => g[1] - g[0] > .1)).map(g => [[[x + u[0] * .014, g[0], z], [x + u[0] * .014, g[1], z]], u, u]))]));
  // เสา คาน และพื้นสะพาน
  const colm = (x, y, w, d, z0, z1) => { const c = .045, P = [[x + c, y + c], [x + w - c, y + c], [x + w - c, y + d - c], [x + c, y + d - c]], m = [x + w / 2, y + d / 2]; return {v: P.map(p => [[[...p, z0], [...p, z1]], null, uni([m[0] - p[0], m[1] - p[1], 0])]), s: seq(z0 + .3, z1 - .08, .2).map(z => { const e = .012, Q = [[x + c - e, y + c - e, z], [x + w - c + e, y + c - e, z], [x + w - c + e, y + d - c + e, z], [x + c - e, y + d - c + e, z]]; return stir(Q, [...m, z]); })}; };
  const beam = (x, w, y0, y1, z0, z1) => ({s: seq(y0 + .06, y1 - .05, .2).map(y => stir([[x + .035, y, z1 - .035], [x + w - .035, y, z1 - .035], [x + w - .035, y, z0 + .035], [x + .035, y, z0 + .035]], [x + w / 2, y, (z0 + z1) / 2])), l: (z, xs, u) => xs.map(q => [[[x + q, y0 + .05, z], [x + q, y1 - .05, z]], u, u])});
  const C1 = [xg0, xh].flatMap(x => [-yo, -.1, yo - .2].map(y => colm(x, y, .25, .2, r.rnk - .5, r.eD - .05))), Bm = [xg0, xh].map(x => beam(x, .25, -yo, yo, r.eD - .6, r.eD));
  aux('4-ø19 เสารับสะพานบริการ', 19, 'ver', C1.flatMap(c => c.v)); aux('3-ø19 คานสะพานบริการ ล่าง', 19, 'in', Bm.flatMap(b => b.l(r.eD - .55, [.055, .125, .195], up))); aux('2-ø15 คานสะพานบริการ บน', 15, 'out', Bm.flatMap(b => b.l(r.eD - .05, [.055, .195], dn))); aux('2-ø9 คานสะพานบริการ ข้าง', 9, 'dis', Bm.flatMap(b => b.l(r.eD - .3, [.045, .205], dn)));
  const P2 = [], B2 = [];
  const dk = (n, a, b, y0, y1) => { aux('ø9 @ 0.20 ' + n, 9, 'dis', seq(a + .08, b - .05, .2).flatMap(x => [[[[x, y0 + .04, r.eD - .137], [x, y1 - .04, r.eD - .137]], up, up], [[[x, y0 + .04, r.eD - .057], [x, y1 - .04, r.eD - .057]], dn, dn]])); };
  dk('พื้นสะพานบริการ', xg0 - 1, xh + .25, -yo, yo); aux('ø12 @ 0.20 พื้นสะพานบริการ', 12, 'in', seq(-YY, YY, .2).flatMap(y => [[[[xg0 - .95, y, r.eD - .15], [xh + .2, y, r.eD - .15]], up, up], [[[xg0 - .95, y, r.eD - .045], [xh + .2, y, r.eD - .045]], dn, dn]]));
  if (xc1 > xh + 1) { const xm1 = xh + .28 + (xc1 - xh - .27) / 2, sp6 = [[xh + .31, xm1 - .02], [xm1 + .02, xc1 - .04]];
    bar(6, 'in', seq(by + .06, by + 1.16, sp(6)).flatMap(y => sp6.flatMap(([a, b]) => [[[[a, y, r.eD - .155], [b, y, r.eD - .155]], up, up], [[[a, y, r.eD - .04], [b, y, r.eD - .04]], dn, dn]]))); dk('พื้นสะพานเข้า', xh + .27, xc1, by, by + 1.2);
    for (const x of [xm1 - .1, xc1 - .2]) { B2.push(beam(x, .2, 0, yo, r.eD - .6, r.eD - .2)); for (const y of [0, yo - .2]) if (r.eD - .6 > top(x) + .3) P2.push(colm(x, y, .2, .2, top(x) - .12, r.eD - .25)); }
    aux('4-ø15 เสารับสะพานเข้า', 15, 'ver', P2.flatMap(c => c.v)); aux('3-ø15 คานรับสะพานเข้า ล่าง', 15, 'in', B2.flatMap(b => b.l(r.eD - .55, [.05, .1, .15], up))); aux('2-ø15 คานรับสะพานเข้า บน', 15, 'out', B2.flatMap(b => b.l(r.eD - .25, [.05, .15], dn))); }
  aux('ปลอก ø6 @ 0.20 เสาและคาน', 6, 'dis', [...C1, ...P2, ...Bm, ...B2].flatMap(c => c.s));
  // ทางเข้า
  const wh = x => Math.min(dam(x), r.rnk) - .05, scan = (a, b, f) => { let u = null, v = null; for (let i = 0; i <= 60; i++) { const x = a + (b - a) * i / 60; if (f(x)) { u ??= x; v = x; } } return u != null && v - u > .25 ? [u, v] : null; };
  bar(1, 'out', seq(.3, x5 - .05, sp(1)).flatMap(x => wh(x) - zA(x) < .2 ? [] : both(s => [[[[x, s * (yA(x) - .06 - Math.min(.9, yA(x) * .6)), zA(x) - r.T1 + .07], [x, s * (yA(x) - .06), zA(x) - r.T1 + .07], [x, s * (yA(x) - .06), wh(x)]], up, Y(-s)]])));
  aux('ø12 @ 0.20 กำแพงข้างทางเข้า', 12, 'dis', both(s => [...seq(.4, x5 - .05, .2).flatMap(x => wh(x) - zA(x) < .2 ? [] : [[[[x, s * (yA(x) - .15), zA(x) - r.T1 + .1], [x, s * (yA(x) - .15), wh(x)]], Y(s), Y(s)]]), ...seq(.1, r.rnk - eB, .2).flatMap(h => { const q = scan(.05, x5 - .03, x => wh(x) > zA(x) + h); return q ? [.074, .136].map(c => [q.map(x => [x, s * (yA(x) - c), zA(x) + h]), null, null]) : []; })]));
  const yT = yS + .28;
  aux('ø12 @ 0.20 พื้นทางเข้า บน', 12, 'in', [...seq(r.T5 + .1, x5, .2).map(x => [[[x, -yA(x) + .06, zA(x) - .06], [x, yA(x) - .06, zA(x) - .06]], dn, dn]), ...seq(x5 + .1, xg0 - .05, .2).map(x => [[[x, -YY, eB - .06], [x, YY, eB - .06]], dn, dn]), ...seq(xg0 + .08, xh + .2, .2).map(x => [[[x, -yT, r.eC - .06], [x, yT, r.eC - .06]], dn, dn]), ...both(s => seq(x5 + .1, xg0, .2).map(x => [[[x, s * (yo - .15), r.eC - .06], [x, s * yT, r.eC - .06]], dn, dn]))]);
  aux('ø12 @ 0.20 พื้นทางเข้า ล่าง', 12, 'out', [...seq(r.T5 + .1, x5, .2).map(x => [[[x, -yA(x) + .06, zA(x) - r.T1 + .09], [x, yA(x) - .06, zA(x) - r.T1 + .09]], up, up]), ...seq(x5 + .02, xh + .3, .2).map(x => [[[x, -yT, zs + .075], [x, yT, zs + .075]], up, up])]);
  aux('ø12 @ 0.20 พื้นทางเข้า ทางยาว', 12, 'dis', [...seq(-YY + .05, YY, .2).flatMap(y => [[[[.05, y, r.eK - .074], [x5, y, eB - .074], [xg0, y, eB - .074]], dn, dn], [[[r.T5 + .05, y, zA(r.T5) - r.T1 + .104], [x5, y, eB - r.T1 + .1], [xh + .35, y, zs + .1]], up, up], [[[xg0 + .06, y, r.eC - .074], [xh + .2, y, r.eC - .074]], dn, dn]]), ...both(s => seq(yo + .1, yT, .2).flatMap(y => [[[[x5 - .1, s * y, zs + .1], [xh + .35, s * y, zs + .1]], up, up], [[[x5 - .1, s * y, r.eC - .074], [xh + .35, s * y, r.eC - .074]], dn, dn]]))]);
  aux('ø12 @ 0.20 CUTOFF ทางเข้า', 12, 'ver', [...seq(-h1 + .08, h1 - .05, .2).flatMap(y => [[.05, X_], [r.T5 - .05, _X]].map(([x, u]) => [[[x, y, r.eK - r.H1 + .06], [x, y, zA(x) - .06]], u, u])), ...seq(r.eK - r.H1 + .1, r.eK - .1, .2).flatMap(z => [[.064, X_], [r.T5 - .064, _X]].map(([x, u]) => [[[x, -h1 + .06, z], [x, h1 - .06, z]], u, u]))]);
  // กำแพงปลายท่อ
  if (eF - pr > .15) { bar(13, 'out', seq(-ye + .05, ye - .04, sp(13)).map(y => [[[xe - .15, y, pr - r.T3 + .08], [xe - .15, y, eF - .05]], X_, X_])); aux('ø12 @ 0.20 กำแพงปลายท่อ', 12, 'dis', [...seq(-ye + .1, ye - .04, .2).map(y => [[[xe - .05, y, pr - r.T3 + .08], [xe - .05, y, eF - .05]], _X, _X]), ...seq(pr + .08, eF - .04, .2).flatMap(z => [[xe - .136, X_], [xe - .064, _X]].map(([x, u]) => [[[x, -ye + .05, z], [x, ye - .05, z]], u, u]))]); }
  // OUTLET
  const w0 = x => yb + (x - xo) * tf, zb2 = y => J + (y - yb) / r.Z3 - ts, wt = x => gE(x) - .05, L14 = x => { const y = w0(x) + .16, q = [[y, wt(x)], [y, zb2(y) + .09]]; if (y - yb > .45) q.push([yb, J - ts + .09]); return q; };
  bar(14, 'out', seq(xo + .14, xm - .05, sp(14)).flatMap(x => both(s => [[[...L14(x), [Math.max(.1, yb - .75), J - r.T4 + .07]].map(([y, z]) => [x, s * y, z]), Y(-s), up]])));
  bar(15, 'add', seq(xo + .14 + sp(15) / 2, xo + (xm - xo) * .56, sp(15)).flatMap(x => both(s => { const y = w0(x) + .16, z = zb2(y) + .09, y2 = Math.max(.1, y - .9); return [[[[x, s * y, z + (wt(x) - z) * .5], [x, s * y, z], ...(y - yb > .45 && y2 < yb - .1 ? [[x, s * yb, J - ts + .09]] : []), [x, s * y2, y2 > yb ? zb2(y2) + .09 : J - r.T4 + .07]], Y(-s), up]]; })));
  const at2 = d => xo + d / tf;
  aux('ø12 @ 0.20 พื้น OUTLET บน', 12, 'in', seq(xo + .14, xm - .05, .2).map(x => [[[x, -w0(x) - .04, J - .06 + (w0(x) - yb) / r.Z3], [x, -yb, J - .06], [x, yb, J - .06], [x, w0(x) + .04, J - .06 + (w0(x) - yb) / r.Z3]], null, null]));
  aux('ø12 @ 0.20 พื้น OUTLET ทางยาว', 12, 'dis', [...seq(-yb + .08, yb, .2).flatMap(y => [[[[xo + .06, y, J - .074], [xm + .2, y, J - .074]], dn, dn], [[[xo + .5, y, J - r.T4 + .09], [xm + .2, y, J - r.T4 + .09]], up, up]]), ...both(s => seq(.18, yE - yb - .2, .2).flatMap(d => [.074, ts - .105].map((c, i) => [[[at2(d), s * (yb + d), J + d / r.Z3 - c], [xm + .2, s * (yb + d), J + d / r.Z3 - c]], null, i ? up : dn])))]);
  aux('ø12 @ 0.20 กำแพง OUTLET', 12, 'dis', both(s => [...seq(xo + .1, xm - .05, .2).map(x => [[[x, s * (w0(x) + .055), zb2(w0(x)) + .1], [x, s * (w0(x) + .055), wt(x)]], Y(s), Y(s)]), ...seq(J + .1, eF, .2).flatMap(z => { const q = scan(xo + .04, xm - .04, x => z > J + (w0(x) - yb) / r.Z3 && z < wt(x)); return q ? [.07, .145].map(c => [q.map(x => [x, s * (w0(x) + c), z]), null, null]) : []; })]));
  const cb = y => y <= yb + .236 ? J - 1 : J - 1 + (eCh - tk - J + 1) * (y - yb - .236) / (yk + .764 - yb), ct = y => y <= yb + r.H2 * r.Z3 ? J + r.H2 : Math.min(eCh, J + (y - yb) / r.Z3);
  aux('ø12 @ 0.20 CUTOFF และ END SILL', 12, 'ver', [...seq(-yk - .95, yk + .95, .2).flatMap(y => { const a = Math.abs(y); return [[xm + .05, X_], [xL - .05, _X]].map(([x, u]) => [[[x, y, cb(a) + .06], [x, y, ct(a) - .06]], u, u]); }), ...seq(J - .9, eCh - .06, .2).flatMap(z => { let a = 0, b = 0, f = 0; for (let y = 0; y <= yk + .95; y += .05) if (z > cb(y) + .05 && z < ct(y) - .05) { if (!f) { a = y; f = 1; } b = y; } if (!f || b - a < .2) return []; return [[xm + .064, X_], [xL - .064, _X]].flatMap(([x, u]) => a < .01 ? [[[[x, -b, z], [x, b, z]], u, u]] : S2.map(s => [[[x, s * a, z], [x, s * b, z]], u, u])); })]);
  }
  const D = {Z0: r.eN, xh, xe, xL, xg0, xg1, x5, xc1, xc2, xcc, xm, yo, yb, yS, YB, xa, xb, eY, eCh, eF, zb, xt, yE, La, by, cx, sec, k: {zs, yk, tk, h1, yi, yc, hg, tf, ts, tr, sl, pr, l2, xo, xgm: (xg0 + xg1) / 2, xp: xh + .28 + (xc1 - xh - .27) / 2, vz: Math.min(r.rnk - r.eC - .1, r.V1 + .5), top, bot, dam, zA, gE}};
  // ป้ายชื่อ: [ข้อความ, x, y, z, ชั้น, ย้ายไปแนวตัดได้]
  D.LAB = [[`สะพานบริการ +${f2(r.eD)}`, xg0 + .25, -yo, r.eD, 'gate', 1], [`กำแพงน้ำล้น +${f2(r.rnk)}`, xg0 - .25, -yS - .2, r.rnk, 'con'], [`บานระบาย ${f2(r.H3)} x ${f2(r.H3)}`, xg0 - .1, -yc, r.eC + 1, 'gate', 1], ['กำแพงข้างทางเข้า', x5 * .5, -yA(x5 * .5), dam(x5 * .5), 'con'], [`พื้นทางเข้า +${f2(r.eK)}`, 1.2, 0, r.eK, 'con'], ['สะพานเข้า', xh + (xc1 - xh) * .75, by, r.eD, 'con'], [`ท่อเหลี่ยมคู่ ${f2(r.G)} x ${f2(r.H)}`, xh + 5, -yo, o(xh + 5) + r.H * .7, 'con', 1], ...(cx.length ? [['COLLAR', cx[cx.length >> 1], -yo - 1, top(cx[cx.length >> 1]) + .3, 'con', 1]] : []), [`สันทำนบ +${f2(r.eD)}`, xcc, 2, r.eD, 'soil'], [`กำแพงปลายท่อ +${f2(eF)}`, xe - .1, -ye, eF, 'con', 1], ['OUTLET TRANSITION', (xe + xL) / 2, -(yb + yE) / 2, J + (yE - yb) / 2 / r.Z3, 'con', 1], [`END SILL ${f2(r.H2)}`, xm - .4, -1.5, J + r.H2 * .8, 'con', 1], [`หินเรียงท้ายน้ำ ${f2(tr)}`, xL + r.L5 / 2, -r.B6 / 2 - 2, r.eN + 2 / r.Z3, 'soil', 1], [`หินเรียงเหนือน้ำ ${f2(tr)}`, -La / 2, -r.B3 / 2 - 2, r.eK + 2 / r.Z2, 'soil', 1]];
  return {R, D, err, warn};
}
return {make, vol};
})();
