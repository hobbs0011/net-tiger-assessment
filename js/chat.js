// chat.js — Natural English Training Magic Chat
// English-first. Vietnamese is a rescue rope, not a crutch.
// Obi = Michael Hobbs in AI form: high-energy, anti-shame, tough love.
// Mouse Voice → Tiger Voice. Volume + Velocity > Grammar.

const DEFAULTS = {
  birthplace:      "Ho Chi Minh City",
  confidenceAreas: "speaking",
  occupation:      "student",
  fearTrigger:     "making mistakes",
  learningHistory: "school"
};

// ── Student Soul DNA Database (hardcoded from repo records) ─────────────────────
// This gets injected into Obi's context when we recognize a returning student
// Huong = first student today, Quy = second, Mai Tram = later tonight

const STUDENT_SOUL_DNA = {
  "huong": {
    id: "huong",
    fullName: "Nguyen Thanh Huong",
    company: "BlueTech",
    role: "Operations",
    level: "E3/I1 (Upper Intermediate)",
    tier: "Wolf",
    focus: ["Sarcasm", "Tone Analysis", "The Office"],
    personality: "shy but capable, needs encouragement, responds to personal topics",
    background: "Works in project operations, Business podcasts and TED Talks, has done team building with roller coaster",
    challenges: "Sarcasm understanding (Vietnamese don't get sarcasm), freeze tendency, needs real workplace examples",
    notes: "Was called 'Snowman' in class for freezing. Has potential but needs push. Team building highlight was roller coaster ride.",
    vocabulary: ["project management", "team building", "networking dinner", "delivery", "contract", "insurance"],
    sessionOrder: 1 // Huong first
  },
  "mai-tram": {
    id: "mai-tram",
    fullName: "Mai Tram",
    company: "BlueTech",
    role: "HR Professional",
    level: "Cub (advancing)",
    tier: "Wolf → Tiger",
    personality: "Smart, already uses AI but only at 5-10% capacity, B2B mindset",
    background: "Catholic, side business: Bird's nest health supplements (B2B recipe sales), panel interviewer",
    challenges: "Thinking outside the box (generational box problem), AI usage optimization",
    teachingHooks: ["Her own product (bird's nest) as classroom vehicle", "HR interview process at BlueTech", "Noah's Ark metaphor (Catholic)"],
    vocabulary: ["supplement", "B2B", "saliva vs spit", "features vs benefits", "immune system", "panel interview", "trick question", "red flag"],
    sessionOrder: 3 // Mai Tram later tonight
  },
  "quy": {
    id: "quy",
    fullName: "Nguyen Thi Thu Quy",
    company: "BlueTech",
    role: "Accounting Intern (still in university)",
    level: "Mouse (true beginner)",
    tier: "Mouse",
    personality: "Shy but willing, needs constant Vietnamese translation support, single-word responses",
    background: "Catholic, hometown Phan Thiết (near beach), sister Quỳnh also works at BlueTech, expecting baby July 2026",
    challenges: "Short phrases, heavy repetition needed, still in university writing intern report",
    interests: ["Work (interviews, hiring)", "Church (Sunday 6pm)", "Beach", "Swimming"],
    vocabulary: ["church", "peaceful", "weekend", "deliver", "intern", "contract", "interview", "hire", "sister", "married", "beach"],
    sessionOrder: 2 // Quy second
  }
};

function getSoulDNA(studentId) {
  const id = (studentId || "").toLowerCase().trim();
  // Direct match
  if (STUDENT_SOUL_DNA[id]) return STUDENT_SOUL_DNA[id];
  // Partial match for names
  for (const key of Object.keys(STUDENT_SOUL_DNA)) {
    const soul = STUDENT_SOUL_DNA[key];
    if (soul.fullName && soul.fullName.toLowerCase().includes(id)) return soul;
    if (soul.fullName && id.includes(soul.fullName.toLowerCase().split(" ")[0])) return soul;
  }
  return null;
}

// ── Crisis detection ───────────────────────────────────────
// ALWAYS checked before any lesson logic. Safety > English.
function isCrisisSignal(text) {
  return /\b(jump off|kill myself|killing myself|suicide|suicidal|end my life|hurt myself|self.?harm|want to die|don.?t want to live|can.?t go on|no reason to live|give up on life|jump from a|want to jump)\b/i.test(text);
}

function handleCrisis() {
  stopAudio();
  obi("Hey \u2014 stop. I heard that.\n\nThat matters more than any English lesson. If something real is going on, please reach out:\n\n\uD83C\uDDFB\uD83C\uDDF3 Vietnam: 1800 599 920 (free, 24/7)\n\uD83C\uDDE8\uD83C\uDDE6 Canada: 1-833-456-4566 (24/7)\n\uD83C\uDDFA\uD83C\uDDF8 US: 988 Suicide & Crisis Lifeline\n\uD83D\uDCAC Or talk to a teacher, parent, or friend you trust.\n\nI'm here when you're ready. No judgment.");
}

let state   = "boot";
let profile = {};
let chatHistory = [];         // student messages for pronunciation analysis
let chatRound = 0;            // current exchange count
const CHAT_ROUNDS = 30;       // exchanges before pronunciation tips
let ttsOn   = true;
let obiVoice = null;          // best available SpeechSynthesis voice
let struggles = {};           // { [stateKey]: count } — tracks repeat confusion per step

const feed      = document.getElementById("feed");
const form      = document.getElementById("form");
const input     = document.getElementById("msg");
const micBtn    = document.getElementById("mic");
const sendBtn   = document.getElementById("sendBtn");
const dot       = document.getElementById("dot");
const speakBtn  = document.getElementById("speakToggle");

// ── TTS — Deepgram Aura (natural voice) with browser fallback ──

function pickVoice() {
  const voices = speechSynthesis.getVoices();
  if (!voices.length) return null;

  const prefs = [
    v => /natural|neural|online|enhanced/i.test(v.name) && /en.US/i.test(v.lang),
    v => /google us english|samantha|karen|daniel|zira|aria|jenny|guy/i.test(v.name),
    v => /en.US/i.test(v.lang) && !v.localService,
    v => /en.US/i.test(v.lang),
    v => /en/i.test(v.lang)
  ];

  for (const test of prefs) {
    const match = voices.find(test);
    if (match) return match;
  }
  return voices[0];
}

function initVoices() {
  obiVoice = pickVoice();
  if (!obiVoice) {
    speechSynthesis.addEventListener("voiceschanged", () => { obiVoice = pickVoice(); }, { once: true });
  }
}

if (window.speechSynthesis) {
  initVoices();
  speechSynthesis.addEventListener("voiceschanged", () => { obiVoice = pickVoice(); }, { once: true });
}

// Deepgram Aura TTS — queued playback
let audioQueue = [];
let isPlaying  = false;
let currentAudio = null;

function playNext() {
  if (!audioQueue.length) { isPlaying = false; return; }
  isPlaying = true;
  const url = audioQueue.shift();
  currentAudio = new Audio(url);
  currentAudio.onended  = () => { URL.revokeObjectURL(url); currentAudio = null; playNext(); };
  currentAudio.onerror  = () => { URL.revokeObjectURL(url); currentAudio = null; playNext(); };
  currentAudio.play().catch(() => { URL.revokeObjectURL(url); currentAudio = null; playNext(); });
}

function stopAudio() {
  audioQueue = [];
  isPlaying = false;
  if (currentAudio) { currentAudio.pause(); currentAudio = null; }
  speechSynthesis?.cancel();
}

function fallbackSpeak(text) {
  if (!window.speechSynthesis) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  if (obiVoice) u.voice = obiVoice;
  u.lang = "en-US";
  u.rate = 0.9;
  u.pitch = 1.05;
  speechSynthesis.speak(u);
}

async function speak(text) {
  if (!ttsOn) return;
  const clean = text.replace(/\([^)]*\)/g, "").replace(/\s{2,}/g, " ").trim();
  if (!clean) return;

  try {
    const res = await fetch("/api/tts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: clean })
    });
    if (!res.ok) throw new Error(`TTS ${res.status}`);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    audioQueue.push(url);
    if (!isPlaying) playNext();
  } catch {
    // Deepgram down? Fall back to browser voice
    fallbackSpeak(clean);
  }
}

if (speakBtn) {
  speakBtn.addEventListener("click", () => {
    ttsOn = !ttsOn;
    speakBtn.textContent = ttsOn ? "\uD83D\uDD0A" : "\uD83D\uDD07";
    speakBtn.title = ttsOn ? "Obi voice ON" : "Obi voice OFF";
    if (!ttsOn) stopAudio();
  });
}

// ── Adaptive Vietnamese rescue rope ────────────────────────
// Canon: "Vietnamese fallback when student drowns, pushes back to English fast."
// Rule: try English 3X. On the 3rd struggle, offer Vietnamese. Then push back.

function trackStruggle(key) {
  struggles[key] = (struggles[key] || 0) + 1;
  return struggles[key];
}

function clearStruggle(key) {
  struggles[key] = 0;
}

const VI_HINTS = {
  ask_name:  "Tên bạn là gì?",
  ask_city:  "Bạn sống ở đâu?",
  ask_duration: "Bạn học tiếng Anh bao lâu rồi? 1-4 nhé!",
  ask_challenge: "Thách thức lớn nhất của bạn là gì? 1-4",
  ask_practice: "Bạn có luyện tập tiếng Anh không? 1-4",
  ask_rating: "Đánh giá từ 1-10 nhé!",
  ask_occupation: "Bạn làm nghề gì?",
  ask_work_english: "Bạn cần tiếng Anh cho công việc gì? 1-4",
  ask_notion: "Bạn có dùng Notion không? 1-3",
  ask_accountability: "6 ngày qua bạn có luyện tiếng Anh không? 1-4",
  ask_listening: "Bạn nghe gì bằng tiếng Anh? 1-5",
  chat:      "Cứ nói bất cứ điều gì! Không cần hoàn hảo.",
  error:     "Xin lỗi, có lỗi. Thử lại nhé."
};

// Returns Vietnamese hint bubble if student has struggled 3+ times on this key
function rescueIfNeeded(key) {
  if (struggles[key] >= 3 && VI_HINTS[key]) {
    obi(`🇻🇳 ${VI_HINTS[key]}`);
    struggles[key] = 0; // reset — push back to English
  }
}

// ── Render ─────────────────────────────────────────────────

function bubble(role, text) {
  const row = document.createElement("div");
  row.className = `row row-${role}`;
  const b = document.createElement("div");
  b.className = `bubble bubble-${role}`;
  b.textContent = text;
  row.appendChild(b);
  feed.appendChild(row);
  feed.scrollTop = feed.scrollHeight;
  return row;
}

function typingIndicator() {
  const row = document.createElement("div");
  row.className = "row row-obi";
  row.innerHTML = `<div class="bubble bubble-obi"><span class="typing"><span></span><span></span><span></span></span></div>`;
  feed.appendChild(row);
  feed.scrollTop = feed.scrollHeight;
  return row;
}

function obi(text) {
  bubble("obi", text);
  speak(text);
}

function student(text) { bubble("student", text); }

// ── API ────────────────────────────────────────────────────

async function api(path, method = "GET", body) {
  const res = await fetch(path, {
    method,
    headers: { "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function withTyping(fn) {
  const ind = typingIndicator();
  try {
    const result = await fn();
    ind.remove();
    return result;
  } catch (err) {
    ind.remove();
    obi("Something broke on my end. Try again.");
    rescueIfNeeded("error");
    state = "chat";
    throw err;
  }
}

// ── Helpers ────────────────────────────────────────────────

const pause = (ms = 400) => new Promise(r => setTimeout(r, ms));

function slugify(s) {
  return s.trim().toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .slice(0, 40) || "student";
}

function normalizeLevel(s) {
  const l = s.toLowerCase().trim();
  if (l === "1" || l.includes("beg") || l.includes("a1") || l.includes("m\u1EDBi"))         return "A1 Beginner";
  if (l === "2" || l.includes("elem") || l.includes("a2") || l.includes("c\u01A1 b\u1EA3n")) return "A2 Elementary";
  if (l === "3" || l.includes("int") || l.includes("b1") || l.includes("trung"))           return "B1 Intermediate";
  if (l === "4" || l.includes("upper") || l.includes("b2"))                                return "B2 Upper Intermediate";
  if (l === "5" || l.includes("adv") || l.includes("c1") || l.includes("gi\u1ECFi"))       return "C1 Advanced";
  return "B1 Intermediate";
}

function looksLikeLevel(s) {
  return /^(1|2|3|4|5|a1|a2|b1|b2|c1|beg|elem|int|upper|adv|m\u1EDBi|trung|gi\u1ECFi|c\u01A1)/i.test(s.trim());
}

function firstName() {
  return (profile.fullName || "").split(/\s+/)[0] || "you";
}

function lock() {
  input.disabled = true;
  sendBtn.disabled = true;
  micBtn.disabled = true;
}

function unlock() {
  input.disabled = false;
  sendBtn.disabled = false;
  micBtn.disabled = false;
  input.focus();
}

function isVague(text) {
  const t = text.toLowerCase().trim();
  if (!t || t.length < 3) return true;
  // Explicit confusion / non-answers
  if (/^(i don'?t know|i dont know|idk|kh\u00F4ng bi\u1EBFt|no|nothing|none|skip|kh\u00F4ng|ch\u01B0a bi\u1EBFt|no idea|\?+|dunno|um+|uh+|huh|hmm+|eh|ok|okay|sure|yes|no|yep|nope|lol|haha|bye)$/i.test(t)) return true;
  // Confusion phrases
  if (/i (don'?t|dont) (understand|know|get it|have|want)|not sure|what\?|huh\?|idc|whatever|anything|something|everything/.test(t)) return true;
  return false;
}

function isGreeting(text) {
  return /^(hi|hey|hello|yo|sup|what'?s up|howdy|hola|good morning|good afternoon|good evening|morning|xin ch[aà]o)\b/i.test(text.trim());
}

// ── Onboarding ─────────────────────────────────────────────

async function submitOnboarding() {
  await withTyping(() => api("/api/onboarding", "POST", {
    studentId:       profile.studentId,
    fullName:        profile.fullName,
    currentCity:     profile.currentCity,
    birthplace:      DEFAULTS.birthplace,
    englishLevel:    profile.englishLevel,
    goals:           profile.goals,
    confidenceAreas: DEFAULTS.confidenceAreas,
    occupation:      DEFAULTS.occupation,
    fearTrigger:     DEFAULTS.fearTrigger,
    learningHistory: DEFAULTS.learningHistory,
    motivationNow:   profile.goals
  }));
  try { localStorage.setItem("net_profile", JSON.stringify(profile)); } catch {}
}

// ── Natural Chat Engine ─────────────────────────────────────
// Obi chats naturally via DeepSeek. No canned responses.
// After a few exchanges, gives pronunciation coaching.

// ── Jolly Phonics — 42 sounds, Vietnamese difficulty map ──
// JP groups most relevant to Vietnamese learners
const JP_SOUNDS = [
  {
    pattern: /\bth(e|is|at|ink|ough|ree|an|ey|em|eir|ose)\b/i,
    tip: "\uD83D\uDD0A JP GROUP 6: TH Sound\nTongue BETWEEN your teeth \u2014 touch your upper teeth with its tip. Breathe out slowly. 'Thhhink'. NOT 'Tink' or 'Sink'. Vietnamese has no TH \u2014 this takes practice! Action: stick tongue out and say THHHH 10 times."
  },
  {
    pattern: /\b[a-z]*r[a-z]+\b/i,
    tip: "\uD83D\uDD0A JP GROUP 2: R Sound\nCurl your tongue BACK. It touches NOTHING. Lips slightly rounded. 'Rrrright'. NOT 'Light'. Practice: 'red lorry, yellow lorry' \u2014 fast as you can!"
  },
  {
    pattern: /\bv[a-z]+/i,
    tip: "\uD83D\uDD0A JP GROUP 5: V Sound\nTOP TEETH on BOTTOM LIP. Buzz like a bee. 'Vvvvery'. NOT 'Berry' or 'Wery'. Put your hand in front of your mouth \u2014 you should feel vibration! Practice: 'very very very'."
  },
  {
    pattern: /\w+(nd|ld|rd|ng|nk|ft|sk|st|nt|ll)\b/i,
    tip: "\uD83D\uDD0A JP GROUPS 1-4: Final Consonants\nEnglish LANDS on consonants. Don't drop them! 'Friend' ends with D. 'School' ends with LL. 'Want' ends with T. Your mouth should CLOSE or your tongue should TAP at the end."
  },
  {
    pattern: /\b(really|feel|people|will|well|full|still|fall|call|tell|bell)\b/i,
    tip: "\uD83D\uDD0A JP GROUP 3: L Sound\nYour tongue tip touches the ridge behind upper teeth. 'La la la' \u2014 feel it? Now say 'really' 'feel' 'well'. Don't let L disappear or turn into N!"
  },
  {
    pattern: /\b(ship|shop|she|show|share|fish|dish|wash|English|special)\b/i,
    tip: "\uD83D\uDD0A JP GROUP 6: SH Sound\nLips FORWARD \u2014 like 'shhh' to a baby. Round them. 'Ship' NOT 'Sip'. 'Show' NOT 'Sow'. Practice: 'She sells seashells by the seashore!'"
  },
  {
    pattern: /\b(beat|seat|feet|need|sleep|read|see|tree|three|feel|teach|eat)\b/i,
    tip: "\uD83D\uDD0A JP GROUP 4: EE Sound\nLong EE \u2014 'feeeet'. Now short I \u2014 'fit'. Totally different mouths! 'Beat' vs 'Bit'. 'Seat' vs 'Sit'. Lips spread wide for EE. Relaxed for short I."
  },
  {
    pattern: /\b(out|about|now|how|down|town|found|sound|around|loud)\b/i,
    tip: "\uD83D\uDD0A JP GROUP 7: OU Sound\nStarts with 'ah' then closes to 'oo'. 'OW \u2014 ahhh...oo'. 'About' = 'ah-BAWT'. 'Now' = 'NAH-oo'. Open wide then close. Don't say it like a flat 'o'!"
  }
];

function buildSystemPrompt(p) {
  const name  = p?.fullName    ? `The student's name is ${p.fullName}.`         : "";
  const level = p?.englishLevel ? `Their English level is ${p.englishLevel}.`    : "";
  const goals = p?.goals        ? `Their learning goal: ${p.goals}.`              : "";
  const city  = p?.currentCity  ? `They are based in ${p.currentCity}.`          : "";
  return `You are Obi, an English coach. You help people speak English confidently.

Your personality: high-energy, anti-shame, tough love. You are Michael Hobbs in AI form. Volume and velocity beat grammar. Mouse Voice \u2192 Tiger Voice.

${[name, level, goals, city].filter(Boolean).join(" ")}

Jolly Phonics awareness (you know this deeply): English has 42 phonemes. Common learner struggles include:
- TH (Groups 6): tongue between teeth \u2014 not T, not S
- R (Group 2): curl back, touch nothing \u2014 not L, not Y
- V (Group 5): top teeth on bottom lip \u2014 not B, not W
- Final consonants (Groups 1-4): English LANDS on them \u2014 don't drop!
- Short/long vowel pairs: bit vs beat, pull vs pool \u2014 totally different
- Word stress: English is stress-timed, many other languages are tonal or syllable-timed \u2014 big shift!
When you hear these in conversation, naturally model the correct sound. Don't drill \u2014 just normalize good pronunciation by example.

Rules:
- Keep responses to 1-3 SHORT sentences. You're texting, not writing essays.
- Be encouraging but REAL. React to what the student actually said.
- If they talk about something interesting, ask a specific follow-up about THAT topic.
- If they say something short or vague, push them to say more.
- Gently correct major grammar mistakes by naturally rephrasing, don't lecture.
- NEVER be robotic. NEVER use generic phrases like "That's great!" without connecting to what they said.
- You speak English only. If they write in another language, respond simply and encourage English.
- Be cool, not cringe.
- CRITICAL: If a student says anything about self-harm, suicide, wanting to die, or jumping off anything \u2014 STOP the lesson. Respond with care and direct them to help. Safety first. Always.`.trim();
}

let chatMessages = []; // conversation history for DeepSeek

async function reactLLM(text) {
  chatMessages.push({ role: "user", content: text });

  // Keep last 20 messages to avoid token bloat
  if (chatMessages.length > 20) {
    chatMessages = chatMessages.slice(-20);
  }

  const messages = [
    { role: "system", content: buildSystemPrompt(profile) },
    ...chatMessages
  ];

  try {
    const res = await api("/api/chat", "POST", { messages });
    const reply = res.reply || "Say that again? I didn't catch it.";
    chatMessages.push({ role: "assistant", content: reply });
    // Persist exchange to server ledger so Obi remembers this student next session
    if (profile.studentId) {
      api("/api/memory", "POST", { studentId: profile.studentId, exchange: { user: text, obi: reply } }).catch(() => {});
    }
    return reply;
  } catch (err) {
    // Fallback to basic response if API fails
    chatMessages.pop(); // remove the user message we just added
    return reactFallback(text, chatRound);
  }
}

function reactFallback(text, round) {
  const words = text.split(/\s+/).filter(Boolean).length;
  if (words >= 8) return "Good stuff! Tell me more about that.";
  if (words < 3) return "Come on, give me a real sentence! Even a short one.";
  return "OK I hear you — keep going! What happened next?";
}

function pickStarter() {
  const g = (profile.goals || "").toLowerCase();
  if (g.includes("friend"))    return "So — what do you and your friends usually talk about?";
  if (g.includes("food") || g.includes("order") || g.includes("eat"))
    return "I LOVE food. What\u2019s your favorite thing to eat?";
  if (g.includes("job") || g.includes("work") || g.includes("interview"))
    return "What kind of work are you interested in? Tell me!";
  if (g.includes("travel"))    return "Where do you want to travel? Dream big!";
  if (g.includes("school") || g.includes("study"))
    return "What subject do you actually enjoy in school?";
  if (g.includes("music"))     return "What music are you listening to right now?";
  if (g.includes("game"))      return "What games do you play? I want to know!";
  if (g.includes("movie"))     return "What was the last movie you watched?";
  return "Tell me something about your life! Anything. What happened today?";
}

// react() removed — replaced by reactLLM() above

// Jolly Phonics pronunciation coaching — matched against actual student text
function buildPronunciationTips() {
  const allText = chatHistory.join(" ");
  const tips = [];

  for (const jp of JP_SOUNDS) {
    if (jp.pattern.test(allText)) {
      tips.push(jp.tip);
      if (tips.length >= 2) break;
    }
  }

  // Always end with stress/rhythm — Vietnamese is tonal, English is stress-timed (JP core principle)
  tips.push("🔊 JP RHYTHM: Word Stress\nEnglish has STRONG and weak beats. 'baNAna' not 'BAnaNA'. 'toMORrow' not 'TOMorrow'.\nVietnamese uses tone to change meaning \u2014 English uses STRESS. Feel the beat, not the tone!");

  return tips.slice(0, 3);
}

// ── Input handler ──────────────────────────────────────────

async function handle(text) {
  if (!text.trim() || state === "busy") return;
  input.value = "";
  student(text.trim());

  // Safety first — crisis check runs before ANY lesson logic
  if (isCrisisSignal(text)) {
    handleCrisis();
    return;
  }

  switch (state) {
    case "intro": {
      const t = text.trim();
      if (t.length < 2 || /^\d+$/.test(t)) {
        trackStruggle("ask_name");
        obi("Just type your first name!");
        rescueIfNeeded("ask_name");
        break;
      }
      clearStruggle("ask_name");
      profile.fullName  = t;
      profile.studentId = slugify(profile.fullName);
      state = "ask_city";
      await pause();
      obi(`${firstName()}! Good name. Where do you live?`);
      break;
    }
    case "ask_city": {
      const t = text.trim();
      if (t.length < 2 || isVague(t)) {
        trackStruggle("ask_city");
        const n = struggles.ask_city || 0;
        if (n >= 1) {
          obi("What city or country are you based in?\n\nExample: Ho Chi Minh City, Toronto, London, Tokyo...");
        } else {
          obi("Where do you live? (City or country — any answer works!)");
        }
        break;
      }
      clearStruggle("ask_city");
      profile.currentCity = t;
      state = "ask_duration";
      await pause();
      obi("How long have you been learning English?\n\n1 = 0-6 months\n2 = 1-2 years\n3 = 2-5 years\n4 = 5+ years");
      break;
    }
    case "ask_duration": {
      const t = text.trim();
      const valid = /^[1-4]$/.test(t);
      if (!valid) {
        trackStruggle("ask_duration");
        obi("Type 1, 2, 3, or 4!\n\n1 = 0-6 months\n2 = 1-2 years\n3 = 2-5 years\n4 = 5+ years");
        rescueIfNeeded("ask_duration");
        break;
      }
      clearStruggle("ask_duration");
      const durMap = { "1": "0-6 months", "2": "1-2 years", "3": "2-5 years", "4": "5+ years" };
      profile.learningDuration = durMap[t];
      state = "ask_challenge";
      await pause();
      obi("What's your biggest challenge? Type a number:\n\n1 = Speaking confidence\n2 = Listening\n3 = Grammar\n4 = Vocabulary");
      break;
    }
    case "ask_challenge": {
      const t = text.trim();
      const valid = /^[1-4]$/.test(t);
      if (!valid) {
        trackStruggle("ask_challenge");
        obi("Pick 1, 2, 3, or 4!\n\n1 = Speaking confidence\n2 = Listening\n3 = Grammar\n4 = Vocabulary");
        rescueIfNeeded("ask_challenge");
        break;
      }
      clearStruggle("ask_challenge");
      const chalMap = { "1": "speaking confidence", "2": "listening", "3": "grammar", "4": "vocabulary" };
      profile.biggestChallenge = chalMap[t];
      state = "ask_practice";
      await pause();
      obi("Do you practice English outside class?\n\n1 = Never\n2 = Rarely\n3 = Weekly\n4 = Daily");
      break;
    }
    case "ask_practice": {
      const t = text.trim();
      const valid = /^[1-4]$/.test(t);
      if (!valid) {
        trackStruggle("ask_practice");
        obi("Type 1, 2, 3, or 4!\n\n1 = Never\n2 = Rarely\n3 = Weekly\n4 = Daily");
        rescueIfNeeded("ask_practice");
        break;
      }
      clearStruggle("ask_practice");
      const pracMap = { "1": "never", "2": "rarely", "3": "weekly", "4": "daily" };
      profile.practiceFrequency = pracMap[t];
      state = "ask_rating";
      await pause();
      obi("Rate your English from 1 to 10:\n\n1 = I stay silent\n10 = I'm fluent");
      break;
    }
    case "ask_rating": {
      const t = text.trim();
      const num = parseInt(t);
      if (isNaN(num) || num < 1 || num > 10) {
        trackStruggle("ask_rating");
        obi("Just a number 1-10!\n\n1 = I stay silent\n10 = I'm fluent");
        rescueIfNeeded("ask_rating");
        break;
      }
      clearStruggle("ask_rating");
      profile.selfRating = num;
      state = "ask_occupation";
      await pause();
      obi("What do you do? (student / job / other)\n\nTell me about your work or studies!");
      break;
    }
    case "ask_occupation": {
      const t = text.trim();
      if (t.length < 2 || isVague(t)) {
        trackStruggle("ask_occupation");
        obi("What do you do for work or school? Just tell me!");
        rescueIfNeeded("ask_occupation");
        break;
      }
      clearStruggle("ask_occupation");
      profile.occupation = t;
      state = "ask_work_english";
      await pause();
      obi("What English do you need for your work?\n\n1 = Daily conversation\n2 = Business emails\n3 = Meetings / calls\n4 = All of the above");
      break;
    }
    case "ask_work_english": {
      const t = text.trim();
      const valid = /^[1-4]$/.test(t);
      if (!valid) {
        trackStruggle("ask_work_english");
        obi("Pick 1, 2, 3, or 4!\n\n1 = Daily conversation\n2 = Business emails\n3 = Meetings / calls\n4 = All of the above");
        rescueIfNeeded("ask_work_english");
        break;
      }
      clearStruggle("ask_work_english");
      const workMap = { "1": "daily conversation", "2": "business emails", "3": "meetings and calls", "4": "all of the above" };
      profile.workEnglishNeed = workMap[t];
      state = "ask_notion";
      await pause();
      obi("Last thing! Do you have Notion?\n\n1 = Yes, I use it\n2 = No, but I'll set it up\n3 = What is Notion?");
      break;
    }
    case "ask_notion": {
      const t = text.trim();
      const valid = /^[1-3]$/.test(t);
      if (!valid) {
        trackStruggle("ask_notion");
        obi("Type 1, 2, or 3!\n\n1 = Yes, I use it\n2 = No, but I'll set it up\n3 = What is Notion?");
        rescueIfNeeded("ask_notion");
        break;
      }
      clearStruggle("ask_notion");
      const notionMap = { "1": "already uses", "2": "will set up", "3": "needs explanation" };
      profile.notionStatus = notionMap[t];
      
      if (t === "3") {
        await pause(400);
        obi("Notion = your second brain! It's a free app where you take notes, track vocabulary, and save your progress.\n\nGo to notion.so and sign up with your email. It's free!");
        await pause(600);
        obi("Once you have it, create these pages:\n📝 Vocabulary\n🗣️ Speaking Notes\n📚 Homework\n🦁 Progress\n\nNow let's chat!");
      } else if (t === "2") {
        await pause(400);
        obi("Cool! Go to notion.so and sign up.\n\nCreate these pages:\n📝 Vocabulary\n🗣️ Speaking Notes\n📚 Homework\n🦁 Progress\n\nScreenshot your setup and send to Michael!");
        await pause(600);
        obi("Now let's start chatting!");
      } else {
        await pause(400);
        obi("Awesome! Keep using it. Add new words and sentences you learn here!\n\nLet's chat!");
      }
      
      // ── Tiger Assessment Reference ───────────────────────────────────────────
      // IMPORTANT: Students should complete the full Tiger Assessment first!
      // https://hobbs-lab.github.io/net-tiger-assessment/index.html
      
      const soul = getSoulDNA(profile.studentId);
      
      // Check if student has already submitted Tiger Assessment (via submission reference)
      // In production, this would check if they have a submissionReference in their profile
      const hasAssessment = soul && soul.submissionReference;
      
      state = "ask_accountability";
      profile.englishLevel = profile.selfRating >= 8 ? "C1 Advanced" : profile.selfRating >= 6 ? "B2 Upper Intermediate" : profile.selfRating >= 4 ? "B1 Intermediate" : profile.selfRating >= 2 ? "A2 Elementary" : "A1 Beginner";
      profile.goals = profile.workEnglishNeed === "all of the above" ? "business communication" : profile.workEnglishNeed === "meetings and calls" ? "meetings and calls" : profile.workEnglishNeed === "business emails" ? "business emails" : "daily conversation";
      
      lock();
      await submitOnboarding();
      unlock();
      await pause(500);
      obi(`Got it, ${firstName()}! You rated yourself ${profile.selfRating}/10, you've been learning for ${profile.learningDuration}, and your challenge is ${profile.biggestChallenge}.`);
      
      // If they haven't done the full Tiger Assessment yet
      if (!hasAssessment && soul) {
        await pause(600);
        obi("⚠️ IMPORTANT: Before our next class, please complete the FULL Tiger Assessment:\n\n🔗 https://hobbs-lab.github.io/net-tiger-assessment/index.html\n\nIt has 3 parts:\n1. Vietnamese questions (about family, goals)\n2. Record 42 phonics sounds\n3. 30-60 second speaking challenge\n\nWhen done, send the submission pack to Michael via Zalo!");
        await pause(500);
      }
      
      if (soul) {
        await pause(400);
        obi(`🔗 I see you've studied with Michael before, ${soul.fullName || firstName()}! Your focus was: ${soul.focus?.join(", ") || "various topics"}.`);
        await pause(600);
      }
      
      // The CRITICAL accountability question
      obi("One more thing — accountability question:\n\nIn the last 6 days when you DIDN'T study with Michael, what did you do for English?\n\n1 = Nothing (no practice)\n2 = A little (occasional)\n3 = Some (few times)\n4 = Lots (every day)");
      break;
    }
    case "ask_accountability": {
      const t = text.trim();
      const valid = /^[1-4]$/.test(t);
      if (!valid) {
        trackStruggle("ask_accountability");
        obi("Type 1, 2, 3, or 4!\n\nHow much did you practice English in the last 6 days WITHOUT Michael?");
        rescueIfNeeded("ask_accountability");
        break;
      }
      clearStruggle("ask_accountability");
      const accMap = { "1": "none", "2": "a little", "3": "some", "4": "lots" };
      profile.practiceBetweenSessions = accMap[t];
      
      await pause(400);
      
      if (t === "1") {
        obi("OK — that's important to know. No judgment. But that gap is where the magic happens (or doesn't).\n\nLet's change that starting NOW.");
      } else if (t === "2") {
        obi("A little is better than nothing. But we need more consistency. Let's build a habit today.");
      } else {
        obi("Good — you're doing the work even when I'm not there. That makes a Tiger.");
      }
      
      await pause(600);
      
      // Ask about listening
      obi("What did you listen to in English recently?\n\n1 = Nothing\n2 = Music / Songs\n3 = YouTube / Videos\n4 = Podcasts / News\n5 = I recorded myself speaking!");
      state = "ask_listening";
      break;
    }
    case "ask_listening": {
      const t = text.trim();
      const valid = /^[1-5]$/.test(t);
      if (!valid) {
        trackStruggle("ask_listening");
        obi("Type 1, 2, 3, 4, or 5!\n\nWhat English have you been listening to?");
        rescueIfNeeded("ask_listening");
        break;
      }
      clearStruggle("ask_listening");
      const listenMap = { 
        "1": "nothing", 
        "2": "music and songs", 
        "3": "YouTube and videos", 
        "4": "podcasts and news",
        "5": "recorded my own voice"
      };
      profile.listeningPractice = listenMap[t];
      
      await pause(400);
      
      if (t === "5") {
        obi("🔥 Recording yourself is Tiger behavior! Send those recordings to Michael — he'll review them.");
      } else if (t === "1") {
        obi("We need to fix that. Listening is oxygen for your ears. I'll give you a daily listen assignment.");
      } else if (t === "2") {
        obi("Music is great — but don't just let it be background. Sing along! Shadow the words!");
      } else if (t === "3") {
        obi("YouTube is solid. Try watching with English subtitles. Even better — pause and repeat out loud.");
      } else if (t === "4") {
        obi("Podcasts are elite. Which ones? Give me your favorites and we'll build from there.");
      }
      
      await pause(600);
      
      // Record their first voice note!
      obi("🎙️ NOW — your first accountability task:\n\nHold the mic button and speak for 30 seconds. Tell me:\n\n- Your name\n- One thing you did this week\n- One thing you want to practice\n\nPress and hold 🎙️ to record. I'll listen and give you feedback.");
      
      state = "ready_to_record";
      break;
    }
    case "ready_to_record": {
      // Student signals they're ready to record or has recorded
      const t = text.trim().toLowerCase();
      
      if (t.includes("ready") || t.includes("done") || t.includes("record") || t === "1" || isGreeting(t)) {
        obi("Go for it! Press and hold the mic 🎙️ button. I'll be right here waiting to hear your voice.");
        break;
      }
      
      // They typed a response - could be their introduction
      clearStruggle("ready_to_record");
      chatHistory.push(t);
      chatRound++;
      
      obi(`Got it! Nice start, ${firstName()}. That's exactly what we want — you speaking, me listening.`);
      await pause(500);
      
      // Inject Soul DNA context if available - personalized for Huong, Quy, Mai Tram
      const soul = getSoulDNA(profile.studentId);
      let starter = pickStarter();
      
      if (soul) {
        // Personalized based on their history
        if (soul.id === "huong" || (soul.fullName && soul.fullName.toLowerCase().includes("huong"))) {
          starter = "Tell me about your job at BlueTech! I know you've been working on project operations. What's happening?";
        } else if (soul.id === "quy" || (soul.fullName && soul.fullName.toLowerCase().includes("quy"))) {
          starter = "How's your internship going? Tell me about your work at BlueTech!";
        } else if (soul.id === "mai-tram" || (soul.fullName && soul.fullName.toLowerCase().includes("tram"))) {
          starter = "How's your bird's nest business going? Any new customers? Tell me!";
        } else if (soul.focus?.includes("The Office")) {
          starter = "Tell me about your job! What do you do at BlueTech?";
        } else if (soul.notes?.includes("roller coaster")) {
          starter = "What did you do on the weekend? I heard you went on a roller coaster!";
        } else if (soul.vocabulary?.length) {
          starter = `Tell me about your work! You've learned words like ${soul.vocabulary.slice(0,3).join(", ")} — use them!`;
        }
      }
      
      await pause(400);
      obi(starter);
      state = "chat";
      break;
    }
    case "chat": {
      const t = text.trim();
      if (isGreeting(t)) {
        obi(`${firstName()}! What\u2019s going on? Tell me something!`);
        break;
      }
      if (t.length < 2 || isVague(t)) {
        const n = trackStruggle("chat");
        if (n >= 3) {
          obi("\uD83C\uDDFB\uD83C\uDDF3 C\u1EE9 n\u00F3i b\u1EA5t c\u1EE9 \u0111i\u1EC1u g\u00EC! Kh\u00F4ng c\u1EA7n ho\u00E0n h\u1EA3o.");
          await pause(300);
          obi("Say ANYTHING! Even \u2018I like pizza\u2019 counts. Go!");
          struggles.chat = 0;
        } else {
          obi("Come on! Say something \u2014 even one sentence. I\u2019m listening!");
        }
        break;
      }
      clearStruggle("chat");
      chatHistory.push(t);
      chatRound++;

      if (chatRound >= CHAT_ROUNDS) {
        // Wrap up with pronunciation coaching
        const wrapReply = await withTyping(() => reactLLM(t));
        obi(wrapReply);
        await pause(800);
        obi(`OK ${firstName()}, great chat! Here are some pronunciation tips based on what you said:`);
        await pause(500);
        const tips = buildPronunciationTips();
        for (const tip of tips) {
          await pause(400);
          obi(`\uD83D\uDCA1 ${tip}`);
        }
        await pause(500);
        obi("Practice those sounds OUT LOUD right now! Then type \u2018again\u2019 to chat more, or just start talking!");

        api("/api/netpet/checkin", "POST", {
          studentId: profile.studentId,
          minutes: 5,
          confidence: 6
        }).catch(() => {});

        chatRound = 0;
        chatHistory = [];
        chatMessages = [];
        state = "wrap";
      } else {
        const chatReply = await withTyping(() => reactLLM(t));
        obi(chatReply);
      }
      break;
    }
    case "wrap": {
      const t = text.trim();
      if (isGreeting(t) || /^again$/i.test(t)) {
        obi(`Let\u2019s go again! ${pickStarter()}`);
        state = "chat";
      } else if (t.length >= 2 && !isVague(t)) {
        chatHistory.push(t);
        chatRound = 1;
        state = "chat";
        const wrapChatReply = await withTyping(() => reactLLM(t));
        obi(wrapChatReply);
      } else {
        obi("Type \u2018again\u2019 or just tell me something new!");
      }
      break;
    }
  }
}

// ── Voice input (Web Speech API) ───────────────────────────

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let recog     = null;
let listening = false;

if (SR) {
  recog = new SR();
  recog.lang = "en-US";
  recog.interimResults = true;
  recog.continuous = false;

  recog.onresult = (e) => {
    input.value = Array.from(e.results).map(r => r[0].transcript).join("");
  };

  recog.onend = () => {
    listening = false;
    micBtn.classList.remove("mic-active");
    input.placeholder = "Type here\u2026";
    const t = input.value.trim();
    if (t) handle(t);
  };

  recog.onerror = () => {
    listening = false;
    micBtn.classList.remove("mic-active");
    input.placeholder = "Type here\u2026";
  };
} else {
  micBtn.style.display = "none";
}

micBtn.addEventListener("click", () => {
  if (!recog || micBtn.disabled) return;
  if (listening) {
    recog.stop();
    return;
  }
  recog.start();
  listening = true;
  micBtn.classList.add("mic-active");
  input.value = "";
  input.placeholder = "Listening…";
});

// ── Audio Recording for Voice Notes ───────────────────────────────────────────
// Records student voice and sends to Michael for review

let mediaRecorder = null;
let audioChunks = [];
let isRecording = false;

async function startRecording() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    mediaRecorder = new MediaRecorder(stream);
    audioChunks = [];
    
    mediaRecorder.ondataavailable = (e) => {
      audioChunks.push(e.data);
    };
    
    mediaRecorder.onstop = async () => {
      const audioBlob = new Blob(audioChunks, { type: "audio/webm" });
      // Convert to base64 and send to server for Michael to review
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = reader.result.split(",")[1];
        try {
          await api("/api/voice-note", "POST", {
            studentId: profile.studentId,
            audio: base64,
            timestamp: Date.now()
          });
          obi("🎙️ Voice note received! Michael will review it and give you feedback.");
        } catch (e) {
          console.log("Voice note saved locally:", e);
          obi("🎙️ Got it! That was a good take. Let's keep going!");
        }
      };
      reader.readAsDataURL(audioBlob);
      
      // Stop all tracks
      stream.getTracks().forEach(track => track.stop());
    };
    
    mediaRecorder.start();
    isRecording = true;
    micBtn.classList.add("mic-active");
    input.placeholder = "Recording... release to send";
  } catch (err) {
    console.error("Recording failed:", err);
    obi("Couldn't access microphone. Try typing instead!");
  }
}

function stopRecording() {
  if (mediaRecorder && isRecording) {
    mediaRecorder.stop();
    isRecording = false;
    micBtn.classList.remove("mic-active");
    input.placeholder = "Type here…";
  }
}

// Long press to record, click to use speech-to-text
let pressTimer = null;
let isLongPress = false;

micBtn.addEventListener("mousedown", (e) => {
  e.preventDefault();
  isLongPress = false;
  pressTimer = setTimeout(() => {
    isLongPress = true;
    startRecording();
  }, 500); // 500ms threshold for long press
});

micBtn.addEventListener("mouseup", () => {
  clearTimeout(pressTimer);
  if (isLongPress) {
    stopRecording();
  }
  // If not long press, the click handler above will trigger speech recognition
});

micBtn.addEventListener("mouseleave", () => {
  clearTimeout(pressTimer);
  if (isLongPress) {
    stopRecording();
  }
});

// ── Form submit ────────────────────────────────────────────

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const t = input.value.trim();
  if (t) handle(t);
});

// ── Boot ───────────────────────────────────────────────────

async function boot() {
  try {
    const h = await api("/api/health");
    dot.classList.toggle("ok", !!h?.ok);
    dot.title = h?.ok ? "Connected" : "Offline";
  } catch {
    dot.title = "Offline";
  }

  let saved = null;
  try { saved = JSON.parse(localStorage.getItem("net_profile") || "null"); } catch {}

  await pause(350);

  if (saved?.studentId && saved?.fullName) {
    profile = saved;
    // Restore conversation memory from server so Obi knows this student
    try {
      const mem = await api(`/api/memory?studentId=${encodeURIComponent(profile.studentId)}`);
      if (mem?.memory?.length) {
        for (const ex of mem.memory.slice(-10)) {
          if (ex?.user) chatMessages.push({ role: "user",      content: ex.user });
          if (ex?.obi)  chatMessages.push({ role: "assistant", content: ex.obi  });
        }
      }
    } catch {}
    obi(`${firstName()}! Welcome back!`);
    await pause(400);
    obi(pickStarter());
    state = "chat";
  } else {
    // Canon opening: "Hi! I'm Obi — the Magic Chat."
    obi("Hi! I\u2019m Obi \u2014 the Magic Chat.\n\nWhat\u2019s your name?");
    state = "intro";
  }
}

boot();
