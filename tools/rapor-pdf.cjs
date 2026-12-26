// Haftalık raporu A4 PDF yapar.
// Kullanım: node tools/rapor-pdf.cjs rapor.json cikti.pdf [logo.png]
// rapor.json: { baslik, tarih, hazirlayan, ornek?, onemli: {baslik, metin},
//   bolumler: [{ baslik, maddeler: [{ baslik, yer, tarih, metin, neden, kaynak }] }],
//   isteğe bağlı başlıklar: onemliEtiket, nedenEtiket, fikirEtiket, altbilgi
//   fikirler: [{ baslik, metin }], kaynaklar: [{ title, url }] }   kaynak: kaynaklar listesindeki sıra (1'den)
const fs = require('fs'), { chromium } = require('playwright');
const [, , girdi, cikti, logo] = process.argv;
if (!girdi || !cikti) { console.error('Kullanım: node tools/rapor-pdf.cjs rapor.json cikti.pdf [logo.png]'); process.exit(1); }
const r = JSON.parse(fs.readFileSync(girdi, 'utf8'));
const k = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const url = u => /^https?:\/\//.test(u || '') ? k(u) : '';
const L = r.kaynaklar || [];
for (const b of r.bolumler || []) for (const m of b.maddeler || []) if (m.kaynak && !L[m.kaynak - 1]) { console.error(`Kaynak ${m.kaynak} listede yok: ${m.baslik}`); process.exit(1); }
const marka = logo && fs.existsSync(logo) ? `<img src="data:image/png;base64,${fs.readFileSync(logo).toString('base64')}" alt="SeZa Group">` : '<div class="mk">SeZa <span>GROUP</span></div>';
const html = `<!DOCTYPE html><html lang="tr"><meta charset="utf-8"><title>${k(r.baslik)}</title><style>
@page{size:A4;margin:18mm 18mm 20mm}*{box-sizing:border-box}body{margin:0;font:10.5pt/1.5 "Helvetica Neue",Arial,"Liberation Sans",sans-serif;color:#1c2733}
header{display:flex;justify-content:space-between;align-items:center;border-bottom:2pt solid #ae8b4c;padding-bottom:5mm}header img{height:15mm}.mk{font-size:22pt;font-weight:700;color:#0d2033}.mk span{color:#ae8b4c;letter-spacing:3pt;font-size:13pt}
header p{margin:0;text-align:right;color:#55606c;font-size:9.5pt}h1{font-size:21pt;line-height:1.2;color:#0d2033;margin:8mm 0 5mm}
.on{background:#0d2033;color:#fff;padding:5mm 6mm;border-radius:2mm;break-inside:avoid}.on small{color:#e0c288;font-size:9.5pt}.on h2{margin:1mm 0 2mm;font-size:14pt;color:#fff}.on p{margin:0}
h2{font-size:14pt;color:#0d2033;margin:8mm 0 2mm;break-after:avoid}.m{break-inside:avoid;padding:3mm 0;border-top:.5pt solid #d5dae0}.m h3{margin:0;font-size:11.5pt}.m small{color:#55606c;font-size:9.5pt}.m p{margin:1mm 0 0}
.bos{color:#55606c}.f{break-inside:avoid;background:#f7f1e4;border-radius:2mm;padding:3mm 5mm;margin-top:2.5mm}.f b{display:block}ol{padding-left:6mm;font-size:9.5pt;margin:0}ol li{margin-bottom:1.5mm;overflow-wrap:anywhere}a{color:#1f4f82}.im{margin-top:8mm;color:#55606c;font-size:9.5pt;break-inside:avoid}
</style><header>${marka}<p>${k(r.tarih)}<br>${k(r.hazirlayan || 'Klinik-Analystin Defne')}</p></header>
<h1>${k(r.baslik)}</h1>${r.ornek ? '<p class="bos"><b>Örnek sayfa.</b> Bu dosyada gerçek haber yoktur, yalnızca görünümü gösterir.</p>' : ''}
<div class="on"><small>${k(r.onemliEtiket || 'Haftanın en önemli gelişmesi')}</small><h2>${k(r.onemli?.baslik)}</h2><p>${k(r.onemli?.metin)}</p></div>
${(r.bolumler || []).map(b => `<h2>${k(b.baslik)}</h2>${(b.maddeler || []).map(m => `<div class="m"><h3>${k(m.baslik)}</h3><small>${[m.yer, m.tarih, m.kaynak && `Kaynak ${m.kaynak}`].filter(Boolean).map(k).join(', ')}</small><p>${k(m.metin)}</p>${m.neden ? `<p><b>${k(r.nedenEtiket || 'Neden önemli')}:</b> ${k(m.neden)}</p>` : ''}</div>`).join('') || '<p class="bos">Bu hafta önemli bir yenilik bulunmadı.</p>'}`).join('')}
${r.fikirler?.length ? `<h2>${k(r.fikirEtiket || 'Ekibin için denenebilecek fikirler')}</h2>${r.fikirler.map(f => `<div class="f"><b>${k(f.baslik)}</b>${k(f.metin)}</div>`).join('')}` : ''}
${L.length ? `<h2>Kaynaklar</h2><ol>${L.map(x => `<li>${k(x.title)}<br>${url(x.url) ? `<a href="${url(x.url)}">${url(x.url)}</a>` : ''}</li>`).join('')}</ol>` : ''}
<p class="im">Bu rapor yapay zekâ ile hazırlandı. Karar vermeden önce kaynağı kontrol et.</p></html>`;
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); await p.setContent(html);
  await p.pdf({ path: cikti, preferCSSPageSize: true, printBackground: true, displayHeaderFooter: true, headerTemplate: '<span></span>', footerTemplate: '<div style="width:100%;font:8pt Arial;color:#55606c;padding:0 18mm;display:flex;justify-content:space-between"><span>' + k(r.altbilgi || 'SeZa Group, Portier Leitung') + '</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>' });
  await b.close(); console.log('Hazır:', cikti);
})();
