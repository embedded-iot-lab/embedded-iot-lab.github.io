/* الرسوم: الطائرات والمخططات والمنحنيات */
window.Draw = (() => {
const ANG = { bi: [90, 270], penta: [0, 72, 144, 216, 288], tri: [60, 180, 300], quad: [45, 135, 225, 315], hexa: [30, 90, 150, 210, 270, 330], octo: [22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5] };
const NUM = { quad: { 45: [2, 0], 135: [1, 1], 225: [3, 0], 315: [4, 1] } }; /* [رقم، مع عقارب الساعة] بترتيب Betaflight */
const pos = (a, r) => [r * Math.sin(a * Math.PI / 180), -r * Math.cos(a * Math.PI / 180)];
/* طائرة من الأعلى، نصف القطر R ونصف قطر المروحة pr */
function drone(type, { R = 100, pr = 48, num = 0, spin = 0, light = 0, bad = 0, blades = 2 } = {}) {
  const A = ANG[type], c = light ? '#e8ecec' : '#23292c', c2 = light ? '#aeb8bb' : '#3c464b', w = R * .15;
  let s = '';
  A.forEach(a => { const [x, y] = pos(a, R); s += `<line x1="0" y1="0" x2="${x}" y2="${y}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/><line x1="0" y1="0" x2="${x}" y2="${y}" stroke="${c2}" stroke-width="${w * .2}"/>`; });
  A.forEach((a, i) => {
    const [x, y] = pos(a, R), [no, cw] = NUM[type]?.[a] || [i + 1, i % 2 === 0], col = bad ? '#ff4d3d' : cw ? '#ff7a45' : '#5cc3ee';
    let bl = ''; for (let k = 0; k < blades; k++) bl += `<path d="M0 0C${pr * .3} ${-pr * .2} ${pr * .8} ${-pr * .14} ${pr} 0C${pr * .7} ${pr * .05} ${pr * .3} ${pr * .05} 0 0" transform="rotate(${360 / blades * k + 25})"/>`;
    s += `<g transform="translate(${x} ${y})"><circle r="${pr}" fill="${col}" fill-opacity=".2" stroke="${col}" stroke-width="1.6"/><g transform="scale(${cw ? 1 : -1} 1)"><g class="${spin ? 'spin' : ''}" style="--s:.5s" fill="${col}"><circle r="${pr}" fill="none"/>${bl}</g></g><circle r="${R * .13}" fill="#12171a"/><circle r="${R * .09}" fill="#8c989c"/><circle r="${R * .035}" fill="#12171a"/>${num ? `<text y="${-pr * .5}" text-anchor="middle" font-size="${R * .17}" font-weight="700" fill="#fff">${no} ${cw ? '↻' : '↺'}</text>` : ''}</g>`;
  });
  const b = R * .3;
  return s + `<path d="M${-b * .7} ${-b * 1.3}H${b * .7}L${b} ${-b * .7}V${b * .7}L${b * .7} ${b * 1.3}H${-b * .7}L${-b} ${b * .7}V${-b * .7}Z" fill="${c}" stroke="${c2}" stroke-width="1.5"/><rect x="${-b * .55}" y="${-b * .5}" width="${b * 1.1}" height="${b * 1.1}" rx="3" fill="#0b6e53"/><rect x="${-b * .22}" y="${-b * .17}" width="${b * .44}" height="${b * .44}" fill="#15191b"/><path d="M${-b * .3} ${-b * 1.3}h${b * .6}v${-b * .28}h${-b * .6}z" fill="#ff5a1f"/><circle cy="${b * .95}" r="${b * .24}" fill="#e9eded"/>`;
}
function icon(t) {
  const c = 'currentColor';
  if (t === 'wing') return `<svg viewBox="-60 -60 120 120" aria-hidden="true"><path d="M-5-46Q0-54 5-46L7 40H-7Z" fill="#3c464b"/><path d="M-58 0-58-9Q0-24 58-9V0L6 4H-6Z" fill="#ff7a45"/><path d="M-20 42V35Q0 28 20 35V42Z" fill="#5cc3ee"/></svg>`;
  if (t === 'vtol') return `<svg viewBox="-60 -60 120 120" aria-hidden="true"><path d="M-58 0-58-8Q0-20 58-8V0L6 5H-6Z" fill="#ff7a45"/><path d="M-5-40Q0-48 5-40L6 44H-6Z" fill="#3c464b"/><g stroke="#3c464b" stroke-width="5"><path d="M-30-32V30M30-32V30"/></g>${[[-30, -34], [30, -34], [-30, 30], [30, 30]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="14" fill="#5cc3ee" fill-opacity=".35" stroke="#5cc3ee" stroke-width="2"/>`).join('')}</svg>`;
  return `<svg viewBox="-60 -60 120 120" aria-hidden="true">${drone(t, { R: 36, pr: { bi: 22, penta: 18, tri: 19, quad: 21, hexa: 16, octo: 12 }[t] })}</svg>`;
}
/* منحنى خطي */
function chart({ s, x, y, xl, yl, marks = [], h = 250, w = 560 }) { if (innerWidth < 600) w = 360;
  const L = 48, B = 40, T = 26, X = v => L + (v - x[0]) / (x[1] - x[0]) * (w - L - 14), Y = v => h - B - (v - y[0]) / (y[1] - y[0]) * (h - B - T), nice = (a, b) => { const r = (b - a) / 4, p = 10 ** Math.floor(Math.log10(r)), k = [1, 2, 2.5, 5, 10].find(q => q * p >= r) * p, o = []; for (let v = Math.ceil(a / k) * k; v <= b + 1e-9; v += k) o.push(+v.toFixed(4)); return o; };
  let g = '';
  for (const v of nice(...y)) g += `<line x1="${L}" x2="${w - 14}" y1="${Y(v)}" y2="${Y(v)}" stroke="#fff" stroke-opacity=".14"/><text x="${L - 7}" y="${Y(v) + 5}" text-anchor="end" font-size="14" fill="#cfd8da">${v}</text>`;
  for (const v of nice(...x)) g += `<text x="${X(v)}" y="${h - B + 18}" text-anchor="middle" font-size="14" fill="#cfd8da">${v}</text>`;
  g += marks.map(m => m.y != null ? `<line x1="${L}" x2="${w - 14}" y1="${Y(m.y)}" y2="${Y(m.y)}" stroke="${m.c}" stroke-dasharray="6 5" stroke-width="1.5"/><text x="${w - 16}" y="${Y(m.y) + (m.b ? 17 : -6)}" text-anchor="end" font-size="14" fill="${m.c}">\u2067${m.l}\u2069</text>` : `<line x1="${X(m.x)}" x2="${X(m.x)}" y1="${T}" y2="${h - B}" stroke="${m.c}" stroke-width="2"/>`).join('');
  g += s.map(q => `<polyline fill="none" stroke="${q.c}" stroke-width="2.5" stroke-linejoin="round" points="${q.p.map(p => X(p[0]).toFixed(1) + ',' + Y(Math.min(y[1], Math.max(y[0], p[1]))).toFixed(1)).join(' ')}"/>${q.dot ? `<circle cx="${X(q.dot[0])}" cy="${Y(q.dot[1])}" r="6" fill="#fff"/>` : ''}${q.l ? `<text x="${X(q.p[q.at ?? q.p.length - 1][0])}" y="${Y(q.p[q.at ?? q.p.length - 1][1]) + (q.dy || -8)}" text-anchor="end" font-size="14" font-weight="600" fill="${q.c}">${q.l}</text>` : ''}`).join('');
  return `<svg viewBox="0 0 ${w} ${h}" direction="ltr" role="img" aria-label="${yl} مقابل ${xl}">${g}<text x="${w - 14}" y="${h - 3}" text-anchor="end" font-size="14" fill="#fff">\u2067${xl}\u2069</text><text x="6" y="15" font-size="14" fill="#fff">\u2067${yl}\u2069</text></svg>`;
}
/* جناح من الأعلى بمقاييس التصميم */
function plane(d, on = 0) {
  const k = 300 / d.span, b = 150, h = d.chord * k, vt = d.type === 'vtol', L = Math.max(90, h * 3.4), pr = d.pd * 25.4 / 2 * k, sp = r => `<circle r="${r}" fill="#5cc3ee" fill-opacity=".2" stroke="#5cc3ee" stroke-width="1.5"/><g class="${on ? 'spin' : ''}" style="--s:.5s"><circle r="${r}" fill="none"/><path d="M${-r} 0H${r}" stroke="#5cc3ee" stroke-width="3"/></g>`;
  let s = '';
  if (vt) { const x = Math.min(b * .55, d.wb * k * .36), y = d.wb * k * .36; s += [-x, x].map(q => `<path d="M${q} ${-y}V${y}" stroke="#8c989c" stroke-width="6"/>${[-y, y].map(w => `<g transform="translate(${q} ${w})">${sp(pr)}<circle r="5" fill="#15191b"/></g>`).join('')}`).join(''); }
  s = `<path d="M${-b} ${-h * .35}Q${-b} ${-h * .5} ${-b + 10} ${-h * .5}H${b - 10}Q${b} ${-h * .5} ${b} ${-h * .35}V${h * .5}H${-b}Z" fill="#ff7a45"/><path d="M${-b + 8} ${h * .28}H${-b * .5}M${b * .5} ${h * .28}H${b - 8}" stroke="#7a2a1d" stroke-width="2.5"/>` + s;
  return s + `<path d="M-9 ${-L * .5}Q0 ${-L * .62} 9 ${-L * .5}L10 ${h * .5}L4 ${L * .62}H-4L-10 ${h * .5}Z" fill="#e8ecec"/><path d="M-42 ${L * .5}H42V${L * .5 + h * .45}H-42Z" fill="#ff7a45"/><path d="M0 ${L * .42}V${L * .5 + h * .5}" stroke="#15191b" stroke-width="4"/><g transform="translate(0 ${vt ? L * .66 : -L * .6}) scale(1 .18)">${sp(pr)}</g>`;
}
function hero(parts) {
  const L = [['prop', 56, 92, 130, 140], ['motor', 56, 178, 168, 178], ['frame', 56, 270, 240, 268], ['radio', 56, 372, 246, 312], ['battery', 56, 466, 264, 332]], R = [['video', 504, 92, 290, 224], ['fc', 504, 178, 296, 276], ['esc', 504, 270, 332, 330], ['wiring', 504, 372, 303, 330], ['gps', 504, 466, 284, 360]], q = v => 280 + (v - 280) * .78;
  const lab = ([id, x, y, ax, ay], r, tx = q(ax), ty = q(ay)) => `<a class="hot" href="#part-${id}"><line x1="${r ? x - 54 : x + 54}" y1="${y - 5}" x2="${tx}" y2="${ty}"/><circle cx="${tx}" cy="${ty}" r="4" fill="#fff"/><text x="${x}" y="${y}" text-anchor="middle">${{ prop: 'المراوح', motor: 'المحرك', frame: 'الهيكل', radio: 'المستقبل', battery: 'البطارية', video: 'الكاميرا', fc: 'المتحكم', esc: 'منظم السرعة', wiring: 'الأسلاك', gps: 'GPS' }[id]}</text></a>`;
  return `<svg viewBox="0 62 560 434" role="group" aria-label="مخطط طائرة رباعية، اضغط أي جزء لفتح صفحته"><circle cx="280" cy="280" r="182" fill="#04425f"/><circle cx="280" cy="280" r="164" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="5" stroke-dasharray="26 16"/><g transform="translate(292 294) scale(.78)" opacity=".28">${[45, 135, 225, 315].map(a => { const [x, y] = pos(a, 150); return `<circle cx="${x}" cy="${y}" r="66"/>`; }).join('')}</g><g transform="translate(280 280) scale(.78)">${drone('quad', { R: 150, pr: 70, spin: 1, blades: 3 })}<rect x="-22" y="24" width="44" height="46" rx="5" fill="#e0b13a"/><path d="M-22 40h44" stroke="#15191b" stroke-width="7"/><path d="M0 66v14" stroke="#23292c" stroke-width="5"/><circle cy="84" r="12" fill="#f1f1ee" stroke="#23292c" stroke-width="2"/></g>${L.map(a => lab(a, 0)).join('')}${R.map(a => lab(a, 1)).join('')}</svg>`;
}
function wiring(d, n, E) {
  const box = (x, y, w, h, t, u, c = '#2b3337') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" fill="${c}" stroke="#ffffff55"/><text x="${x + w / 2}" y="${y + h / 2 + (u ? -3 : 5)}" text-anchor="middle" font-size="14" font-weight="700" fill="#fff">${t}</text>${u ? `<text x="${x + w / 2}" y="${y + h / 2 + 15}" text-anchor="middle" font-size="12.5" fill="#dfe6e7">${u}</text>` : ''}`;
  const R = '#ff6a55', K = '#0c0f10', S = '#5cc3ee', G = '#ffd166', pw = (p) => `<path d="${p}" fill="none" stroke="${R}" stroke-width="5"/>`, sg = (p, c = S) => `<path d="${p}" fill="none" stroke="${c}" stroke-width="2.5"/>`;
  let s = pw('M130 74V116') + pw('M130 170V214') + sg('M200 240H262') + sg('M330 188V214') + sg('M330 128V148') ;
  s += box(60, 24, 140, 50, 'البطارية', `${d.cells}S · ${E.CONN[d.conn].l} · ${d.awg} AWG`, '#7a2a1d') + box(60, 116, 140, 54, 'توزيع القدرة', 'مع مكثف ترشيح', '#7a2a1d') + box(60, 214, 140, 54, `منظمات السرعة ×${n}`, `${d.escA} A · ${E.ESCP[d.escP].us < 60 ? 'DShot' : 'نبضي'}`, '#7a2a1d') + box(262, 188, 150, 80, 'متحكم الطيران', E.FC[d.fc].l.split(' ')[0], '#0b5c47');
  s += box(262, 24, 150, 50, 'الحاسوب عبر USB', { c: 'USB-C', micro: 'Micro-USB', mini: 'Mini-USB' }[d.usb]) + sg('M300 74V188', G);
  const ext = [...({ wing: [['سيرفو أسطح التحكم', 'PWM', G]], vtol: [['سيرفو أسطح التحكم', 'PWM', G]], bi: [['سيرفو الإمالة ×2', 'PWM', G]], tri: [['سيرفو الذراع الخلفي', 'PWM', G]] }[d.type] || []), ['المستقبل', 'UART1', S], ...(d.gps === 'none' ? [] : [['وحدة GPS', 'UART2 وI²C', S]]), ...(d.vtx === 'none' ? [] : [['مرسل الفيديو', 'UART3', S]])];
  s = s.replace(sg('M330 188V214') + sg('M330 128V148'), '');
  ext.forEach((e, i) => { const y = 296 + i * 56; s += sg(`M426 ${y + 23}H440V240H412`) + box(276, y, 150, 46, e[0], e[1]); });
  for (let i = 0; i < n; i++) { const x = 20 + (i % 2) * 118, y = 306 + (i >> 1) * 50; s += sg(`M${130} 268V${y + 19}H${x + (i % 2 ? 0 : 100)}`, '#ff9d6e') + box(x, y, 100, 38, `محرك ${i + 1}`); }
  const h = Math.max(306 + Math.ceil(n / 2) * 50, 296 + ext.length * 56) + 10;
  return `<svg viewBox="0 10 450 ${h - 10}" style="max-height:none" role="img" aria-label="مخطط توصيل الأجزاء">${s}</svg>`;
}
return { drone, plane, icon, chart, hero, wiring, ANG, NUM, pos };
})();
