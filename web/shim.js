(function () {
  /* 아이폰 웹앱판: 안드로이드 앱의 AppBridge 대신 Firebase(같은 서버)에 바로 붙어요.
     로그인은 안드로이드 앱과 같은 아이디 계정(아이디@id.example.com), 랭킹은 ranks/{uid} {n,s,d,t}. */
  var W = window;
  if (W.AppBridge || W.parent !== W) return;
  var KEY = 'AIzaSyA0ZW_HA17xKC5DX1A9AGe0-l_e6JAdGQE';
  var DB = 'https://sjstudy-81ce3-default-rtdb.asia-southeast1.firebasedatabase.app';
  var AUTH = 'https://identitytoolkit.googleapis.com/v1/accounts:';
  var TOKEN = 'https://securetoken.googleapis.com/v1/token?key=' + KEY;
  var DOM = '@id.example.com', SK = '__web-acct';
  // 구글 로그인: 안드로이드 앱과 같은 웹 클라이언트 ID라서 같은 구글 계정이면 같은 Firebase 계정(uid)으로 들어와요
  var GCLIENT = '1024534783047-7itjugd63ibva7g6n530mfakgvm8540n.apps.googleusercontent.com', GK = '__g-login';

  function load() { try { return JSON.parse(localStorage.getItem(SK) || 'null'); } catch (e) { return null; } }
  function store(a) { try { if (a) localStorage.setItem(SK, JSON.stringify(a)); else localStorage.removeItem(SK); } catch (e) {} }

  function Err(code) { var e = new Error(code); e.code = code; return e; }
  function codeOf(j, status) {
    var m = j && j.error ? (typeof j.error === 'string' ? j.error : j.error.message || '') : '';
    if (!m && j && j.error_description) m = j.error_description;
    if (/^API key not valid|API_KEY_INVALID/.test(m)) return 'BAD_KEY';
    if (status === 401 && /permission denied/i.test(m)) return 'PERMISSION_DENIED';
    return (m.split(/[ :]/)[0] || ('HTTP_' + status)).trim();
  }
  async function call(url, opt) {
    var r;
    try { r = await fetch(url, opt); } catch (e) { throw Err('NETWORK'); }
    var j = null; try { j = await r.json(); } catch (e) {}
    if (!r.ok) throw Err(codeOf(j, r.status));
    return j;
  }
  function post(op, body) {
    return call(AUTH + op + '?key=' + KEY, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  }
  function save(r, id, gname) {
    var a = { uid: r.localId, it: r.idToken, rt: r.refreshToken, exp: Date.now() + (+r.expiresIn || 3600) * 1000, lid: id };
    if (gname !== undefined) { a.g = 1; a.gname = gname; }
    store(a); return a;
  }
  var LOGOUT = { INVALID_REFRESH_TOKEN: 1, TOKEN_EXPIRED: 1, USER_NOT_FOUND: 1, USER_DISABLED: 1, INVALID_ID_TOKEN: 1, MISSING_REFRESH_TOKEN: 1 };
  var refreshing = null;
  async function token() {
    var a = load();
    if (!a || !a.rt) throw Err('MISSING_REFRESH_TOKEN');
    if (a.it && a.exp - Date.now() > 300000) return a;
    if (!refreshing) refreshing = (async function () {
      try {
        var r = await call(TOKEN, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(a.rt) });
        a.it = r.id_token; a.rt = r.refresh_token || a.rt; a.exp = Date.now() + (+r.expires_in || 3600) * 1000;
        store(a); return a;
      } catch (e) { if (LOGOUT[e.code]) store(null); throw e; }
      finally { refreshing = null; }
    })();
    return refreshing;
  }
  function cleanId(raw) {
    var id = String(raw || '').trim().toLowerCase();
    if (!/^[a-z0-9][a-z0-9_.]{3,19}$/.test(id) || id.indexOf('..') >= 0 || /\.$/.test(id)) return null;
    return id;
  }
  var SAY = {
    NETWORK: '인터넷 연결을 확인해 주세요', EMAIL_EXISTS: '이미 있는 아이디예요. 다른 아이디를 써 주세요',
    INVALID_LOGIN_CREDENTIALS: '아이디나 비밀번호가 맞지 않아요', EMAIL_NOT_FOUND: '아이디나 비밀번호가 맞지 않아요', INVALID_PASSWORD: '아이디나 비밀번호가 맞지 않아요',
    WEAK_PASSWORD: '비밀번호는 6자 이상이어야 해요', INVALID_EMAIL: '아이디는 영어 소문자·숫자로 4~20자예요', BAD_ID: '아이디는 영어 소문자·숫자로 4~20자예요',
    TOO_MANY_ATTEMPTS_TRY_LATER: '너무 여러 번 시도했어요. 잠시 뒤에 다시 해 주세요', USER_DISABLED: '사용이 정지된 계정이에요',
    G_CANCEL: '구글 로그인을 취소했어요', G_STATE: '구글 로그인을 다시 해 주세요', INVALID_IDP_RESPONSE: '구글 로그인 정보를 확인하지 못했어요',
    G_SETUP: '지금은 구글 로그인을 쓸 수 없어요. 관리자에게 알려 주세요 (redirect_uri)',
    WRONG_CURRENT: '현재 비밀번호가 맞지 않아요', NO_ID: '구글로 만든 계정은 비밀번호가 없어요', PW_SAME: '지금 쓰는 것과 다른 비밀번호를 입력해 주세요', PW_DIFF: '새 비밀번호가 서로 달라요',
    CREDENTIAL_TOO_OLD_LOGIN_AGAIN: '보안을 위해 로그아웃했다가 다시 로그인한 뒤 해 주세요',
    PERMISSION_DENIED: '서버에서 막혔어요. 관리자에게 알려 주세요', OPERATION_NOT_ALLOWED: '지금은 이 방법으로 로그인할 수 없어요. 관리자에게 알려 주세요', BAD_KEY: '앱 설정에 문제가 있어요. 관리자에게 알려 주세요'
  };

  W.__webAcct = {
    me: function () { var a = load(); return a && a.uid ? { uid: a.uid, id: a.lid || '', g: !!a.g, name: a.gname || '' } : null; },
    google: function () {
      var st = Math.random().toString(36).slice(2) + Date.now().toString(36), nonce = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
      try { localStorage.setItem(GK, JSON.stringify({ st: st, nonce: nonce })); } catch (e) {}
      var back = location.origin + location.pathname;
      location.href = 'https://accounts.google.com/o/oauth2/v2/auth?client_id=' + encodeURIComponent(GCLIENT)
        + '&redirect_uri=' + encodeURIComponent(back) + '&response_type=id_token&scope=' + encodeURIComponent('openid email profile')
        + '&nonce=' + nonce + '&state=' + st + '&prompt=select_account';
    },
    pending: null,
    say: function (e) { var c = e && e.code; return SAY[c] || ('서버에 문제가 생겼어요. 잠시 뒤 다시 해 주세요 (' + (c || '?') + ')'); },
    signIn: async function (id, pw) {
      var i = cleanId(id); if (!i) throw Err('BAD_ID');
      var r = await post('signInWithPassword', { email: i + DOM, password: pw, returnSecureToken: true });
      return save(r, i);
    },
    signUp: async function (id, pw) {
      var i = cleanId(id); if (!i) throw Err('BAD_ID');
      if (String(pw || '').length < 6) throw Err('WEAK_PASSWORD');
      var r = await post('signUp', { email: i + DOM, password: pw, returnSecureToken: true });
      return save(r, i);
    },
    // 비밀번호 바꾸기: 지금 비밀번호로 다시 로그인해 확인한 뒤 그 새 열쇠로 바꿔요 (CREDENTIAL_TOO_OLD 안 남)
    changePw: async function (cur, next) {
      var a = load(); if (!a || !a.uid || !a.lid) throw Err('NO_ID');
      if (String(next || '').length < 6) throw Err('WEAK_PASSWORD');
      var s;
      try { s = await post('signInWithPassword', { email: a.lid + DOM, password: cur, returnSecureToken: true }); }
      catch (e) { if (e.code === 'INVALID_LOGIN_CREDENTIALS' || e.code === 'INVALID_PASSWORD') throw Err('WRONG_CURRENT'); throw e; }
      if (s.localId !== a.uid) throw Err('WRONG_CURRENT');
      var r = await post('update', { idToken: s.idToken, password: next, returnSecureToken: true });
      if (!r || !r.idToken) r = s;
      a.it = r.idToken; a.rt = r.refreshToken || s.refreshToken || a.rt; a.exp = Date.now() + (+r.expiresIn || 3600) * 1000;
      store(a); return a;
    },
    logout: function () { store(null); try { localStorage.removeItem('rank-sent'); } catch (e) {} },
    _tok: token, _db: DB   // 기록 맞추기(sync.js)가 써요
  };

  // 구글에서 돌아왔으면 (#id_token=…) Firebase 계정으로 바꿔요
  (function () {
    var h = location.hash || '';
    if (h.indexOf('id_token=') < 0 && h.indexOf('error=') < 0) return;
    var q = {}; h.slice(1).split('&').forEach(function (kv) { var i = kv.indexOf('='); if (i > 0) q[decodeURIComponent(kv.slice(0, i))] = decodeURIComponent(kv.slice(i + 1).replace(/\+/g, ' ')); });
    if (!q.state && !q.id_token) return;
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    var g = null; try { g = JSON.parse(localStorage.getItem(GK) || 'null'); localStorage.removeItem(GK); } catch (e) {}
    W.__webAcct.pending = (async function () {
      if (q.error) throw Err(q.error === 'access_denied' ? 'G_CANCEL' : q.error === 'redirect_uri_mismatch' ? 'G_SETUP' : q.error);
      if (!g || g.st !== q.state) throw Err('G_STATE');
      var r = await post('signInWithIdp', { postBody: 'id_token=' + encodeURIComponent(q.id_token) + '&providerId=google.com',
        requestUri: location.origin + location.pathname, returnIdpCredential: true, returnSecureToken: true });
      var lid = ''; if (r.email && /@id\.example\.com$/i.test(r.email)) lid = r.email.replace(/@id\.example\.com$/i, '');
      return save(r, lid, r.displayName || r.firstName || '');
    })();
    W.__webAcct.pending.catch(function () {});   // 결과는 계정 화면(acct.js)이 받아서 보여 줘요
  })();

  function noticeWrite(id, json) {
    function done(m) { try { W.__ntDone && W.__ntDone(m); } catch (e) {} }
    if (!/^[A-Za-z0-9_-]{1,40}$/.test(String(id || ''))) { done({ error: 'bad' }); return; }
    var body = null;
    if (json != null) {
      var d = null; try { d = JSON.parse(json); } catch (e) {}
      var t = d && typeof d.t === 'string' ? d.t.trim().slice(0, 60) : '';
      if (!t || typeof d.at !== 'number') { done({ error: 'bad' }); return; }
      body = { t: t, b: typeof d.b === 'string' ? d.b.trim().slice(0, 2000) : '', at: Math.round(d.at) };
      if (d.pin === true) body.pin = true;
    }
    if (!load()) { done({ error: 'login' }); return; }
    token().then(function (a) {
      var u = DB + '/notices/' + id + '.json?auth=' + encodeURIComponent(a.it);
      return call(u, body ? { method: 'PUT', body: JSON.stringify(body) } : { method: 'DELETE' });
    }).then(function () { done({ ok: true }); }, function (e) {
      var c = e && e.code;
      done({ error: c === 'NETWORK' ? 'network' : c === 'PERMISSION_DENIED' ? 'rules' : LOGOUT[c] ? 'login' : 'server' });
    });
  }
  function rankUrl(path, it) { return DB + '/ranks' + path + '.json?auth=' + encodeURIComponent(it); }
  W.AppBridge = {
    rankSubmit: function (name, score, detail) {
      if (!load()) return;
      token().then(function (a) {
        var n = String(name || '').trim(); if (!n) n = '친구'; n = n.slice(0, 20);
        var d = null; try { d = JSON.parse(detail || 'null'); } catch (e) {}
        var m = { n: n, s: Math.max(0, Math.min(1000, Math.round((+score || 0) * 10) / 10)) };
        if (d) m.d = d; m.t = Date.now();
        return call(rankUrl('/' + encodeURIComponent(a.uid), a.it), { method: 'PUT', body: JSON.stringify(m) });
      }).then(function () { try { localStorage.removeItem('__rank-err'); } catch (e) {} }, function (e) {
        // 못 올렸으면 다음에 다시 하고, 계정 화면에 까닭을 보여 줘요
        try { localStorage.removeItem('rank-sent'); localStorage.setItem('__rank-err', W.__webAcct.say(e)); } catch (x) {}
      });
    },
    rankLoad: function () {
      function done(m) { try { W.__rankGot && W.__rankGot(m); } catch (e) {} }
      if (!load()) { done({ error: 'login' }); return; }
      token().then(function (a) {
        return call(rankUrl('', a.it), { method: 'GET' }).then(function (list) { done({ ok: true, me: a.uid, list: list }); });
      }).catch(function (e) {
        var c = e && e.code;
        done({ error: c === 'NETWORK' ? 'network' : c === 'PERMISSION_DENIED' ? 'rules' : LOGOUT[c] ? 'login' : 'server' });
      });
    },
    // 많이 틀린 문제: 문제마다 {n: 푼 사람, w: 틀린 사람} 숫자만 서버 더하기로 (누가 풀었는지는 안 보내요)
    qstatAdd: function (json) {
      function done(ok) { try { W.__qsSent && W.__qsSent(ok); } catch (e) {} }
      var m = null; try { m = JSON.parse(json || '{}'); } catch (e) {}
      if (!load()) { done(false); return; }
      token().then(function (a) {
        // "u/"로 시작하면 내 계정 칸(qstat_u/uid/q/…), 아니면 모두의 칸(qstat/…)
        var up = {};
        Object.keys(m || {}).forEach(function (k) {
          var v = m[k]; if (!/^(u\/)?(ks|sa|ox|en)\/[A-Za-z0-9_-]{1,40}$/.test(k) || !Array.isArray(v)) return;
          var n = Math.max(0, Math.min(20, Math.floor(+v[0] || 0))), w = Math.max(0, Math.min(n, Math.floor(+v[1] || 0)));
          var p = k.indexOf('u/') === 0 ? 'qstat_u/' + a.uid + '/q/' + k.slice(2) : 'qstat/' + k;
          if (n) up[p + '/n'] = { '.sv': { increment: n } };
          if (w) up[p + '/w'] = { '.sv': { increment: w } };
        });
        if (!Object.keys(up).length) return null;
        return call(DB + '/.json?auth=' + encodeURIComponent(a.it), { method: 'PATCH', body: JSON.stringify(up) });
      }).then(function () { done(true); }, function () { done(false); });
    },
    qstatV: function () { return 2; },
    qstatLoad: function () {
      function done(m) { try { W.__qsGot && W.__qsGot(m); } catch (e) {} }
      if (!load()) { done({ error: 'login' }); return; }
      token().then(function (a) {
        function opt(path) { return call(DB + path + '.json?auth=' + encodeURIComponent(a.it), { method: 'GET' }).catch(function () { return undefined; }); }
        return call(DB + '/qstat.json?auth=' + encodeURIComponent(a.it), { method: 'GET' }).then(function (list) {
          // 관리자 계정만 계정별 기록(qstat_u)을 읽을 수 있어요
          return opt('/qstat_u').then(function (users) {
            var m = { ok: true, list: list || {} };
            if (users === undefined) return m;
            m.users = users || {};
            return opt('/ranks').then(function (names) { if (names !== undefined) m.names = names || {}; return m; });
          });
        }).then(done);
      }).catch(function (e) {
        var c = e && e.code;
        done({ error: c === 'NETWORK' ? 'network' : c === 'PERMISSION_DENIED' ? 'rules' : LOGOUT[c] ? 'login' : 'server' });
      });
    },
    // 공지: notices/{id} {t, b, at, pin}. 누구나 읽고, 쓰기는 관리자만 (Firebase 규칙)
    noticeLoad: function () {
      function done(m) { try { W.__ntGot && W.__ntGot(m); } catch (e) {} }
      call(DB + '/notices.json', { method: 'GET', cache: 'no-store' }).then(function (list) { done({ ok: true, list: list || {} }); }, function (e) {
        var c = e && e.code;
        done({ error: c === 'NETWORK' ? 'network' : c === 'PERMISSION_DENIED' ? 'rules' : 'server' });
      });
    },
    noticeSave: function (id, json) { noticeWrite(id, json); },
    noticeDel: function (id) { noticeWrite(id, null); },
    // 계정 칸 (홈의 계정 줄과 계정 화면): 아래 web_acct.js가 그려요
    openAccount: function () { try { W.__navShow && W.__navShow('acct'); } catch (e) {} },
    accountLine: function () {
      var a = load();
      return JSON.stringify(a ? { on: true, t: a.gname || a.lid || '내 계정', s: '랭킹에 참여 중' } : { on: false, t: '계정', s: '로그인하면 친구들과 랭킹을 겨뤄요' });
    },
    pageReady: function () {},
    setTheme: function () {}
  };

  // 홈 화면에 추가한 앱은 기록을 지우지 않게 부탁해요
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
  // 오프라인에서도 열리게
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    W.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
})();
