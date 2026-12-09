(() => {
  "use strict";

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ======================= PRELOADER ======================= */
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.scrollTo(0, 0);
  document.body.classList.add("loading");
  const log = $("#loaderLog");
  const bar = $("#loaderBar");
  const steps = [
    "> dotnet build Adhishvar.Portfolio.sln",
    "  Restoring packages…",
    "  Loading projects & experience…",
    "  Running 500+ sanity tests…",
    '  <span class="ok">Build succeeded. 0 errors, 0 warnings.</span>',
  ];
  let i = 0;
  const tick = () => {
    if (i < steps.length) {
      log.innerHTML += (i ? "\n" : "") + steps[i];
      i++;
      bar.style.width = (i / steps.length) * 100 + "%";
      setTimeout(tick, reduced ? 40 : 230 + Math.random() * 120);
    } else {
      setTimeout(finishLoading, reduced ? 50 : 350);
    }
  };
  const finishLoading = () => {
    $("#loader").classList.add("done");
    document.body.classList.remove("loading");
    document.body.classList.add("is-ready");
    frame.start();
    if (lenis) lenis.start();
  };

  /* ======================= SMOOTH SCROLL ======================= */
  let lenis = null;
  window.addEventListener("load", () => {
    if (!reduced && window.Lenis) {
      lenis = new window.Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 1 });
      if (document.body.classList.contains("loading")) lenis.stop();
      const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  });

  // anchor links
  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      const el = id === "#top" ? document.body : $(id);
      if (!el) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(id === "#top" ? 0 : el, { offset: -70, duration: 1.4 });
      else window.scrollTo({ top: id === "#top" ? 0 : el.getBoundingClientRect().top + scrollY - 70, behavior: reduced ? "auto" : "smooth" });
    });
  });

  /* ======================= CURSOR ======================= */
  const cursor = $("#cursor");
  const mouse = { x: innerWidth / 2, y: innerHeight / 2, nx: 0, ny: 0 };
  const cpos = { x: mouse.x, y: mouse.y };
  window.addEventListener("pointermove", (e) => {
    mouse.x = e.clientX; mouse.y = e.clientY;
    mouse.nx = (e.clientX / innerWidth) * 2 - 1;
    mouse.ny = (e.clientY / innerHeight) * 2 - 1;
  });
  if (fine) {
    const loop = () => {
      cpos.x = lerp(cpos.x, mouse.x, 0.2);
      cpos.y = lerp(cpos.y, mouse.y, 0.2);
      cursor.style.transform = `translate(${cpos.x}px, ${cpos.y}px)`;
      requestAnimationFrame(loop);
    };
    loop();
    $$("a, button, .chips span, [data-tilt]").forEach((el) => {
      el.addEventListener("mouseenter", () => cursor.classList.toggle("hover", !el.matches("[data-tilt]")));
      el.addEventListener("mouseleave", () => cursor.classList.remove("hover"));
    });
  }

  /* ======================= NAV ======================= */
  const nav = $("#nav");
  let lastY = 0;
  const navLinks = $$(".nav__links a");
  const sections = navLinks.map((a) => $(a.getAttribute("href")));
  const onScroll = () => {
    const y = scrollY;
    nav.classList.toggle("scrolled", y > 40);
    nav.classList.toggle("hidden", y > 400 && y > lastY);
    lastY = y;
    let current = -1;
    sections.forEach((s, idx) => { if (s && s.getBoundingClientRect().top < innerHeight * 0.4) current = idx; });
    navLinks.forEach((a, idx) => a.classList.toggle("active", idx === current));
    updateRail();
  };
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ======================= REVEALS ======================= */
  $$(".reveal-words").forEach((el) => {
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map((w, k) => `<span class="w"><span style="transition-delay:${k * 28}ms">${w}</span></span>`).join(" ");
  });

  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const el = en.target;
      // stagger siblings
      const sibs = $$(":scope > .reveal-up", el.parentElement);
      const idx = Math.max(0, sibs.indexOf(el));
      el.style.transitionDelay = `${Math.min(idx, 6) * 80}ms`;
      el.classList.add("in");
      $$("[data-count]", el).forEach(countUp);
      io.unobserve(el);
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });
  $$(".reveal-up, .reveal-words").forEach((el) => io.observe(el));

  // code lines stagger
  const code = $("#code");
  $$(".ln", code).forEach((l, k) => (l.style.transitionDelay = `${300 + k * 70}ms`));

  /* ======================= COUNTERS ======================= */
  function countUp(el) {
    const target = parseFloat(el.dataset.count);
    const dec = parseInt(el.dataset.decimals || "0", 10);
    const dur = reduced ? 1 : 1800;
    const t0 = performance.now();
    const step = (t) => {
      const p = clamp((t - t0) / dur, 0, 1);
      const e = 1 - Math.pow(1 - p, 4);
      el.textContent = (target * e).toFixed(dec);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ======================= TIMELINE RAIL ======================= */
  const timeline = $("#timeline");
  const railFill = $("#railFill");
  function updateRail() {
    const r = timeline.getBoundingClientRect();
    const p = clamp((innerHeight * 0.6 - r.top) / r.height, 0, 1);
    railFill.style.transform = `scaleY(${p})`;
  }

  /* ======================= TILT + SPOTLIGHT ======================= */
  if (fine && !reduced) {
    $$("[data-tilt]").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        el.style.setProperty("--mx", `${px * 100}%`);
        el.style.setProperty("--my", `${py * 100}%`);
        el.style.transform = `perspective(1200px) rotateX(${(0.5 - py) * 3}deg) rotateY(${(px - 0.5) * 4}deg) translateY(-4px)`;
      });
      el.addEventListener("pointerleave", () => (el.style.transform = ""));
    });

    $$("[data-magnetic]").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        el.style.transform = `translate(${dx * 0.25}px, ${dy * 0.35}px)`;
      });
      el.addEventListener("pointerleave", () => (el.style.transform = ""));
    });
  }

  /* ======================= helpers ======================= */
  function fitCanvas(c, ctx, scale = 1) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2) * scale;
    const w = c.clientWidth, h = c.clientHeight;
    c.width = Math.max(1, Math.round(w * dpr));
    c.height = Math.max(1, Math.round(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w, h };
  }
  function visibility(el, cb) {
    new IntersectionObserver(([e]) => cb(e.isIntersecting), { threshold: 0 }).observe(el);
  }

  /* ======================= THEME ======================= */
  const theme = {};
  function readTheme() {
    const cs = getComputedStyle(document.documentElement);
    theme.col = cs.getPropertyValue("--c-col").trim();
    theme.beam = cs.getPropertyValue("--c-beam").trim();
    theme.grid = cs.getPropertyValue("--c-grid").trim();
    theme.text = cs.getPropertyValue("--text").trim();
    theme.accent = cs.getPropertyValue("--accent-rgb").trim();
    theme.dark = document.documentElement.dataset.theme === "dark";
  }
  readTheme();
  $("#themeToggle").addEventListener("click", () => {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    if (next === "dark") root.dataset.theme = "dark"; else delete root.dataset.theme;
    try { localStorage.setItem("theme", next); } catch (_) { /* ignore */ }
    readTheme();
  });

  /* ======================= HERO: 3D STEEL FRAME ======================= */
  const frame = (() => {
    const c = $("#frame");
    const ctx = c.getContext("2d");
    let W = 0, H = 0, visible = true, started = false, tStart = 0;
    const hudMembers = $("#hudMembers");

    // Build a steel frame: columns, beams (x & z), and braces.
    const NX = 4, NZ = 2, LV = 4, BX = 1.1, BZ = 1.1, SH = 0.85;
    const ox = (NX * BX) / 2, oz = (NZ * BZ) / 2, oy = (LV * SH) / 2;
    const P = (ix, iy, iz) => [ix * BX - ox, iy * SH - oy, iz * BZ - oz];
    const members = [];
    const add = (a, b, order, type) => members.push({ a, b, order: order + Math.random() * 0.35, type });
    for (let l = 0; l < LV; l++) {
      for (let ix = 0; ix <= NX; ix++)
        for (let iz = 0; iz <= NZ; iz++) add(P(ix, l, iz), P(ix, l + 1, iz), l * 1.0, "col");
      for (let iz = 0; iz <= NZ; iz++)
        for (let ix = 0; ix < NX; ix++) add(P(ix, l + 1, iz), P(ix + 1, l + 1, iz), l * 1.0 + 0.5, "beam");
      for (let ix = 0; ix <= NX; ix++)
        for (let iz = 0; iz < NZ; iz++) add(P(ix, l + 1, iz), P(ix, l + 1, iz + 1), l * 1.0 + 0.6, "beam");
      // X-bracing on end bays
      [0, NX - 1].forEach((ix) => {
        add(P(ix, l, 0), P(ix + 1, l + 1, 0), l + 0.8, "brace");
        add(P(ix + 1, l, NZ), P(ix, l + 1, NZ), l + 0.8, "brace");
      });
    }
    const maxOrder = Math.max(...members.map((m) => m.order)) + 1;
    const BUILD = reduced ? 0.01 : 3.2; // seconds

    let rotY = 0.6, rotX = -0.32;
    let clash = { m: null, t: -10 };

    function resize() { ({ w: W, h: H } = fitCanvas(c, ctx)); }
    resize();
    window.addEventListener("resize", resize);
    visibility(c, (v) => (visible = v));

    function project(p, cy, sy, cx, sx, f, d, X, Y) {
      let x = p[0] * cy - p[2] * sy;
      let z = p[0] * sy + p[2] * cy;
      let y = p[1] * cx - z * sx;
      z = p[1] * sx + z * cx;
      const k = f / (z + d);
      return [X + x * k, Y - y * k, z];
    }

    function draw(now) {
      requestAnimationFrame(draw);
      if (!visible || !started) return;
      const t = (now - tStart) / 1000;
      ctx.clearRect(0, 0, W, H);

      const mobile = W < 760;
      const X = mobile ? W * 0.5 : W * (W > 1100 ? 0.72 : 0.74);
      const Y = mobile ? H * 0.62 : H * 0.52;
      const f = mobile ? Math.min(W * 0.75, H * 0.8) : Math.min(W * 0.52, H * 0.95);
      const d = 7.5;

      rotY = lerp(rotY, 0.6 + (reduced ? 0 : t * 0.08) + mouse.nx * 0.45, 0.05);
      rotX = lerp(rotX, -0.3 - mouse.ny * 0.12, 0.05);
      const cy = Math.cos(rotY), sy = Math.sin(rotY), cx = Math.cos(rotX), sx = Math.sin(rotX);
      const proj = (p) => project(p, cy, sy, cx, sx, f, d, X, Y);

      ctx.globalAlpha = mobile ? 0.45 : 1;

      // ground grid
      ctx.lineWidth = 1;
      for (let g = -6; g <= 6; g++) {
        const a1 = proj([g * 0.55, -oy, -3.3]), a2 = proj([g * 0.55, -oy, 3.3]);
        const b1 = proj([-3.3, -oy, g * 0.55]), b2 = proj([3.3, -oy, g * 0.55]);
        ctx.strokeStyle = `rgba(${theme.grid},${theme.dark ? 0.045 : 0.06})`;
        ctx.beginPath(); ctx.moveTo(a1[0], a1[1]); ctx.lineTo(a2[0], a2[1]);
        ctx.moveTo(b1[0], b1[1]); ctx.lineTo(b2[0], b2[1]); ctx.stroke();
      }

      // occasional "clash check" highlight
      const progress = clamp(t / BUILD, 0, 1);
      if (progress >= 1 && t - clash.t > 2.6) {
        const beams = members.filter((m) => m.type !== "col");
        clash = { m: beams[(Math.random() * beams.length) | 0], t };
      }

      let built = 0;
      const nodes = [];
      for (const m of members) {
        const local = clamp((progress * maxOrder - m.order) / 0.9, 0, 1);
        if (local <= 0) continue;
        if (local >= 1) built++;
        const e = 1 - Math.pow(1 - local, 3);
        const b = [lerp(m.a[0], m.b[0], e), lerp(m.a[1], m.b[1], e), lerp(m.a[2], m.b[2], e)];
        const A = proj(m.a), B = proj(b);
        const depth = clamp((1 - ((A[2] + B[2]) / 2 + 3) / 6) * (theme.dark ? 1 : 1.5), 0.15, 1.4);
        let col, lw;
        if (m.type === "brace") { col = `rgba(${theme.beam},${0.18 * depth + 0.06})`; lw = 1; }
        else if (m.type === "col") { col = `rgba(${theme.col},${0.55 * depth + 0.1})`; lw = 1.6; }
        else { col = `rgba(${theme.beam},${0.6 * depth + 0.12})`; lw = 1.3; }
        ctx.strokeStyle = col; ctx.lineWidth = lw;
        ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke();
        if (local >= 1 && m.type === "col") nodes.push(proj(m.b));
      }

      // nodes
      ctx.fillStyle = `rgba(${theme.accent},0.85)`;
      for (const n of nodes) ctx.fillRect(n[0] - 2, n[1] - 2, 4, 4);

      // clash highlight
      if (clash.m) {
        const age = t - clash.t;
        const a = clamp(1 - age / 1.6, 0, 1);
        if (a > 0) {
          const A = proj(clash.m.a), B = proj(clash.m.b);
          ctx.save();
          ctx.shadowColor = `rgb(${theme.accent})`; ctx.shadowBlur = 16;
          ctx.strokeStyle = `rgba(${theme.accent},${a})`; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke();
          ctx.restore();
          if (!mobile) {
            const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2;
            ctx.strokeStyle = `rgba(${theme.accent},${a * 0.6})`; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx + 30, my - 30); ctx.lineTo(mx + 120, my - 30); ctx.stroke();
            ctx.globalAlpha = a; ctx.fillStyle = theme.text;
            ctx.font = "500 11px 'JetBrains Mono', monospace";
            ctx.fillText("CHECK ✓ PASSED", mx + 34, my - 36);
          }
        }
      }
      ctx.globalAlpha = 1;
      if (hudMembers) hudMembers.textContent = `NODES ${built}/${members.length}`;
    }
    requestAnimationFrame(draw);
    return { start() { if (!started) { started = true; tStart = performance.now(); } } };
  })();

  /* ======================= CLASHAGON ARENA ======================= */
  (() => {
    const c = $("#arena");
    const ctx = c.getContext("2d");
    let W = 0, H = 0, visible = false;
    const COLORS = ["#5b7cff", "#7fa7ff", "#4ade80", "#f472b6", "#facc15", "#a78bfa", "#22d3ee"];
    const fighters = [];
    const sparks = [];
    function resize() { ({ w: W, h: H } = fitCanvas(c, ctx)); }
    resize();
    window.addEventListener("resize", resize);
    visibility(c, (v) => (visible = v));

    function spawn(x, y) {
      const r = 11 + Math.random() * 9;
      const a = Math.random() * Math.PI * 2, s = 1.6 + Math.random() * 1.6;
      fighters.push({
        x: x ?? r + Math.random() * (W - 2 * r), y: y ?? r + Math.random() * (H - 2 * r),
        vx: Math.cos(a) * s, vy: Math.sin(a) * s, r, m: r * r,
        hp: 1, color: COLORS[(Math.random() * COLORS.length) | 0], flash: 0, spin: Math.random() * 6,
      });
    }
    for (let k = 0; k < 7; k++) spawn();
    c.addEventListener("click", (e) => {
      const r = c.getBoundingClientRect();
      if (fighters.length >= 14) fighters.shift();
      spawn(e.clientX - r.left, e.clientY - r.top);
    });

    function burst(x, y, color, n) {
      for (let k = 0; k < n; k++) {
        const a = Math.random() * Math.PI * 2, s = 1 + Math.random() * 3.5;
        sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, color });
      }
    }

    function step() {
      requestAnimationFrame(step);
      if (!visible) return;
      ctx.fillStyle = "rgba(13,16,20,0.35)";
      ctx.fillRect(0, 0, W, H);

      // arena ring
      ctx.strokeStyle = "rgba(255,255,255,0.05)";
      ctx.lineWidth = 1;
      ctx.strokeRect(8.5, 8.5, W - 17, H - 17);

      for (const f of fighters) {
        f.x += f.vx; f.y += f.vy; f.spin += 0.05;
        // keep speed lively
        const sp = Math.hypot(f.vx, f.vy);
        if (sp < 1.4) { f.vx *= 1.02; f.vy *= 1.02; }
        if (sp > 4.5) { f.vx *= 0.98; f.vy *= 0.98; }
        if (f.x < f.r + 8) { f.x = f.r + 8; f.vx = Math.abs(f.vx); }
        if (f.x > W - f.r - 8) { f.x = W - f.r - 8; f.vx = -Math.abs(f.vx); }
        if (f.y < f.r + 8) { f.y = f.r + 8; f.vy = Math.abs(f.vy); }
        if (f.y > H - f.r - 8) { f.y = H - f.r - 8; f.vy = -Math.abs(f.vy); }
        f.flash *= 0.85;
      }

      for (let a = 0; a < fighters.length; a++) {
        for (let b = a + 1; b < fighters.length; b++) {
          const A = fighters[a], B = fighters[b];
          const dx = B.x - A.x, dy = B.y - A.y, dist = Math.hypot(dx, dy), min = A.r + B.r;
          if (dist === 0 || dist >= min) continue;
          const nx = dx / dist, ny = dy / dist;
          const overlap = (min - dist) / 2;
          A.x -= nx * overlap; A.y -= ny * overlap; B.x += nx * overlap; B.y += ny * overlap;
          const rv = (B.vx - A.vx) * nx + (B.vy - A.vy) * ny;
          if (rv > 0) continue;
          const j = (-(1 + 1) * rv) / (1 / A.m + 1 / B.m);
          A.vx -= (j / A.m) * nx; A.vy -= (j / A.m) * ny;
          B.vx += (j / B.m) * nx; B.vy += (j / B.m) * ny;
          const dmg = Math.min(0.35, Math.abs(rv) * 0.06);
          A.hp -= dmg * (B.r / A.r); B.hp -= dmg * (A.r / B.r);
          A.flash = B.flash = 1;
          burst(A.x + nx * A.r, A.y + ny * A.r, "#fff", 6);
        }
      }

      for (let k = fighters.length - 1; k >= 0; k--) {
        const f = fighters[k];
        if (f.hp <= 0) {
          burst(f.x, f.y, f.color, 26);
          fighters.splice(k, 1);
          setTimeout(() => spawn(), 900);
        }
      }

      for (let k = sparks.length - 1; k >= 0; k--) {
        const s = sparks[k];
        s.x += s.vx; s.y += s.vy; s.vx *= 0.94; s.vy *= 0.94; s.life -= 0.035;
        if (s.life <= 0) { sparks.splice(k, 1); continue; }
        ctx.globalAlpha = s.life;
        ctx.fillStyle = s.color;
        ctx.fillRect(s.x - 1.5, s.y - 1.5, 3, 3);
      }
      ctx.globalAlpha = 1;

      for (const f of fighters) {
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.shadowColor = f.color; ctx.shadowBlur = 14;
        ctx.fillStyle = f.flash > 0.3 ? "#fff" : f.color;
        // hexagon body
        ctx.rotate(f.spin);
        ctx.beginPath();
        for (let s = 0; s < 6; s++) {
          const ang = (s / 6) * Math.PI * 2;
          ctx[s ? "lineTo" : "moveTo"](Math.cos(ang) * f.r, Math.sin(ang) * f.r);
        }
        ctx.closePath(); ctx.fill();
        ctx.restore();
        // hp ring
        ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(f.hp, 0, 1));
        ctx.stroke();
      }
    }
    requestAnimationFrame(step);
  })();

  /* ======================= PIXEL PULSE ======================= */
  (() => {
    const c = $("#pixel");
    const ctx = c.getContext("2d");
    const PW = 128, PH = 80;
    c.width = PW; c.height = PH;
    let visible = false;
    visibility(c, (v) => (visible = v));
    let t = 0, last = 0;
    const stars = Array.from({ length: 40 }, () => [Math.random() * PW, Math.random() * PH * 0.5, Math.random()]);

    const mtn = (x, s, amp, base) =>
      base - Math.abs(Math.sin(x * 0.045 * s) * amp + Math.sin(x * 0.11 * s + 1.3) * amp * 0.4);

    function draw(now) {
      requestAnimationFrame(draw);
      if (!visible || now - last < 1000 / 30) return;
      last = now; t++;

      // sky bands
      const sky = ["#140b2a", "#1e1040", "#2c1150", "#45145e", "#6a1a5e", "#93225a"];
      const hz = 52;
      for (let b = 0; b < sky.length; b++) {
        ctx.fillStyle = sky[b];
        ctx.fillRect(0, (b * hz) / sky.length, PW, hz / sky.length + 1);
      }
      // stars
      for (const s of stars) {
        ctx.fillStyle = (t + s[2] * 40) % 40 < 30 ? "#ffffff" : "#6b5a8a";
        ctx.fillRect(s[0] | 0, s[1] | 0, 1, 1);
      }
      // sun with stripes
      const sx = 92, sy = 40, sr = 17;
      for (let y = -sr; y <= 0; y++) {
        const w = Math.sqrt(sr * sr - y * y) | 0;
        const stripe = y > -9 && ((y + (t >> 1)) % 4 === 0);
        if (stripe) continue;
        ctx.fillStyle = y < -10 ? "#ffd166" : y < -5 ? "#ff9f43" : "#ff6b2c";
        ctx.fillRect(sx - w, sy + y + 12, w * 2, 1);
      }
      // mountains (two layers, parallax)
      for (let x = 0; x < PW; x++) {
        const h1 = mtn(x + t * 0.25, 1, 14, hz) | 0;
        ctx.fillStyle = "#3a1458"; ctx.fillRect(x, h1, 1, hz - h1);
        const h2 = mtn(x + t * 0.6 + 200, 1.6, 9, hz + 1) | 0;
        ctx.fillStyle = "#1c0b33"; ctx.fillRect(x, h2, 1, hz + 1 - h2);
      }
      // ground
      ctx.fillStyle = "#0d0620";
      ctx.fillRect(0, hz, PW, PH - hz);
      ctx.fillStyle = "#ff2fb3";
      // horizontal grid lines moving toward viewer
      for (let k = 0; k < 8; k++) {
        const p = ((k + (t % 12) / 12) / 8);
        const y = hz + Math.pow(p, 2.2) * (PH - hz);
        ctx.fillRect(0, y | 0, PW, 1);
      }
      // vertical perspective lines
      for (let k = -10; k <= 10; k++) {
        for (let y = hz; y < PH; y += 1) {
          const p = (y - hz) / (PH - hz);
          const x = PW / 2 + k * (3 + p * 14);
          if (((y + k) & 1) === 0) ctx.fillRect(x | 0, y, 1, 1);
        }
      }
      // equaliser bars (audio)
      for (let k = 0; k < 10; k++) {
        const h = 2 + ((Math.sin(t * 0.25 + k * 1.7) + Math.sin(t * 0.13 + k)) * 2.5 + 5) | 0;
        ctx.fillStyle = k % 2 ? "#7fa7ff" : "#4ade80";
        ctx.fillRect(6 + k * 3, PH - 6 - h, 2, h);
      }
      // REC badge
      if ((t >> 4) % 2 === 0) { ctx.fillStyle = "#ff3b3b"; ctx.fillRect(PW - 10, 5, 4, 4); }
    }
    requestAnimationFrame(draw);
  })();

  /* ======================= MISC ======================= */
  $("#year").textContent = new Date().getFullYear();
  const clockEl = $("#clock");
  const clock = () => {
    clockEl.textContent = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" }).format(new Date());
  };
  clock(); setInterval(clock, 15000);

  const toast = $("#toast");
  $("#copyMail").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText("adhishvar.46@gmail.com"); } catch (_) { /* ignore */ }
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 1800);
  });

  onScroll();
  tick();
})();
