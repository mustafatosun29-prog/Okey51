# 51 Okey

iPhone ve Android'de çalışan, bilgisayara karşı oynanan 51 okey oyunu (React Native / Expo). İnternet gerekmez.

## Çalıştırma

```bash
npm install
npx expo start        # telefonda Expo Go ile QR kodu okut
npx expo start --web  # tarayıcıda dene
npm test              # oyun motoru testleri
```

## Kurallar (uygulanan)

- 106 taş, 4 oyuncu. Başlayan 15, diğerleri 14 taş alır. Göstergenin bir fazlası okeydir (13'ün okeyi 1). Sahte okey okeyin yerine geçer.
- Seri (aynı renk, ardışık, 12-13-1 olur, 13-1-2 olmaz) ve grup (aynı sayı, farklı renk, 3-4 taş) toplamı **en az 51** ise açılır.
- Çiftle açış: çiftlerin toplamı **en az 26**. Her çift tek taş değeri sayılır (5-5 + 8-8 = 13). Okey her taşla çift olur.
- **Katlamalı:** sonraki açış, aynı türdeki bir önceki açışı geçmeli (seride 51, çiftte 26 tabanı). Çiftte de katlama var.
- Soldaki oyuncunun attığı taş yerden alınabilir. Açmamış oyuncu o taşı aynı tur açarken kullanmak zorundadır; açamayacaksa taşı geri koyar.
- Açan oyuncu masadaki seri ve gruplara taş işleyebilir. Çiftle açan da işleyebilir (101 Okey Plus kuralı). Seriyle açan yeni seri/grup, çiftle açan yeni çift indirebilir.
- Bitiren **-100**, okeyle bitiren **-200**. Diğerleri elde kalan sayıların toplamı kadar ceza alır.
- Hiç açamayan **200**, elinde okey kalan her okey için **+100** ceza.
- Çiftle açan bitirirse diğerlerinin cezası **2 katı**.
- El sayısını oyuncu seçer (1, 3, 5, 7, 9, 11). En düşük toplam kazanır.

## Varsayımlar (değiştirilebilir)

| Konu | Seçilen | Yer |
| --- | --- | --- |
| 12-13-1 serisinde 1'in değeri | 14 | `HIGH_ACE_VALUE` (`src/engine/tiles.ts`) |
| Katlama | Seri ve çift ayrı ayrı katlanır, bir öncekini en az 1 geçmek gerekir | `openNeed` (`src/engine/game.ts`) |
| Açamayana ceza | Sabit 200 (eldeki taşlar sayılmaz), çiftle bitince 400 | `scoreHand` |
| Okeyle bitirme | Bitiren -200; diğerlerinin cezası katlanmaz | `scoreHand` |
| Deste biterse | El kimse bitirmeden kapanır, herkes elindekine göre ceza alır | `drawFromStack` |
| İşleme ve indirme | Açılan turda da yapılabilir | `layDown`, `addTile` |
| Okeyi masadan geri alma (yerine gerçek taşı koyup) | Henüz yok | — |

## Yapı

- `src/engine/` oyun motoru (arayüzden bağımsız, test edilir): `tiles.ts`, `melds.ts` (per doğrulama, işleme, en iyi dizilim arama), `game.ts` (kurallar, puanlama), `bot.ts` (rakipler).
- `src/ui/` ekranlar: menü, oyun masası, resimli kurallar, puan tablosu. Görseller (taşlar, çuha, ahşap ıstaka, avatarlar) `react-native-svg` ile kodla çizilir, resim dosyası yok.
