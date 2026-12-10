# 아이폰 웹앱 화면 테스트 (가짜 Firebase로 로그인·랭킹 확인). 쓰는 법: python3 web/test_web.py <만든 웹앱 폴더>
import json, sys, threading, http.server, functools, re
from playwright.sync_api import sync_playwright
SITE = sys.argv[1]
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8765), functools.partial(http.server.SimpleHTTPRequestHandler, directory=SITE))
threading.Thread(target=srv.serve_forever, daemon=True).start()
users = {'jsfriend@id.example.com': ('secret12', 'UIDJS')}
ranks = {'UIDA': {'n': '철수', 's': 42.5, 'd': {'ks': 50, 'sa': 40, 'en': 37}, 't': 1}}
puts = []
notices = {'n1': {'t': '공지 탭이 생겼어요', 'b': '여기서 소식을 봐요', 'at': 5}}; nputs = []
# 기기끼리 맞추는 기록 users/{uid} (안드로이드 앱이 먼저 올려 둔 기록)
import time
def adoc(w): return {'v': 1, 'doc': json.dumps({'w': {k: {'v': v, 't': 100} for k, v in w.items()}, 'p': {'rmode': {'v': 'x', 'y': 's', 't': 5}}}), 'at': 1, 'dev': 'SM-S918N'}
udb = {}; utag = {'n': 0}; uputs = []; force412 = {'n': 0}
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
        mn = re.search(r'/notices(?:/([^.]+))?\.json', u)
        if mn:   # 공지: 누구나 읽기, 쓰기는 로그인(진짜 서버는 관리자만)
            if req.method == 'GET': return send(200, notices)
            if 'auth=IT' not in u: return send(401, {'error': 'Permission denied'})
            if req.method == 'DELETE': notices.pop(mn.group(1), None); nputs.append(('del', mn.group(1))); return send(200, None)
            v = json.loads(req.post_data); notices[mn.group(1)] = v; nputs.append((mn.group(1), v)); return send(200, v)
        if 'auth=IT' not in u: return send(401, {'error': 'Permission denied'})
        mu = re.search(r'/users/([^.]+)\.json', u)
        if mu:
            uid = mu.group(1); h = dict(H); h['ETag'] = 'E%d' % utag['n']; h['Access-Control-Expose-Headers'] = 'ETag'
            if req.method == 'GET': return route.fulfill(status=200, headers=h, body=json.dumps(udb.get(uid)))
            im = req.headers.get('if-match')
            if force412['n'] or (im and im != 'E%d' % utag['n']):
                force412['n'] = max(0, force412['n'] - 1); utag['n'] += 1
                return route.fulfill(status=412, headers=H, body='{"error":"etag"}')
            udb[uid] = json.loads(req.post_data); utag['n'] += 1; uputs.append(uid)
            return send(200, udb[uid])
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
        udb.clear(); udb['UIDJS'] = adoc({'and-only': '"폰에서 푼 것"', 'mix': '{"q1":1}'})
        pg.evaluate("localStorage.setItem('web-pre', '\"web\"'); localStorage.setItem('mix', '{\"q2\":1}')")
        # 틀린 비밀번호
        pg.fill('#wa-id', 'JSfriend'); pg.fill('#wa-pw', 'wrong99'); pg.click('#wa-go'); pg.wait_for_timeout(400)
        ok('맞지 않아요' in pg.inner_text('#wa-msg'), '틀린 비밀번호 안내')
        pg.fill('#wa-pw', 'secret12'); pg.click('#wa-go'); pg.wait_for_timeout(2500)
        ok(pg.is_hidden('#wa-gate') and pg.is_visible('#home'), '로그인하면 로그인 화면이 사라지고 홈')
        ok(pg.is_visible('#nick-gate'), '닉네임이 없으면 닉네임 창')
        pg.fill('#ng-in', '서진'); pg.click('#ng-go'); pg.wait_for_timeout(600)
        ok(pg.is_hidden('#nick-gate'), '닉네임 정하면 창 닫힘')
        # 기록 맞추기: 안드로이드 기록이 들어오고, 이 기기 기록도 계정에 올라감
        ls = lambda k: pg.evaluate("localStorage.getItem(%s)" % json.dumps(k))
        ok(ls('and-only') == '"폰에서 푼 것"' and json.loads(ls('mix'))['q1'] == 1 and json.loads(ls('mix'))['q2'] == 1, '안드로이드 기록이 웹앱에 들어옴 (객체는 안쪽끼리 합침) %s' % ls('mix'))
        ok(ls('web-pre') == '"web"' and ls('__web-acct') is not None, '웹앱에 있던 기록은 그대로')
        d = json.loads(udb['UIDJS']['doc'])
        ok('web-pre' in d['w'] and 'and-only' in d['w'] and 'rmode' in d['p'] and 'app-theme' not in d['w'] and not any(k.startswith('__') for k in d['w']), '합친 기록을 계정에 올림 (잠금화면 설정은 그대로, 기기마다 값은 안 올림)')
        ok(json.loads(d['w']['mix']['v']) == {'q1': 1, 'q2': 1}, '계정 기록도 합쳐짐')
        # 안드로이드에서 또 풂 → 웹앱으로 돌아오면 받아 옴
        d['w']['and-only'] = {'v': '"또 풂"', 't': int(time.time() * 1000)}; udb['UIDJS']['doc'] = json.dumps(d); utag['n'] += 1
        n0 = len(uputs)
        pg.evaluate("localStorage.setItem('web-new', '\"새것\"')")
        force412['n'] = 1
        pg.evaluate("window.__webSync.now()"); pg.wait_for_timeout(2500)
        ok(ls('and-only') == '"또 풂"', '다른 기기에서 바뀐 기록을 받아 옴 (화면 다시 열기)')
        d = json.loads(udb['UIDJS']['doc'])
        ok(d['w'].get('web-new', {}).get('v') == '"새것"' and len(uputs) > n0, '이 기기에서 새로 푼 것도 올림 (그사이 다른 기기가 올렸으면 다시 해서)')
        pg.evaluate("localStorage.removeItem('web-pre')"); pg.evaluate("window.__webSync.now()"); pg.wait_for_timeout(1200)
        d = json.loads(udb['UIDJS']['doc'])
        ok(d['w']['web-pre']['v'] is None, '지운 기록은 지워짐 표시로 올림')
        pg.click('#bnav [data-nav=acct]'); pg.wait_for_timeout(300)
        ok('동기화했어요' in pg.inner_text('#wa-sync'), '계정 화면에 맞춘 때 (%s)' % pg.inner_text('#wa-sync'))
        if dev: pg.screenshot(path='/tmp/claude-0/w/t/sync_acct.png')
        ok(('jsfriend' in pg.inner_text('#wa-box h3') and '로그인했어요' in pg.inner_text('#wa-box')), '로그인됨 (안드로이드와 같은 아이디)')
        ok(pg.inner_text('#ha-t') == 'jsfriend', '계정 줄에 아이디')
        ok(any(u == 'UIDJS' for u, v in puts), '로그인하면 내 점수 올림 %s' % puts[-1:])
        pg.fill('#rk-name', '서진'); pg.click('#rk-save'); pg.wait_for_timeout(500)
        ok(puts and puts[-1][1]['n'] == '서진' and set(puts[-1][1]) >= {'n', 's', 'd', 't'}, '랭킹 이름 저장 → {n,s,d,t}로 올림')
        pg.click('#bnav [data-nav=rank]'); pg.wait_for_timeout(600)
        t = pg.inner_text('#rk-box')
        ok('철수' in t and '서진' in t, '랭킹에 안드로이드 친구와 나 함께')
        # 공지: 읽기, 관리자면 쓰기
        pg.evaluate("localStorage.setItem('__hq-on', '0')")   # 가짜 서버는 qstat도 읽혀서 관리자로 보여요
        pg.click('#bnav [data-nav=notice]'); pg.wait_for_timeout(600)
        ok('공지 탭이 생겼어요' in pg.inner_text('#nt-box') and pg.is_hidden('#nt-form'), '공지 탭에 공지 보임 (친구는 쓰기 칸 없음)')
        pg.evaluate("localStorage.setItem('__hq-on', '1')"); pg.click('#bnav [data-nav=home]'); pg.click('#bnav [data-nav=notice]'); pg.wait_for_timeout(400)
        pg.fill('#nt-t', '웹에서 쓴 공지'); pg.click('#nt-go'); pg.wait_for_timeout(1000)
        ok(nputs and nputs[-1][1]['t'] == '웹에서 쓴 공지' and '웹에서 쓴 공지' in pg.inner_text('#nt-box'), '관리자는 웹앱에서도 공지 쓰기 %s' % nputs[-1:])
        pg.evaluate("localStorage.setItem('__hq-on', '0')")
        # 다시 열어도 로그인 유지
        pg.reload(); pg.wait_for_timeout(1500)
        pg.click('#bnav [data-nav=acct]'); pg.wait_for_timeout(300)
        ok(pg.is_hidden('#wa-gate') and '로그인했어요' in pg.inner_text('#wa-box'), '다시 열어도 로그인 유지 (로그인 화면 안 뜸)')
        # 비밀번호 변경
        pg.click('#wa-pw-open'); pg.wait_for_timeout(200)
        ok(pg.is_visible('#wa-cur') and pg.is_visible('#wa-new2'), '비밀번호 변경 칸 열림')
        pg.fill('#wa-cur', 'secret12'); pg.fill('#wa-new', 'newpw99'); pg.fill('#wa-new2', 'newpw98'); pg.click('#wa-pgo'); pg.wait_for_timeout(200)
        ok('서로 달라요' in pg.inner_text('#wa-pmsg'), '새 비밀번호 두 칸이 다르면 안내')
        pg.fill('#wa-cur', 'wrong00'); pg.fill('#wa-new2', 'newpw99'); pg.click('#wa-pgo'); pg.wait_for_timeout(500)
        ok('현재 비밀번호가 맞지 않아요' in pg.inner_text('#wa-pmsg') and users['jsfriend@id.example.com'][0] == 'secret12', '지금 비밀번호가 틀리면 안 바뀜')
        if dev: pg.screenshot(path='/tmp/claude-0/w/t/pw_form.png')
        pg.fill('#wa-cur', 'secret12'); pg.click('#wa-pgo'); pg.wait_for_timeout(800)
        ok(users['jsfriend@id.example.com'][0] == 'newpw99' and '바꿨어요' in pg.inner_text('#wa-box'), '비밀번호 바뀜')
        ok(pg.evaluate("JSON.parse(localStorage.getItem('__web-acct')).rt") == 'RT9' and '로그인했어요' in pg.inner_text('#wa-box'), '새 열쇠로 로그인 유지')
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
            ok(('newkid1' in pg.inner_text('#wa-box h3') and '로그인했어요' in pg.inner_text('#wa-box')), '새 계정 만들기')
            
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
            ok(('서진 박' in pg.inner_text('#wa-box h3') and '구글 계정으로 로그인했어요' in pg.inner_text('#wa-box')) and pg.inner_text('#ha-t') == '서진 박', '구글 이름으로 보임')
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
