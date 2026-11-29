# 아이폰 웹앱

study.html이 main에 올라가면 Actions(`pages.yml`)가 이 폴더로 웹앱을 만들어 GitHub Pages에 올려요.
주소: https://swrde.github.io/hanguksa/

- 아이폰: Safari로 주소 열기 → 공유 버튼 → '홈 화면에 추가'
- 로그인·랭킹은 안드로이드 앱과 같은 Firebase(같은 아이디, 같은 랭킹)
- 공개 사이트라서 한국사 빈칸표(교과서 연표)와 EBS 지문은 뺐어요. 잠금화면은 안드로이드에만 있어요.
- 처음 한 번: 저장소 Settings → Pages → Source를 'GitHub Actions'로

직접 만들기: `python3 web/build_web.py study.html _site/index.html --web --keep-loaders`
테스트: `python3 web/test_web.py _site` (sw.js, manifest, icons도 _site에 복사한 뒤)
