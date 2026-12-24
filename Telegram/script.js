
const defaultContacts = [
  { id: 1, name: "Aziza", color: "#e879a8", online: true, lastSeen: "hozir" },
  { id: 2, name: "Madina", color: "#8b5cf6", online: false, lastSeen: "bugun 14:20" },
  { id: 3, name: "Sardor", color: "#22a6d9", online: true, lastSeen: "hozir" },
  { id: 4, name: "Dilnura", color: "#f59e0b", online: false, lastSeen: "kecha 19:45" },
  { id: 5, name: "Jasur", color: "#10b981", online: false, lastSeen: "bugun 09:12" }
];

let contacts;

try {
  contacts = JSON.parse(localStorage.getItem("novaGramContacts")) || defaultContacts;
} catch (_) {
  contacts = defaultContacts;
}

const $ = id => document.getElementById(id);

let current = 1;
let showTypingTimeout;

let profile;

try {
  profile = JSON.parse(localStorage.getItem("novaGramProfile")) || {
    name: "Mening profilim",
    username: "@novagram",
    photo: "",
    story: ""
  };
} catch (_) {
  profile = { name: "Mening profilim", username: "@novagram", photo: "", story: "" };
}

let chats;

try {
  chats = JSON.parse(localStorage.getItem("novaGramChats") || "{}");
} catch (_) {
  chats = {};
}

// Boshlang'ich xabarlar
contacts.forEach(c => {
  if (!chats[c.id]) {
    chats[c.id] = [
      {
        text: "Salom! Qalaysan? 😊",
        out: false,
        time: "12:30"
      }
    ];
  }
});

function save() {
  localStorage.setItem(
    "novaGramChats",
    JSON.stringify(chats)
  );
}

function saveContacts() {
  localStorage.setItem("novaGramContacts", JSON.stringify(contacts));
}

function saveProfile() {
  localStorage.setItem("novaGramProfile", JSON.stringify(profile));
}

function renderProfile() {
  $("profileNamePreview").textContent = profile.name;
  $("profileUsernamePreview").textContent = profile.username;
  $("profileNameInput").value = profile.name;
  $("profileUsernameInput").value = profile.username;
  $("profileInitial").textContent = profile.name[0]?.toUpperCase() || "M";

  const photo = $("profilePhotoPreview");
  if (profile.photo) {
    photo.src = profile.photo;
    photo.classList.add("visible");
  } else {
    photo.removeAttribute("src");
    photo.classList.remove("visible");
  }

  const story = $("storyPreview");
  if (profile.story) {
    story.style.backgroundImage = `url('${profile.story}')`;
    story.classList.remove("hidden");
  } else {
    story.style.backgroundImage = "";
    story.classList.add("hidden");
  }
}

function compressImage(file, maxSize, callback) {
  const reader = new FileReader();
  reader.onload = () => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
      callback(canvas.toDataURL("image/jpeg", 0.82));
    };
    image.src = reader.result;
  };
  reader.readAsDataURL(file);
}

// Kontaktlarni chiqarish
function renderContacts(query = "") {
  $("contacts").innerHTML = "";

  contacts
    .filter(c =>
      c.name.toLowerCase().includes(query.toLowerCase()) ||
      (c.phone || "").replace(/\s/g, "").includes(query.replace(/\s/g, ""))
    )
    .forEach(c => {
      const div = document.createElement("div");

      div.className =
        "contact" + (current === c.id ? " active" : "");

      const avatar = document.createElement("div");
      avatar.className = "avatar";
      avatar.style.background = c.color;
      avatar.textContent = c.name[0];

      const info = document.createElement("div");
      info.className = "contact-info";

      const name = document.createElement("b");
      name.textContent = c.name;

      const preview = document.createElement("div");
      preview.className = "preview";

      const last = chats[c.id].at(-1);
      if (last?.image) preview.textContent = "📷 Rasm";
      else if (last?.sticker) preview.textContent = last.sticker;
      else preview.textContent = last ? last.text : "Yangi chat";

      info.append(name, preview);

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "contact-edit";
      editBtn.textContent = "⋮";
      editBtn.setAttribute("aria-label", c.name + " kontaktini tahrirlash");
      editBtn.onclick = event => {
        event.stopPropagation();
        openContactModal(c);
      };

      div.append(avatar, info, editBtn);

      div.onclick = () => {
        current = c.id;
        openChat();
      };

      $("contacts").appendChild(div);
    });
}

function openContactModal(contact = null) {
  $("contactModalTitle").textContent = contact ? "Kontaktni tahrirlash" : "Yangi kontakt";
  $("contactId").value = contact?.id || "";
  $("contactName").value = contact?.name || "";
  $("contactPhone").value = contact?.phone || "";
  $("contactColor").value = contact?.color || "#229ed9";
  $("contactModal").classList.remove("hidden");
  $("contactName").focus();
}

function closeContactModal() {
  $("contactModal").classList.add("hidden");
  $("contactForm").reset();
}

$("addContactBtn").onclick = () => openContactModal();
$("settingsBtn").onclick = () => {
  renderProfile();
  $("settingsPanel").classList.remove("hidden");
};
$("closeSettingsBtn").onclick = () => $("settingsPanel").classList.add("hidden");

$("cancelContactBtn").onclick = closeContactModal;
$("contactModal").onclick = event => {
  if (event.target === $("contactModal")) closeContactModal();
};

$("contactForm").onsubmit = event => {
  event.preventDefault();

  const name = $("contactName").value.trim();
  const phone = $("contactPhone").value.trim();
  const color = $("contactColor").value;
  const idValue = $("contactId").value;

  if (!name) return;

  if (idValue) {
    const contact = contacts.find(item => item.id === Number(idValue));
    if (contact) {
      contact.name = name;
      contact.phone = phone;
      contact.color = color;
    }
  } else {
    const newId = contacts.length
      ? Math.max(...contacts.map(item => item.id)) + 1
      : 1;

    contacts.push({
      id: newId,
      name,
      phone,
      color,
      online: false,
      lastSeen: "hozircha ko‘rilmagan"
    });
    chats[newId] = [];
  }

  save();
  saveContacts();
  closeContactModal();
  openChat();
};

$("profileForm").onsubmit = event => {
  event.preventDefault();
  profile.name = $("profileNameInput").value.trim() || "Mening profilim";
  let username = $("profileUsernameInput").value.trim();
  if (username && !username.startsWith("@")) username = "@" + username;
  profile.username = username || "@novagram";
  saveProfile();
  renderProfile();
};

$("profilePhotoBtn").onclick = () => $("profilePhotoInput").click();
$("profilePhotoInput").onchange = event => {
  const file = event.target.files[0];
  if (!file || !file.type.startsWith("image/")) return;
  compressImage(file, 600, result => {
    profile.photo = result;
    saveProfile();
    renderProfile();
  });
};

$("addStoryBtn").onclick = () => $("storyInput").click();
$("storyInput").onchange = event => {
  const file = event.target.files[0];
  if (!file || !file.type.startsWith("image/")) return;
  compressImage(file, 1000, result => {
    profile.story = result;
    saveProfile();
    renderProfile();
  });
};

let callTimer;
let callInterval;
let callSeconds = 0;

function startCall(isVideo = false) {
  const contact = contacts.find(item => item.id === current);
  $("callName").textContent = contact.name;
  $("callAvatar").textContent = contact.name[0];
  $("callAvatar").style.background = contact.color;
  $("callStatus").textContent = isVideo ? "Video qo‘ng‘iroq ulanmoqda..." : "Qo‘ng‘iroq ulanmoqda...";
  $("callOverlay").classList.remove("hidden");
  window.clearTimeout(callTimer);
  window.clearInterval(callInterval);
  callSeconds = 0;
  callTimer = window.setTimeout(() => {
    callInterval = window.setInterval(() => {
      callSeconds += 1;
      const minutes = String(Math.floor(callSeconds / 60)).padStart(2, "0");
      const seconds = String(callSeconds % 60).padStart(2, "0");
      $("callStatus").textContent = "Qo‘ng‘iroq davom etmoqda • " + minutes + ":" + seconds;
    }, 1000);
  }, 1800);
}

function endCall() {
  window.clearTimeout(callTimer);
  window.clearInterval(callInterval);
  $("callOverlay").classList.add("hidden");
  $("callStatus").textContent = "Qo‘ng‘iroq ulanmoqda...";
}

$("callBtn").onclick = () => startCall(false);
$("videoCallBtn").onclick = () => startCall(true);
$("hangupBtn").onclick = endCall;
$("micBtn").onclick = event => event.currentTarget.classList.toggle("active");
$("speakerBtn").onclick = event => event.currentTarget.classList.toggle("active");

function updateStatus(contact) {
  const status = $("status");

  if (contact.online) {
    status.textContent = "● online";
    status.className = "online";
  } else {
    status.textContent = "oxirgi ko‘rilgan " + contact.lastSeen;
    status.className = "";
  }
}

function showTyping(contactId) {
  if (current !== contactId) return;

  const status = $("status");
  status.textContent = "yozyapti...";
  status.className = "typing";
}

function hideTyping(contactId) {
  if (current !== contactId) return;

  const contact = contacts.find(item => item.id === contactId);
  updateStatus(contact);
}

function getSmartReply(message) {
  const text = message.toLowerCase().trim();

  if (/^(salom|assalom|assalomu|qalay|qalesan|qandaysan)/.test(text)) {
    return "Vaalaykum assalom! Yaxshi, o‘zingiz qalaysiz?";
  }

  if (/isming|kimi|kim san|sen kim/.test(text)) {
    return "Men NovaGram ichidagi sun’iy yordamchiman. Sizga Telegram-dagi xabarlaringiz bo‘yicha yordam beraman.";
  }

  if (/soat|vaqt|qaysi (kun|vaqt)|hozir/.test(text)) {
    const now = new Date();
    return "Hozir soat " + now.toLocaleTimeString("uz-UZ", {
      hour: "2-digit",
      minute: "2-digit"
    }) + ".";
  }

  if (/qayerda|qayerlik/.test(text)) {
    return "Men bu saytning raqamli yordamchisiman, asl xududiy joylashuvim yo‘q. Siz qayerda turibsiz?";
  }

  if (/yaxshimisiz|yaxshimisan|qalaysan|qandaysan|ahvol/.test(text)) {
    return "Rahmat, yaxshi! Sizni eshitib turibman. Bugun nima haqida gaplashamiz?";
  }

  if (/nima qilish|nima qilsam|maslahat/.test(text)) {
    return "Avval vaziyatingizni qisqacha ayting, shunda eng mos qilish kerak bo‘lgan qadamni aytaman.";
  }

  if (/telegram|novagram|dizayn|site|sahifa|xabar/.test(text)) {
    return "Bu NovaGram interfeysi. Xabar yuborish, emoji tanlash, qidirish va tungi rejim ishlaydi.";
  }

  if (/rahmat|tashakkur|zo'r|zor|a'lo|chiroyli/.test(text)) {
    return "Iltimos! Yana savolingiz bo‘lsa, bemalol yozing.";
  }

  if (/xayr|ko'rishguncha|keyin/.test(text)) {
    return "Xayr! Keyingi suhbatda ko‘rishamiz.";
  }

  if (/nima|nimaga|qachon|qanday|nega|qaysi|haqiqat/.test(text)) {
    return "Bu savolni aniqroq tushunish uchun bir nechta qisqa ma’lumot yoki misol bersangiz, aniqroq javob beraman.";
  }

  return "Siz aytganingizni tushundim. Bu mavzu bo‘yicha batafsilroq aytsangiz, javob bera olaman.";
}

// Chatni ochish
function openChat() {
  const c = contacts.find(c => c.id === current);

  $("name").textContent = c.name;
  $("avatar").textContent = c.name[0];
  $("avatar").style.background = c.color;
  updateStatus(c);

  $("messages").innerHTML = "";

  chats[current].forEach((m, index) => {
    const div = document.createElement("div");
    div.className = "bubble" + (m.out ? " out" : "");

    if (m.image) {
      const image = document.createElement("img");
      image.className = "message-image";
      image.src = m.image;
      image.alt = "Yuborilgan rasm";
      div.appendChild(image);
    } else if (m.sticker) {
      const sticker = document.createElement("div");
      sticker.className = "sticker-message";
      sticker.textContent = m.sticker;
      div.appendChild(sticker);
    } else {
      const text = document.createElement("div");
      text.textContent = m.text;
      div.appendChild(text);
    }

    const time = document.createElement("span");
    time.className = "time";
    time.textContent = m.time + (m.out ? " ✓✓" : "");

    div.append(time);

    // Ikki marta bosib xabarni o'chirish
    div.ondblclick = () => {
      if (confirm("Xabarni o‘chirasizmi?")) {
        chats[current].splice(index, 1);
        save();
        openChat();
      }
    };

    $("messages").appendChild(div);
  });

  $("messages").scrollTop =
    $("messages").scrollHeight;

  renderContacts($("search").value);
}

// Xabar yuborish
$("chatForm").onsubmit = e => {
  e.preventDefault();

  const text = $("message").value.trim();
  if (!text) return;

  const time = new Date().toLocaleTimeString(
    "uz-UZ",
    { hour: "2-digit", minute: "2-digit" }
  );

  chats[current].push({
    text: text,
    out: true,
    time: time
  });

  $("message").value = "";
  $("emojiBox").classList.add("hidden");

  save();
  openChat();

  const sentTo = current;
  window.clearTimeout(showTypingTimeout);
  showTyping(sentTo);

  showTypingTimeout = window.setTimeout(() => {
    hideTyping(sentTo);
    if (!chats[sentTo]) chats[sentTo] = [];

    chats[sentTo].push({
      text: getSmartReply(text),
      out: false,
      time: new Date().toLocaleTimeString("uz-UZ", {
        hour: "2-digit",
        minute: "2-digit"
      })
    });
    save();
    if (current === sentTo) openChat();
    else renderContacts($("search").value);
  }, 1800);
};

// Qidiruv
$("search").oninput = e => {
  renderContacts(e.target.value);
};

// Emoji va stickerlar
const emojis = [
  "😊", "😂", "❤️", "🔥", "😍", "🥰", "👍", "✨", "🌸", "💜",
  "😎", "🥳", "😭", "💙", "👋", "😄", "🤍", "🫶", "👏", "🙌",
  "😜", "🤩", "😇", "😮", "😢", "😡", "🥺", "🤔", "😴", "🤝",
  "🎉", "🎊", "⭐", "🌟", "🌈", "☀️", "🌙", "⚡", "🎁", "🎵",
  "☕", "🍕", "🍔", "🍰", "🍓", "🌹", "🌻", "🐱", "🐶", "🦊"
];

const stickers = [
  "🥳", "😎", "🥰", "🤩", "😂", "😭", "😇", "🤗", "🫡", "👻",
  "🎃", "🤖", "👾", "🐻", "🐼", "🐸", "🦁", "🦄", "🐙", "🦋",
  "🌸", "🌹", "🌈", "⭐", "🔥", "💯", "💖", "🎈", "🎁", "🚀"
];

function renderPicker(type) {
  const items = $("pickerItems");
  items.innerHTML = "";

  (type === "sticker" ? stickers : emojis).forEach(item => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = item;
    if (type === "sticker") btn.className = "sticker";

    btn.onclick = () => {
      if (type === "sticker") {
        chats[current].push({ sticker: item, out: true, time: getCurrentTime() });
        save();
        openChat();
        $("emojiBox").classList.add("hidden");
      } else {
        $("message").value += item;
        $("message").focus();
      }
    };

    items.appendChild(btn);
  });
}

function getCurrentTime() {
  return new Date().toLocaleTimeString("uz-UZ", {
    hour: "2-digit",
    minute: "2-digit"
  });
}

$("emojiTab").onclick = () => {
  $("emojiTab").classList.add("active");
  $("stickerTab").classList.remove("active");
  renderPicker("emoji");
};

$("stickerTab").onclick = () => {
  $("stickerTab").classList.add("active");
  $("emojiTab").classList.remove("active");
  renderPicker("sticker");
};

$("emojiBtn").onclick = () => {
  $("emojiBox").classList.toggle("hidden");
  if (!$("emojiBox").classList.contains("hidden")) renderPicker("emoji");
};

$("imageBtn").onclick = () => $("imageInput").click();

$("imageInput").onchange = event => {
  const file = event.target.files[0];
  if (!file) return;

  if (!file.type.startsWith("image/")) {
    alert("Faqat rasm faylini tanlang.");
    event.target.value = "";
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      const maxSize = 1200;
      const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);

      canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
      const compressed = canvas.toDataURL("image/jpeg", 0.82);

      chats[current].push({ image: compressed, out: true, time: getCurrentTime() });
      save();
      openChat();
      event.target.value = "";
    };
    image.src = reader.result;
  };
  reader.readAsDataURL(file);
};

// Tungi rejim
if (localStorage.getItem("novaDark") === "true") {
  document.body.classList.add("dark");
  $("themeBtn").textContent = "☀️";
}

$("themeBtn").onclick = () => {
  const dark = document.body.classList.toggle("dark");

  localStorage.setItem("novaDark", dark);
  $("themeBtn").textContent = dark ? "☀️" : "🌙";
};

// Saytni ishga tushirish
renderProfile();
openChat();
