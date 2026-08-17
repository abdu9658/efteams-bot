# EFootball Teams — Post Bot (Telegram Mini App)

Bu loyiha `@GLOBALEFTEAMS` kanalidagi shablon asosida (o'yinlar reytingi, MVP, TEAMga qo'shilish kontaktlari) postlarni Mini App orqali yig'ib, to'g'ridan-to'g'ri kanalga chop etadigan bot.

## Qanday ishlaydi

1. Foydalanuvchi botga `/start` yozadi → "📝 Post yasash" tugmasi chiqadi.
2. Tugma bosilganda Telegram ichida Mini App (forma) ochiladi.
3. Foydalanuvchi jamoalar, o'yinlar (raqib juftliklari), MVP, rag'batlantirilganlar va kontaktlarni kiritadi — bularning barchasi **dinamik**, xohlagancha qo'shish/o'chirish mumkin.
4. "🚀 Kanalga chop etish" bosilganda server postni shablon formatida yig'ib, bot orqali kanalga yuboradi.

## 1-qadam: Botni yaratish

1. Telegram'da [@BotFather](https://t.me/BotFather) ga yozing.
2. `/newbot` → nom va username bering → **token** oling.
3. `/setmenubutton` yoki `/mybots` → bot tanlang → **Bot Settings → Menu Button** orqali keyinchalik Mini App linkini bog'laysiz (ixtiyoriy, chunki `/start` orqali tugma allaqachon chiqadi).

## 2-qadam: Botni kanalga admin qilish

1. Kanalingiz sozlamalari → **Administrators** → botingizni qo'shing.
2. Bot kamida **"Post Messages"** huquqiga ega bo'lishi shart.
3. Agar kanal public bo'lsa, `.env` faylida `CHANNEL_ID=@kanal_username` deb yozing.
   Agar kanal private bo'lsa, `CHANNEL_ID=-100xxxxxxxxxx` formatidagi raqamli ID kerak (buni [@userinfobot](https://t.me/userinfobot) yoki botga kanalga xabar forward qilib, log orqali topish mumkin).

## 3-qadam: O'rnatish

```bash
npm install
cp .env.example .env
```

`.env` faylini oching va to'ldiring:

```
BOT_TOKEN=BotFather'dan olgan tokeningiz
CHANNEL_ID=@kanal_username
WEBAPP_URL=https://sizning-domeningiz.com   # hosting qilgandan keyin to'ldiring
PORT=3000
```

## 4-qadam: Hosting (Mini App HTTPS talab qiladi)

Telegram Mini App faqat **HTTPS** manzilda ishlaydi — localhost'da test qila olmaysiz (faqat ngrok/tunnel orqali).

Tavsiya etiladigan bepul variantlar:
- **Railway.app** — `railway up` bilan bir necha daqiqada deploy.
- **Render.com** — GitHub repo ulab, avtomatik deploy.
- **Fly.io**

Deploy qilingandan so'ng, sizga berilgan HTTPS manzilni `.env` dagi `WEBAPP_URL` ga yozing va serverni qayta ishga tushiring.

Lokal test uchun (vaqtinchalik):
```bash
npm install -g localtunnel
npm start
lt --port 3000
```
`lt` bergan HTTPS linkni `WEBAPP_URL` ga yozing.

## 5-qadam: Ishga tushirish

```bash
npm start
```

Botga `/start` yozing → Mini App ochiladi → formani to'ldirib "Kanalga chop etish" tugmasini bosing.

## Fayllar tuzilishi

```
efteams-bot/
├── server.js          # Bot + API server (Express + Telegraf)
├── package.json
├── .env.example
└── public/
    ├── index.html      # Mini App formasi
    ├── style.css       # Telegram temasiga moslashgan dizayn
    └── app.js          # Dinamik forma logikasi + serverga yuborish
```

## Xavfsizlik haqida

Server har bir so'rovda Telegram yuborgan `initData`ni **HMAC-SHA256** orqali tekshiradi (`server.js` ichidagi `validateInitData`). Bu faqat haqiqiy Telegram foydalanuvchisi (Mini App orqali kirgan) post yuborishi mumkinligini kafolatlaydi — tashqi so'rovlar rad etiladi.

## Premium stiker / maxsus emoji

- **Stiker biriktirish**: istalgan (shu jumladan Premium effektli) stikerni botga shaxsiy chatda yuboring — bot sizga uning `file_id`sini qaytaradi. Shu ID'ni Mini App'dagi "Stiker ID" maydoniga qo'ysangiz, post yuborilgandan keyin stiker ham avtomatik kanalga tashlanadi.
- **Muhim**: bot akkaunti Premium bo'lolmaydi, lekin Premium foydalanuvchi yaratgan stiker/emoji'ni **yuborishi va ko'rsatishi** mumkin — buni ko'rish uchun tomoshabinlarga ham Premium shart emas.
- Agar postning o'zi ichida (matn orasida) maxsus animatsion emoji kerak bo'lsa, buning uchun aniq `custom_emoji_id` kerak bo'ladi — bu murakkabroq (entity offsetlarini hisoblash talab qiladi). Agar kerak bo'lsa, alohida so'rang — shu funksiyani ham qo'shib beraman.

## Postni kengaytirish

Shablonni o'zgartirish uchun `server.js` dagi `buildPostText()` va `public/app.js` dagi `buildPreviewText()` funksiyalarini bir xilda tahrirlang (ikkalasi bir xil formatda bo'lishi kerak — biri preview uchun, biri chinakam yuborish uchun).
