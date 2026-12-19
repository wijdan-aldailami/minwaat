(function (root) {
  "use strict";

  const VERSION = "1.0.0";
  const W = 1280;
  const H = 720;
  const PALETTE = {
    ink: "#101b27",
    ink2: "#1a2a38",
    panel: "#1d3040",
    line: "#547080",
    paper: "#fff4df",
    muted: "#b7c7c8",
    copper: "#e4b779",
    gold: "#f2d59c",
    teal: "#79c3bd",
    blue: "#83b9df",
    coral: "#e58d77",
    green: "#9cbd91"
  };

  function valueOf(value, lang) {
    if (value && typeof value === "object") return String(value[lang] || value.ar || value.en || "");
    return String(value == null ? "" : value);
  }

  function textBundle(scene, course, section, lang) {
    return [
      valueOf(course.title, lang),
      valueOf(course.subject, lang),
      valueOf(scene.title, lang),
      valueOf(scene.narration, lang),
      valueOf(scene.visualDescription, lang),
      valueOf(section.title, lang),
      valueOf(section.explanation, lang),
      ...(Array.isArray(section.bullets) ? section.bullets.map(x => valueOf(x, lang)) : [])
    ].join(" ").toLowerCase();
  }

  function classify(scene, course, section, lang) {
    const explicit = String(scene.visualType || course.visualType || "").toLowerCase();
    const words = textBundle(scene, course, section, lang);
    const has = pattern => pattern.test(words);

    if (has(/solar system|planet|orbit|space|الكواكب|كوكب|النظام الشمسي|الفضاء|مدار/)) return "solar";
    if (has(/\batom\b|\batomic\b|\belectron\b|\bnucleus\b|ذرة|ذري|إلكترون|الكترون|نواة الذرة/)) return "atom";
    if (has(/water cycle|evaporation|condensation|precipitation|دورة الماء|تبخر|تكاثف|هطول|مطر/)) return "water";
    if (has(/photosynthesis|plant|chlorophyll|root|leaf|leaves|نبات|البناء الضوئي|التمثيل الضوئي|جذر|أوراق النبات/)) return "plant";
    if (has(/volcano|eruption|magma|lava|بركان|حمم|صهارة|ثوران/)) return "volcano";
    if (has(/\bcell\b|cellular|membrane|organelles|خلية|غشاء خلوي|عضيات/)) return "cell";
    if (has(/electric circuit|electricity|current flow|voltage|resistor|الدائرة الكهربائية|دائرة كهربائية|كهربائ|التيار الكهربائي|تيار كهربائي|مقاومة كهربائية|مقاومات/)) return "circuit";
    if (explicit === "earth" || has(/earth structure|inner core|outer core|mantle|crust|باطن الأرض|طبقات الأرض|القشرة الأرضية|الوشاح|اللب الداخلي/)) return "earth";
    if (explicit === "map" || explicit === "battle-map" || has(/route|journey across|migration|مسار|هجرة|طريق|خريطة|معركة|حملة عسكرية/)) return "map";
    if (explicit === "timeline" || has(/timeline|chronology|historical period|الخط الزمني|التسلسل الزمني|خط زمني|تسلسل زمني|تاريخ|حقبة|عام [0-9٠-٩]/)) return "timeline";
    if (explicit === "documentary" || explicit === "environment" || explicit === "symbolic") return "environment";
    return "diagram";
  }

  function rounded(ctx, x, y, w, h, r, fill, stroke) {
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") ctx.roundRect(x, y, w, h, r);
    else ctx.rect(x, y, w, h);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
  }

  function wrapped(ctx, text, x, y, maxWidth, lineHeight, maxLines, align, lang) {
    const raw = String(text || "").trim();
    if (!raw) return;
    const words = raw.split(/\s+/);
    const lines = [];
    let line = "";
    for (const word of words) {
      const candidate = line ? line + " " + word : word;
      if (line && ctx.measureText(candidate).width > maxWidth) {
        lines.push(line);
        line = word;
        if (lines.length >= maxLines) break;
      } else line = candidate;
    }
    if (line && lines.length < maxLines) lines.push(line);
    ctx.textAlign = align || (lang === "ar" ? "right" : "left");
    ctx.direction = lang === "ar" ? "rtl" : "ltr";
    lines.forEach((part, i) => ctx.fillText(part, x, y + i * lineHeight));
  }

  function circle(ctx, x, y, r, fill, stroke, width) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width || 2; ctx.stroke(); }
  }

  function arrow(ctx, x1, y1, x2, y2, color, width, dash) {
    const angle = Math.atan2(y2 - y1, x2 - x1);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = width || 3;
    if (dash && ctx.setLineDash) ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    if (ctx.setLineDash) ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - 14 * Math.cos(angle - Math.PI / 6), y2 - 14 * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(x2 - 14 * Math.cos(angle + Math.PI / 6), y2 - 14 * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function background(ctx, progress, sceneIndex) {
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, PALETTE.ink);
    bg.addColorStop(0.52, "#213b49");
    bg.addColorStop(1, "#111e2a");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const glow = ctx.createRadialGradient(650, 365, 5, 650, 365, 520);
    glow.addColorStop(0, "#bd956222");
    glow.addColorStop(1, "#bd956200");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.strokeStyle = "#d8e6e610";
    ctx.lineWidth = 1;
    for (let x = 36; x < W; x += 48) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 24; y < H; y += 48) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    for (let i = 0; i < 36; i++) {
      const px = (i * 197 + sceneIndex * 31 + progress * (35 + i % 5) * 16) % W;
      const py = (i * 83 + Math.sin(progress * 6 + i) * 12 + H) % H;
      ctx.globalAlpha = 0.16 + (i % 4) * 0.045;
      circle(ctx, px, py, i % 3 === 0 ? 2.4 : 1.3, "#d9e8e5");
    }
    ctx.restore();
  }

  function header(ctx, title, sceneIndex, total, lang) {
    ctx.fillStyle = PALETTE.copper;
    ctx.font = "700 13px 'DM Sans', sans-serif";
    ctx.textAlign = "left";
    ctx.direction = "ltr";
    ctx.fillText("MINWAAT  /  MOTION ENGINE", 54, 47);

    ctx.fillStyle = PALETTE.paper;
    ctx.font = lang === "ar" ? "700 34px 'IBM Plex Sans Arabic', sans-serif" : "700 34px 'DM Sans', sans-serif";
    wrapped(ctx, title, lang === "ar" ? 1210 : 55, 102, 840, 46, 2, lang === "ar" ? "right" : "left", lang);

    rounded(ctx, 1070, 24, 155, 36, 17, "#ffffff10", "#ffffff25");
    ctx.fillStyle = PALETTE.muted;
    ctx.font = "600 13px 'DM Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(String(sceneIndex + 1).padStart(2, "0") + " / " + String(total).padStart(2, "0"), 1147, 47);
  }

  function footer(ctx, progress, lang) {
    rounded(ctx, 42, 672, 1196, 24, 12, "#0a151dcc", "#ffffff16");
    ctx.fillStyle = "#ffffff25";
    rounded(ctx, 55, 681, 1170, 5, 3, "#ffffff25");
    rounded(ctx, 55, 681, 1170 * Math.max(0, Math.min(1, progress)), 5, 3, PALETTE.copper);
    ctx.fillStyle = "#aebfbd";
    ctx.font = lang === "ar" ? "12px 'IBM Plex Sans Arabic', sans-serif" : "12px 'DM Sans', sans-serif";
    ctx.textAlign = lang === "ar" ? "right" : "left";
    ctx.direction = lang === "ar" ? "rtl" : "ltr";
    ctx.fillText(lang === "ar" ? "رسم توضيحي متحرك • ليس مقياساً علمياً" : "Animated educational illustration • not to scale", lang === "ar" ? 1218 : 60, 651);
  }

  function drawSolar(ctx, p, lang) {
    const cx = 650, cy = 395, phase = p * Math.PI * 2;
    circle(ctx, cx, cy, 70, "#d88d4f", "#ffe0a2", 3);
    const sun = ctx.createRadialGradient(cx - 18, cy - 23, 5, cx, cy, 78);
    sun.addColorStop(0, "#fff2bd"); sun.addColorStop(0.45, "#eaa45e"); sun.addColorStop(1, "#a64f3d");
    circle(ctx, cx, cy, 65, sun, "#ffe0a2", 2);
    for (let i = 0; i < 8; i++) {
      const r = 130 + i * 42;
      ctx.save();
      ctx.strokeStyle = "#d8e1df55";
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 10]);
      ctx.beginPath(); ctx.ellipse(cx, cy, r * 1.42, r * 0.58, -0.12, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      if (i < 6) {
        const a = phase * (0.45 + i * 0.07) + i * 1.8;
        const x = cx + Math.cos(a) * r * 1.42;
        const y = cy + Math.sin(a) * r * 0.58;
        const radius = 7 + (i % 3) * 3;
        const colors = ["#7baac3", "#d7a16e", "#bd705c", "#7d9eac", "#d8c18b", "#82b7a5"];
        circle(ctx, x, y, radius + 8, "#ffffff0d");
        circle(ctx, x, y, radius, colors[i], "#f5dfbd", 1.4);
        circle(ctx, x - radius * .28, y - radius * .28, Math.max(1.5, radius * .2), "#ffffff88");
      }
    }
    rounded(ctx, 410, 570, 480, 55, 16, "#ffffff10", "#ffffff22");
    ctx.fillStyle = PALETTE.paper; ctx.font = lang === "ar" ? "600 18px 'IBM Plex Sans Arabic'" : "600 18px 'DM Sans'";
    ctx.textAlign = "center"; ctx.fillText(lang === "ar" ? "مدارات الكواكب — رسم توضيحي" : "Planetary orbits — illustrative model", 650, 604);
  }

  function drawAtom(ctx, p, lang) {
    const cx = 650, cy = 400, phase = p * Math.PI * 2;
    for (let i = 0; i < 3; i++) {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate((i * Math.PI / 3) + phase * (i % 2 ? -0.13 : 0.13));
      ctx.strokeStyle = ["#80bfca", "#d6a878", "#9ebc9f"][i]; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, 0, 275, 112, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      const a = phase * (i % 2 ? -1 : 1) + i * 2.05;
      const ex = cx + Math.cos(a) * 275;
      const ey = cy + Math.sin(a) * 112;
      circle(ctx, ex, ey, 16, "#87d4e0", "#e6faff", 2);
      circle(ctx, ex - 4, ey - 5, 4, "#ffffffaa");
    }
    const colors = ["#e78d76", "#e6be79", "#7db8ca", "#b89cd3", "#9abf91", "#e6be79"];
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047 + phase * 0.2;
      circle(ctx, cx + Math.cos(a) * 34, cy + Math.sin(a) * 34, 19, colors[i], "#fff0d5", 1.4);
    }
    circle(ctx, cx, cy, 18, "#f2d7a2", "#fff6df", 2);
    rounded(ctx, 430, 575, 440, 52, 15, "#ffffff10", "#ffffff22");
    ctx.fillStyle = PALETTE.paper; ctx.font = lang === "ar" ? "600 18px 'IBM Plex Sans Arabic'" : "600 18px 'DM Sans'";
    ctx.textAlign = "center"; ctx.fillText(lang === "ar" ? "نموذج مبسط لبنية الذرة" : "Simplified atomic model", 650, 607);
  }

  function drawWater(ctx, p, lang) {
    const phase = p * Math.PI * 2;
    const sun = ctx.createRadialGradient(265, 245, 5, 265, 245, 78);
    sun.addColorStop(0, "#fff0b4"); sun.addColorStop(1, "#d89a5d");
    circle(ctx, 265, 245, 52, sun, "#ffe8b5", 2);
    ctx.fillStyle = "#344e5a";
    ctx.beginPath(); ctx.moveTo(40, 510); ctx.lineTo(245, 300); ctx.lineTo(390, 480); ctx.lineTo(545, 325); ctx.lineTo(710, 520); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#466b70";
    ctx.beginPath(); ctx.moveTo(400, 520); ctx.lineTo(640, 360); ctx.lineTo(855, 530); ctx.lineTo(1045, 350); ctx.lineTo(1240, 520); ctx.closePath(); ctx.fill();
    const water = ctx.createLinearGradient(0, 505, 0, 640);
    water.addColorStop(0, "#397e99"); water.addColorStop(1, "#143a56");
    ctx.fillStyle = water; ctx.fillRect(42, 510, 1196, 120);
    for (let i = 0; i < 6; i++) {
      const x = 80 + i * 205 + Math.sin(phase + i) * 9;
      const y = 535 + Math.sin(phase * 1.8 + i) * 6;
      ctx.strokeStyle = "#94d2db99"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 42, y - 8, x + 88, y); ctx.stroke();
    }
    for (let i = 0; i < 4; i++) {
      const x = 650 + i * 58, y = 275 + Math.sin(phase + i) * 13;
      circle(ctx, x, y, 27, "#d9e7e8", "#ffffff88", 1);
      circle(ctx, x + 30, y - 9, 35, "#d9e7e8", "#ffffff88", 1);
      circle(ctx, x + 65, y, 25, "#d9e7e8", "#ffffff88", 1);
      ctx.fillStyle = "#d9e7e8"; ctx.fillRect(x - 1, y, 68, 22);
    }
    for (let i = 0; i < 5; i++) {
      const x = 340 + i * 46;
      const y = 490 - ((p * 190 + i * 43) % 190);
      ctx.globalAlpha = .45 + .45 * Math.sin(phase + i) ** 2;
      circle(ctx, x, y, 5, "#b7e8ed");
    }
    ctx.globalAlpha = 1;
    arrow(ctx, 470, 480, 520, 315, "#f0c27f", 4, true);
    arrow(ctx, 900, 340, 1015, 485, "#86c9d0", 4, true);
    arrow(ctx, 1140, 480, 1090, 300, "#d5b68a", 4, true);
    rounded(ctx, 365, 580, 550, 48, 14, "#07172399", "#ffffff24");
    ctx.fillStyle = PALETTE.paper; ctx.font = lang === "ar" ? "600 17px 'IBM Plex Sans Arabic'" : "600 17px 'DM Sans'";
    ctx.textAlign = "center"; ctx.fillText(lang === "ar" ? "تبخر • تكاثف • هطول • جريان" : "Evaporation • condensation • precipitation • flow", 640, 610);
  }

  function drawPlant(ctx, p, lang) {
    const growth = Math.max(.08, Math.min(1, p * 1.25 + .08));
    const ground = 520, stemTop = ground - 250 * growth;
    ctx.fillStyle = "#344f4a";
    ctx.beginPath(); ctx.moveTo(110, ground); ctx.lineTo(210, 390); ctx.lineTo(360, 510); ctx.lineTo(505, 400); ctx.lineTo(690, 520); ctx.lineTo(900, 390); ctx.lineTo(1165, ground); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#765d49"; ctx.fillRect(80, ground, 1120, 100);
    ctx.fillStyle = "#a98461"; ctx.fillRect(80, ground, 1120, 8);
    ctx.strokeStyle = "#8ac18f"; ctx.lineWidth = 14; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(650, ground); ctx.quadraticCurveTo(632, 400, 650, stemTop); ctx.stroke();
    ctx.lineWidth = 8;
    for (let i = 0; i < 4; i++) {
      const y = ground - 65 - i * 52;
      const side = i % 2 ? -1 : 1;
      const length = (76 + 25 * growth) * growth;
      ctx.beginPath(); ctx.moveTo(650, y); ctx.quadraticCurveTo(650 + side * 30, y - 35, 650 + side * length, y - 62); ctx.stroke();
      ctx.fillStyle = i % 2 ? "#78ad78" : "#9cca82";
      ctx.beginPath(); ctx.ellipse(650 + side * length, y - 62, 46 * growth, 19 * growth, side * -.42, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = 0; i < 5; i++) {
      const x = 210 + i * 48, y = 170 + Math.sin(p * 8 + i) * 10;
      ctx.globalAlpha = .55;
      arrow(ctx, x, y + 70, x + 25, y + 130, "#e8c77f", 2, true);
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 4; i++) {
      const x = 590 + i * 38, y = 540 + ((p * 115 + i * 28) % 75);
      circle(ctx, x, y, 4, "#8ad2e2");
    }
    circle(ctx, 270, 210, 38, "#e9bd72", "#fff0bc", 2);
    rounded(ctx, 410, 590, 480, 42, 13, "#071723bb", "#ffffff22");
    ctx.fillStyle = PALETTE.paper; ctx.font = lang === "ar" ? "600 16px 'IBM Plex Sans Arabic'" : "600 16px 'DM Sans'";
    ctx.textAlign = "center"; ctx.fillText(lang === "ar" ? "ضوء • ماء • نمو النبات" : "Light • water • plant growth", 650, 617);
  }

  function drawVolcano(ctx, p, lang) {
    const base = 585;
    ctx.fillStyle = "#36494c";
    ctx.beginPath(); ctx.moveTo(100, base); ctx.lineTo(385, 250); ctx.lineTo(515, 365); ctx.lineTo(650, 205); ctx.lineTo(785, 365); ctx.lineTo(930, 285); ctx.lineTo(1180, base); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#9b604b";
    ctx.beginPath(); ctx.moveTo(520, 360); ctx.lineTo(650, 205); ctx.lineTo(780, 360); ctx.lineTo(730, 395); ctx.lineTo(570, 395); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#e49a60"; ctx.lineWidth = 17; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(650, 240); ctx.lineTo(650, 355); ctx.lineTo(704, 422); ctx.lineTo(740, 555); ctx.stroke();
    ctx.strokeStyle = "#ffcf83"; ctx.lineWidth = 5; ctx.stroke();
    for (let i = 0; i < 24; i++) {
      const t = (p * 2.2 + i / 24) % 1;
      const x = 650 + Math.sin(i * 2.7 + p * 4) * (28 + t * 90);
      const y = 270 - t * 220;
      ctx.globalAlpha = 1 - t * .65;
      circle(ctx, x, y, 3 + (i % 4), i % 2 ? "#ffbb69" : "#c6b5a2");
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 5; i++) {
      const x = 600 + i * 27 + Math.sin(p * 5 + i) * 14;
      const y = 165 - ((p * 130 + i * 23) % 110);
      circle(ctx, x, y, 28 + i * 4, "#a7aaab50");
    }
    rounded(ctx, 405, 590, 490, 42, 13, "#071723bb", "#ffffff22");
    ctx.fillStyle = PALETTE.paper; ctx.font = lang === "ar" ? "600 16px 'IBM Plex Sans Arabic'" : "600 16px 'DM Sans'";
    ctx.textAlign = "center"; ctx.fillText(lang === "ar" ? "مقطع توضيحي لثوران بركاني" : "Illustrative volcanic eruption", 650, 617);
  }

  function drawCell(ctx, p, lang) {
    const pulse = Math.sin(p * Math.PI * 2) * 5;
    ctx.save(); ctx.translate(650, 405);
    circle(ctx, 0, 0, 230, "#508b8870", "#a7d6c3", 7);
    circle(ctx, 0, 0, 208, "#203d4a", "#d5e2d0", 2);
    circle(ctx, -12, -8, 83 + pulse, "#a7759d", "#f1d3e4", 3);
    circle(ctx, -12, -8, 48, "#d4a4c6", "#f9e6ef", 2);
    const organelles = [[-125,-90,25], [120,-110,22], [132,55,30], [-125,92,20], [30,135,18], [40,-145,17]];
    organelles.forEach((o, i) => {
      ctx.save(); ctx.translate(o[0], o[1]); ctx.rotate(p * .7 + i);
      ctx.fillStyle = i % 2 ? "#d29b70" : "#83b8b1";
      ctx.beginPath(); ctx.ellipse(0, 0, o[2] * 1.5, o[2] * .72, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#f7dfbb"; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
    });
    ctx.restore();
    rounded(ctx, 435, 590, 430, 42, 13, "#071723bb", "#ffffff22");
    ctx.fillStyle = PALETTE.paper; ctx.font = lang === "ar" ? "600 16px 'IBM Plex Sans Arabic'" : "600 16px 'DM Sans'";
    ctx.textAlign = "center"; ctx.fillText(lang === "ar" ? "رسم مبسط لخلية ومكوّناتها" : "Simplified cell illustration", 650, 617);
  }

  function drawCircuit(ctx, p, lang) {
    const nodes = [[260,390],[500,270],[760,390],[1010,270],[1010,520]];
    ctx.save();
    ctx.strokeStyle = "#75bbc1"; ctx.lineWidth = 7; ctx.lineJoin = "round";
    ctx.beginPath(); nodes.forEach((n,i)=>i?ctx.lineTo(n[0],n[1]):ctx.moveTo(n[0],n[1])); ctx.lineTo(260,520); ctx.lineTo(260,390); ctx.stroke();
    ctx.restore();
    nodes.forEach((n,i)=>{
      const active = ((p * (nodes.length + 1)) % (nodes.length + 1)) >= i;
      circle(ctx,n[0],n[1],28,active?"#d6ad70":"#47616d","#f7e1bd",3);
      circle(ctx,n[0]-7,n[1]-8,6,"#ffffff99");
    });
    rounded(ctx, 570, 470, 160, 84, 13, "#203b49", "#d6b47f");
    ctx.fillStyle = PALETTE.paper; ctx.font = "700 22px 'DM Sans'"; ctx.textAlign = "center"; ctx.fillText("R", 650, 521);
    for (let i = 0; i < 10; i++) {
      const t = (p * 1.2 + i / 10) % 1;
      const x = 260 + t * 750;
      const y = 390 + Math.sin(t * Math.PI * 2) * 80;
      circle(ctx, x, y, 5, "#ffe8a9");
    }
    rounded(ctx, 420, 590, 460, 42, 13, "#071723bb", "#ffffff22");
    ctx.fillStyle = PALETTE.paper; ctx.font = lang === "ar" ? "600 16px 'IBM Plex Sans Arabic'" : "600 16px 'DM Sans'";
    ctx.textAlign = "center"; ctx.fillText(lang === "ar" ? "مسار كهربائي تخطيطي" : "Schematic electrical pathway", 650, 617);
  }

  function drawEarth(ctx, p, lang) {
    const cx = 390, cy = 400, r = 205;
    const ocean = ctx.createRadialGradient(cx - 65, cy - 85, 10, cx, cy, r);
    ocean.addColorStop(0, "#8ec6c5"); ocean.addColorStop(.55, "#286b80"); ocean.addColorStop(1, "#0c263b");
    circle(ctx, cx, cy, r, ocean, "#f4dfb7", 5);
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = "#9eaa80";
    ctx.beginPath(); ctx.moveTo(245,260); ctx.bezierCurveTo(270,180,345,190,365,245); ctx.lineTo(335,300); ctx.lineTo(295,318); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(365,320); ctx.bezierCurveTo(430,280,490,330,500,385); ctx.lineTo(470,470); ctx.lineTo(410,515); ctx.lineTo(382,430); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.moveTo(cx,cy); ctx.arc(cx,cy,r,-Math.PI/2,Math.PI/2); ctx.closePath(); ctx.clip();
    const layers = [{r:205,c:"#c88b5d"},{r:175,c:"#dd7446"},{r:125,c:"#e9a04f"},{r:72,c:"#f2d88a"}];
    layers.forEach((layer,i)=>circle(ctx,cx,cy,layer.r,layer.c,"#ffe8be",2));
    ctx.restore();
    const names = lang === "ar" ? ["القشرة","الوشاح","اللب الخارجي","اللب الداخلي"] : ["Crust","Mantle","Outer core","Inner core"];
    names.forEach((name,i)=>{
      const y = 245 + i * 102;
      ctx.strokeStyle = i === Math.min(3,Math.floor(p*4)) ? PALETTE.gold : "#9eb6b7";
      ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(620,y); ctx.lineTo(760,y); ctx.stroke();
      ctx.fillStyle = PALETTE.paper; ctx.font = lang === "ar" ? "600 22px 'IBM Plex Sans Arabic'" : "600 22px 'DM Sans'";
      ctx.textAlign = lang === "ar" ? "right" : "left"; ctx.direction = lang === "ar" ? "rtl" : "ltr";
      ctx.fillText(name,lang === "ar" ? 1190 : 785,y+8);
    });
  }

  function drawMap(ctx, p, lang) {
    const pts = [[180,490],[385,360],[610,440],[835,285],[1080,365]];
    ctx.save(); ctx.strokeStyle = "#456675"; ctx.lineWidth = 2;
    for (let i=0;i<7;i++) { ctx.beginPath(); ctx.ellipse(650,405,180+i*60,80+i*28,(i%2?-.12:.1),0,Math.PI*2); ctx.stroke(); }
    ctx.restore();
    ctx.beginPath(); pts.forEach((point,i)=>i?ctx.lineTo(point[0],point[1]):ctx.moveTo(point[0],point[1]));
    ctx.strokeStyle = "#e2b678"; ctx.lineWidth = 6; ctx.setLineDash([12,10]); ctx.stroke(); ctx.setLineDash([]);
    const active = Math.min(pts.length-1,Math.floor(p*pts.length));
    pts.forEach((point,i)=>circle(ctx,point[0],point[1],i===active?18:11,i<=active?"#e7b878":"#58717c","#fff1d8",2));
    rounded(ctx, 405, 590, 490, 42, 13, "#071723bb", "#ffffff22");
    ctx.fillStyle = PALETTE.paper; ctx.font = lang === "ar" ? "600 16px 'IBM Plex Sans Arabic'" : "600 16px 'DM Sans'";
    ctx.textAlign = "center"; ctx.fillText(lang === "ar" ? "مسار توضيحي — ليس خريطة مقياسية" : "Illustrative route — not to scale", 650, 617);
  }

  function drawTimeline(ctx, p, sectionLabels, lang) {
    const count = Math.max(3, Math.min(5, sectionLabels.length || 4));
    const xs = Array.from({length:count},(_,i)=>155+i*(970/(count-1)));
    const y = 365;
    ctx.strokeStyle = "#748f91"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(xs[0],y); ctx.lineTo(xs[xs.length-1],y); ctx.stroke();
    xs.forEach((x,i)=>{
      const active = i <= Math.floor(p*count);
      circle(ctx,x,y,active?22:17,active?"#d8aa6f":"#4b6873","#ffedcf",3);
      ctx.fillStyle = PALETTE.paper; ctx.font = "700 15px 'DM Sans'"; ctx.textAlign = "center"; ctx.fillText(String(i+1).padStart(2,"0"),x,y-42);
      const label = sectionLabels[i] || (lang === "ar" ? "مرحلة " + (i+1) : "Stage " + (i+1));
      rounded(ctx,x-94,420,188,88,13,active?"#8e6b4b55":"#ffffff0d","#ffffff2b");
      ctx.fillStyle = active ? PALETTE.gold : PALETTE.muted;
      ctx.font = lang === "ar" ? "600 14px 'IBM Plex Sans Arabic'" : "600 14px 'DM Sans'";
      wrapped(ctx,label,x,456,158,20,3,"center",lang);
    });
  }

  function drawEnvironment(ctx, p, lang) {
    const drift = Math.sin(p * Math.PI * 2) * 15;
    const sky = ctx.createLinearGradient(0, 135, 0, 600);
    sky.addColorStop(0, "#617f8a");
    sky.addColorStop(1, "#243d47");
    ctx.fillStyle = sky;
    ctx.fillRect(58, 142, 1164, 480);

    circle(ctx, 1030, 235, 47, "#e8c28a", "#f9e4b9", 2);
    ctx.fillStyle = "#314a50";
    ctx.beginPath();
    ctx.moveTo(58, 480); ctx.lineTo(245, 270); ctx.lineTo(420, 470);
    ctx.lineTo(625, 235); ctx.lineTo(840, 470); ctx.lineTo(1030, 300);
    ctx.lineTo(1222, 482); ctx.lineTo(1222, 622); ctx.lineTo(58, 622);
    ctx.closePath(); ctx.fill();

    ctx.fillStyle = "#405e59";
    ctx.beginPath();
    ctx.moveTo(58, 520); ctx.quadraticCurveTo(300, 415, 520, 530);
    ctx.quadraticCurveTo(790, 650, 1020, 500);
    ctx.quadraticCurveTo(1120, 445, 1222, 500);
    ctx.lineTo(1222, 622); ctx.lineTo(58, 622); ctx.closePath(); ctx.fill();

    ctx.strokeStyle = "#c3a778";
    ctx.lineWidth = 15;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(100, 610);
    ctx.bezierCurveTo(360, 550, 430, 620, 650, 585);
    ctx.bezierCurveTo(865, 545, 940, 610, 1170, 565);
    ctx.stroke();

    // A faceless guide figure preserves the project's no-facial-features rule.
    const x = 500 + drift;
    const bounce = Math.sin(p * Math.PI * 4) * 5;
    circle(ctx, x, 350 + bounce, 32, "#d8b18a", "#f7dfbc", 2);
    ctx.fillStyle = "#172d39";
    ctx.beginPath();
    ctx.moveTo(x - 32, 385 + bounce);
    ctx.quadraticCurveTo(x - 65, 440 + bounce, x - 48, 526);
    ctx.lineTo(x + 48, 526);
    ctx.quadraticCurveTo(x + 65, 440 + bounce, x + 32, 385 + bounce);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#d6b68a";
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(x - 25, 410 + bounce);
    ctx.lineTo(x - 72, 462 + bounce);
    ctx.lineTo(x - 93, 438 + Math.sin(p * Math.PI * 2) * 12);
    ctx.moveTo(x + 24, 410 + bounce);
    ctx.lineTo(x + 70, 455 + bounce);
    ctx.stroke();
    ctx.strokeStyle = "#101f29";
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.moveTo(x - 15, 520);
    ctx.lineTo(x - 28, 580 + bounce);
    ctx.moveTo(x + 15, 520);
    ctx.lineTo(x + 35, 578 - bounce);
    ctx.stroke();

    const orbX = 835 + Math.cos(p * Math.PI * 2) * 26;
    const orbY = 315 + Math.sin(p * Math.PI * 2) * 18;
    circle(ctx, orbX, orbY, 39, "#e7bd7a22", "#eccb92", 2);
    circle(ctx, orbX, orbY, 17, "#f5d89a", "#fff0c7", 2);
    for (let i = 0; i < 3; i++) {
      const a = p * Math.PI * 2 + i * Math.PI * 2 / 3;
      circle(ctx, orbX + Math.cos(a) * 55, orbY + Math.sin(a) * 55, 4, "#e8c98f");
    }

    ctx.fillStyle = "#aac1b5";
    for (let i = 0; i < 8; i++) {
      const px = 130 + i * 145;
      const py = 455 + Math.sin(i * 2 + p * 5) * 9;
      ctx.strokeStyle = "#aac1b5";
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(px, py + 24); ctx.lineTo(px, py); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(px - 9, py + 7, 10, 4, -.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(px + 9, py, 10, 4, .4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = PALETTE.paper;
    ctx.font = lang === "ar" ? "600 16px 'IBM Plex Sans Arabic'" : "600 16px 'DM Sans'";
    ctx.textAlign = "center";
    ctx.fillText(lang === "ar" ? "مشهد قصصي توضيحي بشخصية بلا ملامح" : "Illustrative story scene with a faceless guide", 650, 552);
  }

  function drawDiagram(ctx, p, section, scene, lang) {
    const bullets = Array.isArray(section.bullets) ? section.bullets : [];
    const labels = bullets.length ? bullets.slice(0,4).map(x=>valueOf(x,lang)) : [];
    if (!labels.length) labels.push(valueOf(scene.visualDescription,lang) || valueOf(scene.narration,lang));
    const count = Math.min(4, labels.length);
    const cx = 650, cy = 380;
    const positions = count === 1 ? [[650,385]] : count === 2 ? [[390,380],[910,380]] : count === 3 ? [[650,230],[360,500],[940,500]] : [[350,255],[950,255],[350,520],[950,520]];
    ctx.save(); ctx.strokeStyle = "#c8a878"; ctx.lineWidth = 3;
    positions.forEach(([x,y])=>{ ctx.beginPath(); ctx.moveTo(cx,cy); ctx.lineTo(x,y); ctx.stroke(); });
    ctx.restore();
    circle(ctx,cx,cy,96,"#5a2635","#e8c38a",4);
    ctx.fillStyle = PALETTE.paper; ctx.font = lang === "ar" ? "700 21px 'IBM Plex Sans Arabic'" : "700 21px 'DM Sans'";
    wrapped(ctx,valueOf(scene.title,lang)||valueOf(section.title,lang)||"MINWAAT",cx,cy-8,150,27,3,"center",lang);
    positions.forEach(([x,y],i)=>{
      const active = p >= i/count;
      const pulse = active ? 3 + Math.sin(p*Math.PI*4+i)*3 : 0;
      circle(ctx,x,y,54+pulse,"#263f4d",active?"#e9bd80":"#637982",3);
      ctx.fillStyle = active ? PALETTE.paper : PALETTE.muted;
      ctx.font = lang === "ar" ? "600 16px 'IBM Plex Sans Arabic'" : "600 16px 'DM Sans'";
      wrapped(ctx,labels[i],x,y-4,88,19,3,"center",lang);
    });
  }

  function render(canvas, sceneIndex, progress, course, lang) {
    if (!canvas || typeof canvas.getContext !== "function") throw new TypeError("A canvas element is required.");
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D rendering is unavailable.");
    const data = course || {};
    const scenes = Array.isArray(data.scenes) ? data.scenes : [];
    const index = Math.max(0, Math.min(scenes.length - 1, Number(sceneIndex) || 0));
    const scene = scenes[index] || {};
    const sections = Array.isArray(data.sections) ? data.sections : [];
    const section = sections[Math.min(index, Math.max(0,sections.length-1))] || {};
    const language = lang === "en" ? "en" : "ar";
    const p = Math.max(0, Math.min(1, Number(progress) || 0));
    const type = classify(scene, data, section, language);
    const title = valueOf(scene.title,language) || valueOf(data.title,language) || (language === "ar" ? "رحلة معرفية" : "Learning journey");

    background(ctx,p,index);
    header(ctx,title,index,Math.max(1,scenes.length),language);

    if (type === "solar") drawSolar(ctx,p,language);
    else if (type === "atom") drawAtom(ctx,p,language);
    else if (type === "water") drawWater(ctx,p,language);
    else if (type === "plant") drawPlant(ctx,p,language);
    else if (type === "volcano") drawVolcano(ctx,p,language);
    else if (type === "cell") drawCell(ctx,p,language);
    else if (type === "circuit") drawCircuit(ctx,p,language);
    else if (type === "earth") drawEarth(ctx,p,language);
    else if (type === "map") drawMap(ctx,p,language);
    else if (type === "timeline") {
      const labels = sections.map(s=>valueOf(s.title,language)).filter(Boolean);
      drawTimeline(ctx,p,labels,language);
    } else if (type === "environment") drawEnvironment(ctx,p,language);
    else drawDiagram(ctx,p,section,scene,language);

    const narration = valueOf(scene.narration,language);
    if (narration) {
      rounded(ctx, 72, 570, 1136, 70, 14, "#071521d9", "#ffffff1d");
      ctx.fillStyle = "#e8d3b0";
      ctx.font = language === "ar" ? "15px 'IBM Plex Sans Arabic', sans-serif" : "15px 'DM Sans', sans-serif";
      wrapped(ctx,narration,language === "ar" ? 1175 : 105,594,language === "ar" ? 1060 : 1060,21,2,language === "ar" ? "right" : "left",language);
    }
    footer(ctx,p,language);
    return { version: VERSION, type, sceneIndex: index, progress: p };
  }

  root.MinwaatMotionEngine = Object.freeze({
    version: VERSION,
    classify,
    render
  });
})(window);
