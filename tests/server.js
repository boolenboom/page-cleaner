// 測試頁伺服器：只提供 tests/pages 的檔案與 node_modules 裡的 React，不連外部網路。
// 用法：node tests/server.js [port]（預設 4173）；Playwright 會自動啟動。
//
// 路徑對應：
//   /                 測試頁索引
//   /t1-news.html …   tests/pages/ 下的檔案
//   /news/、/news/*   T7 新聞頁（tests/pages/t7/news.html）
//   /about            T7 關於頁（tests/pages/t7/about.html）
//   /vendor/*.js      React 18 UMD（T6 使用）
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, 'pages');
const NM = path.join(__dirname, '..', 'node_modules');
const PORT = Number(process.argv[2] || process.env.PORT || 4173);

const VENDOR = {
  'react.production.min.js': path.join(NM, 'react', 'umd', 'react.production.min.js'),
  'react-dom.production.min.js': path.join(NM, 'react-dom', 'umd', 'react-dom.production.min.js'),
};

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };

function resolve(pathname) {
  if (pathname === '/news' || pathname.startsWith('/news/')) return path.join(ROOT, 't7', 'news.html');
  if (pathname === '/about') return path.join(ROOT, 't7', 'about.html');
  if (pathname.startsWith('/vendor/')) return VENDOR[pathname.slice('/vendor/'.length)] || null;
  const file = path.normalize(path.join(ROOT, pathname));
  if (!file.startsWith(ROOT)) return null; // 不允許跳出 pages 資料夾
  return file;
}

function index() {
  const files = fs.readdirSync(ROOT).filter((f) => f.endsWith('.html'));
  const links = [...files, 'news/', 'about'].map((f) => `<li><a href="/${f}">${f}</a></li>`).join('');
  return `<!doctype html><meta charset="utf-8"><title>測試頁</title><h1>頁面整理工具測試頁</h1><ul>${links}</ul>`;
}

const server = http.createServer((req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  if (pathname === '/') {
    res.writeHead(200, { 'Content-Type': TYPES['.html'] });
    return res.end(index());
  }
  const file = resolve(decodeURIComponent(pathname));
  if (!file || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('找不到：' + pathname);
  }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(file).pipe(res);
});

server.listen(PORT, '127.0.0.1', () => console.log(`測試頁：http://localhost:${PORT}/`));
