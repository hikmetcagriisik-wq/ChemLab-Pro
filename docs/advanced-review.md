# Çift uzman incelemesi • 20.12.2026

## Yalnız mevcut altyapının eksik kalan kısmı

Ana dal bd50cfbb3aef974290f0ed256445354a205568e3 üzerine eklenen önizleme adayı. Mevcut özel arşiv, hammadde kayıtları, hesaplamalar, 13 çalışma alanı, mühendislik kapıları, ekstraksiyon, pH titrasyonu, sprey kurutma, QC, DoE, pazar kontrolleri, proje/numune bağlantıları ve cihaz yedekleri yeniden yazılmadı.

| İstek | Önizleme kapsamı |
| --- | --- |
| ChatGPT ana uzman, Gemini bağımsız denetçi (2–4) | Proje masasında aşamalı çağrılar. Bağımsız görüş ilk taslağı görmez; ilk denetim, ChatGPT revizyonu, yeniden denetim. Profesyonel en çok 5 çağrı/1 tur, Derin Ar-Ge en çok 7 çağrı/2 tur. |
| Şirket hafızası (5) | Yerelde terim, ürün matrisi, hedef renk, ticari form, faz, metinde açık pH/sıcaklık ile ağırlıklı eşleştirme. Ölçüm olmayan kayıtlar doğrulanmış sayılmaz; geçmişte başarısız pilotlar dışlanır. Kullanıcı izin verirse sadece sabit genel kontrol kodları modele iletilir. Özel reçete satırları, oranları ve adları gönderilmez. Vektör RAG/model eğitimi veya otomatik şirket onayı değildir. |
| Alternatifler ve açıklamalar (6–9) | 2–4 farklı aday hedeflenir; %100 ve faz kapısı, parti gramı hesaplama, her satır için neden, miktar gerekçesi, ikame, risk/test, her aday için tek tek denetim. Son denetim ve deterministik kapı geçilmeden aktarım yok. Tek geçerli aday mümkün. |
| Ekstraksiyon, pH, proses, sprey kurutma, QC (10–14) | Mevcut işlevler korundu; proje taslağı ilgili alanlara bağlanır. Ekstraksiyonun ayrı çalışma alanı var; bu aşamalı reçete motoru ekstraksiyon isteği başlatmaz. Her sekmenin ayrı çift model çağrısı bu değişikliğin kapsamı değil. Geçici hedefler pilot kontrolü gerektirir. |
| Hammadde, mevzuat, müşteri, danışman (15–18) | Var olan araçlar ve kaynak defteri korunur; teknik taslak ve ilgili riskler aktarılır. Güncel ürün-kategori mevzuat izni otomatik kanıtlanmış sayılmaz. |
| Bağlı alanlar, aktarım (19–20) | Önceden eklenen 13 görünüm, kullanıcı onaylı sürüm kaydı, etkin formül düzenleyicisine aktarım, örnek sonuçların korunması ve değişen bağlamda eski isteği durdurma kullanılır. |
| Bilimsel araştırma (21) | Derin Ar-Ge modu mevcut OpenAlex önbelleğini yalnız genel teknik terimlerle çağırır. En çok 3 açık erişim kaynak kaydının başlık/özetini iki modele verir; K1–K3 kimliği, bağlantı ve sınırlama saklanır. Kaynak kaydı, tam metin veya iddia doğrulaması değildir. Katalog başarısızsa bildirilir. Modelin yazdığı URL/DOI reddedilir. Consensus/Elicit/ScholarGPT/Wiley/Scholar Sidekick/Chemical Century/Chymia bağlantıları bu harici sunucuda yapılandırılmış veya doğrulanmış değil. |
| Deney tasarımı (22) | Var olan 11 koşullu faktöriyel plan, pilot sonucu/uygunluk geçmişi korunur. Otomatik model eğitimi yapılmaz. |
| UI, ekonomi ve güvenlik (23–25) | Mevcut UI, başlatma onayı, aşama göstergesi, iptal, izinli kota beklemesi, erişim kontrolü; başlangıç güvenli yerel, çift mod seçilince Profesyonel varsayılan. İkinci tur isteğe bağlı Derin Ar-Ge. Sağlayıcı hatasında otomatik ücretli geçiş yok. Kullanım sayaçları raporda; kesin maliyet doğrulanmış değil. |
| Test ve teslim (26–27) | Sentetik API yanıtları ve tarayıcı testleri; gerçek çıkarım, gerçek hesap oturumu, saha/laboratuvar kabulü ve fiziksel iPhone ayrı. Ana dala birleştirme ve canlı yayın kullanıcı onayı sonrası. |

## Güvenlik ve kullanım

- Oturum durumu yalnız sunucuda kısa süreli bellekte tutulur, süre ve aşama tokenı ile sınırlandırılır; diğer bir erişim anahtarıyla devam edilemez. Yeniden oynatılan aşama ve eski taslak reddedilir. 429 yerel beklemesi bir aşamayı ilerletmez; gerçek sağlayıcı hatasında otomatik tekrar yok.
- Kişisel bağlantı, mevcut resmi Sign in with ChatGPT yerel Windows akışının yetkili hesap/model seçimine bağlıdır. Paylaşımlı Render ortamında kapalıdır. OpenAI API ayrı ücretli ve varsayılan kapalıdır. Plus aboneliği API kredisi değildir.
- Eski /api/draft uç noktası geriye dönük tekil/bağımsız karşılaştırma uyumluluğu için korunur; Proje masası gerçek çift uzman için /api/consensus kullanır. Çift sağlayıcı hazır değilse ortak karar üretilmez. Gemini model kataloğu kontrolü üretim çıkarımı değildir.
- Yalnız hesaplanabilir kütle, parti ve mevcut faz kuralları deterministik kapı olarak uygulanır. Kimyasal stabilite, mikrobiyoloji ve yasal uygunluk için deney/otorite kontrolü gerekir.
