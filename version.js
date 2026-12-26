// 버전과 "처음에 저장해 둘 파일" 목록 — 화면(index/app)과 서비스 워커(sw.js)가 같이 읽는다.
// 화면 파일을 고쳤으면 WW_CACHE 숫자를 하나 올린다 → 설치된 웹앱이 새 파일을 다시 받아 둔다.
self.WW_VERSION = '2.7';
self.WW_CACHE = 'woodwave-v13';
// 인터넷에 올려 둔 https 주소 — 아이폰·아이패드는 여기로 한 번 열어 '홈 화면에 추가' 하면 이후 인터넷 없이 쓴다
self.WW_SITE_URL = 'https://luminue188-dotcom.github.io/woodwave/';
self.WW_ART_CACHE = 'woodwave-art'; // 앨범 그림은 버전이 올라가도 다시 받지 않는다
self.WW_SHELL = [
  './',
  'index.html',
  'app.html',
  'version.js',
  'ww.css',
  'ww.js',
  'qr.js',
  'data.js',
  'art.js',
  'images.js',
  'manifest.webmanifest',
  'icon-192.svg',
  'icon-512.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
  'img/prize-tablet.svg',
  'img/prize-headset.svg',
  'img/prize-coffee.svg',
  'img/prize-burger.svg',
  'img/prize-gift.svg',
];
