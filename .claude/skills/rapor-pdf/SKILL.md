---
name: rapor-pdf
description: SeZa Group ajanlarının ortak rapor biçimi. Zafer bir ajandan rapor, araştırma, analiz, plan veya proje özeti istediğinde kapaklı, içindekiler ve kaynakçalı makale PDF'i yapıp Google Drive'da doğru klasöre kaydetmek için kullan.
---

# Rapor PDF'i

Zafer'in isteği: her ajanın raporu makale biçiminde PDF olur ve Drive'a kaydedilir.
Rapor, araştırma, analiz, plan ve proje özeti için geçerlidir. Kısa soru, tek mesaj
taslağı ve tasarım dosyası için gerekmez.

## Kim ne yapar

Ajan metni ve kaynakları yazar. PDF ve Drive işini ana oturum yapar; çoğu ajanın
bu araçları yoktur. Ajan başlatırken ondan aşağıdaki yapıda metin iste.

## Yapı

1. Kapak: kat adı, başlık, alt başlık, ajanın unvanı ve adı, tarih.
2. İçindekiler: betik sayfa numaralarıyla kendisi yapar.
3. Özet: en çok 150 kelime, 3-6 anahtar kelime.
4. Giriş: konu, neden önemli, kapsam.
5. Gelişme: 2-6 bölüm, akıcı paragraflar. Tablo yalnızca karşılaştırma için.
6. Sonuç: ne anlama geliyor, Zafer ne yapmalı. Yeni bilgi ekleme.
7. Kaynakça: metinde [1] ile değinilen, gerçekten açılıp okunan sayfalar.
   Kaynak yoksa boş bırak, betik "dış kaynak kullanılmadı" yazar. Kaynak uydurma.

Dil sade Türkçe; meslek terimleri ve yayın metinleri kendi dilinde kalır.
Uzunluk işe göre: sayfayı doldurmak için uzatma.

## PDF

`tools/makale-pdf.cjs` kullan; JSON biçimi betiğin başındadır. JSON ve PDF
scratchpad'de kalır, repoya eklenmez (repo herkese açık).
`node tools/makale-pdf.cjs makale.json <ad>.pdf <logo.png>`
Dosya adı: `<Ajan>-<Konu>-YYYY-MM-DD.pdf`, Türkçe harf ve boşluk olmadan.
PDF'i aç ve gözle kontrol et: taşma, boş sayfa, bölünen tablo. Sonra SendUserFile ile gönder.

## Drive

Kattaki işi yalnızca kendi klasörüne koy (hepsi "SeZa Group" içinde):
"AcademySeZa Kids", "SeZaLab – Premium Print & Design", "Portier Leitung".
Yüklemeden önce klasörün adını ve sahibinin Zafer olduğunu kontrol et. Aynı adlı
dosya varsa ikinciyi yükleme. Klasör bulunmazsa başka yere koyma, söyle.
Hiçbir dosyayı paylaşma, başkasının dosyasını silme.
Hasta, çalışan, çocuk, veli veya müşteri bilgisi içeren metni yükleme.

Son mesajda kısa sonuç ve Drive bağlantısı ver. Yükleme olmadıysa açıkça söyle.
