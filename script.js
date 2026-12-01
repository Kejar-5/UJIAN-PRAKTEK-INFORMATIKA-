// ==========================================
// KONFIGURASI (Bisa diubah sesuai selera)
// ==========================================
const CONFIG = {
  maxAttempts: 3,               // Jumlah maksimal salah sebelum jumpscare
  jumpscareDurationMs: 2500,    // Lama jumpscare muncul (2.5 detik)
  autoEnterSeconds: 20,         // Waktu tunggu kunci jawaban sebelum masuk dashboard (20 detik)
  
  // Opsional: Isi path/URL jika punya gambar/suara jumpscare sendiri.
  // Jika dikosongkan (""), script otomatis pakai wajah seram SVG & suara teriakan bawaan!
  jumpscareImageUrl: "",        // Contoh: "assets/hantu.jpg"
  jumpscareSoundUrl: ""         // Contoh: "assets/teriakan.mp3"
};

// Daftar tebak-tebakan aneh & susah ketebak
const RIDDLES = [
  {
    question: "Ikan apa yang matanya banyak banget tapi nggak pernah pakai kacamata?",
    answers: ["ikan teri sekilo", "teri sekilo", "ikan teri"]
  },
  {
    question: "Kenapa zombie kalau nyerang selalu rame-rame dan jalannya sempoyongan?",
    answers: ["karena kalau sendiri namanya zomblo", "zomblo", "karena zomblo"]
  },
  {
    question: "Aku selalu datang tapi nggak pernah sampai-sampai. Ditunggu orang malas, dibenci orang rajin. Siapakah aku?",
    answers: ["besok", "hari esok"]
  },
  {
    question: "Aku punya leher tapi nggak punya kepala, punya dua tangan tapi nggak punya jari. Siapakah aku?",
    answers: ["baju", "kaos", "kemeja"]
  },
  {
    question: "Jam berapa yang paling bikin pusing karena nggak pernah ada di dinding maupun HP?",
    answers: ["jam terbang", "jam karet"]
  }
];

// ==========================================
// LOGIKA UTAMA (Jangan diubah jika tidak perlu)
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
  // Pilih 1 tebak-tebakan secara acak
  const selectedRiddle = RIDDLES[Math.floor(Math.random() * RIDDLES.length)];
  let failedAttempts = 0;
  let isLockedOut = false;

  // Kunci scroll dashboard di belakang
  const originalOverflow = document.body.style.overflow;
  document.body.style.overflow = "hidden";

  // Inject CSS
  const style = document.createElement("style");
  style.textContent = `
    #gate-overlay {
      position: fixed;
      inset: 0;
      z-index: 999999;
      background: radial-gradient(circle at center, #1a1a2e 0%, #090910 100%);
      color: #ffffff;
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      transition: opacity 0.6s ease;
    }
    #gate-box {
      background: rgba(25, 25, 40, 0.95);
      border: 2px solid #3a3a5c;
      border-radius: 16px;
      padding: 30px;
      max-width: 460px;
      width: 100%;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.8);
      text-align: center;
    }
    #gate-box h2 {
      margin: 0 0 10px;
      font-size: 1.5rem;
      color: #ffbe0b;
    }
    #gate-question {
      font-size: 1.1rem;
      line-height: 1.5;
      margin: 18px 0;
      color: #e2e8f0;
    }
    #gate-attempts {
      font-size: 0.9rem;
      color: #ff6b6b;
      margin-bottom: 14px;
      font-weight: bold;
    }
    #gate-input {
      width: 100%;
      box-sizing: border-box;
      padding: 12px 15px;
      border-radius: 8px;
      border: 1px solid #4a4a6a;
      background: #0f0f1a;
      color: #fff;
      font-size: 1rem;
      outline: none;
      margin-bottom: 12px;
    }
    #gate-input:focus {
      border-color: #ffbe0b;
    }
    #gate-btn {
      width: 100%;
      padding: 12px;
      border: none;
      border-radius: 8px;
      background: #ffbe0b;
      color: #111;
      font-weight: bold;
      font-size: 1rem;
      cursor: pointer;
      transition: transform 0.1s, background 0.2s;
    }
    #gate-btn:hover {
      background: #ffd147;
    }
    #gate-btn:active {
      transform: scale(0.98);
    }
    #gate-feedback {
      margin-top: 12px;
      font-size: 0.95rem;
      min-height: 22px;
    }
    .shake-box {
      animation: boxShake 0.4s ease;
    }
    @keyframes boxShake {
      0%, 100% { transform: translateX(0); }
      20% { transform: translateX(-10px); }
      40% { transform: translateX(10px); }
      60% { transform: translateX(-8px); }
      80% { transform: translateX(8px); }
    }

    /* JUMPSCARE LAYER */
    #jumpscare-layer {
      position: fixed;
      inset: 0;
      z-index: 1000000;
      background: #000;
      display: none;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }
    #jumpscare-layer.active {
      display: flex;
      animation: bgPulse 0.18s infinite alternate;
    }
    #jumpscare-content {
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      animation: jumpscareZoom 0.15s ease-out forwards, jumpscareShake 0.08s infinite;
    }
    #jumpscare-content img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    @keyframes bgPulse {
      from { background-color: #000000; }
      to { background-color: #3a0000; }
    }
    @keyframes jumpscareZoom {
      from { transform: scale(0.2); }
      to { transform: scale(1.15); }
    }
    @keyframes jumpscareShake {
      0% { transform: scale(1.15) translate(0, 0) rotate(0deg); }
      25% { transform: scale(1.18) translate(-14px, 10px) rotate(-2deg); }
      50% { transform: scale(1.14) translate(14px, -12px) rotate(2deg); }
      75% { transform: scale(1.19) translate(-10px, -10px) rotate(-1deg); }
      100% { transform: scale(1.15) translate(12px, 12px) rotate(1deg); }
    }

    /* KOTAK KUNCI JAWABAN */
    .answer-key-box {
      background: #14281d;
      border: 2px dashed #2ec4b6;
      padding: 15px;
      border-radius: 10px;
      margin: 16px 0;
    }
    .answer-key-text {
      font-size: 1.3rem;
      font-weight: bold;
      color: #2ec4b6;
      text-transform: uppercase;
      letter-spacing: 1px;
    }
    .countdown-text {
      color: #ffd166;
      font-weight: bold;
      margin-top: 10px;
      font-size: 1rem;
    }
  `;
  document.head.appendChild(style);

  // Buat elemen HTML Overlay & Jumpscare
  const overlay = document.createElement("div");
  overlay.id = "gate-overlay";
  overlay.innerHTML = `
    <div id="gate-box">
      <h2>🔒 Tebak-Tebakan Sebelum Masuk</h2>
      <p style="font-size:0.85rem; color:#94a3b8; margin:0;">
        Jawab pertanyaan aneh ini untuk membuka dashboard!
      </p>
      <div id="gate-question">"${selectedRiddle.question}"</div>
      <div id="gate-attempts">Sisa kesempatan: ${CONFIG.maxAttempts}x</div>
      <form id="gate-form">
        <input type="text" id="gate-input" placeholder="Ketik jawabanmu di sini..." autocomplete="off" required />
        <button type="submit" id="gate-btn">Jawab & Masuk</button>
      </form>
      <div id="gate-feedback"></div>
    </div>
  `;

  const jumpscareLayer = document.createElement("div");
  jumpscareLayer.id = "jumpscare-layer";
  jumpscareLayer.innerHTML = `
    <div id="jumpscare-content">
      ${
        CONFIG.jumpscareImageUrl
          ? `<img src="${CONFIG.jumpscareImageUrl}" alt="Jumpscare" />`
          : getCreepyFaceSVG()
      }
    </div>
  `;

  document.body.appendChild(overlay);
  document.body.appendChild(jumpscareLayer);

  const gateBox = document.getElementById("gate-box");
  const gateForm = document.getElementById("gate-form");
  const gateInput = document.getElementById("gate-input");
  const gateAttempts = document.getElementById("gate-attempts");
  const gateFeedback = document.getElementById("gate-feedback");

  gateInput.focus();

  // Event Submit Jawaban
  gateForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (isLockedOut) return;

    const userAnswer = gateInput.value.trim().toLowerCase();
    const isCorrect = selectedRiddle.answers.some((ans) => userAnswer === ans.toLowerCase());

    if (isCorrect) {
      gateFeedback.style.color = "#2ec4b6";
      gateFeedback.textContent = "✅ Benar! Selamat masuk ke dashboard...";
      setTimeout(unlockDashboard, 600);
    } else {
      failedAttempts++;
      const remaining = CONFIG.maxAttempts - failedAttempts;

      // Efek getar pada kotak pertanyaan
      gateBox.classList.remove("shake-box");
      void gateBox.offsetWidth;
      gateBox.classList.add("shake-box");

      if (remaining > 0) {
        gateAttempts.textContent = `Sisa kesempatan: ${remaining}x`;
        gateFeedback.style.color = "#ff6b6b";
        gateFeedback.textContent = "❌ Salah! Coba pikir lagi yang aneh-aneh...";
        gateInput.value = "";
        gateInput.focus();
      } else {
        // GAGAL 3 KALI -> JUMPSCARE!
        isLockedOut = true;
        gateAttempts.textContent = "Sisa kesempatan: 0x (HABIS!)";
        triggerJumpscare();
      }
    }
  });

  // Fungsi memicu Jumpscare + Suara
  function triggerJumpscare() {
    jumpscareLayer.classList.add("active");
    playScarySound();

    setTimeout(() => {
      jumpscareLayer.classList.remove("active");
      showAnswerKeyAndCountdown();
    }, CONFIG.jumpscareDurationMs);
  }

  // Fungsi menampilkan Kunci Jawaban & Hitung Mundur 20 Detik
  function showAnswerKeyAndCountdown() {
    const mainAnswer = selectedRiddle.answers[0];
    let secondsLeft = CONFIG.autoEnterSeconds;

    gateBox.innerHTML = `
      <h2 style="color:#ff6b6b;">👻 Kena Mental Kan?!</h2>
      <p style="color:#cbd5e1; font-size:0.95rem;">
        Karena sudah 3 kali gagal, nih dikasih kunci jawabannya biar langsung masuk dashboard:
      </p>
      <div class="answer-key-box">
        <div style="font-size:0.8rem; color:#94a3b8; margin-bottom:4px;">KUNCI JAWABAN:</div>
        <div class="answer-key-text">${mainAnswer}</div>
      </div>
      <div class="countdown-text" id="countdown-label">
        Otomatis masuk dashboard dalam ${secondsLeft} detik...
      </div>
      <button id="fast-enter-btn" style="
        margin-top: 15px;
        width: 100%;
        padding: 12px;
        border: none;
        border-radius: 8px;
        background: #2ec4b6;
        color: #0b132b;
        font-weight: bold;
        font-size: 1rem;
        cursor: pointer;
      ">Masuk Dashboard Sekarang</button>
    `;

    const countdownLabel = document.getElementById("countdown-label");
    const fastEnterBtn = document.getElementById("fast-enter-btn");

    const timer = setInterval(() => {
      secondsLeft--;
      if (secondsLeft > 0) {
        countdownLabel.textContent = `Otomatis masuk dashboard dalam ${secondsLeft} detik...`;
      } else {
        clearInterval(timer);
        unlockDashboard();
      }
    }, 1000);

    fastEnterBtn.addEventListener("click", () => {
      clearInterval(timer);
      unlockDashboard();
    });
  }

  // Fungsi membuka Dashboard
  function unlockDashboard() {
    overlay.style.opacity = "0";
    document.body.style.overflow = originalOverflow;
    setTimeout(() => {
      overlay.remove();
      jumpscareLayer.remove();
    }, 600);
  }

  // Fungsi Suara Seram (Pakai MP3 jika ada, atau sintetis Web Audio API yang bikin kaget)
  function playScarySound() {
    if (CONFIG.jumpscareSoundUrl) {
      const audio = new Audio(CONFIG.jumpscareSoundUrl);
      audio.volume = 1.0;
      audio.play().catch(() => synthesizeScream());
      return;
    }
    synthesizeScream();
  }

  function synthesizeScream() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const duration = CONFIG.jumpscareDurationMs / 1000;

      // Master gain (volume keras)
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.95, now);
      masterGain.gain.exponentialRampToValueAtTime(0.01, now + duration);
      masterGain.connect(ctx.destination);

      // Distorsi kasar agar suara makin mengerikan
      const shaper = ctx.createWaveShaper();
      const curve = new Float32Array(256);
      for (let i = 0; i < 256; i++) {
        const x = (i * 2) / 256 - 1;
        curve[i] = ((3 + 40) * x * 20 * (Math.PI / 180)) / (Math.PI + 40 * Math.abs(x));
      }
      shaper.curve = curve;
      shaper.connect(masterGain);

      // 1. Jeritan melengking frekuensi tinggi
      const osc1 = ctx.createOscillator();
      osc1.type = "sawtooth";
      osc1.frequency.setValueAtTime(680, now);
      osc1.frequency.exponentialRampToValueAtTime(1450, now + 0.15);
      osc1.frequency.linearRampToValueAtTime(920, now + 0.6);
      osc1.frequency.exponentialRampToValueAtTime(320, now + duration);

      // 2. Suara geraman berat / disonan
      const osc2 = ctx.createOscillator();
      osc2.type = "square";
      osc2.frequency.setValueAtTime(110, now);
      osc2.frequency.linearRampToValueAtTime(75, now + duration);

      // 3. White Noise (suara statis keras bikin kaget)
      const bufferSize = ctx.sampleRate * duration;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }
      const whiteNoise = ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;

      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = "bandpass";
      noiseFilter.frequency.setValueAtTime(1600, now);

      osc1.connect(shaper);
      osc2.connect(shaper);
      whiteNoise.connect(noiseFilter);
      noiseFilter.connect(shaper);

      osc1.start(now);
      osc2.start(now);
      whiteNoise.start(now);

      osc1.stop(now + duration);
      osc2.stop(now + duration);
      whiteNoise.stop(now + duration);
    } catch (err) {
      console.warn("Audio jumpscare gagal diputar:", err);
    }
  }

  // Wajah Hantu SVG bawaan (jika tidak pakai gambar eksternal)
  function getCreepyFaceSVG() {
    return `
      <svg viewBox="0 0 300 300" style="width:90vmin; height:90vmin; filter: drop-shadow(0 0 25px red);">
        <!-- Kepala pucat -->
        <ellipse cx="150" cy="150" rx="105" ry="130" fill="#d8dcd6" stroke="#111" stroke-width="6"/>
        <!-- Bayangan mata -->
        <ellipse cx="105" cy="120" rx="34" ry="28" fill="#050505"/>
        <ellipse cx="195" cy="120" rx="34" ry="28" fill="#050505"/>
        <!-- Bola mata merah menyala -->
        <circle cx="105" cy="120" r="8" fill="#ff0000"/>
        <circle cx="195" cy="120" r="8" fill="#ff0000"/>
        <circle cx="105" cy="120" r="2.5" fill="#ffffff"/>
        <circle cx="195" cy="120" r="2.5" fill="#ffffff"/>
        <!-- Hidung -->
        <polygon points="150,145 138,175 162,175" fill="#111"/>
        <!-- Mulut menganga lebar -->
        <ellipse cx="150" cy="222" rx="45" ry="48" fill="#000"/>
        <!-- Gigi runcing -->
        <polygon points="118,195 128,215 138,192" fill="#e5e5e5"/>
        <polygon points="140,190 150,218 160,190" fill="#e5e5e5"/>
        <polygon points="162,192 172,215 182,195" fill="#e5e5e5"/>
        <polygon points="122,250 132,230 142,253" fill="#e5e5e5"/>
        <polygon points="158,253 168,230 178,250" fill="#e5e5e5"/>
      </svg>
    `;
  }
});
