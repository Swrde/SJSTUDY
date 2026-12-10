(function (G) {
  /* 아이폰 웹앱 ↔ 안드로이드 앱 공부 기록 맞추기.
     안드로이드 앱(Sync.java·SyncMerge.java)과 똑같이 Firebase users/{uid} = {v:1, doc:"{w:{…},p:{…}}", at, dev} 한 벌을 같이 써요.
     w = 공부 화면 기록(localStorage), p = 잠금화면 설정·기록(웹앱엔 없어서 받은 그대로 다시 올려요).
     지난번 맞춘 기록(base)·이 기기(local)·서버(remote) 셋을 견주어 합쳐요. 합치는 규칙은 SyncMerge.java를 그대로 옮겼어요. */

  // ───────── 합치기 (SyncMerge.java와 같아요) ─────────
  var MISSING = { missing: 1 };
  var WEB_COUNTERS = { 'v1800b-hits': 1 };
  function isObj(x) { return x !== null && typeof x === 'object' && !Array.isArray(x); }
  function eq(a, b) {
    if (a === b) return true;
    if (a === null || b === null || a === undefined || b === undefined) return false;
    if (typeof a === 'number' || typeof b === 'number') return a === b;
    if (isObj(a) || isObj(b)) {
      if (!isObj(a) || !isObj(b)) return false;
      var ka = Object.keys(a), kb = Object.keys(b);
      if (ka.length !== kb.length) return false;
      for (var i = 0; i < ka.length; i++) if (!Object.prototype.hasOwnProperty.call(b, ka[i]) || !eq(a[ka[i]], b[ka[i]])) return false;
      return true;
    }
    if (Array.isArray(a) || Array.isArray(b)) {
      if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
      for (var j = 0; j < a.length; j++) if (!eq(a[j], b[j])) return false;
      return true;
    }
    return false;
  }
  function tryParse(s) { if (typeof s !== 'string') return undefined; try { return JSON.parse(s); } catch (e) { return undefined; } }
  function isTextSet(a) {
    var seen = {};
    for (var i = 0; i < a.length; i++) { if (typeof a[i] !== 'string' || seen['$' + a[i]]) return false; seen['$' + a[i]] = 1; }
    return true;
  }
  function mergeSet(b, l, r) {
    var base = {}, loc = {}, out = [], has = {};
    (b || []).forEach(function (o) { base['$' + o] = 1; });
    l.forEach(function (o) { loc['$' + o] = 1; });
    function add(o) { if (!has['$' + o]) { has['$' + o] = 1; out.push(o); } }
    r.forEach(add);
    l.forEach(function (o) { if (!base['$' + o]) add(o); });
    return out.filter(function (o) { return !(base['$' + o] && !loc['$' + o]); });
  }
  function addNum(b, l, r) { var base = typeof b === 'number' ? Math.trunc(b) : 0; return Math.max(0, Math.trunc(r) + Math.trunc(l) - base); }
  function same(a, b) { if (a === MISSING || b === MISSING) return a === b; return eq(a, b); }

  // b가 undefined면 '지난번 값 없음' (null은 JSON의 null)
  function deep(b, l, r, preferLocal, counters) {
    if (b !== undefined && eq(l, b)) return r;
    if (b !== undefined && eq(r, b)) return l;
    if (!counters && eq(l, r)) return l;
    if (isObj(l) && isObj(r)) {
      var bm = isObj(b) ? b : null, keys = [], seen = {};
      function k(x) { if (!seen['$' + x]) { seen['$' + x] = 1; keys.push(x); } }
      Object.keys(r).forEach(k); Object.keys(l).forEach(k); if (bm) Object.keys(bm).forEach(k);
      var out = {}, has = Object.prototype.hasOwnProperty;
      keys.forEach(function (x) {
        var bv = bm && has.call(bm, x) ? bm[x] : MISSING, lv = has.call(l, x) ? l[x] : MISSING, rv = has.call(r, x) ? r[x] : MISSING;
        var v = deep3(bv, lv, rv, preferLocal, counters);
        if (v !== MISSING) out[x] = v;
      });
      return out;
    }
    if (Array.isArray(l) && Array.isArray(r) && isTextSet(l) && isTextSet(r)) {
      var ba = Array.isArray(b) ? b : null;
      if (ba === null || isTextSet(ba)) return mergeSet(ba, l, r);
    }
    if (counters && typeof l === 'number' && typeof r === 'number' && (b === undefined || typeof b === 'number')) return addNum(b, l, r);
    if (eq(l, r)) return l;
    return preferLocal ? l : r;
  }
  function deep3(bv, lv, rv, preferLocal, counters) {
    if (same(lv, bv)) return rv;
    if (same(rv, bv)) return lv;
    if (lv === MISSING || rv === MISSING) return same(lv, rv) ? lv : (preferLocal ? lv : rv);
    var nums = typeof lv === 'number' && typeof rv === 'number' && (bv === MISSING || typeof bv === 'number');
    if (same(lv, rv) && !(counters && nums)) return lv;
    return deep(bv === MISSING ? undefined : bv, lv, rv, preferLocal, counters);
  }
  function mergeWebValue(key, bv, lv, rv, preferLocal) {
    var counters = !!WEB_COUNTERS[key];
    if (typeof lv === 'string' && typeof rv === 'string') {
      var lj = tryParse(lv), rj = tryParse(rv);
      var objs = isObj(lj) && isObj(rj);
      var sets = Array.isArray(lj) && Array.isArray(rj) && isTextSet(lj) && isTextSet(rj);
      if (objs || sets) {
        var bj = typeof bv === 'string' ? tryParse(bv) : undefined;
        if (bj === undefined) bj = undefined;
        var mj = deep(bj, lj, rj, preferLocal, counters);
        if (eq(mj, lj)) return lv;
        if (eq(mj, rj)) return rv;
        return JSON.stringify(mj);
      }
    }
    return preferLocal ? lv : rv;
  }
  function E(v, y, t) { return { v: v === undefined ? null : v, y: y || null, t: t || 0 }; }
  function mergeOne(b, l, r, pick, additive) {
    var bv = b ? b.v : null, lv = l ? l.v : null, rv = r ? r.v : null;
    var lt = l ? l.t : 0, rt = r ? r.t : 0;
    var y = r && r.y ? r.y : (l ? l.y : (b ? b.y : null));
    if (additive && lv !== null && rv !== null && !eq(lv, bv) && !eq(rv, bv)) {
      return E(pick(bv, lv, rv, lt > rt), l.y || y, Math.max(lt, rt));
    }
    if (eq(lv, rv) || (lv === null && rv === null)) {
      if (lv === null && !l && !r) return null;
      return E(lv, l && l.y ? l.y : y, Math.max(lt, rt));
    }
    if (eq(lv, bv) || (lv === null && bv === null)) return r ? r : E(null, y, Math.max(lt, rt));
    if (eq(rv, bv) || (rv === null && bv === null)) return l ? l : E(null, y, Math.max(lt, rt));
    var preferLocal = lt > rt;
    if (lv === null || rv === null) return preferLocal ? l : r;
    var v = pick(bv, lv, rv, preferLocal);
    return E(v, eq(v, lv) && l.y ? l.y : y, Math.max(lt, rt));
  }
  function sortedKeys() {
    var s = {};
    for (var i = 0; i < arguments.length; i++) Object.keys(arguments[i]).forEach(function (k) { s[k] = 1; });
    return Object.keys(s).sort(function (a, b) { return a < b ? -1 : a > b ? 1 : 0; });
  }
  function mergeWeb(base, local, remote) {
    var out = {};
    sortedKeys(base, local, remote).forEach(function (k) {
      var m = mergeOne(base[k], local[k], remote[k], function (bv, lv, rv, pl) { return mergeWebValue(k, bv, lv, rv, pl); }, !!WEB_COUNTERS[k]);
      if (m) out[k] = m;
    });
    return out;
  }
  // 이 기기의 지금 값에 '바꾼 때'를 붙여요 (처음이면 0: 계정에 있는 값과 부딪히면 계정 쪽을 따라요)
  function stamp(base, cur, now, first) {
    var out = {};
    Object.keys(cur).forEach(function (k) {
      var b = base[k];
      out[k] = b && eq(b.v, cur[k]) ? E(cur[k], b.y, b.t) : E(cur[k], null, first ? 0 : now);
    });
    Object.keys(base).forEach(function (k) {
      if (Object.prototype.hasOwnProperty.call(cur, k)) return;
      var b = base[k];
      out[k] = b.v === null ? b : E(null, b.y, now);
    });
    return out;
  }
  function docFrom(s) {
    var d = { w: {}, p: {} }, m = tryParse(s);
    if (!isObj(m)) return d;
    ['w', 'p'].forEach(function (side) {
      var src = m[side]; if (!isObj(src)) return;
      Object.keys(src).forEach(function (k) {
        var x = src[k]; if (!isObj(x)) return;
        d[side][k] = E(x.v === undefined ? null : x.v, typeof x.y === 'string' ? x.y : null, typeof x.t === 'number' ? Math.trunc(x.t) : 0);
      });
    });
    return d;
  }
  function docText(d) {
    var o = { w: {}, p: {} };
    ['w', 'p'].forEach(function (side) {
      Object.keys(d[side]).sort().forEach(function (k) {
        var e = d[side][k], x = { v: e.v };
        if (side === 'p' && e.y) x.y = e.y;
        x.t = e.t; o[side][k] = x;
      });
    });
    return JSON.stringify(o);
  }
  function sameMap(a, b) {
    var ks = sortedKeys(a, b);
    for (var i = 0; i < ks.length; i++) { var x = a[ks[i]], z = b[ks[i]]; if (!eq(x ? x.v : null, z ? z.v : null) && !((x ? x.v : null) === null && (z ? z.v : null) === null)) return false; }
    return true;
  }
  function tombs(m) { return Object.keys(m).filter(function (k) { return m[k].v === null; }).sort().join('\n'); }
  function prune(m, older) { Object.keys(m).forEach(function (k) { if (m[k].v === null && m[k].t < older) delete m[k]; }); }

  var M = { eq: eq, mergeWeb: mergeWeb, stamp: stamp, docFrom: docFrom, docText: docText, sameMap: sameMap, deep: deep };
  if (typeof module !== 'undefined' && module.exports) { module.exports = M; return; }   // 컴퓨터에서 시험할 때

  // ───────── 웹앱에서 맞추기 ─────────
  var W = G;
  if (!W.__webAcct || !W.__webAcct._tok || W.parent !== W) return;
  var A = W.__webAcct;
  var ls; try { ls = W.localStorage; ls.getItem('x'); } catch (e) { return; }
  var P = W.Storage.prototype, rawSet = P.setItem, rawDel = P.removeItem, rawGet = P.getItem, rawKey = P.key;
  var MAX_VALUE = 512 * 1024, TOMB_MS = 120 * 24 * 3600 * 1000, ST = '__sync-st';

  // 기기마다 따로 두는 값 (Sync.localWebKey와 같아요)
  function localKey(k) {
    return k.indexOf('__') === 0 || k === 'app-theme' || k === 'k2-subject' || k === 'en-mode'
      || /-(zoom|tab|fold)$/.test(k);
  }
  function snapshot() {
    var o = {};
    for (var i = 0; i < ls.length; i++) {
      var k = rawKey.call(ls, i); if (k === null || localKey(k)) continue;
      var v = rawGet.call(ls, k); if (typeof v !== 'string' || v.length > MAX_VALUE) continue;
      o[k] = v;
    }
    return o;
  }
  function differs(cur, mw) {
    var k;
    for (k in mw) { var v = mw[k].v; if (v === null ? Object.prototype.hasOwnProperty.call(cur, k) : v !== cur[k]) return true; }
    for (k in cur) if (!mw[k]) return true;
    return false;
  }

  // 지난번 맞춘 기록은 IndexedDB에 (기록이 커도 localStorage 자리를 차지하지 않게)
  function idb() {
    return new Promise(function (ok, no) {
      try {
        var r = indexedDB.open('sj-sync', 1);
        r.onupgradeneeded = function () { r.result.createObjectStore('base'); };
        r.onsuccess = function () { ok(r.result); };
        r.onerror = function () { no(r.error); };
      } catch (e) { no(e); }
    });
  }
  function baseGet(uid) {
    return idb().then(function (db) {
      return new Promise(function (ok) {
        var q = db.transaction('base').objectStore('base').get(uid);
        q.onsuccess = function () { ok(typeof q.result === 'string' ? q.result : null); };
        q.onerror = function () { ok(null); };
      });
    }).catch(function () { try { return rawGet.call(ls, '__sync-base-' + uid); } catch (e) { return null; } });
  }
  function basePut(uid, text) {
    return idb().then(function (db) {
      return new Promise(function (ok, no) {
        var tx = db.transaction('base', 'readwrite');
        tx.objectStore('base').put(text, uid);
        tx.oncomplete = function () { ok(); };
        tx.onerror = function () { no(tx.error); };
      });
    }).catch(function () { try { rawSet.call(ls, '__sync-base-' + uid, text); } catch (e) {} });
  }

  // 서버 (ETag로 '그사이 다른 기기가 올렸는지' 알아요. 브라우저가 ETag를 막으면 없이 해요)
  var noTag = false;
  function Err(code) { var e = new Error(code); e.code = code; return e; }
  async function req(method, url, body, hdr) {
    var r;
    try { r = await fetch(url, { method: method, headers: hdr, body: body, cache: 'no-store' }); }
    catch (e) { throw Err('NETWORK'); }
    return r;
  }
  async function get(a) {
    var url = A._db + '/users/' + encodeURIComponent(a.uid) + '.json?auth=' + encodeURIComponent(a.it), r;
    if (!noTag) {
      try { r = await req('GET', url, undefined, { 'X-Firebase-ETag': 'true' }); }
      catch (e) { noTag = true; }
    }
    if (!r) r = await req('GET', url);
    var j = null; try { j = await r.json(); } catch (e) {}
    if (!r.ok) throw Err(r.status === 401 || r.status === 403 ? 'PERMISSION_DENIED' : 'HTTP_' + r.status);
    var tag = noTag ? null : r.headers.get('ETag');
    return { value: isObj(j) ? j : null, etag: tag };
  }
  async function put(a, body, etag) {
    var url = A._db + '/users/' + encodeURIComponent(a.uid) + '.json?auth=' + encodeURIComponent(a.it);
    var h = { 'Content-Type': 'application/json' }, r;
    if (etag && !noTag) h['if-match'] = etag;
    try { r = await req('PUT', url, body, h); }
    catch (e) { if (!h['if-match']) throw e; noTag = true; r = await req('PUT', url, body, { 'Content-Type': 'application/json' }); }
    if (r.status === 412) return false;
    if (!r.ok) throw Err(r.status === 401 || r.status === 403 ? 'PERMISSION_DENIED' : 'HTTP_' + r.status);
    return true;
  }

  // 다른 기기 기록을 넣는 동안엔 화면이 들고 있던 옛 기록이 덮어쓰지 않게 막고, 넣은 뒤 화면을 다시 열어요
  var held = false;
  function hold() {
    if (held) return; held = true;
    function block(win) {
      try {
        var p = win.Storage.prototype, s0 = p.setItem, d0 = p.removeItem, c0 = p.clear;
        p.setItem = function () { if (this === win.localStorage) return; return s0.apply(this, arguments); };
        p.removeItem = function () { if (this === win.localStorage) return; return d0.apply(this, arguments); };
        p.clear = function () { if (this === win.localStorage) return; return c0.apply(this, arguments); };
      } catch (e) {}
    }
    try { for (var i = 0; i < W.frames.length; i++) block(W.frames[i]); } catch (e) {}
    block(W);
    try {
      var d = document.createElement('div');
      d.id = 'sync-hold';
      d.setAttribute('role', 'status');
      d.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55);color:#fff;font:600 16px/1.4 system-ui,sans-serif;text-align:center;padding:24px';
      d.textContent = '다른 기기의 공부 기록을 받아 오는 중…';
      document.body.appendChild(d);
    } catch (e) {}
  }
  function apply(cur, mw) {
    var k;
    for (k in cur) { var m = mw[k]; if (!m || m.v === null) rawDel.call(ls, k); }
    for (k in mw) {
      var v = mw[k].v;
      if (v !== null && cur[k] !== v) { try { rawSet.call(ls, k, v); } catch (e) {} }
    }
  }

  function st() { try { return JSON.parse(rawGet.call(ls, ST) || '{}') || {}; } catch (e) { return {}; } }
  function setSt(o) { try { rawSet.call(ls, ST, JSON.stringify(o)); } catch (e) {} paint(); }
  function paint() { try { W.__syncPaint && W.__syncPaint(); } catch (e) {} }

  var LOGOUT = { INVALID_REFRESH_TOKEN: 1, TOKEN_EXPIRED: 1, USER_NOT_FOUND: 1, USER_DISABLED: 1, INVALID_ID_TOKEN: 1, MISSING_REFRESH_TOKEN: 1 };
  var running = null, again = false;
  async function runOnce() {
    var a = await A._tok();
    var uid = a.uid, s = st(), pulled = false;
    s.tried = Date.now(); setSt(s);
    for (var attempt = 0; attempt < 4; attempt++) {
      var g = await get(a);
      var remote = docFrom(g.value && typeof g.value.doc === 'string' ? g.value.doc : '');
      var bt = await baseGet(uid);
      var base = bt ? docFrom(bt) : null, first = !base;
      if (!base || (!Object.keys(remote.w).length && !Object.keys(remote.p).length)) { base = { w: {}, p: {} }; first = true; }
      var now = Date.now();
      // 여기서부터 apply까지는 기다리지 않아요 (그사이 화면이 기록을 바꾸지 못하게)
      var cur = snapshot();
      var lw = stamp(base.w, cur, now, first);
      var mw = mergeWeb(base.w, lw, remote.w);
      var ch = differs(cur, mw);
      if (ch) { hold(); apply(cur, mw); pulled = true; }
      if (g.value) await basePut(uid, docText(remote));
      var merged = { w: mw, p: remote.p };
      prune(merged.w, now - TOMB_MS);
      var need = !g.value || !sameMap(merged.w, remote.w) || tombs(merged.w) !== tombs(remote.w);
      if (need) {
        var body = JSON.stringify({ v: 1, doc: docText(merged), at: now, dev: '아이폰 웹앱' });
        if (!(await put(a, body, g.etag))) continue;   // 그사이 다른 기기가 올림: 다시
      }
      await basePut(uid, docText(merged));
      s = st(); s.last = now; s.err = ''; setSt(s);
      if (pulled) { setTimeout(function () { location.reload(); }, 50); }
      return pulled;
    }
    throw Err('BUSY');
  }
  function say(c) {
    return c === 'NETWORK' ? '인터넷이 안 돼서 다음에 동기화할게요' : c === 'BUSY' ? '다른 기기와 동시에 올리는 중이라 다음에 다시 할게요'
      : c === 'PERMISSION_DENIED' ? '서버에서 막혀 동기화하지 못했어요' : '동기화하다 문제가 생겼어요 (' + (c || '?') + ')';
  }
  function run() {
    if (!A.me()) return Promise.resolve(false);
    if (held) return Promise.resolve(false);
    if (running) { again = true; return running; }
    running = runOnce().catch(function (e) {
      var c = e && e.code;
      if (LOGOUT[c]) { paint(); return false; }   // shim이 로그아웃시켰어요
      var s = st(); s.err = say(c); setSt(s);
      return false;
    }).then(function (r) {
      running = null; paint();
      if (again && !held) { again = false; soon(3000); }
      return r;
    });
    paint();
    return running;
  }
  var timer = 0, timerAt = 0;
  function soon(ms) {
    if (!A.me() || held) return;
    var at = Date.now() + ms;
    if (timer && timerAt <= at) return;
    if (timer) clearTimeout(timer);
    timerAt = at;
    timer = setTimeout(function () { timer = 0; run(); }, ms);
  }
  function ago(t) {
    var s = Math.max(0, Math.round((Date.now() - t) / 1000));
    if (s < 60) return '방금 동기화했어요';
    if (s < 3600) return Math.floor(s / 60) + '분 전에 동기화했어요';
    if (s < 86400) return Math.floor(s / 3600) + '시간 전에 동기화했어요';
    return Math.floor(s / 86400) + '일 전에 동기화했어요';
  }

  W.__webSync = {
    now: run,
    soon: soon,
    busy: function () { return !!running; },
    status: function () {
      if (!A.me()) return '로그인하면 안드로이드 앱과 기록이 이어져요';
      if (running) return '동기화하는 중…';
      var s = st();
      if (s.err) return s.err;
      return s.last ? ago(s.last) : '아직 동기화하지 않았어요';
    },
    _m: M
  };

  // 기록이 바뀌면 1분 뒤에 올려요 (여러 문제를 한 번에)
  function watch(win) {
    try {
      var p = win.Storage.prototype;
      if (p.__syncWatch) return; p.__syncWatch = 1;
      ['setItem', 'removeItem'].forEach(function (m) {
        var f = p[m];
        p[m] = function (k) {
          var r = f.apply(this, arguments);
          try { if (this === win.localStorage && typeof k === 'string' && !localKey(k)) soon(60000); } catch (e) {}
          return r;
        };
      });
    } catch (e) {}
  }
  watch(W);
  // 과목 화면(같은 출처의 iframe)도
  try {
    new MutationObserver(function () { try { for (var i = 0; i < W.frames.length; i++) watch(W.frames[i]); } catch (e) {} })
      .observe(document.documentElement, { childList: true, subtree: true });
  } catch (e) {}
  W.addEventListener('load', function () { try { for (var i = 0; i < W.frames.length; i++) watch(W.frames[i]); } catch (e) {} soon(1500); });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') { if (timer) soon(0); }
    else if (Date.now() - (st().tried || 0) > 20000) soon(800);   // 다른 기기를 쓰다 왔을 수 있으니
  });
})(typeof window !== 'undefined' ? window : this);
