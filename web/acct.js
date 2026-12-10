(function () {
  /* 아이폰 웹앱판 계정 화면: 아이디로 로그인·새 계정·비밀번호 변경·로그아웃, 그리고 '홈 화면에 추가' 안내 */
  var doc = document, A = window.__webAcct;
  if (!A) return;
  var hs = doc.getElementById('home-set'); if (hs) hs.hidden = true;   // 잠금화면 설정은 안드로이드 앱에만
  var ha = doc.getElementById('home-acct');
  var css = doc.createElement('style');
  css.textContent = [
    '.wa{display:block;padding:16px;margin-top:12px}',
    '.wa h3{margin:0 0 4px;font-size:17px}',
    '.wa p{margin:0 0 12px;font-size:14px;line-height:1.5;opacity:.8}',
    '.wa-seg{display:flex;gap:6px;margin-bottom:12px}',
    '.wa-seg button{flex:1;min-height:40px;border:0;border-radius:10px;background:rgba(127,127,127,.14);color:inherit;font:inherit;font-weight:600}',
    '.wa-seg button[aria-pressed="true"]{background:rgba(94,92,230,.92);color:#fff}',
    '.wa label{display:block;font-size:13px;font-weight:600;margin:8px 0 4px}',
    '.wa input{width:100%;box-sizing:border-box;min-height:46px;padding:0 12px;border:1px solid rgba(127,127,127,.35);border-radius:12px;background:transparent;color:inherit;font:inherit;font-size:16px}',
    '.wa .wa-go{width:100%;min-height:48px;margin-top:14px;border:0;border-radius:12px;background:rgba(94,92,230,.92);color:#fff;font:inherit;font-weight:700}',
    '.wa .wa-go.wa-2{background:rgba(127,127,127,.16);color:inherit}',
    '.wa .wa-go:disabled{opacity:.5}',
    '.wa .wa-gg{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;min-height:48px;margin-top:4px;border:0;border-radius:14px;background:#fff;color:#1f1f1f;font:inherit;font-weight:600;box-shadow:inset 0 0 0 1px rgba(0,0,0,.12),0 4px 14px rgba(0,0,0,.12)}',
    '.wa-or{display:flex;align-items:center;gap:10px;margin:14px 0 2px;font-size:13px;opacity:.6}',
    '.wa-or::before,.wa-or::after{content:"";flex:1;height:1px;background:currentColor;opacity:.3}',
    '.wa-msg{min-height:20px;margin-top:10px;font-size:14px;color:#d23b32}',
    '.wa-ok{color:inherit;opacity:.8}',
    '#wa-gate.home{position:fixed;inset:0;z-index:1000;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:calc(48px + env(safe-area-inset-top)) 16px calc(32px + env(safe-area-inset-bottom))}',
    '#wa-gate[hidden]{display:none}',
    '#wa-gate::before,#wa-gate::after{content:"";position:fixed;z-index:-1;border-radius:50%;filter:blur(40px);opacity:.55;pointer-events:none}',
    '#wa-gate::before{width:220px;height:220px;left:-40px;top:22%;background:var(--r-ks)}',
    '#wa-gate::after{width:200px;height:200px;right:-50px;top:58%;background:var(--r-en)}',
    '#wa-gate .wa-gh{position:relative;max-width:440px;margin:0 auto 8px;text-align:center}',
    '#wa-gate .wa-gh img{width:76px;height:76px;border-radius:20px;box-shadow:inset 0 1px 0 var(--g-spec),0 10px 28px rgba(0,0,0,.25)}',
    '#wa-gate .wa-gh h2{margin:14px 0 4px;font-size:28px;letter-spacing:-.02em;color:var(--h-ink)}',
    '#wa-gate .wa-gh p{margin:0;font-size:15px;color:var(--h-soft)}',
    '#wa-gate .wa{position:relative;max-width:440px;margin:22px auto 0;padding:20px;border-radius:28px;-webkit-backdrop-filter:blur(24px) saturate(180%);backdrop-filter:blur(24px) saturate(180%)}',
    '#wa-gate .wa h3{color:var(--h-ink)}',
    '#wa-gate .wa p{color:var(--h-soft);opacity:1}',
    '#wa-gate .wa-seg{padding:3px;gap:0;border-radius:13px;background:var(--h-track)}',
    '#wa-gate .wa-seg button{min-height:36px;border-radius:10px;background:transparent;color:var(--h-ink)}',
    '#wa-gate .wa-seg button[aria-pressed="true"]{background:var(--h-seg-on);color:var(--h-ink);box-shadow:var(--h-seg-sh)}',
    '#wa-gate .wa label{color:var(--h-soft)}',
    '#wa-gate .wa input{border:0;background:var(--h-fill);box-shadow:inset 0 0 0 1px var(--h-fill-rim);color:var(--h-ink);-webkit-backdrop-filter:blur(20px) saturate(180%);backdrop-filter:blur(20px) saturate(180%)}',
    '#wa-gate .wa input:focus{outline:none;box-shadow:inset 0 0 0 2px var(--r-ks)}',
    '#wa-gate .wa .wa-go{border-radius:14px;background:linear-gradient(180deg,rgba(125,122,255,.95),rgba(94,92,230,.95));box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 8px 20px rgba(94,92,230,.35)}',
    'body.wa-locked{overflow:hidden}',
    'body.wa-locked .wa-ios{top:calc(12px + env(safe-area-inset-top));bottom:auto}',
    '.wa-ios{position:fixed;left:12px;right:12px;bottom:calc(84px + env(safe-area-inset-bottom));z-index:1001;padding:14px 44px 14px 16px;border-radius:16px;background:rgba(30,32,40,.94);color:#fff;font-size:14px;line-height:1.5;box-shadow:0 8px 24px rgba(0,0,0,.25)}',
    '.wa-ios b{display:block;font-size:15px;margin-bottom:2px}',
    '.wa-ios button{position:absolute;top:8px;right:8px;width:32px;height:32px;border:0;border-radius:16px;background:rgba(255,255,255,.15);color:#fff;font-size:18px;line-height:1}'
  ].join('');
  doc.head.appendChild(css);

  var box = doc.createElement('section');
  box.className = 'glass wa'; box.id = 'wa-box';
  if (ha && ha.parentNode) ha.parentNode.insertBefore(box, ha.nextSibling);
  else { var v = doc.getElementById('v-acct'); if (v) v.appendChild(box); }
  var mode = 'in', pwOpen = false, pwDone = false;
  // 로그인해야 쓸 수 있어요: 로그인 전에는 앱 위를 이 화면이 덮어요
  var gate = doc.createElement('div');
  gate.id = 'wa-gate'; gate.className = 'home'; gate.setAttribute('role', 'dialog'); gate.setAttribute('aria-modal', 'true'); gate.setAttribute('aria-labelledby', 'wa-gt');
  gate.innerHTML = '<div class="wa-gh"><img src="icons/icon-180.png" alt=""><h2 id="wa-gt">서진이의 공부노트</h2><p>로그인하면 바로 공부를 시작해요</p></div>';
  doc.body.appendChild(gate);
  function place(locked) {
    gate.hidden = !locked;
    doc.body.classList.toggle('wa-locked', locked);
    if (locked) { if (box.parentNode !== gate) gate.appendChild(box); }
    else if (box.parentNode === gate || !box.parentNode) {
      if (ha && ha.parentNode) ha.parentNode.insertBefore(box, ha.nextSibling);
      else { var v2 = doc.getElementById('v-acct'); if (v2) v2.appendChild(box); }
    }
  }

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function refresh() {
    try { if (window.__acctPaint) window.__acctPaint(); } catch (e) {}
    paint();
  }
  var S = window.__webSync;
  function rankErr() { try { return localStorage.getItem('__rank-err') || ''; } catch (e) { return ''; } }
  window.__syncPaint = function () { var el = doc.getElementById('wa-sync'); if (el && S) el.textContent = S.status(); };
  function paint() {
    var me = A.me();
    place(!me);
    if (me) {
      box.innerHTML = '<h3>' + esc(me.name || me.id || '내 계정') + '</h3><p>' + (me.g ? '구글 계정으로 로그인했어요.' : '로그인했어요.') + '</p>'
        + '<p>공부 기록은 계정에 저장돼서 같은 계정의 안드로이드 앱과 이어지고, 진도 점수는 랭킹에 올라가요.</p>'
        + '<div class="wa-msg wa-ok" id="wa-sync" role="status">' + esc(S ? S.status() : '') + '</div>'
        + (S ? '<button type="button" class="wa-go wa-2" id="wa-sync-go">지금 동기화</button>' : '')
        + (rankErr() ? '<div class="wa-msg" role="status">랭킹에 점수를 올리지 못했어요: ' + esc(rankErr()) + '</div>' : '')
        + (me.id ? (pwOpen
          ? '<form id="wa-pf" autocomplete="on"><h3>비밀번호 바꾸기</h3><input type="text" name="username" autocomplete="username" value="' + esc(me.id) + '" hidden>'
            + '<label for="wa-cur">현재 비밀번호</label><input id="wa-cur" type="password" autocomplete="current-password">'
            + '<label for="wa-new">새 비밀번호</label><input id="wa-new" type="password" autocomplete="new-password" placeholder="6자 이상">'
            + '<label for="wa-new2">새 비밀번호 확인</label><input id="wa-new2" type="password" autocomplete="new-password">'
            + '<button type="submit" class="wa-go" id="wa-pgo">비밀번호 바꾸기</button>'
            + '<button type="button" class="wa-go wa-2" id="wa-pno">취소</button>'
            + '<div class="wa-msg" id="wa-pmsg" role="status"></div>'
            + '<p style="margin-top:6px">바꾸면 다른 기기(안드로이드 앱 등)는 로그인이 풀려요. 새 비밀번호로 다시 로그인하면 돼요.</p></form>'
          : '<button type="button" class="wa-go wa-2" id="wa-pw-open">비밀번호 바꾸기</button>' + (pwDone ? '<div class="wa-msg wa-ok" role="status">비밀번호를 바꿨어요</div>' : ''))
          : '<p>구글로 만든 계정은 비밀번호가 없어요. 비밀번호는 구글 계정에서 관리해요.</p>')
        + '<button type="button" class="wa-go wa-2" id="wa-out">로그아웃</button>';
      return;
    }
    box.innerHTML = '<h3>로그인</h3><p>안드로이드 앱에서 쓰던 아이디로도 로그인할 수 있어요. 처음이라면 ‘새 계정’을 눌러 주세요.</p>'
      + '<button type="button" class="wa-gg" id="wa-gg"><svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>구글로 계속하기</button>'
      + '<div class="wa-or">또는 아이디로</div>'
      + '<div class="wa-seg"><button type="button" data-wa-m="in" aria-pressed="' + (mode === 'in') + '">로그인</button><button type="button" data-wa-m="up" aria-pressed="' + (mode === 'up') + '">새 계정</button></div>'
      + '<form id="wa-f" autocomplete="on"><label for="wa-id">아이디</label><input id="wa-id" name="username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="영어 소문자·숫자 4~20자">'
      + '<label for="wa-pw">비밀번호</label><input id="wa-pw" name="password" type="password" autocomplete="' + (mode === 'up' ? 'new-password' : 'current-password') + '" placeholder="6자 이상">'
      + '<button type="submit" class="wa-go" id="wa-go">' + (mode === 'up' ? '계정 만들기' : '로그인') + '</button></form>'
      + '<div class="wa-msg" id="wa-msg" role="status"></div>';
  }
  box.addEventListener('click', function (e) {
    var m = e.target.closest('[data-wa-m]');
    if (m) { mode = m.getAttribute('data-wa-m'); paint(); return; }
    if (e.target.closest('#wa-gg')) { var b = e.target.closest('#wa-gg'); b.disabled = true; b.lastChild.textContent = '구글로 가는 중…'; A.google(); return; }
    if (e.target.closest('#wa-pw-open')) { pwOpen = true; pwDone = false; paint(); var c = doc.getElementById('wa-cur'); if (c) c.focus(); return; }
    if (e.target.closest('#wa-pno')) { pwOpen = false; paint(); return; }
    if (e.target.closest('#wa-sync-go')) { if (S) S.now(); window.__syncPaint(); return; }
    if (e.target.closest('#wa-out')) { A.logout(); mode = 'in'; pwOpen = pwDone = false; refresh(); }
  });
  box.addEventListener('submit', function (e) {
    e.preventDefault();
    if (e.target.id === 'wa-pf') {
      var cur = doc.getElementById('wa-cur').value, nw = doc.getElementById('wa-new').value, nw2 = doc.getElementById('wa-new2').value;
      var pg = doc.getElementById('wa-pgo'), pm = doc.getElementById('wa-pmsg');
      var bad = function (c) { pm.className = 'wa-msg'; pm.textContent = A.say({ code: c }); };
      if (!cur) { pm.className = 'wa-msg'; pm.textContent = '현재 비밀번호를 입력해 주세요'; return; }
      if (nw.length < 6) return bad('WEAK_PASSWORD');
      if (nw !== nw2) return bad('PW_DIFF');
      if (nw === cur) return bad('PW_SAME');
      pg.disabled = true; pm.className = 'wa-msg wa-ok'; pm.textContent = '비밀번호를 바꾸는 중…';
      A.changePw(cur, nw).then(function () { pwOpen = false; pwDone = true; paint(); })
        .catch(function (err) { pg.disabled = false; pm.className = 'wa-msg'; pm.textContent = A.say(err); });
      return;
    }
    var id = doc.getElementById('wa-id').value, pw = doc.getElementById('wa-pw').value, go = doc.getElementById('wa-go'), msg = doc.getElementById('wa-msg');
    go.disabled = true; msg.className = 'wa-msg wa-ok'; msg.textContent = mode === 'up' ? '계정을 만드는 중…' : '로그인하는 중…';
    (mode === 'up' ? A.signUp(id, pw) : A.signIn(id, pw)).then(function () {
      try { localStorage.removeItem('rank-sent'); } catch (x) {}
      refresh();
      try { if (window.__navShow) window.__navShow('home'); } catch (x) {}
      try { if (window.__rankPush) window.__rankPush(); } catch (x) {}
      try { if (S) S.now(); } catch (x) {}
    }).catch(function (err) {
      go.disabled = false; msg.className = 'wa-msg'; msg.textContent = A.say(err);
    });
  });
  if (ha) ha.addEventListener('click', function () { var i = doc.getElementById('wa-id'); if (i) i.focus(); });
  paint();
  // 구글에서 돌아왔으면 끝날 때까지 기다렸다가 다시 그려요
  if (A.pending) {
    var mm = doc.getElementById('wa-msg'); if (mm) { mm.className = 'wa-msg wa-ok'; mm.textContent = '구글로 로그인하는 중…'; }
    A.pending.then(function () {
      try { localStorage.removeItem('rank-sent'); } catch (x) {}
      refresh();
      try { if (window.__navShow) window.__navShow('home'); } catch (x) {}
      try { if (window.__rankPush) window.__rankPush(); } catch (x) {}
      try { if (S) S.now(); } catch (x) {}
    }).catch(function (err) {
      paint(); var m2 = doc.getElementById('wa-msg'); if (m2) { m2.className = 'wa-msg'; m2.textContent = A.say(err); }
    });
  }

  // 아이폰 Safari에서 아직 홈 화면에 안 넣었으면 한 번 알려 줘요
  var ua = navigator.userAgent || '';
  var ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var standalone = navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
  var seen = false; try { seen = localStorage.getItem('__ios-tip') === '1'; } catch (e) {}
  if (ios && !standalone && !seen) {
    var tip = doc.createElement('div');
    tip.className = 'wa-ios'; tip.setAttribute('role', 'note');
    tip.innerHTML = '<b>앱처럼 쓰려면</b>아래 공유 버튼(□↑)을 누르고 ‘홈 화면에 추가’를 고르세요. 공부 기록이 더 오래 안전하게 남아요.<button type="button" aria-label="닫기">×</button>';
    tip.querySelector('button').addEventListener('click', function () { tip.remove(); try { localStorage.setItem('__ios-tip', '1'); } catch (e) {} });
    doc.body.appendChild(tip);
  }
})();
