/**
 * SVG tasarımı baskıya hazır, şeffaf zeminli PNG'ye çevirir ve tişört önizlemesi üretir.
 *   node tools/render-design.cjs tasarim.svg cikti-klasoru "#4a4a4c,#6d8299"
 * Baskı dosyası 4500x5400 px (300 DPI'da 15x18 inç). SVG viewBox'ı 0 0 900 1080 olmalı.
 * Google Fonts, SVG içindeki <!-- fonts: Graduate|Lobster --> satırından yüklenir.
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
  const [file, out, colors = '#4a4a4c,#f3ead7'] = process.argv.slice(2);
  if (!file || !out) throw new Error('Kullanım: render-design.cjs <svg> <klasör> [renkler]');
  const svg = fs.readFileSync(file, 'utf8');
  const name = path.basename(file, '.svg');
  const fonts = (svg.match(/<!--\s*fonts:\s*(.+?)\s*-->/)?.[1] || '').split('|').filter(Boolean);
  fs.mkdirSync(out, { recursive: true });

  const head = fonts.length
    ? `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${fonts.map((f) => 'family=' + f.replace(/ /g, '+')).join('&')}">`
    : '';
  const browser = await chromium.launch();
  const open = async (width, height, body) => {
    const page = await browser.newPage({ viewport: { width, height } });
    await page.setContent(`<!DOCTYPE html>${head}<style>body{margin:0}svg{display:block}</style>${body}`, { waitUntil: 'networkidle' });
    // Eksik font sessizce başka bir yazı tipine düşer ve baskıyı bozar.
    const missing = await page.evaluate(async (list) => {
      const bad = [];
      for (const f of list) if (!(await document.fonts.load(`40px "${f}"`)).length) bad.push(f);
      await document.fonts.ready;
      return bad;
    }, fonts);
    if (missing.length) throw new Error('Font yüklenemedi: ' + missing.join(', '));
    return page;
  };

  const print = await open(4500, 5400, `<div id="d" style="width:4500px;height:5400px">${svg}</div><style>#d svg{width:100%;height:100%}</style>`);
  await print.screenshot({ path: path.join(out, `${name}-baski.png`), omitBackground: true });

  const tee = (c) => `<div style="position:relative;width:800px;height:900px;background:#ece8e1">
    <svg viewBox="0 0 800 900" width="800" height="900"><path d="M285 70q115 70 230 0l95 38 150 190-105 85-60-62v520H205V321l-60 62L40 298l150-190z" fill="${c}"/><path d="M285 70q115 100 230 0l-14-6q-101 66-202 0z" fill="#000" opacity=".22"/><path d="M205 321q8 250 0 520h26q-8-300-26-520zM595 321q-8 250 0 520h-26q8-300 26-520z" fill="#000" opacity=".1"/></svg>
    <div class="art" style="position:absolute;left:235px;top:190px;width:330px;height:396px">${svg}</div></div>`;
  const list = colors.split(',');
  const preview = await open(800 * list.length, 900, `<style>.art svg{width:100%;height:100%}</style><div style="display:flex">${list.map(tee).join('')}</div>`);
  await preview.screenshot({ path: path.join(out, `${name}-onizleme.png`) });
  await browser.close();
  console.log(`${name}: baskı ve önizleme hazır`);
})().catch((e) => { console.error(e.message); process.exit(1); });
