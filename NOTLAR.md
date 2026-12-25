# Popeye Bubble — proje notları

- Tür: tek ekranlık platform; Popeye pipodan baloncuk üfler, düşmanı içine hapseder, baloncuğa dokunup patlatır. Patlayan düşman yiyeceğe dönüşür.
- Motor: saf JavaScript + Canvas 2D (ES modülleri). Görseller kodla çizilir. Yatay oyun; alan 32 x 26 kare, ekrana sığar, yanlarda kalan yer dokunmatik tuşlara kalır.

## Dosyalar
- `js/config.js` — tüm sabit ve tablolar: `AD_CONFIG`, `PLAYER`, `BUBBLE`, `COMBO_SCORE`, `LETTERS`, `ENEMY_SPECS`, `GHOST`, `BOSS`, `FOODS`, `POWERUPS`, `BOOST_SPECS`, `WORLDS`, `levelSpec(n)`.
- `js/levels.js` — 32 bölüm yerleşimi (yarı alan, aynalanır), zemin/tavan boşlukları, hava akımı noktası.
- `js/arena.js` — karo ızgarası, tek yönlü platform çarpışması, sarmal (alttaki boşluktan düşen tavandan gelir), düşman giriş noktaları.
- `js/player.js` — yürüme, zıplama (kenar payı + erken basış), kısa basışta alçak zıplama, baloncuk üfleme, ölüm.
- `js/enemy.js` — `Enemy` (walker / flyer / floater / hopper), `Ghost` (acele hayaleti), `Boss` (fırtına cadısı).
- `js/entities.js` — `Bubble`, `Body` (uçan gövde), `Item`, `Projectile`, `Bolt`, `Popup`, `Particle`.
- `js/game.js` — kurallar: çarpışmalar, zincirleme patlama, kombo, harfler, güçler, acele, şimşek, canavar, ölüm/devam, bölüm sonu.
- `js/boosts.js` — kalıcı / süreli güçler. `js/render.js` — çizim, ara tuvaller, bölüm geçişi kayması.
- `js/cizim/` — `lib.js` ortak yardımcılar, `popeye.js`, `dusmanlar.js`, `nesneler.js` (baloncuk, yiyecek, güç, mermi), `zemin.js` (karolar, duvarlar, 4 dünya sahnesi), `sahne.js` (kapak, logo, ikon).
- `js/ui.js` + `index.html` + `css/style.css` — menü, HUD, pencereler. `js/input.js` — klavye + dokunmatik (yön alanı, ZIPLA, BALONCUK).
- `js/ads.js` (AdMob), `js/audio.js` (OGG efekt + kodla müzik), `js/i18n.js` + `js/lang/` (16 dil), `js/save.js`, `js/platform.js`.
- Geliştirici kancası: adres sonuna `?debug` → konsolda `__pb.game`. Tarayıcıda `]` sonraki, `[` önceki bölüm; `O` tam ekran; `P`/`Esc` duraklat; `B` güçler.

## Oynanış
- Kontroller: ←/→ (A/D) yürü, ↑/W/Boşluk/Z zıpla, X/J/C/Enter baloncuk. Dokunmatik: solda iki yön tuşu, sağda ZIPLA ve BALONCUK.
- Atış halindeki baloncuk düşmana değerse hapseder (iri korsan 2 baloncuk ister). Hapsolmuş düşman `trap` saniye sonra kızgın olarak kaçar; baloncuk yeşil → sarı → kırmızı olur.
- Baloncuğa dokunmak patlatır; değen tüm baloncuklar zincirleme patlar. Aynı patlamada 1., 2., 3. … düşman 1000, 2000, 4000 … 64000 puan. 3+ kombo harf baloncuğu çıkarır.
- Boş baloncuğa düşerken zıplama basılıysa sekersin.
- S-A-I-L-O-R harf baloncukları: altısı = +1 can, büyük bonus ve bölüm temizlenir. Harfler can kaybında silinmez.
- Acele: `hurry` saniyede düşmanlar kızar, 13 sn sonra yakalanamaz hayalet gelir. Ölünce süre sıfırlanır.
- Şimşek baloncukları (3. dünyadan itibaren): patlayınca Popeye'nin baktığı yöne yıldırım; değdiği düşmanı devirir.
- Güçler (bölümde %50 olasılıkla çıkar): ıspanak (8 sn dokunulmaz + yumrukla devirme + hızlı baloncuk), ayakkabı, sarı şeker (hızlı atış), mavi şeker (menzil), saat (6 sn donma; donmuş düşmana dokunmak devirir), çapa (hepsini devirir), kalp (+1 can). Kalıcı güçler can kaybedene dek sürer.
- 4 dünya x 8 bölüm: Liman (kabadayı, martı) · Yük Gemisi (şişe atan cin, yengeç) · Mercan Resifi (denizanası, şimşek baloncukları) · Fırtına Adası (sıçrayan kurbağa cin, iri korsan). 32. bölüm canavar: fırtına cadısı (baloncukla 1, yıldırımla 4 hasar; can 36). Yenilince dev baloncuğa hapsolur, dokununca patlar.

## Reklam
- Kimlikler `AD_CONFIG` (AdMob uygulaması "Popeye Bubble", Android): geçiş `/3389991064`, ödüllü `/2623383505`, ödüllü geçiş `/9763827728`, uygulama `~9188791855`.
- Geçiş: bölüm sonu penceresinde "Sonraki Bölüm"e basınca (en az 75 sn arayla, ödüllüden sonra 45 sn sessiz).
- Güç menüsü (şimşek / B): uzun ödüllü = can kaybedene dek (ıspanak 16 sn, kalp +1), kısa ödüllü geçiş = 45 sn (ıspanak 8 sn).
- Bölüm sonu: uzun ödüllü ile bölüm puanını 2 katla. Oyun bitti: uzun = kaldığın yerden 1 canla, kısa = bölüm başından 1 canla, reklamsız = dünyanın başından sıfırdan.

## Android
- Capacitor 8 + AdMob, paket `com.jawk.popeyebubble`, yatay (sensorLandscape), gerçek tam ekran, R8 küçültme, donanım özellikleri zorunlu değil.
- `mobil` dalına gönderince GitHub Actions derler (`scripts/hazirla.js`). İkonlar `android-res/` (şeffaf zeminli Popeye başı + baloncuk).

## Sesler (CC0 — https://github.com/wyzowl/sfx-kit, OGG'ye çevrildi)
| Dosya | Kaynak | Kullanım |
|---|---|---|
| shoot | pops/pop-medium-out | baloncuk üfleme |
| trap | pops/pop-large-in | düşman hapsolur |
| pop | pops/pop-small-bubble | boş baloncuk patlar |
| kill | pops/pop-large-bubble | düşmanlı baloncuk patlar |
| jump | bounce-spin-zoom/move-spring (kısaltıldı) | zıplama |
| bounce | bounce-spin-zoom/move-bounce (kısaltıldı) | baloncuktan sekme |
| spinach | notifications/notification-success-fanfare | ıspanak |
| letter | notifications/notification-success-bubble | harf |
| hurry | notifications/notification-attention-clear | acele |
| thunder | cinematic-hits/cinematic-thunder-big (kısaltıldı) | yıldırım |
| escape | shape-changes/transform-inflate | düşman kaçar |
| punch | impacts/impact-heavy-hard | ıspanak yumruğu |
| appear | appear-and-vanish/appear-burst | güç çıkar |
| trans | bounce-spin-zoom/move-zoom-out | bölüm geçişi |
| item, power, life, die, gameover, clear, victory, click, ghost, boom, throw, stun | Popeye Dig Dog'daki aynı sfx-kit sesleri | yiyecek, güç, can, ölüm, oyun bitti, bölüm sonu, zafer, tık, hayalet, çapa, şişe/ateş, sersemletme |
- Müzik kodla çalınır: menü geleneksel "Sailor's Hornpipe" (kamu malı) düzenlemesi, dünya ve canavar müzikleri özgün.
