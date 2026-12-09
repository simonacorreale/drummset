(() => {
  "use strict";

  const SOUNDS = typeof DRUM_SOUNDS !== "undefined" ? DRUM_SOUNDS : {};
  const MAX_SEC = typeof DURATA_REGISTRAZIONE !== "undefined" ? DURATA_REGISTRAZIONE : 120;
  const IS_FILE = location.protocol === "file:";

  /* =========================================================
     AUDIO — tutto passa da "master", che va sia alle casse
     sia al registratore.
     ========================================================= */
  const AC = window.AudioContext || window.webkitAudioContext;
  const ctx = new AC();
  const master = ctx.createGain();
  master.gain.value = 0.9;
  master.connect(ctx.destination);
  const recDest = ctx.createMediaStreamDestination ? ctx.createMediaStreamDestination() : null;
  if (recDest) master.connect(recDest);

  const buffers = {};   // suoni caricati da file (decodificati)
  const htmlAudio = {}; // fallback quando la pagina è aperta come file://
  const sourceType = {}; // "file" | "synth"

  function resume() { if (ctx.state !== "running") ctx.resume(); }

  function decode(ab) {
    return new Promise((res, rej) => ctx.decodeAudioData(ab, res, rej));
  }

  // Toglie il silenzio all'inizio del file, così il colpo parte subito
  function trimSilence(buf, soglia = 0.005) {
    let start = buf.length;
    for (let c = 0; c < buf.numberOfChannels; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < start; i++) if (Math.abs(d[i]) > soglia) { start = i; break; }
    }
    start = Math.max(0, start - Math.round(buf.sampleRate * 0.002)); // 2 ms di margine per l'attacco
    if (start === 0 || start >= buf.length) return buf;
    const out = ctx.createBuffer(buf.numberOfChannels, buf.length - start, buf.sampleRate);
    for (let c = 0; c < buf.numberOfChannels; c++) out.copyToChannel(buf.getChannelData(c).subarray(start), c);
    return out;
  }

  function loadSound(key) {
    const s = SOUNDS[key];
    if (!s.file) { sourceType[key] = "synth"; return Promise.resolve(); }
    return fetch(s.file)
      .then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(decode)
      .then(buf => { buffers[key] = trimSilence(buf); sourceType[key] = "file"; })
      .catch(() => IS_FILE ? loadHtmlAudio(key) : (sourceType[key] = "synth"));
  }

  // Con file:// il browser blocca fetch: usiamo <audio> (si sente ma non si registra)
  function loadHtmlAudio(key) {
    return new Promise(res => {
      const a = new Audio();
      a.preload = "auto";
      a.oncanplaythrough = () => { htmlAudio[key] = a; sourceType[key] = "file"; res(); };
      a.onerror = () => { sourceType[key] = "synth"; res(); };
      a.src = SOUNDS[key].file;
      a.load();
      setTimeout(() => { if (!sourceType[key]) { sourceType[key] = "synth"; res(); } }, 3000);
    });
  }

  /* ---------- suoni sintetizzati di prova ---------- */
  const noise = (() => {
    const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  })();

  function env(out, t, peak, decay) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(peak, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + decay);
    g.connect(out);
    return g;
  }
  function noiseSrc(t, dur) {
    const n = ctx.createBufferSource();
    n.buffer = noise;
    n.start(t); n.stop(t + dur);
    return n;
  }
  function filt(type, freq, q) {
    const f = ctx.createBiquadFilter();
    f.type = type; f.frequency.value = freq; if (q) f.Q.value = q;
    return f;
  }
  function tom(out, t, f0) {
    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f0 * 0.55, t + 0.35);
    o.connect(env(out, t, 1, 0.45));
    o.start(t); o.stop(t + 0.5);
  }
  function metal(out, t, decay, peak, hp) {
    const g = env(out, t, peak, decay);
    const f = filt("highpass", hp);
    f.connect(g);
    [2, 3, 4.16, 5.43, 6.79, 8.21].forEach(r => {
      const o = ctx.createOscillator();
      o.type = "square"; o.frequency.value = 40 * r;
      o.connect(f); o.start(t); o.stop(t + decay + 0.05);
    });
  }

  const SYNTH = {
    kick(out, t) {
      const o = ctx.createOscillator();
      o.frequency.setValueAtTime(160, t);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
      o.connect(env(out, t, 1.2, 0.45));
      o.start(t); o.stop(t + 0.5);
    },
    snare(out, t) {
      const n = noiseSrc(t, 0.25);
      n.connect(filt("highpass", 1200)).connect(env(out, t, 0.8, 0.2));
      const o = ctx.createOscillator();
      o.type = "triangle"; o.frequency.value = 190;
      o.connect(env(out, t, 0.6, 0.1));
      o.start(t); o.stop(t + 0.15);
    },
    hihat(out, t) {
      metal(out, t, 0.06, 0.35, 7000);
      noiseSrc(t, 0.08).connect(filt("highpass", 8000)).connect(env(out, t, 0.3, 0.05));
    },
    openhat(out, t) {
      metal(out, t, 0.5, 0.3, 7000);
      noiseSrc(t, 0.55).connect(filt("highpass", 8000)).connect(env(out, t, 0.25, 0.45));
    },
    tom1(out, t) { tom(out, t, 240); },
    tom2(out, t) { tom(out, t, 180); },
    floortom(out, t) { tom(out, t, 110); },
    crash(out, t) {
      noiseSrc(t, 1.8).connect(filt("highpass", 4500)).connect(env(out, t, 0.6, 1.6));
      metal(out, t, 1.2, 0.15, 5000);
    },
    ride(out, t) {
      metal(out, t, 1.1, 0.25, 6000);
      noiseSrc(t, 0.4).connect(filt("bandpass", 9000, 2)).connect(env(out, t, 0.3, 0.3));
    }
  };

  /* ---------- suona! ---------- */
  let openHatVoice = null;

  function play(key) {
    const s = SOUNDS[key];
    if (!s) return;
    resume();
    const t = ctx.currentTime;
    const vol = s.volume == null ? 1 : s.volume;

    // l'hi-hat chiuso "strozza" quello aperto, come una batteria vera
    if (key === "hihat" && openHatVoice) {
      openHatVoice.gain.setTargetAtTime(0, t, 0.015);
      if (openHatVoice.el) { openHatVoice.el.pause(); }
      openHatVoice = null;
    }

    const voice = ctx.createGain();
    voice.gain.value = vol;
    voice.connect(master);

    // hi-hat aperto senza un suo file: usa il file dell'hi-hat chiuso invece del suono di prova
    const fileKey = (key === "openhat" && sourceType.openhat !== "file" && sourceType.hihat === "file") ? "hihat" : key;

    if (buffers[fileKey]) {
      const src = ctx.createBufferSource();
      src.buffer = buffers[fileKey];
      src.connect(voice);
      src.start(t);
    } else if (htmlAudio[fileKey]) {
      const el = htmlAudio[fileKey].cloneNode();
      el.volume = Math.min(1, vol);
      el.play().catch(() => {});
      voice.el = el;
    } else if (SYNTH[key]) {
      SYNTH[key](voice, t);
    }

    if (key === "openhat") openHatVoice = voice;
    flash(key);
  }

  /* =========================================================
     DISEGNO DELLA BATTERIA (SVG)
     ========================================================= */
  const C = { pink: "#f5cadd", mint: "#d6fcc4", yellow: "#fffcc0", blue: "#c4dffa",
              red: "#d64a4e", cream: "#fff6ef", gold: "#ffe48a", ink: "#2a1f1f", blush: "#f39bbd" };

  // Tamburo visto dall'alto: tiranti, cerchio colorato, pelle crema
  function drum(cx, cy, r, rim, n = 8) {
    let s = "";
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.PI / n;
      const x = cx + Math.cos(a) * (r + 4), y = cy + Math.sin(a) * (r + 4);
      const deg = (a * 180) / Math.PI;
      s += `<rect x="${x - 9}" y="${y - 6}" width="18" height="12" rx="5" fill="${C.cream}" class="ink-thin" style="fill:${C.cream}" transform="rotate(${deg} ${x} ${y})"/>`;
    }
    s += `<circle class="ink" cx="${cx}" cy="${cy}" r="${r}" fill="${rim}"/>`;
    s += `<circle class="ink" cx="${cx}" cy="${cy}" r="${r - 15}" fill="${C.cream}"/>`;
    s += `<circle class="ink-thin" cx="${cx}" cy="${cy}" r="${r * 0.28}" opacity=".25"/>`;
    s += `<path class="shine" d="M${cx - r * 0.62} ${cy - r * 0.12} A${r * 0.64} ${r * 0.64} 0 0 1 ${cx - r * 0.12} ${cy - r * 0.62}"/>`;
    return s;
  }

  // Piatto visto dall'alto: cerchi concentrici + campana
  function cymbal(cx, cy, r) {
    return `
      <circle class="ink" cx="${cx}" cy="${cy}" r="${r}" fill="${C.gold}"/>
      <circle class="ink-thin" cx="${cx}" cy="${cy}" r="${r * 0.74}" opacity=".35"/>
      <circle class="ink-thin" cx="${cx}" cy="${cy}" r="${r * 0.5}" opacity=".35"/>
      <circle class="ink" cx="${cx}" cy="${cy}" r="${r * 0.2}" fill="${C.gold}"/>
      <circle cx="${cx}" cy="${cy}" r="5" fill="${C.ink}"/>
      <path class="shine" d="M${cx - r * 0.82} ${cy + r * 0.05} A${r * 0.82} ${r * 0.82} 0 0 1 ${cx - r * 0.2} ${cy - r * 0.8}"/>`;
  }

  const piece = (key, inner, extra = "") =>
    `<g filter="url(#hard)">
       <g class="piece ${extra}" data-sound="${key}" role="button" aria-label="${(SOUNDS[key] || {}).nome || key}">${inner}</g>
     </g>`;

  function buildKit() {
    const svg = document.getElementById("kit");
    svg.setAttribute("viewBox", "0 0 900 660");
    const kickLugs = [245, 300, 355].map(y =>
      `<rect x="343" y="${y}" width="14" height="26" rx="5" class="ink-thin" style="fill:${C.cream}"/>` +
      `<rect x="543" y="${y}" width="14" height="26" rx="5" class="ink-thin" style="fill:${C.cream}"/>`).join("");

    svg.innerHTML = `
      <defs>
        <filter id="hard" x="-20%" y="-20%" width="150%" height="150%">
          <feFlood flood-color="${C.ink}"/>
          <feComposite in2="SourceAlpha" operator="in"/>
          <feOffset dx="6" dy="8" result="sh"/>
          <feMerge><feMergeNode in="sh"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>

      <!-- tappeto -->
      <rect x="20" y="20" width="860" height="620" rx="60" class="ink-thin" stroke-dasharray="2 14" style="fill:${C.pink};opacity:.45"/>

      <!-- piedi delle aste che spuntano -->
      <path class="stand" d="M125 360 L50 455 M125 360 L200 470 M740 190 L870 300 M740 190 L640 330 M200 150 L70 70 M200 150 L120 300"/>

      <!-- cassa (vista dall'alto: il fusto) -->
      ${piece("kick", `
        <rect class="ink" x="355" y="190" width="190" height="235" rx="22" fill="${C.pink}"/>
        <rect class="ink" x="347" y="186" width="206" height="22" rx="9" fill="${C.red}"/>
        <rect class="ink" x="347" y="404" width="206" height="22" rx="9" fill="${C.red}"/>
        ${kickLugs}
        <ellipse cx="420" cy="320" rx="8" ry="11" fill="${C.ink}"/>
        <ellipse cx="480" cy="320" rx="8" ry="11" fill="${C.ink}"/>
        <circle cx="423" cy="316" r="3" fill="#fff"/><circle cx="483" cy="316" r="3" fill="#fff"/>
        <ellipse cx="397" cy="345" rx="15" ry="8" fill="${C.blush}" opacity=".85"/>
        <ellipse cx="503" cy="345" rx="15" ry="8" fill="${C.blush}" opacity=".85"/>
        <path d="M432 340 q9 12 18 0 q9 12 18 0" class="ink-thin" stroke-width="5"/>
        <text x="450" y="392" text-anchor="middle" font-family="Sniglet, Comic Sans MS, cursive" font-weight="800" font-size="26" fill="${C.ink}">boom!</text>
        <!-- pedale -->
        <rect class="ink" x="425" y="440" width="50" height="95" rx="12" fill="${C.cream}"/>
        <path class="ink-thin" d="M437 470 H463 M437 490 H463 M437 510 H463"/>
        <circle class="ink" cx="450" cy="434" r="13" fill="${C.blue}"/>`)}

      <!-- pedale hi-hat -->
      <rect class="ink" x="95" y="468" width="46" height="88" rx="12" fill="${C.cream}" filter="url(#hard)"/>

      <!-- sgabello (sei tu!) -->
      <g filter="url(#hard)">
        <circle class="ink" cx="450" cy="610" r="62" fill="${C.red}"/>
        <circle class="ink-thin" cx="450" cy="610" r="44" opacity=".5"/>
        <circle cx="430" cy="598" r="4" fill="${C.cream}"/><circle cx="470" cy="598" r="4" fill="${C.cream}"/>
        <circle cx="450" cy="625" r="4" fill="${C.cream}"/>
      </g>

      <!-- tom -->
      ${piece("tom1", drum(370, 195, 72, C.mint))}
      ${piece("tom2", drum(535, 195, 76, C.blue))}

      <!-- rullante (con la levetta della cordiera) -->
      ${piece("snare", `
        <rect class="ink" x="186" y="410" width="22" height="34" rx="6" fill="${C.blue}"/>
        ${drum(285, 425, 88, C.yellow, 10)}
        <path class="ink-thin" d="M245 460 L325 390" opacity=".3"/>`)}

      <!-- timpano -->
      ${piece("floortom", drum(685, 440, 102, C.mint, 8))}

      <!-- piatti (sopra a tutto) -->
      ${piece("hihat", cymbal(125, 360, 90) +
        `<circle class="zone-open" cx="125" cy="360" r="40" fill="transparent"/>`, "cym")}
      ${piece("crash", cymbal(200, 150, 112), "cym")}
      ${piece("ride", cymbal(740, 190, 128), "cym")}
    `;

    svg.querySelectorAll(".piece").forEach(g => {
      g.addEventListener("pointerdown", e => {
        e.preventDefault();
        // hi-hat: centro = aperto, bordo = chiuso
        const open = e.target.classList && e.target.classList.contains("zone-open");
        play(open ? "openhat" : g.dataset.sound);
      });
    });
  }

  /* =========================================================
     PAD
     ========================================================= */
  const colorClass = { rosa: "rosa", menta: "menta", giallo: "giallo", azzurro: "azzurro",
                       pink: "rosa", mint: "menta", yellow: "giallo", blue: "azzurro" };
  const keyMap = {};

  function buildPads() {
    const wrap = document.getElementById("pads");
    Object.keys(SOUNDS).forEach(key => {
      const s = SOUNDS[key];
      const k = (s.tasto || "").toLowerCase();
      if (k) keyMap[k] = key;
      const b = document.createElement("button");
      b.type = "button";
      b.className = `pad tile ${colorClass[s.colore] || "giallo"}`;
      b.dataset.sound = key;
      b.innerHTML = `<span class="src" title="">…</span><span class="key">${k === " " ? "␣" : k}</span><span class="name">${s.nome || key}</span>`;
      b.addEventListener("pointerdown", e => { e.preventDefault(); play(key); });
      b.addEventListener("click", e => { if (e.detail === 0) play(key); }); // tastiera (Invio)
      wrap.appendChild(b);
    });
    if (SOUNDS.kick) keyMap[" "] = "kick"; // anche la barra spaziatrice suona la cassa
  }

  function updateSourceBadges() {
    document.querySelectorAll(".pad").forEach(p => {
      const t = sourceType[p.dataset.sound];
      const el = p.querySelector(".src");
      el.textContent = t === "file" ? "🎵" : "✨";
      el.title = t === "file" ? "tuo file" : "suono di prova";
    });
  }

  const timers = new WeakMap();
  function flash(key) {
    const sel = key === "openhat" ? `[data-sound="openhat"], #kit [data-sound="hihat"]` : `[data-sound="${key}"]`;
    document.querySelectorAll(sel).forEach(el => {
      el.classList.remove("hit");
      void el.getBoundingClientRect(); // riavvia l'animazione
      el.classList.add("hit");
      clearTimeout(timers.get(el));
      timers.set(el, setTimeout(() => el.classList.remove("hit"), 360));
    });
  }

  window.addEventListener("keydown", e => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest && e.target.closest("button, a, audio, input") && e.key === " ") return;
    const key = keyMap[e.key.toLowerCase()];
    if (key) { e.preventDefault(); play(key); }
  });

  /* =========================================================
     REGISTRAZIONE (max 2 minuti)
     ========================================================= */
  const recBtn = document.getElementById("recBtn");
  const recLabel = document.getElementById("recLabel");
  const recTime = document.getElementById("recTime");
  const recBar = document.getElementById("recBar");
  const takes = document.getElementById("takes");
  const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  document.getElementById("recMax").textContent = fmt(MAX_SEC);

  let recorder = null, chunks = [], startT = 0, tick = null, takeN = 0, chosenMime = "";

  function pickMime() {
    const list = ["audio/mp4;codecs=mp4a.40.2", "audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus"];
    if (!MediaRecorder.isTypeSupported) return "";
    return list.find(m => MediaRecorder.isTypeSupported(m)) || "";
  }

  function startRec() {
    resume();
    const mime = pickMime();
    chosenMime = mime;
    try {
      recorder = new MediaRecorder(recDest.stream, mime ? { mimeType: mime } : undefined);
    } catch (err) {
      recorder = new MediaRecorder(recDest.stream);
    }
    chunks = [];
    recorder.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
    recorder.onstop = saveTake;
    recorder.start(250);
    startT = performance.now();
    recBtn.classList.add("on");
    recLabel.textContent = "Stop";
    tick = setInterval(() => {
      const el = (performance.now() - startT) / 1000;
      recTime.textContent = fmt(Math.min(el, MAX_SEC));
      recBar.style.width = `${Math.min(100, (el / MAX_SEC) * 100)}%`;
      if (el >= MAX_SEC) stopRec();
    }, 100);
  }

  function stopRec() {
    clearInterval(tick);
    if (recorder && recorder.state !== "inactive") recorder.stop();
    recBtn.classList.remove("on");
    recLabel.textContent = "Registra";
  }

  // Il file scaricato deve aprirsi su qualsiasi dispositivo:
  // - se il browser registra in AAC (Safari / iPhone) -> .m4a, che si apre ovunque
  // - altrimenti (Chrome, Firefox, Android: webm/ogg) -> convertiamo in .wav
  function isAAC(mt) {
    return /mp4a/i.test(mt) || (/mp4/i.test(mt) && /mp4a/i.test(chosenMime));
  }

  function toWav(buf) {
    const ch = Math.min(2, buf.numberOfChannels), sr = buf.sampleRate, len = buf.length;
    const out = new DataView(new ArrayBuffer(44 + len * ch * 2));
    const str = (o, t) => { for (let i = 0; i < t.length; i++) out.setUint8(o + i, t.charCodeAt(i)); };
    str(0, "RIFF"); out.setUint32(4, 36 + len * ch * 2, true); str(8, "WAVE");
    str(12, "fmt "); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, ch, true);
    out.setUint32(24, sr, true); out.setUint32(28, sr * ch * 2, true); out.setUint16(32, ch * 2, true); out.setUint16(34, 16, true);
    str(36, "data"); out.setUint32(40, len * ch * 2, true);
    const data = []; for (let c = 0; c < ch; c++) data.push(buf.getChannelData(c));
    let o = 44;
    for (let i = 0; i < len; i++) for (let c = 0; c < ch; c++) {
      const v = Math.max(-1, Math.min(1, data[c][i]));
      out.setInt16(o, v < 0 ? v * 0x8000 : v * 0x7fff, true); o += 2;
    }
    return new Blob([out], { type: "audio/wav" });
  }

  function saveTake() {
    const mt = recorder.mimeType || (chunks[0] && chunks[0].type) || "audio/webm";
    const raw = new Blob(chunks, { type: mt.split(";")[0] });
    const d = new Date();
    const p2 = n => String(n).padStart(2, "0");
    const stamp = `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}`;
    const dur = fmt((performance.now() - startT) / 1000);
    const n = ++takeN;

    const li = document.createElement("li");
    li.className = "take";
    li.innerHTML = `<b>Sessione ${n} · ${dur}</b><span>preparo il file… ⏳</span>`;
    takes.prepend(li);

    const show = (blob, ext) => {
      const url = URL.createObjectURL(blob);
      li.innerHTML = `<b>Sessione ${n} · ${dur}</b>
        <audio controls src="${url}"></audio>
        <a class="dl" href="${url}" download="simonina-drum-${stamp}.${ext}">⬇ Scarica</a>`;
    };

    if (isAAC(mt)) { show(raw, "m4a"); return; }

    raw.arrayBuffer()
      .then(decode)
      .then(buf => show(toWav(buf), "wav"))
      .catch(() => show(raw, /ogg/.test(mt) ? "ogg" : /mp4/.test(mt) ? "m4a" : "webm"));
  }

  if (!window.MediaRecorder || !recDest) {
    recBtn.disabled = true;
    recBtn.style.opacity = .5;
    document.getElementById("recUnsupported").hidden = false;
  } else {
    recBtn.addEventListener("click", () => {
      if (recorder && recorder.state === "recording") stopRec(); else startRec();
    });
  }

  /* =========================================================
     NEVE ❄
     ========================================================= */
  function snow() {
    const box = document.querySelector(".snow");
    const n = window.innerWidth < 600 ? 12 : 22;
    for (let i = 0; i < n; i++) {
      const f = document.createElement("span");
      f.className = "flake";
      f.textContent = "❄";
      f.style.left = `${Math.random() * 100}%`;
      f.style.fontSize = `${10 + Math.random() * 16}px`;
      f.style.opacity = (0.5 + Math.random() * 0.5).toFixed(2);
      f.style.animationDuration = `${9 + Math.random() * 12}s`;
      f.style.animationDelay = `${-Math.random() * 20}s`;
      f.style.setProperty("--drift", `${Math.random() * 80 - 40}px`);
      box.appendChild(f);
    }
  }

  /* ---------- avvio ---------- */
  buildKit();
  buildPads();
  snow();
  Promise.all(Object.keys(SOUNDS).map(loadSound)).then(() => {
    updateSourceBadges();
    if (Object.keys(htmlAudio).length) document.getElementById("fileWarning").hidden = false;
  });

  /* ---------- sblocco audio su smartphone ----------
     I browser mobili accendono l'audio solo con un gesto "valido":
     il dito che si ALZA (touchend / pointerup / click), non quello che appoggia.
     Riproviamo a ogni gesto finché l'audio non è davvero acceso. */
  // iPhone: suona anche con l'interruttore del silenzioso attivo (Safari 16.4+)
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) {}

  // niente zoom con doppio tocco (iPhone ignora in parte il CSS, quindi lo blocchiamo anche qui)
  let lastTouchEnd = 0;
  document.addEventListener("touchend", e => {
    const now = Date.now();
    if (now - lastTouchEnd < 350 && !(e.target.closest && e.target.closest("a, audio, input"))) e.preventDefault();
    lastTouchEnd = now;
  }, { passive: false });
  document.addEventListener("dblclick", e => e.preventDefault(), { passive: false });

  const UNLOCK_EVENTS = ["touchend", "pointerup", "click", "keydown"];
  function unlock() {
    if (ctx.state !== "running") ctx.resume();
    // un campione di silenzio: serve ai vecchi iPhone per "aprire" l'audio
    const b = ctx.createBufferSource();
    b.buffer = ctx.createBuffer(1, 1, 22050);
    b.connect(ctx.destination);
    b.start(0);
    if (ctx.state === "running") UNLOCK_EVENTS.forEach(ev => window.removeEventListener(ev, unlock, true));
  }
  UNLOCK_EVENTS.forEach(ev => window.addEventListener(ev, unlock, { capture: true, passive: true }));
  // se il telefono mette in pausa l'audio (es. torni da un'altra app), lo riaccendiamo al prossimo tocco
  ctx.onstatechange = () => {
    if (ctx.state !== "running") UNLOCK_EVENTS.forEach(ev => window.addEventListener(ev, unlock, { capture: true, passive: true }));
  };
})();
