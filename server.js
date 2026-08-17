require('dotenv').config();
const express = require('express');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { Telegraf } = require('telegraf');

const BOT_TOKEN = process.env.BOT_TOKEN;
const CHANNEL_ID = process.env.CHANNEL_ID; // masalan: @GLOBALEFTEAMS yoki -100xxxxxxxxxx
const PORT = process.env.PORT || 3000;

if (!BOT_TOKEN) {
  console.error('XATOLIK: .env faylida BOT_TOKEN topilmadi!');
  process.exit(1);
}
if (!CHANNEL_ID) {
  console.error('XATOLIK: .env faylida CHANNEL_ID topilmadi!');
  process.exit(1);
}

// ---- Custom emoji konfiguratsiyasini yuklash ----
const EMOJI_CONFIG_PATH = path.join(__dirname, 'emoji-config.json');
function loadEmojiConfig() {
  try {
    const raw = fs.readFileSync(EMOJI_CONFIG_PATH, 'utf-8');
    return JSON.parse(raw);
  } catch (e) {
    console.warn('emoji-config.json o\'qilmadi, standart (bo\'sh) konfiguratsiya ishlatiladi.');
    return {};
  }
}
let emojiConfig = loadEmojiConfig();

const bot = new Telegraf(BOT_TOKEN);
const app = express();
app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// =====================================================================
// MessageBuilder — matn + custom_emoji/bold entity'larini birga yig'ish
// Telegram entity offset/length'lari UTF-16 code unit'larda hisoblanadi,
// bu aynan JS string.length bilan mos keladi.
// =====================================================================
class MessageBuilder {
  constructor() {
    this.text = '';
    this.entities = [];
  }

  addText(str) {
    this.text += str;
    return this;
  }

  addBold(str) {
    const offset = this.text.length;
    this.text += str;
    this.entities.push({ type: 'bold', offset, length: str.length });
    return this;
  }

  // customEmojiId bo'lsa -> custom_emoji entity qo'shiladi (placeholder + fallback sifatida)
  // customEmojiId bo'lmasa -> shunchaki fallback matn qo'shiladi (oddiy emoji sifatida ishlaydi)
  addEmoji(placeholder, customEmojiId) {
    const offset = this.text.length;
    this.text += placeholder;
    if (customEmojiId) {
      this.entities.push({
        type: 'custom_emoji',
        offset,
        length: placeholder.length,
        custom_emoji_id: String(customEmojiId),
      });
    }
    return this;
  }

  // Bir nechta raqamli sonni (masalan "12") berilgan rangdagi custom emoji to'plami bilan qo'shadi
  addNumber(numStr, digitMap, fallbackWrap = (d) => d) {
    String(numStr).split('').forEach((digit) => {
      const id = digitMap ? digitMap[digit] : null;
      this.addEmoji(fallbackWrap(digit), id);
    });
    return this;
  }

  build() {
    return { text: this.text.trim(), entities: this.entities };
  }
}

// ---- Telegram Mini App initData ni tekshirish (xavfsizlik uchun majburiy) ----
function validateInitData(initData) {
  if (!initData) return null;
  try {
    const params = new URLSearchParams(initData);
    const hash = params.get('hash');
    if (!hash) return null;
    params.delete('hash');

    const dataCheckArr = [];
    [...params.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .forEach(([key, value]) => dataCheckArr.push(`${key}=${value}`));
    const dataCheckString = dataCheckArr.join('\n');

    const secretKey = crypto.createHmac('sha256', 'WebAppData').update(BOT_TOKEN).digest();
    const computedHash = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');

    if (computedHash !== hash) return null;

    const userStr = params.get('user');
    return userStr ? JSON.parse(userStr) : {};
  } catch (e) {
    return null;
  }
}

// =====================================================================
// Shablon asosida post matnini + entity'larini yig'ish
// =====================================================================
function buildPostMessage(data) {
  const {
    hashtags = [],
    matchTitle = '',
    team1 = '',
    score1 = '',
    team2 = '',
    score2 = '',
    pairs = [],
    mvp = '',
    recommended = [],
    joinContacts = [],
    channelUsername = '',
    staff = [], // [{ username, role: 'creator' | 'admin' }]
  } = data;

  const b = new MessageBuilder();

  // ---- Hashtaglar ----
  if (hashtags.length) {
    hashtags.forEach((h, i) => {
      b.addText(h.startsWith('#') ? h : `#${h}`);
      if (i === 0 && emojiConfig.communityLogo) {
        b.addText(' ').addEmoji('🌐', emojiConfig.communityLogo);
      }
      b.addText('\n');
    });
    b.addText('\n');
  }

  // ---- Sarlavha: JAMOA1 [oltin hisob] — [oltin hisob] JAMOA2 ----
  if (!matchTitle && team1 && team2) {
    b.addText('🤩 ');
    b.addBold(team1.toUpperCase());
    b.addText(' ');
    b.addNumber(score1, emojiConfig.digitGold, (d) => `${d}⃣`);
    b.addText(' — ');
    b.addNumber(score2, emojiConfig.digitGold, (d) => `${d}⃣`);
    b.addText(' ');
    b.addBold(team2.toUpperCase());
    b.addText(' 🤩\n\n');
  } else if (matchTitle) {
    b.addText(`🤩 `);
    b.addBold(matchTitle);
    b.addText(` 🤩\n\n`);
  }

  // ---- O'yin juftliklari: @o'yinchi1 [yashil] VS [qizil] @o'yinchi2 ----
  if (pairs.length) {
    pairs.forEach((p, i) => {
      b.addText(`@${p.player1} `);
      if (p.score1 !== '' && p.score1 != null && p.score2 !== '' && p.score2 != null) {
        b.addNumber(p.score1, emojiConfig.digitGreen, (d) => d);
        b.addText(' ');
        b.addEmoji('🆚', emojiConfig.vsIcon);
        b.addText(' ');
        b.addNumber(p.score2, emojiConfig.digitRed, (d) => d);
      } else {
        b.addText('🔢');
        b.addEmoji('🆚', emojiConfig.vsIcon);
        b.addText('🔢');
      }
      b.addText(` @${p.player2}`);
      b.addText(i < pairs.length - 1 ? '\n\n' : '\n\n');
    });
  }

  // ---- MOTM / MVP ----
  if (mvp) {
    b.addEmoji('🏅', emojiConfig.motmIcon);
    b.addText(` @${mvp}\n\n`);
  }

  // ---- Rag'batlantirilganlar ----
  if (recommended.length) {
    recommended.forEach((r) => b.addText(`✅ @${r}\n`));
    b.addText('\n');
  }

  // ---- Jamoa boshqaruvchilari (CREATOR / ADMIN) ----
  if (staff.length) {
    staff.forEach((s) => {
      if (s.role === 'creator') {
        b.addEmoji('👑', emojiConfig.creatorBadge);
        b.addText(` @${s.username}\n`);
      } else {
        b.addEmoji('🛡', emojiConfig.adminBadge);
        b.addText(` @${s.username}\n`);
      }
    });
    b.addText('\n');
  }

  // ---- TEAMga qo'shilish ----
  if (joinContacts.length) {
    b.addText(`TEAMGA QOʻSHILISH UCHUN:\n`);
    joinContacts.forEach((c) => b.addText(`@${c} 📝\n`));
    b.addText('\n');
  }

  // ---- Kanal ----
  if (channelUsername) {
    b.addText(`🌐 @${channelUsername} ✈️`);
  }

  return b.build();
}

// ---- Mini App'dan kelgan postni kanalga chop etish ----
app.post('/api/publish', async (req, res) => {
  try {
    const { initData, formData } = req.body;

    const user = validateInitData(initData);
    if (!user) {
      return res.status(401).json({ ok: false, error: "Tekshiruv muvaffaqiyatsiz (initData noto'g'ri yoki eskirgan)" });
    }

    if (!formData) {
      return res.status(400).json({ ok: false, error: 'formData yuborilmadi' });
    }

    const { text, entities } = buildPostMessage(formData);
    if (!text) {
      return res.status(400).json({ ok: false, error: "Post matni bo'sh chiqdi" });
    }

    if (formData.photoUrl) {
      await bot.telegram.sendPhoto(CHANNEL_ID, formData.photoUrl, {
        caption: text,
        caption_entities: entities,
      });
    } else {
      await bot.telegram.sendMessage(CHANNEL_ID, text, { entities });
    }

    // Ixtiyoriy: post ostidan stiker yuborish
    if (formData.stickerFileId) {
      await bot.telegram.sendSticker(CHANNEL_ID, formData.stickerFileId);
    }

    res.json({ ok: true });
  } catch (err) {
    console.error('Publish xatosi:', err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

// ---- /start buyrug'i: Mini App tugmasini yuboradi ----
bot.command('start', (ctx) => {
  ctx.reply("Salom! 👋 Post yasash uchun quyidagi tugmani bosing:", {
    reply_markup: {
      inline_keyboard: [[{ text: '📝 Post yasash', web_app: { url: process.env.WEBAPP_URL } }]],
    },
  });
});

// ---- /getemoji: custom emoji ID'larini qanday olishni tushuntiradi ----
bot.command('getemoji', (ctx) => {
  ctx.reply(
    "Custom emoji ID'larini olish uchun:\n\n" +
    "1. Custom emoji bor istalgan xabarni (masalan asl namuna postni) menga forward qiling.\n" +
    "2. Men har bir topilgan custom emoji'ni ID'si bilan qaytaraman.\n" +
    "3. ID'larni emoji-config.json fayliga mos joylarga qo'yib, serverni qayta ishga tushiring."
  );
});

// ---- Har qanday matn/rasm xabarida custom emoji topilsa — ID'larini qaytaradi ----
bot.on('message', async (ctx, next) => {
  if (ctx.chat.type !== 'private') return next();

  const entities = ctx.message.entities || ctx.message.caption_entities || [];
  const sourceText = ctx.message.text || ctx.message.caption || '';
  const customs = entities.filter((e) => e.type === 'custom_emoji');

  if (customs.length) {
    for (const e of customs) {
      const placeholder = sourceText.slice(e.offset, e.offset + e.length);
      try {
        await ctx.telegram.sendMessage(ctx.chat.id, placeholder, {
          entities: [{ type: 'custom_emoji', offset: 0, length: placeholder.length, custom_emoji_id: e.custom_emoji_id }],
        });
        await ctx.reply(`ID: \`${e.custom_emoji_id}\``, { parse_mode: 'MarkdownV2' });
      } catch (err) {
        await ctx.reply(`ID: ${e.custom_emoji_id} (placeholder: ${placeholder})`);
      }
    }
  }

  return next();
});

// ---- Stiker yuborilsa, uning file_id'sini qaytaradi ----
bot.on('sticker', (ctx) => {
  const fid = ctx.message.sticker.file_id;
  ctx.reply(`Stiker ID (buni "Stiker ID" maydoniga qo'ying):\n\n${fid}`);
});

bot.launch();
app.listen(PORT, () => console.log(`✅ Server ${PORT} portda ishga tushdi`));

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
