// Ajan raporunu makale biçiminde A4 PDF yapar: kapak, içindekiler (sayfa numaralı), makale, kaynakça.
// Kullanım: node tools/makale-pdf.cjs makale.json cikti.pdf [logo.png]
// makale.json: { baslik, altbaslik?, tarih, yazar, bolum?, altbilgi?, ozet?, anahtar?: [], giris,
//   bolumler: [{ baslik, paragraflar?: [metin], tablo?: { basliklar: [], satirlar: [[]] }, kutu?: { baslik, metin }, cizim?: { svg, alt },
//     alt?: [{ baslik, paragraflar?, tablo?, kutu? }] }],
//   sonuc?, kaynaklar?: [{ title, url, yazar?, tarih?, erisim? }] }
// bolum: kapaktaki kat adı (ör. "Portier Leitung"). Düz metin yaz; kaynağa [1] diye değin.
// cizim.svg: kendi yazdığın <svg viewBox=...> metni; dışarıdan alınan SVG koyma.
// Bölümleri numaralama, betik numaralar. "kutu" kopyalanacak metindir, satır sonlarını korur.
const fs = require('fs'), { execFileSync } = require('child_process'), { chromium } = require('playwright');
const [, , girdi, cikti, logo] = process.argv;
const dur = m => { console.error(m); process.exit(1); };
if (!girdi || !cikti) dur('Kullanım: node tools/makale-pdf.cjs makale.json cikti.pdf [logo.png]');
const r = JSON.parse(fs.readFileSync(girdi, 'utf8'));
for (const a of ['baslik', 'tarih', 'yazar', 'giris']) if (!r[a]) dur(`Eksik alan: ${a}`);
if (!r.bolumler?.length) dur('Eksik alan: bolumler');
const k = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const css = s => `"${String(s).replace(/["\\\n<]/g, ' ')}"`;
const L = r.kaynaklar || [], dizi = x => Array.isArray(x) ? x : x ? [x] : [];
const p = t => `<p>${k(t).replace(/\[(\d+)\]/g, (_, n) => L[n - 1] ? `<a class="at" href="#k${n}">[${n}]</a>` : dur(`Kaynak ${n} listede yok`))}</p>`;
const tablo = t => t ? `<table${t.satirlar.length > 12 ? '' : ' class="k"'}><thead><tr>${t.basliklar.map(x => `<th>${k(x)}</th>`).join('')}</tr></thead><tbody>${t.satirlar.map(s => `<tr>${s.map(x => `<td>${k(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '';
const govde = b => dizi(b.paragraflar).map(p).join('') + (b.cizim ? `<figure role="img" aria-label="${k(b.cizim.alt)}">${b.cizim.svg}</figure>` : '') + tablo(b.tablo) + (b.kutu ? `<div class="kutu"><b>${k(b.kutu.baslik)}</b>${k(b.kutu.metin)}</div>` : '');
// Başlıklar: giriş ilk, sonuç son numaradır; özet ve kaynakça numarasızdır.
const B = [];
const h = (ad, no, alt) => { const id = `b${B.length}`; B.push({ id, ad: no ? `${no} ${ad}` : ad, alt }); return `<${alt ? 'h3' : 'h2'} id="${id}">${k(no ? `${no} ${ad}` : ad)}</${alt ? 'h3' : 'h2'}>`; };
let n = 0, icerik = '';
if (r.ozet) icerik += h('Özet') + dizi(r.ozet).map(p).join('') + (r.anahtar?.length ? `<p class="an"><b>Anahtar kelimeler:</b> ${k(r.anahtar.join(', '))}</p>` : '');
icerik += h('Giriş', `${++n}.`) + dizi(r.giris).map(p).join('');
for (const b of r.bolumler) { icerik += h(b.baslik, `${++n}.`) + govde(b); dizi(b.alt).forEach((a, i) => { icerik += h(a.baslik, `${n}.${i + 1}`, 1) + govde(a); }); }
if (r.sonuc) icerik += h('Sonuç', `${++n}.`) + dizi(r.sonuc).map(p).join('');
const link = u => /^https?:\/\//.test(u || '') ? ` <a href="${k(u)}">${k(u)}</a>` : '';
icerik += h('Kaynakça') + (L.length
  ? `<ol>${L.map((x, i) => `<li id="k${i + 1}">${x.yazar ? k(x.yazar) + '. ' : ''}<i>${k(x.title)}</i>${x.tarih ? `, ${k(x.tarih)}` : ''}.${link(x.url)} (Erişim: ${k(x.erisim || r.tarih)})</li>`).join('')}</ol>`
  : '<p>Bu çalışmada dış kaynak kullanılmadı.</p>');
const marka = logo && fs.existsSync(logo) ? `<img src="data:image/png;base64,${fs.readFileSync(logo).toString('base64')}" alt="SeZa Group">` : '<b class="mk">SeZa Group</b>';
const html = S => `<!DOCTYPE html><html lang="tr"><meta charset="utf-8"><title>${k(r.baslik)}</title><style>
@page{size:A4;margin:22mm 24mm;@bottom-left{content:${css(r.altbilgi || ['SeZa Group', r.bolum].filter(Boolean).join(', '))};font:8pt Arial,"Liberation Sans",sans-serif;color:#55606c}@bottom-right{content:counter(page);font:8pt Arial,"Liberation Sans",sans-serif;color:#55606c}}
@page:first{@bottom-left{content:none}@bottom-right{content:none}}*{box-sizing:border-box}
body{margin:0;font:11pt/1.6 Georgia,"Liberation Serif",serif;color:#1c2733}
.kapak{height:250mm;display:flex;flex-direction:column;break-after:page}.kapak img{height:24mm;align-self:flex-start}.mk{font-size:24pt;color:#0d2033}
.kat{margin:62mm 0 0;font-size:12pt;color:#7d602a}h1{font-size:31pt;line-height:1.18;color:#0d2033;margin:3mm 0 5mm;overflow-wrap:anywhere}.as{font-size:15pt;line-height:1.45;color:#55606c;margin:0}
.kim{margin-top:auto;border-top:1.5pt solid #ae8b4c;padding-top:5mm}.kim p{margin:0 0 1mm}.kim b{color:#0d2033}.kim .im{font-size:9pt;color:#55606c;margin-top:3mm}
.ic{break-after:page}.ic a{display:flex;align-items:baseline;gap:2mm;color:#1c2733;text-decoration:none;margin:0 0 2.6mm}.ic a.a{padding-left:8mm;font-size:10pt;margin-bottom:1.8mm}.ic i{flex:1;border-bottom:.8pt dotted #9aa3ad}
h2,.ih{font:bold 16pt/1.3 Georgia,"Liberation Serif",serif;color:#0d2033;margin:8mm 0 3mm;break-after:avoid}.ih{font-size:20pt;margin:0 0 8mm}main>h2:first-child{margin-top:0}h3{font-size:12.5pt;color:#0d2033;margin:5mm 0 2mm;break-after:avoid}
p{margin:0 0 3.5mm;orphans:3;widows:3}.an{font-size:10pt;color:#55606c}.at{color:#7d602a;text-decoration:none;font-size:9pt}
table{width:100%;border-collapse:collapse;margin:3mm 0 5mm;font-size:9.5pt;line-height:1.4}th{text-align:left;color:#0d2033;border-bottom:1pt solid #ae8b4c;padding:1.5mm 2mm}td{vertical-align:top;border-bottom:.5pt solid #d5dae0;padding:1.8mm 2mm;overflow-wrap:anywhere}tr,.k{break-inside:avoid}p:has(+.k),p:has(+.kutu){break-after:avoid}
.kutu{background:#f7f1e4;padding:4mm 5mm;margin:3mm 0 4mm;font-size:10pt;white-space:pre-line;overflow-wrap:anywhere;break-inside:avoid}.kutu b{display:block}figure{margin:3mm 0 5mm;break-inside:avoid}figure svg{display:block;width:100%}
ol{padding-left:7mm;margin:0;font-size:9.5pt;line-height:1.5}li{margin-bottom:2mm;overflow-wrap:anywhere;break-inside:avoid}li a{color:#1f4f82}
</style><section class="kapak">${marka}<p class="kat">${k(r.bolum || 'SeZa Group')}</p><h1>${k(r.baslik)}</h1>${r.altbaslik ? `<p class="as">${k(r.altbaslik)}</p>` : ''}
<div class="kim"><p><b>${k(r.yazar)}</b></p><p>${k(r.tarih)}</p><p class="im">Bu yazı yapay zekâ ile hazırlandı. Karar vermeden önce kaynağı kontrol et.</p></div></section>
<section class="ic"><p class="ih">İçindekiler</p>${B.map(b => `<a href="#${b.id}"${b.alt ? ' class="a"' : ''}><span>${k(b.ad)}</span><i></i><span>${S[b.id] || ''}</span></a>`).join('')}</section><main>${icerik}</main></html>`;
// Başlıkların sayfasını PDF metninden bulur; ikinci turda içindekilere yazar.
const sade = s => s.replace(/\s+/g, '');
const bul = () => {
  const sayfalar = execFileSync('pdftotext', [cikti, '-'], { maxBuffer: 5e7 }).toString().split('\f').map(s => s.split('\n').map(sade)), S = {};
  let s = 1; while (s < sayfalar.length && sayfalar[s].some(x => x === 'İçindekiler') === false) s++;
  // İçindekiler birden çok sayfa sürebilir: makale, ilk başlığın ikinci kez geçtiği sayfada başlar.
  const var_ = (i, ad) => { const a = sade(ad), x = sayfalar[i]; return x.some((_, j) => { let t = ''; for (let m = j; m < x.length && t.length < a.length; m++) t += x[m]; return t === a; }); };
  s++;
  for (const b of B) { let i = s; while (i < sayfalar.length && !var_(i, b.ad)) i++; if (i === sayfalar.length) throw Error(`Başlık PDF'te bulunamadı: ${b.ad}`); S[b.id] = i + 1; s = i; }
  return S;
};
(async () => {
  const t = await chromium.launch(), s = await t.newPage();
  const yaz = async S => { await s.setContent(html(S)); await s.pdf({ path: cikti, preferCSSPageSize: true, printBackground: true, outline: true, tagged: true }); };
  try {
    await yaz({}); const S = bul(); await yaz(S);
    if (JSON.stringify(S) !== JSON.stringify(bul())) throw Error('İçindekiler sayfa numaraları tutmuyor');
  } finally { await t.close(); }
  console.log('Hazır:', cikti);
})().catch(e => dur(e.message));
