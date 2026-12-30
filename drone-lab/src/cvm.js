/* مفسّر للغة C مبسطة، يحوّل الكود إلى دوال داخلية دون eval. يدعم float وint وbool والمصفوفات والدوال وif وelse وwhile وfor و#define */
(function (root) {
const KW = new Set(['float', 'double', 'int', 'long', 'bool', 'void', 'const', 'static', 'unsigned', 'uint8_t', 'uint16_t', 'uint32_t', 'int16_t', 'int32_t', 'if', 'else', 'while', 'for', 'return', 'break', 'continue', 'true', 'false']), TY = new Set(['float', 'double', 'int', 'long', 'bool', 'void', 'const', 'static', 'unsigned', 'uint8_t', 'uint16_t', 'uint32_t', 'int16_t', 'int32_t']), IT = /int|long|unsigned/;
class Err extends Error { constructor(m, l) { super(m); this.line = l; } }
function lex(src) {
  const t = [], def = {}; let i = 0, l = 1; src = src.replace(/^[ \t]*#define[ \t]+(\w+)[ \t]+(.+)$/gm, (_, a, b) => { def[a] = b.replace(/\/\/.*/, '').trim(); return ''; }).replace(/^[ \t]*#include.*$/gm, '');
  const run = (s, base) => { let i = 0, l = base; while (i < s.length) { const c = s[i]; if (c === '\n') { l++; i++; continue; } if (/\s/.test(c)) { i++; continue; } if (s.startsWith('//', i)) { while (i < s.length && s[i] !== '\n') i++; continue; } if (s.startsWith('/*', i)) { const e = s.indexOf('*/', i); if (e < 0) throw new Err('تعليق لم يُغلق بـ */', l); for (const q of s.slice(i, e)) if (q === '\n') l++; i = e + 2; continue; }
    let m = /^(0x[\da-f]+|\d*\.?\d+(e[-+]?\d+)?)[fFuUlL]*/i.exec(s.slice(i)); if (m && /[\d.]/.test(c)) { t.push({ k: 'n', v: Number(m[1]), fl: /[.e]/i.test(m[1]) && !/^0x/i.test(m[1]) || /f$/i.test(m[0]) && !/^0x/i.test(m[0]), l }); i += m[0].length; continue; }
    m = /^[A-Za-z_]\w*/.exec(s.slice(i)); if (m) { const w = m[0]; i += w.length; if (w in def && base !== -1) { const n = t.length; const keep = l; run(def[w], -1); for (let j = n; j < t.length; j++) t[j].l = keep; } else t.push({ k: KW.has(w) ? 'k' : 'i', v: w, l }); continue; }
    if (c === '"') { const e = s.indexOf('"', i + 1); if (e < 0) throw new Err('نص لم يُغلق بعلامة "', l); t.push({ k: 's', v: s.slice(i + 1, e), l }); i = e + 1; continue; }
    m = /^(<<=|>>=|\+\+|--|\+=|-=|\*=|\/=|%=|==|!=|<=|>=|&&|\|\||<<|>>|[-+*\/%=<>!?:;,(){}\[\]&|^~])/.exec(s.slice(i)); if (!m) throw new Err(`رمز غير معروف: ${c}`, l); t.push({ k: 'o', v: m[0], l }); i += m[0].length; } };
  run(src, 1); t.push({ k: 'e', v: 'نهاية الملف', l: src.split('\n').length }); return t;
}
const PR = [['||'], ['&&'], ['|'], ['^'], ['&'], ['==', '!='], ['<', '>', '<=', '>='], ['<<', '>>'], ['+', '-'], ['*', '/', '%']];
const BR = {}, CT = {};
function compile(src, api) {
  const T = lex(src); let p = 0, scope, slots = 0, inFn = null; const F = {}, S = { n: 0, lim: 0, st: [] }, glob = new Map(), G = [], init = [];
  const cur = () => T[p], is = v => cur().v === v && cur().k !== 's', eat = v => is(v) ? (p++, true) : false, need = v => { if (!eat(v)) throw new Err(`المتوقع « ${v} » والموجود « ${cur().v} »`, (T[p - 1] || cur()).l); };
  const id = () => { if (cur().k !== 'i') throw new Err(`المتوقع اسم والموجود « ${cur().v} »`, cur().l); return T[p++].v; }, tick = l => { if (++S.n > S.lim) throw new Err('الحلقة لا تنتهي: تجاوز الكود الوقت المسموح للدورة الواحدة', l); };
  const find = (n, l) => { for (let s = scope; s; s = s.up) if (s.m.has(n)) return s.m.get(n); if (glob.has(n)) return glob.get(n); throw new Err(`المتغير ${n} غير معرّف`, l); };
  /* مرجع لمتغير: قراءة وكتابة */
  const ref = (v, ix) => { const cv = v.int ? x => Math.trunc(x) : v.bool ? x => x ? 1 : 0 : x => +x; if (ix) { const chk = (l, i) => { if (!(i >= 0 && i < v.len)) throw new Err(`الفهرس ${i} خارج المصفوفة، وطولها ${v.len}`, l); return i; }, l = ix.l, a = v.g ? () => G[v.i] : () => S.fp[v.i]; return { t: v, get: () => a()[chk(l, Math.trunc(ix.f()))], set: x => a()[chk(l, Math.trunc(ix.f()))] = cv(x) }; } return v.g ? { t: v, get: () => G[v.i], set: x => G[v.i] = cv(x) } : { t: v, get: () => S.fp[v.i], set: x => S.fp[v.i] = cv(x) }; };
  function prim() {
    const t = cur(); if (t.k === 'n') { p++; return { f: () => t.v, int: !t.fl }; } if (t.k === 's') { p++; return { f: () => t.v, str: 1 }; } if (eat('true')) return { f: () => 1, int: 1 }; if (eat('false')) return { f: () => 0, int: 1 };
    if (eat('(')) { if (cur().k === 'k' && TY.has(cur().v)) { const i = IT.test(cur().v); p++; need(')'); const e = un(); return { f: i ? () => Math.trunc(e.f()) : e.f, int: i }; } const e = expr(); need(')'); return { f: e.f, int: e.int }; }
    if (t.k !== 'i') throw new Err(`تعبير غير متوقع: « ${t.v} »`, t.l); p++;
    if (eat('(')) { const a = []; if (!is(')')) do a.push(asg()); while (eat(',')); need(')'); const n = t.v, l = t.l, k = a.map(x => x.f);
      if (n in api) { const q = api[n]; if (q.n != null && q.n !== a.length) throw new Err(`الدالة ${n} تحتاج ${q.n} معاملات، وأُعطيت ${a.length}`, l); const f = q.f; return { f: k.length === 0 ? () => f() : k.length === 1 ? () => f(k[0]()) : k.length === 2 ? () => f(k[0](), k[1]()) : () => f(...k.map(x => x())), int: q.int }; }
      calls.push([n, l, a.length]); return { f: () => { tick(l); const q = F[n], fr = new Array(q.sz); for (let i = 0; i < k.length; i++) fr[i] = q.pt[i].int ? Math.trunc(k[i]()) : k[i](); if (S.st.length > 60) throw new Err('استدعاء متكرر للدالة بلا نهاية', l); S.st.push(S.fp); S.fp = fr; let r; try { r = q.body(); } finally { S.fp = S.st.pop(); } return r && r.r !== undefined ? r.r : 0; } }; }
    const v = find(t.v, t.l); if (eat('[')) { if (!v.len) throw new Err(`${t.v} ليس مصفوفة`, t.l); const e = expr(); need(']'); const r = ref(v, { f: e.f, l: t.l }); return { f: r.get, r, int: v.int }; } if (v.len) throw new Err(`${t.v} مصفوفة وتحتاج فهرسًا مثل ${t.v}[0]`, t.l); const r = ref(v); return { f: r.get, r, int: v.int, ct: v.ct, nm: t.v };
  }
  const lv = (e, l) => { if (!e.r) throw new Err('لا يمكن الإسناد إلى هذا التعبير', l); if (e.ct) throw new Err(`${e.nm} ثابت const ولا يمكن تغييره`, l); return e.r; };
  function post() { const e = prim(), l = cur().l; if (eat('++')) { const r = lv(e, l); return { f: () => { const x = r.get(); r.set(x + 1); return x; }, int: e.int }; } if (eat('--')) { const r = lv(e, l); return { f: () => { const x = r.get(); r.set(x - 1); return x; }, int: e.int }; } return e; }
  function un() { const l = cur().l; if (eat('-')) { const e = un(); return { f: () => -e.f(), int: e.int }; } if (eat('+')) return un(); if (eat('!')) { const e = un(); return { f: () => e.f() ? 0 : 1, int: 1 }; } if (eat('~')) { const e = un(); return { f: () => ~e.f(), int: 1 }; } if (eat('++')) { const e = un(), r = lv(e, l); return { f: () => { r.set(r.get() + 1); return r.get(); }, int: e.int }; } if (eat('--')) { const e = un(), r = lv(e, l); return { f: () => { r.set(r.get() - 1); return r.get(); }, int: e.int }; } return post(); }
  const OP = { '||': (a, b) => () => a() || b() ? 1 : 0, '&&': (a, b) => () => a() && b() ? 1 : 0, '|': (a, b) => () => a() | b(), '^': (a, b) => () => a() ^ b(), '&': (a, b) => () => a() & b(), '==': (a, b) => () => a() === b() ? 1 : 0, '!=': (a, b) => () => a() !== b() ? 1 : 0, '<': (a, b) => () => a() < b() ? 1 : 0, '>': (a, b) => () => a() > b() ? 1 : 0, '<=': (a, b) => () => a() <= b() ? 1 : 0, '>=': (a, b) => () => a() >= b() ? 1 : 0, '<<': (a, b) => () => a() << b(), '>>': (a, b) => () => a() >> b(), '+': (a, b) => () => a() + b(), '-': (a, b) => () => a() - b(), '*': (a, b) => () => a() * b() };
  function bin(i) { if (i === PR.length) return un(); let a = bin(i + 1); while (cur().k === 'o' && PR[i].includes(cur().v)) { const o = T[p++], b = bin(i + 1), x = a.f, y = b.f, ii = a.int && b.int; a = o.v === '/' ? { f: ii ? () => { const q = y(); if (!q) throw new Err('قسمة على صفر', o.l); return Math.trunc(x() / q); } : () => x() / y(), int: ii } : o.v === '%' ? { f: () => { const q = y(); if (!q) throw new Err('قسمة على صفر', o.l); return x() % q; }, int: 1 } : { f: OP[o.v](x, y), int: i < 8 || ii }; } return a; }
  function tern() { const c = bin(0); if (eat('?')) { const a = asg(); need(':'); const b = asg(), x = c.f, y = a.f, z = b.f; return { f: () => x() ? y() : z(), int: a.int && b.int }; } return c; }
  function asg() { const e = tern(), o = cur(); if (o.k === 'o' && /^(=|\+=|-=|\*=|\/=|%=)$/.test(o.v)) { p++; const r = lv(e, o.l), v = asg().f, g = r.get, s = r.set, f = { '=': () => s(v()), '+=': () => s(g() + v()), '-=': () => s(g() - v()), '*=': () => s(g() * v()), '/=': () => s(g() / v()), '%=': () => s(g() % v()) }[o.v]; return { f, int: e.int }; } return e; }
  function expr() { let e = asg(); while (eat(',')) { const a = e.f, b = asg(); e = { f: () => { a(); return b.f(); }, int: b.int }; } return e; }
  const type = () => { let s = '', st = 0, ct = 0; const l = cur().l; while (cur().k === 'k' && TY.has(cur().v)) { const v = T[p++].v; if (v === 'static') st = 1; else if (v === 'const') ct = 1; else s += v; } if (!s) throw new Err('المتوقع نوع مثل float أو int', l); return { int: IT.test(s), bool: s === 'bool', void: s === 'void', st, ct }; };
  function decl(t, top) {
    const out = []; do { const l = cur().l, n = id(); let len = 0; if (eat('[')) { if (is(']')) len = -1; else { const e = tern(); len = Math.trunc(e.f()); } need(']'); }
      if ((top || t.st ? glob : scope.m).has(n) && (top || !t.st)) throw new Err(`المتغير ${n} معرّف سابقًا`, l); if (n in api) throw new Err(`${n} اسم دالة محجوزة، فاختر اسمًا آخر للمتغير`, l); const g = top || t.st, v = { g, i: g ? G.length : slots++, int: t.int, bool: t.bool, len, ct: t.ct }; if (g) G.push(0); let ini = null, arr = null;
      if (eat('=')) { if (len) { need('{'); arr = []; while (!is('}')) { arr.push(asg().f); if (!eat(',')) break; } need('}'); if (len < 0) v.len = len = arr.length; } else ini = asg().f; } if (len < 0) throw new Err('حدد طول المصفوفة', l);
      if (top) glob.set(n, v); else scope.m.set(n, v); const r = len ? null : ref(v), go = len ? () => { const a = new Array(len).fill(0); arr?.forEach((f, i) => a[i] = f()); g ? G[v.i] = a : S.fp[v.i] = a; } : () => r.set(ini ? ini() : 0); if (g) init.push(go); else out.push(go); if (inFn) inFn.sz = Math.max(inFn.sz, slots);
    } while (eat(',')); need(';'); return out;
  }
  const seq = a => a.length === 1 ? a[0] : () => { for (let i = 0; i < a.length; i++) { const r = a[i](); if (r) return r; } };
  function block() { const up = scope; scope = { m: new Map(), up }; const a = []; while (!is('}')) { if (cur().k === 'e') throw new Err('قوس { لم يُغلق', cur().l); a.push(stmt()); } p++; scope = up; return seq(a.length ? a : [() => { }]); }
  function stmt() {
    const t = cur(); if (eat('{')) return block(); if (eat(';')) return () => { }; if (t.k === 'k' && TY.has(t.v)) { const a = decl(type()); return () => { for (const f of a) f(); }; }
    if (eat('if')) { need('('); const c = expr().f; need(')'); const a = stmt(), b = eat('else') ? stmt() : null; return b ? () => c() ? a() : b() : () => { if (c()) return a(); }; }
    if (eat('while')) { need('('); const c = expr().f; need(')'); const b = stmt(); return () => { while (c()) { tick(t.l); const r = b(); if (r === BR) break; if (r && r !== CT) return r; } }; }
    if (eat('for')) { need('('); const up = scope; scope = { m: new Map(), up }; let a = [() => { }]; if (cur().k === 'k') a = decl(type()); else if (!eat(';')) { const e = expr().f; need(';'); a = [() => { e(); }]; } const c = is(';') ? () => 1 : expr().f; need(';'); const s = is(')') ? () => { } : expr().f; need(')'); const b = stmt(); scope = up; return () => { for (const f of a) f(); for (; c(); s()) { tick(t.l); const r = b(); if (r === BR) break; if (r && r !== CT) return r; } }; }
    if (eat('return')) { if (eat(';')) return () => ({ r: 0 }); const e = expr().f; need(';'); return () => ({ r: e() }); } if (eat('break')) { need(';'); return () => BR; } if (eat('continue')) { need(';'); return () => CT; }
    const e = expr().f; need(';'); return () => { e(); };
  }
  const calls = [];
  while (cur().k !== 'e') {
    const ty = type(), l = cur().l; if (cur().k === 'i' && T[p + 1].v === '(') {
      const n = id(); if (n in api) throw new Err(`${n} اسم دالة محجوزة`, l); if (F[n]) throw new Err(`الدالة ${n} معرّفة سابقًا`, l); p++; slots = 0; scope = { m: new Map(), up: null }; const fn = { pt: [], sz: 0 }; if (is('void') && T[p + 1].v === ')') p++; if (!is(')')) do { const t = type(), a = id(); scope.m.set(a, { i: slots++, int: t.int, bool: t.bool, len: 0 }); fn.pt.push(t); } while (eat(',')); need(')'); fn.sz = slots;
      if (eat(';')) { continue; } need('{'); F[n] = fn; inFn = fn; fn.body = block(); fn.sz = Math.max(fn.sz, slots); inFn = null; scope = null; } else { slots = 0; decl(ty, 1); }
  }
  for (const [n, l, k] of calls) { if (!F[n]) throw new Err(`الدالة ${n} غير معرّفة`, l); if (F[n].pt.length !== k) throw new Err(`الدالة ${n} تحتاج ${F[n].pt.length} معاملات، وأُعطيت ${k}`, l); } if (!F.loop) throw new Err('لم أجد الدالة void loop()', 1);
  const call = (n, lim) => { S.n = 0; S.lim = lim; S.fp = new Array(F[n].sz); S.st = []; F[n].body(); };
  return { start() { S.n = 0; S.lim = 1e5; S.fp = []; init.forEach(f => f()); if (F.setup) call('setup', 1e5); }, loop() { call('loop', 20000); }, ops: () => S.n, Err };
}
root.CVM = { compile, Err };
})(typeof window !== 'undefined' ? window : globalThis);
