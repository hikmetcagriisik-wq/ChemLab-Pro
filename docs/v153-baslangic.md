# v153 başlangıç incelemesi

PR #176 birleşmiş. Eski aday dd7fec0 korunuyor. Mevcut main ve Render f36803f. Temiz geliştirme dalı codex/infinity-v138 önceki kabul kaydı ile d8c581f üzerinde. Kök ve desktop bağımlılıkları kilit dosyalarından çevrimdışı kuruldu. Başlangıçta 707 test geçti, 47 dosyanın yerel sürüm denetimi tamamlandı.

- Masaüstü taraması ve salt okunur sunucu sayımı, dosya, sayfa ve işlev profilinin ayrı ölçüler olduğunu gösterdi. 413 farklı şirket reçetesi sonucu bu sayılardan çıkmaz. Gerçek sayılar, dokümanlar ve hammadde adları bu depoya yazılmaz.
- archive-workbook dengeli tabloları ayırıyor. role-profile en az iki işlev ve kütlece en az %80 tanınan satır arıyor. Birden çok işleve uyan veya özel adla kayıtlı hammaddeler için denetlenebilir yerel düzeltme bulunmuyor. İşlev kapsamı başlıca eksik.
- Hedef, kaynak ve satır bazında belgelendirilmiş kullanıcı kararını yalnız açık cihaz arşivinin pilot karşılaştırmasına eklemek. Aynı adın tüm ürünlerde aynı işleve sahip olduğunu varsayma. Kaynak miktarlarını, sunucu arşivini, modellerle paylaşılabilen kontrolleri ve eşikleri koru.
- Şifreli kasa, yedek, geçmiş, iptal, eski sekme ve ayrılmış profiller sentetik verilerle denetlenecek. Harcama duruşuna bağlı gerçek sağlayıcı kontrolü yeniden çalıştırılmayacak.
