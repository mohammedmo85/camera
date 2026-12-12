const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');
const root = path.resolve(__dirname, '..');
const www = path.join(root, 'www');
const libs = path.join(www, 'libs');
fs.rmSync(www, { recursive: true, force: true });
fs.mkdirSync(libs, { recursive: true });
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const assets = [
  ['https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js', 'html2canvas.min.js'],
  ['https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js', 'jspdf.umd.min.js'],
  ['https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js', 'jszip.min.js']
];
function fetchTo(url, dest, redirects = 5) {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https:') ? https : http;
    client.get(url, res => {
      if ([301,302,303,307,308].includes(res.statusCode) && res.headers.location && redirects) {
        res.resume(); return resolve(fetchTo(new URL(res.headers.location, url).toString(), dest, redirects - 1));
      }
      if (res.statusCode !== 200) { res.resume(); return reject(new Error(`HTTP ${res.statusCode} for ${url}`)); }
      const out = fs.createWriteStream(dest);
      res.pipe(out); out.on('finish', () => out.close(resolve)); out.on('error', reject);
    }).on('error', reject);
  });
}
(async () => {
  for (const [url, name] of assets) {
    const local = `libs/${name}`;
    await fetchTo(url, path.join(libs, name));
    html = html.replace(url, local);
  }
  // Fonts are embedded in the original HTML where supplied; do not require Google Fonts at runtime.
  html = html.replace(/<link\b[^>]*fonts\.googleapis\.com[^>]*>/gi, '');
  html = html.replace(/<link\b[^>]*fonts\.gstatic\.com[^>]*>/gi, '');
  fs.writeFileSync(path.join(www, 'index.html'), html, 'utf8');
  fs.writeFileSync(path.join(www, 'offline.html'), '<!doctype html><html lang="ar"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>غير متصل</title><body dir="rtl"><h2>التطبيق يعمل محلياً دون إنترنت.</h2></body></html>');
  console.log('Offline web assets prepared.');
})().catch(err => { console.error(err); process.exit(1); });
