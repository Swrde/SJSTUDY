(function () {
  /* 아이폰 웹앱판 계정 화면: 아이디로 로그인·새 계정·로그아웃, 그리고 '홈 화면에 추가' 안내 */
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
    '.wa-msg{min-height:20px;margin-top:10px;font-size:14px;color:#d23b32}',
    '.wa-ok{color:inherit;opacity:.8}',
    '#wa-gate{position:fixed;inset:0;z-index:1000;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:calc(48px + env(safe-area-inset-top)) 16px calc(32px + env(safe-area-inset-bottom));background:#F2F2F7;color:#000;font-family:var(--sans,-apple-system,system-ui,sans-serif)}',
    '#wa-gate[hidden]{display:none}',
    '#wa-gate .wa-gh{max-width:440px;margin:0 auto 8px;text-align:center}',
    '#wa-gate .wa-gh img{width:76px;height:76px;border-radius:18px;box-shadow:0 6px 18px rgba(0,0,0,.12)}',
    '#wa-gate .wa-gh h2{margin:14px 0 4px;font-size:26px}',
    '#wa-gate .wa-gh p{margin:0;font-size:15px;opacity:.7}',
    '#wa-gate .wa{max-width:440px;margin:20px auto 0;border-radius:20px;background:#fff;box-shadow:0 4px 18px rgba(0,0,0,.06)}',
    '@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) #wa-gate{background:#06070D;color:#fff}:root:not([data-theme="light"]) #wa-gate .wa{background:#1C1C22}}',
    ':root[data-theme="dark"] #wa-gate{background:#06070D;color:#fff}:root[data-theme="dark"] #wa-gate .wa{background:#1C1C22}',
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
  var mode = 'in';
  // 로그인해야 쓸 수 있어요: 로그인 전에는 앱 위를 이 화면이 덮어요
  var gate = doc.createElement('div');
  gate.id = 'wa-gate'; gate.setAttribute('role', 'dialog'); gate.setAttribute('aria-modal', 'true'); gate.setAttribute('aria-labelledby', 'wa-gt');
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
  function paint() {
    var me = A.me();
    place(!me);
    if (me) {
      box.innerHTML = '<h3>' + esc(me.id || '내 계정') + '(으)로 로그인됨</h3>'
        + '<p>랭킹에 내 진도 점수가 올라가요. 공부 기록은 이 기기에 저장돼요.</p>'
        + '<button type="button" class="wa-go wa-2" id="wa-out">로그아웃</button>';
      return;
    }
    box.innerHTML = '<h3>로그인</h3><p>안드로이드 앱에서 쓰던 아이디로도 들어와요. 처음이면 ‘새 계정’을 눌러요.</p>'
      + '<div class="wa-seg"><button type="button" data-wa-m="in" aria-pressed="' + (mode === 'in') + '">로그인</button><button type="button" data-wa-m="up" aria-pressed="' + (mode === 'up') + '">새 계정</button></div>'
      + '<form id="wa-f" autocomplete="on"><label for="wa-id">아이디</label><input id="wa-id" name="username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="영어 소문자·숫자 4~20자">'
      + '<label for="wa-pw">비밀번호</label><input id="wa-pw" name="password" type="password" autocomplete="' + (mode === 'up' ? 'new-password' : 'current-password') + '" placeholder="6자 이상">'
      + '<button type="submit" class="wa-go" id="wa-go">' + (mode === 'up' ? '계정 만들기' : '로그인') + '</button></form>'
      + '<div class="wa-msg" id="wa-msg" role="status"></div>';
  }
  box.addEventListener('click', function (e) {
    var m = e.target.closest('[data-wa-m]');
    if (m) { mode = m.getAttribute('data-wa-m'); paint(); return; }
    if (e.target.closest('#wa-out')) { A.logout(); mode = 'in'; refresh(); }
  });
  box.addEventListener('submit', function (e) {
    e.preventDefault();
    var id = doc.getElementById('wa-id').value, pw = doc.getElementById('wa-pw').value, go = doc.getElementById('wa-go'), msg = doc.getElementById('wa-msg');
    go.disabled = true; msg.className = 'wa-msg wa-ok'; msg.textContent = mode === 'up' ? '계정을 만드는 중…' : '로그인하는 중…';
    (mode === 'up' ? A.signUp(id, pw) : A.signIn(id, pw)).then(function () {
      try { localStorage.removeItem('rank-sent'); } catch (x) {}
      refresh();
      try { if (window.__navShow) window.__navShow('home'); } catch (x) {}
      try { if (window.__rankPush) window.__rankPush(); } catch (x) {}
    }).catch(function (err) {
      go.disabled = false; msg.className = 'wa-msg'; msg.textContent = A.say(err);
    });
  });
  if (ha) ha.addEventListener('click', function () { var i = doc.getElementById('wa-id'); if (i) i.focus(); });
  paint();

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
