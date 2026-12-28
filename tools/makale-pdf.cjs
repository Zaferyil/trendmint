// Makale biçiminde A4 PDF yapar (SeZaLab raporları).
// Kullanım: node makale-pdf.cjs makale.json cikti.pdf [logo.png]
// makale.json: { baslik, altbaslik?, tarih, yazar, altbilgi?, giris,
//   bolumler: [{ baslik, paragraflar: [metin], tablo?: { basliklar: [], satirlar: [[]] }, kutu?: { baslik, metin } }],
//   kaynaklar?: [{ title, url }] }
// Düz metin yaz; kaynağa [1] diye değin. "kutu" kopyalanacak metin içindir, satır sonlarını korur.
const fs = require('fs'), { chromium } = require('playwright');
const [, , girdi, cikti, logo] = process.argv;
const dur = m => { console.error(m); process.exit(1); };
if (!girdi || !cikti) dur('Kullanım: node makale-pdf.cjs makale.json cikti.pdf [logo.png]');
const r = JSON.parse(fs.readFileSync(girdi, 'utf8'));
for (const a of ['baslik', 'tarih', 'yazar', 'giris']) if (!r[a]) dur(`Eksik alan: ${a}`);
if (!r.bolumler?.length) dur('Eksik alan: bolumler');
const k = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const L = r.kaynaklar || [];
for (const [, n] of JSON.stringify([r.giris, r.bolumler.map(b => b.paragraflar)]).matchAll(/\[(\d+)\]/g)) if (!L[n - 1]) dur(`Kaynak ${n} listede yok`);
const p = t => `<p>${k(t).replace(/\[(\d+)\]/g, '<sup>$1</sup>')}</p>`;
const link = u => /^https?:\/\//.test(u || '') ? `<br><a href="${k(u)}">${k(u)}</a>` : '';
const tablo = t => t ? `<table><thead><tr>${t.basliklar.map(x => `<th>${k(x)}</th>`).join('')}</tr></thead><tbody>${t.satirlar.map(s => `<tr>${s.map(x => `<td>${k(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '';
const marka = logo && fs.existsSync(logo) ? `<img src="data:image/png;base64,${fs.readFileSync(logo).toString('base64')}" alt="SeZa Group">` : '<b>SeZa Group</b>';
const html = `<!DOCTYPE html><html lang="tr"><meta charset="utf-8"><title>${k(r.baslik)}</title><style>
@page{size:A4;margin:20mm 24mm 22mm}*{box-sizing:border-box}
body{margin:0;font:11pt/1.6 Georgia,"Liberation Serif",serif;color:#1c2733}
header{border-bottom:1.5pt solid #ae8b4c;padding-bottom:4mm;color:#0d2033;font-size:14pt}header img{height:14mm;display:block}
h1{font-size:24pt;line-height:1.2;color:#0d2033;margin:9mm 0 2mm}.alt{font-size:13pt;color:#55606c;margin:0 0 3mm}.yz{font-size:10pt;color:#55606c;margin:0 0 7mm}
.giris p{font-size:12.5pt;color:#0d2033}p{margin:0 0 3.5mm;orphans:3;widows:3}h2{font-size:15pt;color:#0d2033;margin:7mm 0 2.5mm;break-after:avoid}
sup{color:#8a6a2c;font-size:7.5pt;line-height:0;margin-left:1pt}table{width:100%;border-collapse:collapse;margin:3mm 0 5mm;font-size:9.5pt;line-height:1.4}
th{text-align:left;color:#0d2033;border-bottom:1pt solid #ae8b4c;padding:1.5mm 2mm}td{vertical-align:top;border-bottom:.5pt solid #d5dae0;padding:1.8mm 2mm;overflow-wrap:anywhere}tr{break-inside:avoid}
.kutu{background:#f7f1e4;padding:4mm 5mm;margin:3mm 0 4mm;font-size:10pt;white-space:pre-line;overflow-wrap:anywhere;break-inside:avoid}.kutu b{display:block}
ol{padding-left:6mm;font-size:9pt}li{margin-bottom:1.5mm;overflow-wrap:anywhere}a{color:#1f4f82}.im{margin-top:8mm;font-size:9pt;color:#55606c}
</style><header>${marka}</header><h1>${k(r.baslik)}</h1>${r.altbaslik ? `<p class="alt">${k(r.altbaslik)}</p>` : ''}<p class="yz">${k(r.yazar)}, ${k(r.tarih)}</p>
<div class="giris">${p(r.giris)}</div>
${r.bolumler.map(b => `<h2>${k(b.baslik)}</h2>${(b.paragraflar || []).map(p).join('')}${tablo(b.tablo)}${b.kutu ? `<div class="kutu"><b>${k(b.kutu.baslik)}</b>${k(b.kutu.metin)}</div>` : ''}`).join('')}
${L.length ? `<h2>Kaynaklar</h2><ol>${L.map(x => `<li>${k(x.title)}${link(x.url)}</li>`).join('')}</ol>` : ''}
<p class="im">Bu yazı yapay zekâ ile hazırlandı. Karar vermeden önce kaynağı kontrol et.</p></html>`;
(async () => {
  const b = await chromium.launch(), s = await b.newPage();
  await s.setContent(html);
  await s.pdf({ path: cikti, preferCSSPageSize: true, printBackground: true, displayHeaderFooter: true, headerTemplate: '<span></span>', footerTemplate: `<div style="width:100%;font:8pt Arial;color:#55606c;padding:0 24mm;display:flex;justify-content:space-between"><span>${k(r.altbilgi || 'SeZa Group, SeZaLab')}</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>` });
  await b.close(); console.log('Hazır:', cikti);
})();
