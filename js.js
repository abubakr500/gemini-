const chat = document.getElementById("chat");
const typingEl = document.getElementById("typing");
const input = document.querySelector(".aiprompt");
const sendBtn = document.getElementById("sendBtn");
const newChatBtn = document.getElementById("newChatBtn");
const clearBtn = document.getElementById("clearHistoryBtn");

const LS_KEY = "AI_CHAT_HISTORY_V1";
const MAX_HISTORY = 50;
const CONTEXT_WINDOW = 12;

const APIKEY = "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";                // <-- shu yerga kalit
const MODEL  = "google/gemma-3-27b-it:free";

const setTyping = (show) => (typingEl.style.display = show ? "block" : "none");

function appendMessage(role, content) {
  const div = document.createElement("div");
  div.className = "message " + (role === "user" ? "user-message" : "ai-message");
  div.textContent = content;
  chat.appendChild(div);
  chat.scrollTop = chat.scrollHeight;
}

// ---- LocalStorage
function loadHistory() {
  try { return JSON.parse(localStorage.getItem(LS_KEY)) || []; }
  catch { return []; }
}
function saveHistory(list) { localStorage.setItem(LS_KEY, JSON.stringify(list.slice(-MAX_HISTORY))); }
function addToHistory(role, content, ts = Date.now()) {
  const hist = loadHistory();
  hist.push({ role, content, ts });
  saveHistory(hist);
}
function renderHistory() {
  chat.innerHTML = "";
  loadHistory().forEach((m) => appendMessage(m.role, m.content));
}

// ---- APIga yuboriladigan xabarlar
function buildMessages(userPrompt, imageUrl = null) {
  const hist = loadHistory();
  const recent = hist.slice(-CONTEXT_WINDOW);
  const msgs = recent.map((m) => ({ role: m.role, content: m.content }));
  // faqat matn yuborish yetarli
  if (!imageUrl) {
    msgs.push({ role: "user", content: userPrompt });
  } else {
    msgs.push({
      role: "user",
      content: [
        { type: "text", text: userPrompt },
        { type: "image_url", image_url: { url: imageUrl } }
      ]
    });
  }
  return msgs;
}

// ---- TO'G'RILANGAN: API chaqiruv
async function askAI(prompt, imageUrl = null) {
  if (!APIKEY || APIKEY === "SK_OR_PASTE_HERE") return "";

  try {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${APIKEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: MODEL,
        messages: buildMessages(prompt, imageUrl)
      })
    });

    const data = await res.json();
    // <<< MUHIM: message to'g'ri yozilishi kerak
    return data?.choices?.[0]?.message?.content || "";
  } catch {
    return ""; // jim ishlash
  }
}

// typewriter
function typeWriter(text, speed = 10) {
  return new Promise((resolve) => {
    let i = 0;
    const target = document.createElement("div");
    target.className = "message ai-message";
    chat.appendChild(target);
    const timer = setInterval(() => {
      target.textContent += text[i] || "";
      chat.scrollTop = chat.scrollHeight;
      i++;
      if (i >= text.length) { clearInterval(timer); resolve(); }
    }, speed);
  });
}

// ---- Asosiy oqim
async function handleSend() {
  const prompt = (input.value || "").trim();
  if (!prompt) return;

  appendMessage("user", prompt);
  input.value = "";
  setTyping(true);
  addToHistory("user", prompt);

  // agar rasm ham yubormoqchi bo'lsangiz, bu yerga URL bering
  const reply = await askAI(prompt /*, imageUrl */);

  setTyping(false);
  if (reply) {
    await typeWriter(reply, 8);
    addToHistory("assistant", reply);
  }
}

function newChat() { chat.innerHTML = ""; input.focus(); }
function clearHistory() { localStorage.removeItem(LS_KEY); chat.innerHTML = ""; }

sendBtn.addEventListener("click", handleSend);
input.addEventListener("keydown", (e) => { if (e.key === "Enter") handleSend(); });
newChatBtn.addEventListener("click", newChat);
clearBtn.addEventListener("click", clearHistory);

renderHistory();
