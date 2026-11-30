# 아이폰 웹앱 화면 테스트 (가짜 Firebase로 로그인·랭킹 확인). 쓰는 법: python3 web/test_web.py <만든 웹앱 폴더>
import json, sys, threading, http.server, functools, re
from playwright.sync_api import sync_playwright
SITE = sys.argv[1]
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8765), functools.partial(http.server.SimpleHTTPRequestHandler, directory=SITE))
threading.Thread(target=srv.serve_forever, daemon=True).start()
users = {'jsfriend@id.example.com': ('secret12', 'UIDJS')}
ranks = {'UIDA': {'n': '철수', 's': 42.5, 'd': {'ks': 50, 'sa': 40, 'en': 37}, 't': 1}}
puts = []
fails = []
def ok(c, m):
    print(('  ✓ ' if c else '  ✗ ') + m)
    if not c: fails.append(m)
def fb(route):
    req = route.request; u = req.url
    H = {'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json'}
    def send(code, obj): route.fulfill(status=code, headers=H, body=json.dumps(obj))
    if 'identitytoolkit' in u:
        b = json.loads(req.post_data or '{}'); e = b.get('email')
        if 'signInWithPassword' in u:
            if e in users and users[e][0] == b.get('password'):
                return send(200, {'localId': users[e][1], 'idToken': 'IT1', 'refreshToken': 'RT1', 'expiresIn': '3600'})
            return send(400, {'error': {'message': 'INVALID_LOGIN_CREDENTIALS'}})
        if 'signInWithIdp' in u:
            pb = b.get('postBody', '')
            if 'id_token=GOOD' in pb and 'providerId=google.com' in pb:
                return send(200, {'localId': 'UIDJS', 'idToken': 'IT3', 'refreshToken': 'RT3', 'expiresIn': '3600', 'displayName': '서진 박', 'email': 'sj@gmail.com', 'providerId': 'google.com'})
            return send(400, {'error': {'message': 'INVALID_IDP_RESPONSE'}})
        if 'accounts:update' in u:
            if b.get('idToken') != 'IT1': return send(400, {'error': {'message': 'CREDENTIAL_TOO_OLD_LOGIN_AGAIN'}})
            users['jsfriend@id.example.com'] = (b['password'], 'UIDJS')
            return send(200, {'localId': 'UIDJS', 'idToken': 'IT9', 'refreshToken': 'RT9', 'expiresIn': '3600'})
        if 'signUp' in u:
            if e in users: return send(400, {'error': {'message': 'EMAIL_EXISTS'}})
            users[e] = (b['password'], 'UIDNEW'); return send(200, {'localId': 'UIDNEW', 'idToken': 'IT2', 'refreshToken': 'RT2', 'expiresIn': '3600'})
    if 'firebasedatabase' in u:
        if 'auth=IT' not in u: return send(401, {'error': 'Permission denied'})
        if req.method == 'PUT':
            uid = re.search(r'/ranks/([^.]+)\.json', u).group(1); v = json.loads(req.post_data); ranks[uid] = v; puts.append((uid, v)); return send(200, v)
        return send(200, ranks)
    route.continue_()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/opt/pw-browsers/chromium')
    for dev in ['iPhone 13', None]:
        users['jsfriend@id.example.com'] = ('secret12', 'UIDJS')
        ctx = b.new_context(**(p.devices[dev] if dev else {'viewport': {'width': 390, 'height': 844}}))
        ctx.route(re.compile(r'https://(identitytoolkit|securetoken)\.googleapis\.com/.*|https://.*firebasedatabase\.app/.*'), fb)
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto('http://127.0.0.1:8765/', wait_until='load'); pg.wait_for_timeout(1500)
        print('■', dev or '보통 브라우저')
        ok(pg.locator('#home').count() == 1, '홈 화면 있음')
        ok(pg.evaluate("!!document.querySelector('link[rel=manifest]') && !!document.querySelector('link[rel=apple-touch-icon]')"), '홈 화면 추가 표시(manifest, 아이콘)')
        ok(pg.is_hidden('#home-set'), '잠금화면 설정 버튼 숨김')
        tip = pg.locator('.wa-ios').count()
        ok(tip == (1 if dev else 0), '아이폰이면 홈 화면 추가 안내 (%d)' % tip)
        if dev: pg.screenshot(path='/tmp/claude-0/w/t/gate.png')
        if tip: pg.click('.wa-ios button'); ok(pg.locator('.wa-ios').count() == 0, '안내 닫기')
        ok(pg.is_visible('#wa-gate') and pg.is_visible('#wa-gate #wa-id'), '로그인 전에는 로그인 화면이 앱을 덮음')
        ok(pg.evaluate("(function(){var e=document.elementFromPoint(innerWidth/2, innerHeight-30);return !!(e&&e.closest('#wa-gate'));})()"), '아래 메뉴를 누를 수 없음')
        # 틀린 비밀번호
        pg.fill('#wa-id', 'JSfriend'); pg.fill('#wa-pw', 'wrong99'); pg.click('#wa-go'); pg.wait_for_timeout(400)
        ok('맞지 않아요' in pg.inner_text('#wa-msg'), '틀린 비밀번호 안내')
        pg.fill('#wa-pw', 'secret12'); pg.click('#wa-go'); pg.wait_for_timeout(2500)
        ok(pg.is_hidden('#wa-gate') and pg.is_visible('#home'), '로그인하면 로그인 화면이 사라지고 홈')
        ok(pg.is_visible('#nick-gate'), '닉네임이 없으면 닉네임 창')
        pg.fill('#ng-in', '서진'); pg.click('#ng-go'); pg.wait_for_timeout(600)
        ok(pg.is_hidden('#nick-gate'), '닉네임 정하면 창 닫힘')
        pg.click('#bnav [data-nav=acct]'); pg.wait_for_timeout(300)
        ok('jsfriend(으)로 로그인됨' in pg.inner_text('#wa-box'), '로그인됨 (안드로이드와 같은 아이디)')
        ok(pg.inner_text('#ha-t') == 'jsfriend', '계정 줄에 아이디')
        ok(any(u == 'UIDJS' for u, v in puts), '로그인하면 내 점수 올림 %s' % puts[-1:])
        pg.fill('#rk-name', '서진'); pg.click('#rk-save'); pg.wait_for_timeout(500)
        ok(puts and puts[-1][1]['n'] == '서진' and set(puts[-1][1]) >= {'n', 's', 'd', 't'}, '랭킹 이름 저장 → {n,s,d,t}로 올림')
        pg.click('#bnav [data-nav=rank]'); pg.wait_for_timeout(600)
        t = pg.inner_text('#rk-box')
        ok('철수' in t and '서진' in t, '랭킹에 안드로이드 친구와 나 함께')
        # 다시 열어도 로그인 유지
        pg.reload(); pg.wait_for_timeout(1500)
        pg.click('#bnav [data-nav=acct]'); pg.wait_for_timeout(300)
        ok(pg.is_hidden('#wa-gate') and '로그인됨' in pg.inner_text('#wa-box'), '다시 열어도 로그인 유지 (로그인 화면 안 뜸)')
        # 비밀번호 변경
        pg.click('#wa-pw-open'); pg.wait_for_timeout(200)
        ok(pg.is_visible('#wa-cur') and pg.is_visible('#wa-new2'), '비밀번호 변경 칸 열림')
        pg.fill('#wa-cur', 'secret12'); pg.fill('#wa-new', 'newpw99'); pg.fill('#wa-new2', 'newpw98'); pg.click('#wa-pgo'); pg.wait_for_timeout(200)
        ok('서로 달라요' in pg.inner_text('#wa-pmsg'), '새 비밀번호 두 칸이 다르면 안내')
        pg.fill('#wa-cur', 'wrong00'); pg.fill('#wa-new2', 'newpw99'); pg.click('#wa-pgo'); pg.wait_for_timeout(500)
        ok('지금 비밀번호가 맞지 않아요' in pg.inner_text('#wa-pmsg') and users['jsfriend@id.example.com'][0] == 'secret12', '지금 비밀번호가 틀리면 안 바뀜')
        if dev: pg.screenshot(path='/tmp/claude-0/w/t/pw_form.png')
        pg.fill('#wa-cur', 'secret12'); pg.click('#wa-pgo'); pg.wait_for_timeout(800)
        ok(users['jsfriend@id.example.com'][0] == 'newpw99' and '바꿨어요' in pg.inner_text('#wa-box'), '비밀번호 바뀜')
        ok(pg.evaluate("JSON.parse(localStorage.getItem('__web-acct')).rt") == 'RT9' and '로그인됨' in pg.inner_text('#wa-box'), '새 열쇠로 로그인 유지')
        if dev: pg.screenshot(path='/tmp/claude-0/w/t/pw_done.png')
        pg.click('#wa-out'); pg.wait_for_timeout(200)
        ok(pg.is_visible('#wa-gate #wa-id'), '로그아웃하면 다시 로그인 화면')
        pg.fill('#wa-id', 'jsfriend'); pg.fill('#wa-pw', 'newpw99'); pg.click('#wa-go'); pg.wait_for_timeout(1500)
        ok(pg.is_hidden('#wa-gate'), '새 비밀번호로 로그인')
        pg.click('#bnav [data-nav=acct]'); pg.wait_for_timeout(300)
        pg.click('#wa-out'); pg.wait_for_timeout(200)
        # 새 계정
        if dev:
            pg.click('[data-wa-m=up]'); pg.fill('#wa-id', 'jsfriend'); pg.fill('#wa-pw', 'abcdef'); pg.click('#wa-go'); pg.wait_for_timeout(400)
            ok('이미 있는' in pg.inner_text('#wa-msg'), '있는 아이디 안내')
            pg.fill('#wa-id', 'ab'); pg.click('#wa-go'); pg.wait_for_timeout(200)
            ok('4~20자' in pg.inner_text('#wa-msg'), '짧은 아이디 안내')
            pg.fill('#wa-id', 'newkid1'); pg.click('#wa-go'); pg.wait_for_timeout(1500)
            ok(pg.is_hidden('#wa-gate'), '새 계정 만들면 바로 들어감')
            pg.click('#bnav [data-nav=acct]'); pg.wait_for_timeout(300)
            ok('newkid1(으)로 로그인됨' in pg.inner_text('#wa-box'), '새 계정 만들기')
            
            pg.screenshot(path='/tmp/claude-0/w/t/gate_after.png')
        # 과목 열기
        # 구글 로그인: 버튼 → 구글 주소로, 돌아오면 같은 uid로 로그인
        if pg.is_visible('#wa-gate #wa-gg'):
            gurl = []
            ctx.route(re.compile(r'https://accounts\.google\.com/.*'), lambda r: (gurl.append(r.request.url), r.fulfill(status=200, body='google')))
            pg.click('#wa-gg'); pg.wait_for_timeout(800)
            g = gurl[0] if gurl else ''
            ok('client_id=1024534783047-7itjugd63ibva7g6n530mfakgvm8540n' in g and 'response_type=id_token' in g and 'redirect_uri=http%3A%2F%2F127.0.0.1%3A8765%2F' in g, '구글 버튼 → 구글 로그인 주소')
            st = re.search(r'state=([^&]+)', g).group(1)
            pg.goto('http://127.0.0.1:8765/#state=%s&id_token=GOOD&authuser=0' % st); pg.wait_for_timeout(2000)
            ok(pg.is_hidden('#wa-gate') and pg.evaluate("location.hash") == '', '구글에서 돌아오면 로그인되고 주소 정리')
            pg.click('#bnav [data-nav=acct]'); pg.wait_for_timeout(300)
            ok('서진 박(으)로 로그인됨' in pg.inner_text('#wa-box') and pg.inner_text('#ha-t') == '서진 박', '구글 이름으로 보임')
            ok(pg.locator('#wa-pw-open').count() == 0 and '비밀번호가 없어요' in pg.inner_text('#wa-box'), '구글 전용 계정은 비밀번호 변경 대신 안내')
            pg.click('#wa-out'); pg.wait_for_timeout(200)
            pg.goto('about:blank'); pg.goto('http://127.0.0.1:8765/#state=WRONG&id_token=GOOD'); pg.wait_for_timeout(1500)
            ok(pg.is_visible('#wa-gate') and '다시 해' in pg.inner_text('#wa-msg'), '이상한 state는 거절')
            pg.goto('about:blank'); pg.goto('http://127.0.0.1:8765/#error=access_denied&state=x'); pg.wait_for_timeout(1500)
            ok('취소' in pg.inner_text('#wa-msg'), '구글 로그인 취소 안내')
        ok(not errs, '페이지 오류 없음 %s' % errs[:2])
        ctx.close()
    b.close()
print('실패', len(fails)); sys.exit(1 if fails else 0)
