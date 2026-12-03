# -*- coding: utf-8 -*-
"""study.html -> 링크 공유용(아티팩트) 또는 아이폰 웹앱(GitHub Pages) 한 파일.
--web: 아이폰 웹앱판. 랭킹·계정을 안드로이드 앱과 같은 Firebase에 바로 붙이고(web/shim.js, web/acct.js), 홈 화면 추가용 표시를 넣는다.
빼는 것: 교과서 그림 탭(한국사 교과서 빈칸, 통사 교과서), 통사 기출 원문, EBS 지문, 아래 메뉴(랭킹·계정).
--keep-timeline 이 없으면 한국사 빈칸표(교과서 연표)와 연표 암기 퀴즈도 뺀다.
사용: python3 share_build.py study.html 출력.html [--keep-timeline]"""
import re, sys

src, out = sys.argv[1], sys.argv[2]
KEEP_TL = '--keep-timeline' in sys.argv
KEEP_EBS = '--keep-ebs' in sys.argv
KEEP_LD = '--keep-loaders' in sys.argv  # 교과서·기출 원문 탭을 남긴다(그림은 없고, 파일을 골라 불러오는 화면만)
ACCT = '--claude-account' in sys.argv  # 랭킹·계정을 claude.ai 저장소로 (claude_shim.js, claude_acct.js가 이 파일 옆에 있어야 함)
WEB = '--web' in sys.argv  # 아이폰 웹앱판 (shim.js, acct.js가 이 파일 옆에)
import os
HERE = os.path.dirname(os.path.abspath(__file__))
s = open(src, encoding='utf-8').read()
log = []

def sub1(pat, rep, t, what, flags=re.S, count=1):
    t2, n = re.subn(pat, rep, t, count=count, flags=flags)
    if n == 0:
        raise SystemExit('못 찾음: ' + what)
    log.append(what)
    return t2

def empty_section(t, sid, what):
    # <section id="sid" ...> ... 다음 같은 단계 </section> 까지 안을 비운다 (안쪽 section 포함)
    i = t.find('<section id="%s"' % sid)
    if i < 0:
        i = t.find('id="%s"' % sid); i = t.rfind('<section', 0, i)
    if i < 0: raise SystemExit('못 찾음: ' + what)
    j = t.find('>', i) + 1
    depth, k = 1, j
    while depth:
        a = t.find('<section', k); b = t.find('</section>', k)
        if a != -1 and a < b: depth += 1; k = a + 8
        else: depth -= 1; k = b + 10
    log.append(what)
    return t[:j] + t[k - 10:]

def hide_tab(t, tid, what):
    return sub1(r'(<button type="button" role="tab" id="%s")' % tid, r'\1 hidden', t, what)

def json_block(t, bid, val, what):
    return sub1(r'(<script type="application/json" id="%s">).*?(</(?:sa-|en-)?script>)' % bid, lambda m: m.group(1) + val + m.group(2), t, what)

# ---- 바깥(홈+한국사)과 안쪽 두 과목 나누기
m_sa = re.search(r'(<script type="text/plain" id="sa-src">)(.*?)(</script>)', s, re.S)
m_en = re.search(r'(<script type="text/plain" id="en-src">)(.*?)(</script>)', s, re.S)
sa, en = m_sa.group(2), m_en.group(2)

# ---- 한국사
ks = s[:m_sa.start()]
if not KEEP_LD:
    ks = hide_tab(ks, 'tab-tb', '한국사 교과서 빈칸 탭')
    ks = empty_section(ks, 'p-tb', '한국사 교과서 빈칸 자리')
tabs = ([] if KEEP_LD else ['tb']) + ([] if KEEP_TL else ['blanks'])
if not KEEP_TL:
    ks = hide_tab(ks, 'tab-blanks', '한국사 빈칸표 탭')
    ks = ks.replace('aria-controls="p-blanks" aria-selected="true"', 'aria-controls="p-blanks" aria-selected="false"')
    ks = empty_section(ks, 'p-blanks', '한국사 빈칸표(교과서 연표)')
    ks = sub1(r'(<section class="panel" id="p-blanks"[^>]*)>', r'\1 hidden>', ks, '빈칸표 칸 숨김')
    ks = sub1(r'<div class="tools" data-for="blanks">', '<div class="tools" data-for="blanks" hidden>', ks, '빈칸표 도구 숨김')
    ks = json_block(ks, 'drill-data', '{"rows":[],"names":[]}', '연표 암기 퀴즈 자료')
    ks = sub1(r'(<button type="button" role="radio" data-qsw="drill")', r'\1 hidden', ks, '연표 암기 퀴즈 단추')
    ks = sub1(r"sw\(w === 'drill' \? 'drill' : 'oq'\);", "sw('oq');", ks, '암기 퀴즈는 교과서 퀴즈로')
    ks = sub1(r"if \(TABS.indexOf\(name\) < 0\) name = 'blanks';", "if (TABS.indexOf(name) < 0) name = 'uq';", ks, '기본 탭 단원 문제')
    ks = sub1(r"\(saved \|\| 'blanks'\)", "(TABS.indexOf(saved) >= 0 ? saved : 'uq')", ks, '저장 탭 확인')
ks = sub1(r"var TABS = \['blanks', 'tb', 'uq', 'drill', 'mock'\]",
          "var TABS = [%s]" % ', '.join("'%s'" % x for x in ['blanks', 'tb', 'uq', 'drill', 'mock'] if x not in tabs), ks, '한국사 탭 목록')
ks = ks.replace('<p class="run">보인고 ', '<p class="run">')
# 아래 메뉴(홈·랭킹·계정)는 앱에서만
if WEB:
    shim = open(os.path.join(HERE, 'shim.js'), encoding='utf-8').read()
    shim += '\n' + open(os.path.join(HERE, 'sync.js'), encoding='utf-8').read()   # 안드로이드 앱과 공부 기록 맞추기
    head = ('\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">'
            '\n<meta name="apple-mobile-web-app-status-bar-style" content="default">\n<meta name="apple-mobile-web-app-title" content="공부노트">'
            '\n<meta name="theme-color" content="#FFD54A">\n<link rel="manifest" href="manifest.webmanifest">'
            '\n<link rel="apple-touch-icon" href="icons/icon-180.png">\n<link rel="icon" href="icons/icon-192.png">'
            '\n<style>.bnav{bottom:calc(8px + env(safe-area-inset-bottom))}</style>'
            '\n<script>' + shim + '</script>')
    ks = sub1(r'(<meta charset="utf-8">)', lambda m: m.group(1) + head, ks, '아이폰 웹앱: 랭킹·계정(Firebase), 홈 화면 표시')
    ks = sub1(r'<meta name="viewport" content="width=device-width, initial-scale=1">', '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">', ks, '화면 끝까지')
elif ACCT:
    shim = open(os.path.join(HERE, 'claude_shim.js'), encoding='utf-8').read()
    ks = sub1(r'(<meta charset="utf-8">)', lambda m: m.group(1) + '\n<script>' + shim + '</script>', ks, '랭킹·백업 연결(claude.ai)')
else:
    ks = sub1(r'<nav class="bnav" id="bnav"', '<nav class="bnav" id="bnav" hidden style="display:none"', ks, '랭킹·계정 메뉴')

# ---- 통합사회
if not KEEP_LD:
  sa = hide_tab(sa, 'tab-tb', '통사 교과서 탭')
  sa = hide_tab(sa, 'tab-gc', '통사 기출 원문 탭')
  sa = empty_section(sa, 'p-tb', '통사 교과서 자리')
# p-gc는 빈 상자뿐이라 그대로 둔다(스크립트가 gcbox를 씀)
  sa = json_block(sa, 'sa-tb', '[]', '통사 교과서 빈칸 자리')
  sa = sub1(r"TABS = \['notes', 'tb', 'uq', 'ox', 'mock', 'gc'\];", "TABS = ['notes', 'uq', 'ox', 'mock'];", sa, '통사 탭 목록')

# ---- 영어
if not KEEP_EBS:
    en = sub1(r'\nconst PASSAGES = \{.*?\n\};', '\nconst PASSAGES = {};', en, 'EBS 지문 전문')
    en = sub1(r'\nconst PQ = \[.*?\n\];', '\nconst PQ = [];', en, 'EBS 지문 문제')
    en = sub1(r'\nconst NOTES = \{[^\n]*', '\nconst NOTES = {};', en, 'EBS 지문 정리')
    en = sub1(r", passage: '지문 문제', notes: '지문 정리' \};", ' };', en, '지문 문제 모드')
    en = sub1(r'<button type="button" data-mode="passage" class="exam">지문 문제</button>', '', en, '지문 문제 단추')
    en = sub1(r'<button type="button" data-mode="notes" class="exam">지문 정리</button>', '', en, '지문 정리 단추')

s = ks + m_sa.group(1) + sa + m_sa.group(3) + s[m_sa.end():m_en.start()] + m_en.group(1) + en + m_en.group(3) + s[m_en.end():]
if not KEEP_EBS:
    s = sub1(r'"en": "Day 46~60, 단어 450개와 EBS 지문 \d+개"', '"en": "Day 46~60, 단어 450개"', s, '홈 영어 범위 글')
    s = sub1(r"passage: '지문 문제', notes: '지문 정리' \}", '}', s, '홈 영어 모드 이름')
drop = ([] if KEEP_LD else [('ks', 'tb'), ('sa', 'tb'), ('sa', 'gc')]) + ([] if KEEP_EBS else [('en', 'passage'), ('en', 'notes')]) + ([] if KEEP_TL else [('ks', 'blanks')])
for k, tb in drop:
    s = sub1(r'(<button type="button" class="hchip" data-subj="%s" data-tab="%s")' % (k, tb), r'\1 hidden', s, '홈 바로가기 %s·%s' % (k, tb))
s = sub1(r'<title>[^<]*</title>', '<title>서진이의 공부노트</title>', s, '제목')
if ACCT or WEB:
    acct = open(os.path.join(HERE, 'acct.js' if WEB else 'claude_acct.js'), encoding='utf-8').read()
    i = s.rfind('</body>')
    s = s[:i] + '<script>' + acct + '</script>\n' + s[i:]
    log.append('계정 화면(웹앱)' if WEB else '계정 화면(claude.ai)')
if not KEEP_EBS and re.search(r"'\d+-\d+(?:~\d+)?': `", en): raise SystemExit('지문이 남았어요')
open(out, 'w', encoding='utf-8').write(s)
print('\n'.join(log)); print(len(s.encode()) // 1024, 'KB')
