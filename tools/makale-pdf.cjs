// Makale biçiminde A4 PDF yapar (SeZaLab raporları): kapak, içindekiler, makale, kaynaklar.
// Kullanım: node makale-pdf.cjs makale.json cikti.pdf [logo.png]
// makale.json: { baslik, altbaslik?, tur, tarih, yazar, unvan, gorev, altbilgi?, giris,
//   tur: kapaktaki rapor türü ("Haftalık trend analizi"); yazar: "Cem"; unvan: "Trendanalyst"; gorev: tek cümle
//   bolumler: [{ baslik, paragraflar: [metin], tablo?: { basliklar: [], satirlar: [[]] }, kutu?: { baslik, metin } }],
//   kaynaklar?: [{ title, url }] }
// Düz metin yaz; kaynağa [1] diye değin, **kalın** kullanabilirsin. Kapak ve içindekiler kendiliğinden oluşur;
// Cem ve Ayşe için tur, unvan ve gorev verilmezse KISILER'den gelir.
// Sayfa numaraları için pdftotext gerekir; yoksa içindekiler numarasız çıkar. "kutu" kopyalanacak metin içindir, satır sonlarını korur.
const fs = require('fs'), { execFileSync } = require('child_process'), { chromium } = require('playwright');
const [, , girdi, cikti, logo] = process.argv;
const dur = m => { console.error(m); process.exit(1); };
if (!girdi || !cikti) dur('Kullanım: node makale-pdf.cjs makale.json cikti.pdf [logo.png]');
const r = JSON.parse(fs.readFileSync(girdi, 'utf8'));
// Bilinen yazarların kapak bilgileri; JSON'da verilen alan önceliklidir.
const KISILER = {
  Cem: { unvan: 'Trendanalyst', tur: 'Haftalık trend analizi', gorev: 'ABD pazarını izler, 2-3 ay sonra satacak temaları bulur ve haftanın ürün fikirlerini hazırlar.' },
  Ayşe: { unvan: 'Listing-Texterin', tur: 'Günün listing fikri', gorev: 'SeZaLab için her gün bir ürün fikri seçer, Etsy başlığını, etiketlerini ve açıklamasını yazar.' },
};
const kisi = Object.keys(KISILER).find(ad => String(r.yazar || '').split(/[\s,]+/).includes(ad));
if (kisi) { r.yazar = kisi; for (const [a, d] of Object.entries(KISILER[kisi])) r[a] ||= d; }
for (const a of ['baslik', 'tur', 'tarih', 'yazar', 'unvan', 'gorev', 'giris']) if (!r[a]) dur(`Eksik alan: ${a}`);
if (!r.bolumler?.length) dur('Eksik alan: bolumler');
const k = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const L = r.kaynaklar || [];
for (const [, n] of JSON.stringify([r.giris, r.bolumler.map(b => b.paragraflar)]).matchAll(/\[(\d+)\]/g)) if (!L[n - 1]) dur(`Kaynak ${n} listede yok`);
const m = t => k(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[(\d+)\]/g, '<sup>$1</sup>').replace(/\n/g, '<br>');
const p = t => `<p>${m(t)}</p>`;
const link = u => /^https?:\/\//.test(u || '') ? `<br><a href="${k(u)}">${k(u)}</a>` : '';
const tablo = t => t ? `<table><thead><tr>${t.basliklar.map(x => `<th>${k(x)}</th>`).join('')}</tr></thead><tbody>${t.satirlar.map(s => `<tr>${s.map(x => `<td>${m(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '';
const marka = logo && fs.existsSync(logo) ? `<img src="data:image/png;base64,${fs.readFileSync(logo).toString('base64')}" alt="SeZa Group">` : '<b>SeZa Group</b>';
const basliklar = ['Giriş', ...r.bolumler.map(b => b.baslik), ...(L.length ? ['Kaynaklar'] : [])];
// isaret: ilk geçişte başlıklara görünmez numara koyar, sayfaları bulmak için
const h2 = (i, isaret) => `<h2 id="b${i}">${isaret ? `<i class="is">QZ${i}ZQ</i>` : ''}${k(basliklar[i])}</h2>`;
const html = (sayfa, isaret) => `<!DOCTYPE html><html lang="tr"><meta charset="utf-8"><title>${k(r.baslik)}</title><style>
@page{size:A4;margin:20mm 24mm 22mm;@bottom-left{content:"${String(r.altbilgi || 'SeZa Group, SeZaLab').replace(/["\\<\n]/g, '')}";font:8pt Arial;color:#55606c}@bottom-right{content:counter(page) " / " counter(pages);font:8pt Arial;color:#55606c}}
@page :first{margin:0;@bottom-left{content:none}@bottom-right{content:none}}
.kapak{height:296mm;padding:30mm 24mm 26mm;display:flex;flex-direction:column;break-after:page}.kapak img{height:20mm;align-self:flex-start}.kapak .logo{font-size:20pt;color:#0d2033}
.kapak .tur{margin:62mm 0 0;font-size:13pt;color:#8a6a2c}.kapak h1{font-size:32pt;margin:3mm 0 5mm;text-wrap:balance}.kapak .alt{font-size:14pt}
.kim{margin-top:auto;border-top:1.5pt solid #ae8b4c;padding-top:6mm}.kim p{margin:0 0 1mm}.kim .ad{font-size:18pt;color:#0d2033}.kim .gv{margin:2mm 0 5mm;max-width:120mm;color:#55606c}
.ic{break-after:page}.ic h2{font-size:20pt;margin:0 0 7mm}.ic a{display:flex;align-items:baseline;color:#1c2733;text-decoration:none;padding:2mm 0}.ic a i{flex:1;border-bottom:.8pt dotted #a5adb6;margin:0 2.5mm}
.is{position:absolute;font-size:1pt;color:#fff}#b0{margin-top:0}*{box-sizing:border-box}
body{margin:0;font:11pt/1.6 Georgia,"Liberation Serif",serif;color:#1c2733}
h1{line-height:1.2;color:#0d2033}.alt{color:#55606c;margin:0}
.giris p{font-size:12.5pt;color:#0d2033}p{margin:0 0 3.5mm;orphans:3;widows:3}h2{font-size:15pt;color:#0d2033;margin:7mm 0 2.5mm;break-after:avoid}
sup{color:#8a6a2c;font-size:7.5pt;line-height:0;margin-left:1pt}table{width:100%;border-collapse:collapse;margin:3mm 0 5mm;font-size:9.5pt;line-height:1.4}
th{text-align:left;color:#0d2033;border-bottom:1pt solid #ae8b4c;padding:1.5mm 2mm}td{vertical-align:top;border-bottom:.5pt solid #d5dae0;padding:1.8mm 2mm;overflow-wrap:break-word}tr{break-inside:avoid}
.kutu{background:#f7f1e4;padding:4mm 5mm;margin:3mm 0 4mm;font-size:10pt;white-space:pre-line;overflow-wrap:anywhere;break-inside:avoid}.kutu b{display:block}
ol{padding-left:6mm;font-size:9pt}li{margin-bottom:1.5mm;overflow-wrap:anywhere}a{color:#1f4f82}.im{margin-top:8mm;font-size:9pt;color:#55606c}
</style>
<section class="kapak">${logo && fs.existsSync(logo) ? marka : `<div class="logo">${marka}</div>`}<p class="tur">${k(r.tur)}</p><h1>${k(r.baslik)}</h1>${r.altbaslik ? `<p class="alt">${k(r.altbaslik)}</p>` : ''}
<div class="kim"><p>Hazırlayan</p><p class="ad">${k(r.yazar)}, ${k(r.unvan)}</p><p class="gv">Görevi: ${k(r.gorev)}</p><p>${k(r.tarih)}</p></div></section>
<nav class="ic"><h2>İçindekiler</h2>${basliklar.map((b, i) => `<a href="#b${i}"><span>${k(b)}</span><i></i><span>${sayfa[i] || ''}</span></a>`).join('')}</nav>
${h2(0, isaret)}<div class="giris">${p(r.giris)}</div>
${r.bolumler.map((b, i) => `${h2(i + 1, isaret)}${(b.paragraflar || []).map(p).join('')}${tablo(b.tablo)}${b.kutu ? `<div class="kutu"><b>${k(b.kutu.baslik)}</b>${k(b.kutu.metin)}</div>` : ''}`).join('')}
${L.length ? `${h2(basliklar.length - 1, isaret)}<ol>${L.map(x => `<li>${k(x.title)}${link(x.url)}</li>`).join('')}</ol>` : ''}
<p class="im">Bu yazı yapay zekâ ile hazırlandı. Karar vermeden önce kaynağı kontrol et.</p></html>`;
(async () => {
  const b = await chromium.launch(), s = await b.newPage();
  const yaz = async (sayfa, isaret, path) => { await s.setContent(html(sayfa, isaret)); await s.pdf({ path, preferCSSPageSize: true, printBackground: true }); };
  const gecici = cikti + '.tmp', sayfa = [];
  await yaz([], true, gecici);
  try {
    execFileSync('pdftotext', [gecici, '-'], { stdio: ['ignore', 'pipe', 'ignore'] }).toString().split('\f').forEach((t, n) => { for (const [, i] of t.matchAll(/QZ(\d+)ZQ/g)) sayfa[i] = n + 1; });
  } catch { console.error('Uyarı: pdftotext yok, içindekiler sayfa numarasız.'); }
  fs.unlinkSync(gecici);
  await yaz(sayfa, false, cikti);
  await b.close(); console.log('Hazır:', cikti);
})();
