/* تصاميم جاهزة وقيم البداية */
(function (root) {
const base = { type: 'quad', span: 1400, chord: 200, wb: 225, mat: 'carbon', armW: 14, armT: 5, mcode: '2207', kv: 1750, pd: 5.1, pp: 4.3, pb: 3, cells: 6, mah: 1300, c: 100, chem: 'lipo', escA: 55, escP: 'ds600', fc: 'bf', usb: 'c', cable: 'data', usbOn: 0, gps: 'four', gmod: 'l1', gpsReq: 1, sky: 10, tx: 'elrs24', rx: 'elrs24', txmw: 100, env: 'open', dist: 500, vtx: 'analog', vfly: 15, payload: 0, awg: '12', wlen: 12, conn: 'xt60', P: 45, I: 80, D: 30, thr: 50, rth: 40, wind: 3 };
const P = {
  free: { l: 'رباعية 5 بوصة للطيران الحر', d: {} },
  photo: { l: 'رباعية 450 mm للتدريب والتصوير', d: { wb: 450, mat: 'nylon', armW: 24, armT: 12, mcode: '2212', kv: 920, pd: 10, pp: 4.5, pb: 2, cells: 4, mah: 5000, c: 30, escA: 30, escP: 'os125', fc: 'ap', payload: 150, awg: '14', gps: 'four' } },
  long: { l: 'رباعية 7 بوصة للمدى الطويل', d: { wb: 320, armW: 16, armT: 6, mcode: '2806.5', kv: 1300, pd: 7, pp: 4, pb: 2, cells: 6, mah: 8400, c: 15, chem: 'liion', escA: 50, fc: 'inav', tx: 'elrs9', rx: 'elrs9', txmw: 250, awg: '14' } },
  mini: { l: 'رباعية 3 بوصة داخلية', d: { wb: 145, armW: 9, armT: 3, mcode: '1404', kv: 3800, pd: 3, pp: 2.5, pb: 3, cells: 4, mah: 650, c: 75, escA: 20, awg: '18', wlen: 8, conn: 'xt30' } },
  hexa: { l: 'سداسية 700 mm لحمل كاميرا', d: { type: 'hexa', wb: 700, armW: 22, armT: 16, mcode: '3510', kv: 420, pd: 13, pp: 4.4, pb: 2, cells: 6, mah: 10000, c: 25, escA: 40, escP: 'ds300', fc: 'ap', payload: 600, awg: '10', wlen: 18, conn: 'xt90', vtx: 'digital', txmw: 250 } },
  octo: { l: 'ثمانية 1000 mm للحمولة الثقيلة', d: { type: 'octo', wb: 1000, armW: 25, armT: 25, mcode: '4014', kv: 400, pd: 14, pp: 4.8, pb: 2, cells: 6, mah: 16000, c: 25, escA: 40, escP: 'ds300', fc: 'ap', payload: 2000, awg: '10', wlen: 20, conn: 'xt90', vtx: 'digital', txmw: 250 } },
  bi: { l: 'ثنائية 450 mm بمحركين مائلين', d: { type: 'bi', wb: 450, armW: 16, armT: 10, mcode: '2806.5', kv: 1300, pd: 8, pp: 4.5, pb: 2, cells: 4, mah: 3300, c: 45, escA: 45, fc: 'ap', awg: '14' } },
  penta: { l: 'خماسية 550 mm للتصوير', d: { type: 'penta', wb: 550, armW: 18, armT: 12, mcode: '2216', kv: 900, pd: 10, pp: 4.5, pb: 2, cells: 4, mah: 6000, c: 35, escA: 40, escP: 'ds300', fc: 'ap', payload: 300, awg: '12', wlen: 15, conn: 'xt90' } },
  wing: { l: 'ثابتة الجناح 1400 mm للتدريب والمسح', d: { type: 'wing', span: 1400, chord: 200, mat: 'nylon', mcode: '2216', kv: 900, pd: 10, pp: 6, pb: 2, cells: 4, mah: 4000, c: 30, escA: 45, fc: 'ap', awg: '14', payload: 100 } },
  vtol: { l: 'هجينة VTOL بجناح 1800 mm', d: { type: 'vtol', span: 1800, chord: 260, wb: 700, armW: 18, armT: 16, mcode: '3515', kv: 400, pd: 13, pp: 6.5, pb: 2, cells: 6, mah: 8000, c: 30, escA: 50, escP: 'ds300', fc: 'ap', payload: 200, awg: '10', wlen: 18, conn: 'xt90', txmw: 250 } },
  tri: { l: 'ثلاثية 500 mm بمحرك خلفي مائل', d: { type: 'tri', wb: 500, mat: 'alu', armW: 12, armT: 12, mcode: '2216', kv: 900, pd: 10, pp: 4.5, pb: 2, cells: 4, mah: 4000, c: 35, escA: 40, escP: 'os125', fc: 'ap', awg: '14' } },
  semi: { l: 'رباعية 7 بوصة ببطارية شبه صلبة وRTK', d: { wb: 320, armW: 16, armT: 6, mcode: '2806.5', kv: 1300, pd: 7, pp: 4, pb: 2, cells: 6, mah: 10000, c: 13, chem: 'semi', escA: 50, fc: 'ap', gmod: 'rtk', tx: 'gemx', rx: 'gemx', txmw: 250, vtx: 'walk', awg: '14' } },
  bad: { l: 'تصميم فيه أخطاء مقصودة للتدريب', d: { wb: 450, mat: 'pla', armW: 20, armT: 6, mcode: '2212', kv: 1400, pd: 13, pp: 6.5, pb: 2, cells: 6, mah: 2200, c: 20, escA: 20, fc: 'basic', gps: 'none', tx: 'elrs24', rx: 'd16', payload: 500, awg: '20', conn: 'xt30', usbOn: 1 } } };
root.Presets = { base, list: P, make: k => ({ ...base, ...P[k].d }) };
})(typeof window !== 'undefined' ? window : globalThis);
