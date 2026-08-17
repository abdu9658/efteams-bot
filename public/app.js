const tg = window.Telegram.WebApp;
tg.ready();
tg.expand();

let pairCount = 0;
let recCount = 0;
let joinCount = 0;

function addPair(v1 = '', s1 = '', s2 = '', v2 = '') {
  const id = pairCount++;
  const div = document.createElement('div');
  div.className = 'pair-row';
  div.id = `pair-${id}`;
  div.innerHTML = `
    <input type="text" class="p-name" placeholder="o'yinchi1" value="${v1}" oninput="updatePreview()" />
    <input type="text" class="p-score" placeholder="2" maxlength="2" value="${s1}" oninput="updatePreview()" />
    <span class="vs">:</span>
    <input type="text" class="p-score" placeholder="5" maxlength="2" value="${s2}" oninput="updatePreview()" />
    <input type="text" class="p-name" placeholder="o'yinchi2" value="${v2}" oninput="updatePreview()" />
    <button type="button" class="remove-btn" onclick="removeRow('pair-${id}')">✕</button>
  `;
  document.getElementById('pairsList').appendChild(div);
  updatePreview();
}

function addRecommended(v = '') {
  const id = recCount++;
  const div = document.createElement('div');
  div.className = 'simple-row';
  div.id = `rec-${id}`;
  div.innerHTML = `
    <input type="text" placeholder="username" value="${v}" oninput="updatePreview()" />
    <button type="button" class="remove-btn" onclick="removeRow('rec-${id}')">✕</button>
  `;
  document.getElementById('recommendedList').appendChild(div);
  updatePreview();
}

function addJoin(v = '') {
  const id = joinCount++;
  const div = document.createElement('div');
  div.className = 'simple-row';
  div.id = `join-${id}`;
  div.innerHTML = `
    <input type="text" placeholder="username" value="${v}" oninput="updatePreview()" />
    <button type="button" class="remove-btn" onclick="removeRow('join-${id}')">✕</button>
  `;
  document.getElementById('joinList').appendChild(div);
  updatePreview();
}

let staffCount = 0;
function addStaff(v = '', role = 'admin') {
  const id = staffCount++;
  const div = document.createElement('div');
  div.className = 'simple-row';
  div.id = `staff-${id}`;
  div.innerHTML = `
    <select class="staff-role" onchange="updatePreview()">
      <option value="admin" ${role === 'admin' ? 'selected' : ''}>ADMIN</option>
      <option value="creator" ${role === 'creator' ? 'selected' : ''}>CREATOR</option>
    </select>
    <input type="text" class="staff-name" placeholder="username" value="${v}" oninput="updatePreview()" />
    <button type="button" class="remove-btn" onclick="removeRow('staff-${id}')">✕</button>
  `;
  document.getElementById('staffList').appendChild(div);
  updatePreview();
}

function removeRow(id) {
  document.getElementById(id)?.remove();
  updatePreview();
}

function clean(v) {
  return (v || '').trim().replace(/^@/, '');
}

const digitEmoji = { '0':'0⃣','1':'1⃣','2':'2⃣','3':'3⃣','4':'4⃣','5':'5⃣','6':'6⃣','7':'7⃣','8':'8⃣','9':'9⃣' };
function toEmojiNumber(str) {
  return String(str || '').split('').map((ch) => digitEmoji[ch] || ch).join('');
}

function collectFormData() {
  const hashtags = clean(document.getElementById('hashtags').value)
    .split(',').map((s) => s.trim()).filter(Boolean);

  const team1 = clean(document.getElementById('team1').value);
  const team2 = clean(document.getElementById('team2').value);
  const score1 = document.getElementById('score1').value.trim();
  const score2 = document.getElementById('score2').value.trim();

  const pairs = [...document.querySelectorAll('.pair-row')].map((row) => {
    const names = row.querySelectorAll('.p-name');
    const scores = row.querySelectorAll('.p-score');
    return {
      player1: clean(names[0].value),
      player2: clean(names[1].value),
      score1: scores[0].value.trim(),
      score2: scores[1].value.trim(),
    };
  }).filter((p) => p.player1 && p.player2);

  const mvp = clean(document.getElementById('mvp').value);

  const recommended = [...document.querySelectorAll('#recommendedList .simple-row input')]
    .map((i) => clean(i.value)).filter(Boolean);

  const joinContacts = [...document.querySelectorAll('#joinList .simple-row input')]
    .map((i) => clean(i.value)).filter(Boolean);

  const staff = [...document.querySelectorAll('#staffList .simple-row')].map((row) => ({
    username: clean(row.querySelector('.staff-name').value),
    role: row.querySelector('.staff-role').value,
  })).filter((s) => s.username);

  const channelUsername = clean(document.getElementById('channelUsername').value);
  const photoUrl = document.getElementById('photoUrl').value.trim();
  const stickerFileId = document.getElementById('stickerFileId').value.trim();

  return { hashtags, team1, team2, score1, score2, pairs, mvp, recommended, joinContacts, staff, channelUsername, photoUrl, stickerFileId };
}

function buildPreviewText(data) {
  let text = '';
  if (data.hashtags.length) {
    text += data.hashtags.map((h) => (h.startsWith('#') ? h : `#${h}`)).join('\n') + '\n\n';
  }
  if (data.team1 && data.team2) {
    text += `🤩 ${data.team1} ${toEmojiNumber(data.score1)}➖${toEmojiNumber(data.score2)} ${data.team2} 🤩\n\n`;
  }
  if (data.pairs.length) {
    text += data.pairs.map((p) => {
      const scoreStr = (p.score1 && p.score2)
        ? `${toEmojiNumber(p.score1)}➖${toEmojiNumber(p.score2)}`
        : '🔢🆚🔢';
      return `@${p.player1} ${scoreStr} @${p.player2}`;
    }).join('\n\n') + '\n\n';
  }
  if (data.mvp) text += `🏅 @${data.mvp}\n\n`;
  if (data.recommended.length) {
    text += data.recommended.map((r) => `✅ @${r}`).join('\n') + '\n\n';
  }
  if (data.staff && data.staff.length) {
    text += data.staff.map((s) => `${s.role === 'creator' ? '👑 CREATOR' : '🛡 ADMIN'} @${s.username}`).join('\n') + '\n\n';
  }
  if (data.joinContacts.length) {
    text += `TEAMGA QOʻSHILISH UCHUN:\n` + data.joinContacts.map((c) => `@${c} 📝`).join('\n') + '\n\n';
  }
  if (data.channelUsername) text += `🌐 @${data.channelUsername} ✈️`;
  return text.trim();
}

function updatePreview() {
  const data = collectFormData();
  document.getElementById('preview').textContent = buildPreviewText(data) || '(bo\'sh)';
}

async function publish() {
  const btn = document.getElementById('submitBtn');
  const statusMsg = document.getElementById('statusMsg');
  const data = collectFormData();

  if (!data.pairs.length && !data.team1) {
    statusMsg.textContent = "⚠️ Kamida bitta maydonni to'ldiring";
    return;
  }

  btn.disabled = true;
  statusMsg.textContent = 'Yuborilmoqda...';

  try {
    const res = await fetch('/api/publish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ initData: tg.initData, formData: data }),
    });
    const result = await res.json();

    if (result.ok) {
      statusMsg.textContent = '✅ Post kanalga joylandi!';
      tg.HapticFeedback?.notificationOccurred('success');
      setTimeout(() => tg.close(), 1200);
    } else {
      statusMsg.textContent = '❌ Xatolik: ' + result.error;
      btn.disabled = false;
    }
  } catch (e) {
    statusMsg.textContent = '❌ Server bilan aloqa yo\'q';
    btn.disabled = false;
  }
}

// Boshlang'ich holatda bitta bo'sh qator qo'shamiz
document.querySelectorAll('input[type="text"]').forEach((i) => i.addEventListener('input', updatePreview));
addPair();
addStaff();
updatePreview();
