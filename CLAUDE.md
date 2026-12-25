# Popeye Bubble — çalışma notları

Tek ekranlık baloncuk platform oyunu (1980'lerin "baloncuğa hapset, dokunup patlat" arcade türü), Popeye ile. Telefon uygulaması (yatay); tarayıcı sürümü yalnız test içindir. Saf JavaScript + Canvas 2D, ES modülleri, derleme adımı yok. Ayrıntılı oynanış ve dosya rehberi: `NOTLAR.md`.

## Kurallar (bu oyuna özel)
- Sürüm: `js/config.js` → `META.surum` (her değişiklikte artır; Android sürüm adı buradan okunur).
- Tüm sayılar tablolarda (`js/config.js`): `PLAYER`, `BUBBLE`, `ENEMY_SPECS`, `POWERUPS`, `BOOST_SPECS`, `WORLDS`, `FOODS`, `BOSS`. Yeni düşman = `ENEMY_SPECS` satırı + `js/cizim/dusmanlar.js` çizicisi; yeni bölüm = `js/levels.js` `LAYOUTS` satırı (simetrik yarı-alan); başka yerde sayı değiştirme.
- Karakterler: yalnız 1929 çizgi roman Popeye'si (kamu malı). Bluto ve 1929'dan sonraki karakterler, 1933 şarkısı, orijinal arcade oyununun adı / karakterleri / müziği kullanılmaz. Düşmanlar özgün tasarım.
- Görseller kodla çizilir (`js/cizim/`). Arayüz yazıları yalnız `js/lang/*.js` (16 dil; yeni anahtar en + tr zorunlu, eksik anahtar İngilizceden düşer). Popeye her dilde "Popeye".
- Reklam kimlikleri `AD_CONFIG` (gerçek, test değil). Tarayıcıda reklam yerine "TEST" perdesi çıkar.
- Tarayıcıya özel şeyler (tam ekran düğmesi `.web-only`, O tuşu, `[` `]` bölüm atlama) uygulamada kendiliğinden gizlenir / çalışmaz (`js/platform.js`).
- Kontrol: `for f in $(find js scripts -name '*.js'); do node --check $f; done`. Ekran görüntüsü / test oynatma yok (özel durum hariç).
- Android derlemesi yalnız kullanıcı isteyince: `mobil` dalına gönderim → `.github/workflows/derle.yml` → APK + AAB "son" sürüm sayfasına. Paket `com.jawk.popeyebubble`.
- Test linki: commit'e sabitli `https://raw.githack.com/JawkGames/<repo>/<commit>/index.html`.
