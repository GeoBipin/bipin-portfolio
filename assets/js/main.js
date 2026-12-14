/* Portfolio interactions. Plain JavaScript, no libraries. */
(() => {
  "use strict";

  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rafThrottle = (fn) => { let t = 0; return (...a) => { if (t) return; t = requestAnimationFrame(() => { t = 0; fn(...a); }); }; };

  // Header, scroll progress bar and back-to-top button
  const header = $(".header");
  const progress = $(".progress-bar");
  const toTop = $(".to-top");
  const onScroll = rafThrottle(() => {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - innerHeight;
    header && header.classList.toggle("is-scrolled", y > 20);
    progress && progress.style.setProperty("--scroll", max > 0 ? (y / max).toFixed(4) : 0);
    toTop && toTop.classList.toggle("is-visible", y > 700);
    updateTimeline();
  });
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);

  // Mobile menu
  const nav = $("#site-nav");
  const navToggle = $(".nav-toggle");
  const backdrop = $(".nav-backdrop");
  const setNav = (open) => {
    if (!nav || !navToggle) return;
    nav.classList.toggle("is-open", open);
    backdrop && backdrop.classList.toggle("is-open", open);
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    navToggle.innerHTML = open ? '<i class="bi bi-x-lg"></i>' : '<i class="bi bi-list"></i>';
    document.body.style.overflow = open ? "hidden" : "";
  };
  navToggle && navToggle.addEventListener("click", () => setNav(!nav.classList.contains("is-open")));
  backdrop && backdrop.addEventListener("click", () => setNav(false));
  $$(".nav a").forEach((a) => a.addEventListener("click", () => setNav(false)));
  addEventListener("keydown", (e) => { if (e.key === "Escape" && nav && nav.classList.contains("is-open")) setNav(false); });
  matchMedia("(min-width: 1080px)").addEventListener("change", (e) => e.matches && setNav(false));

  // Highlight the menu link for the section on screen
  const navLinks = $$(".nav__link[href^='#']");
  const spyTargets = navLinks.map((l) => $(l.getAttribute("href"))).filter(Boolean);
  if ("IntersectionObserver" in window && spyTargets.length) {
    const visible = new Map();
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((en) => visible.set(en.target.id, en.isIntersecting ? en.intersectionRatio : 0));
      let best = null, bestRatio = 0;
      visible.forEach((r, id) => { if (r > bestRatio) { bestRatio = r; best = id; } });
      navLinks.forEach((l) => l.classList.toggle("is-active", best && l.getAttribute("href") === "#" + best));
    }, { rootMargin: "-35% 0px -55% 0px", threshold: [0, 0.01, 0.2, 0.5, 1] });
    spyTargets.forEach((t) => spy.observe(t));
  }

  // Fade sections in as they scroll into view
  const reveals = $$(".reveal");
  reveals.forEach((el) => {
    if (el.style.getPropertyValue("--i")) return;
    const sibs = [...el.parentElement.children].filter((c) => c.classList.contains("reveal"));
    el.style.setProperty("--i", Math.min(sibs.indexOf(el), 5));
  });
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      // also show anything scrolled past quickly
      entries.forEach((en) => { if (en.isIntersecting || en.boundingClientRect.top < 0) { en.target.classList.add("is-visible"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("is-visible"));
  }

  // Typing effect for job titles in the hero
  const typedEl = $(".typed");
  if (typedEl) {
    const items = (typedEl.dataset.items || "").split("|").map((s) => s.trim()).filter(Boolean);
    if (reduceMotion || items.length < 2) {
      typedEl.textContent = items[0] || "";
    } else {
      let i = 0, ch = 0, deleting = false;
      const tick = () => {
        const word = items[i];
        ch += deleting ? -1 : 1;
        typedEl.textContent = word.slice(0, ch);
        let delay = deleting ? 38 : 78;
        if (!deleting && ch === word.length) { delay = 1900; deleting = true; }
        else if (deleting && ch === 0) { deleting = false; i = (i + 1) % items.length; delay = 380; }
        setTimeout(tick, delay);
      };
      setTimeout(tick, 700);
    }
  }

  // Count-up stats, counted from the page itself
  const statSources = {
    projects: () => $$(".project").length,
    talks: () => $$(".conf[data-type='oral'], .conf[data-type='poster']").length,
    awards: () => $$("#awards .cred-card").length,
    certs: () => $$("#training .cred-card").length,
    roles: () => $$(".tl-item").length,
  };
  const statEls = $$("[data-stat]");
  statEls.forEach((el) => { const f = statSources[el.dataset.stat]; if (f) el.dataset.target = f(); el.textContent = reduceMotion ? el.dataset.target : "0"; });
  const countUp = (el) => {
    const target = +el.dataset.target || 0, start = performance.now(), dur = 1400;
    const step = (now) => {
      const p = Math.min(1, (now - start) / dur);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if (!reduceMotion && "IntersectionObserver" in window) {
    const sio = new IntersectionObserver((entries) => entries.forEach((en) => { if (en.isIntersecting) { countUp(en.target); sio.unobserve(en.target); } }), { threshold: 0.6 });
    statEls.forEach((el) => sio.observe(el));
  }

  // Conference totals, counted from the cards
  const confStats = $("[data-conf-stats]");
  if (confStats) {
    const kinds = [
      ["oral", "Oral presentations", "bi-mic", ""],
      ["poster", "Poster presentations", "bi-easel2", "sky"],
      ["field", "Field event", "bi-compass", "amber"],
      ["attended", "Industry expo", "bi-people", "violet"],
    ];
    confStats.innerHTML = kinds.map(([k, label, icon, tone]) => {
      const n = $$(`.conf[data-type='${k}']`).length;
      if (!n) return "";
      const l = n === 1 ? label.replace(/s$/, "") : label.replace(/event$/, "events").replace(/expo$/, "expos");
      return `<span class="conf-stat"${tone ? ` data-tone="${tone}"` : ""}><i class="bi ${icon}"></i><strong>${n}</strong> ${l}</span>`;
    }).join("");
  }

  // Fill the timeline line while scrolling
  const timeline = $(".timeline");
  function updateTimeline() {
    if (!timeline) return;
    const r = timeline.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (innerHeight * 0.6 - r.top) / r.height));
    timeline.style.setProperty("--progress", p.toFixed(4));
  }
  onScroll();

  // Coordinates readout in the hero
  const coords = $("[data-coords]");
  const hero = $(".hero");
  if (coords && hero && matchMedia("(hover: hover)").matches) {
    const base = { lat: 36.0331, lon: -86.7828 }; // Brentwood, TN
    hero.addEventListener("pointermove", rafThrottle((e) => {
      const r = hero.getBoundingClientRect();
      const lat = base.lat + (0.5 - (e.clientY - r.top) / r.height) * 0.08;
      const lon = base.lon + ((e.clientX - r.left) / r.width - 0.5) * 0.12;
      coords.textContent = `${lat.toFixed(4)}° N   ${Math.abs(lon).toFixed(4)}° W`;
    }));
  }

  // Featured project slideshow
  const feature = $(".feature");
  if (feature) {
    const slides = $$(".feature__media img", feature);
    const pager = $(".feature__pager", feature);
    let idx = 0, timer = null;
    const go = (n) => {
      slides[idx].classList.remove("is-active");
      pager && pager.children[idx] && pager.children[idx].classList.remove("is-active");
      idx = (n + slides.length) % slides.length;
      slides[idx].classList.add("is-active");
      pager && pager.children[idx] && pager.children[idx].classList.add("is-active");
    };
    if (pager) {
      pager.innerHTML = slides.map((_, i) => `<button type="button" aria-label="Show screenshot ${i + 1}"${i === 0 ? ' class="is-active"' : ""}></button>`).join("");
      $$("button", pager).forEach((b, i) => b.addEventListener("click", () => { go(i); restart(); }));
    }
    const restart = () => { clearInterval(timer); if (!reduceMotion && slides.length > 1) timer = setInterval(() => go(idx + 1), 4500); };
    restart();
    feature.addEventListener("mouseenter", () => clearInterval(timer));
    feature.addEventListener("mouseleave", restart);
  }

  // Scroll to a project and highlight it
  $$("[data-jump-project]").forEach((btn) => btn.addEventListener("click", (e) => {
    const target = document.getElementById(btn.dataset.jumpProject);
    if (!target) return;
    e.preventDefault();
    showAllProjects();
    target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    setTimeout(() => { target.classList.remove("project-highlight"); void target.offsetWidth; target.classList.add("project-highlight"); }, 500);
  }));

  // Project filters and Show all button
  const projects = $$(".project");
  const filters = $$(".filter");
  const moreWrap = $(".projects-more");
  const moreBtn = moreWrap && $("button", moreWrap);
  const INITIAL = 9;
  let expanded = false, activeFilter = "all";

  filters.forEach((f) => {
    const key = f.dataset.filter;
    const n = key === "all" ? projects.length : projects.filter((p) => (p.dataset.cat || "").split(/\s+/).includes(key)).length;
    const c = $(".filter__count", f); if (c) c.textContent = n;
    if (!n && key !== "all") f.hidden = true;
  });

  function applyProjects() {
    let shown = 0;
    projects.forEach((p) => {
      const match = activeFilter === "all" || (p.dataset.cat || "").split(/\s+/).includes(activeFilter);
      const limitHit = activeFilter === "all" && !expanded && shown >= INITIAL;
      const visible = match && !limitHit;
      p.classList.toggle("is-hidden", !visible);
      if (visible) { shown++; p.classList.add("is-visible"); }
    });
    if (moreWrap) moreWrap.hidden = !(activeFilter === "all" && !expanded && projects.length > INITIAL);
    if (moreBtn) moreBtn.querySelector("span").textContent = `Show all ${projects.length} projects`;
  }
  function showAllProjects() {
    activeFilter = "all"; expanded = true;
    filters.forEach((f) => f.setAttribute("aria-pressed", String(f.dataset.filter === "all")));
    applyProjects();
  }
  filters.forEach((f) => f.addEventListener("click", () => {
    activeFilter = f.dataset.filter;
    filters.forEach((x) => x.setAttribute("aria-pressed", String(x === f)));
    applyProjects();
  }));
  moreBtn && moreBtn.addEventListener("click", () => { expanded = true; applyProjects(); });
  if (projects.length) applyProjects();

  // Popup helpers
  const syncDialogState = () => document.body.classList.toggle("has-dialog", !!$("dialog[open]"));
  const openDialog = (d) => { if (!d.open) { d.showModal(); syncDialogState(); } };
  $$("dialog").forEach((d) => {
    d.addEventListener("close", syncDialogState);
    d.addEventListener("click", (e) => { if (e.target === d) d.close(); }); // close when clicking outside
    $$("[data-close]", d).forEach((b) => b.addEventListener("click", () => d.close()));
  });

  // Project details popup with tabs
  const modal = $("#project-modal");
  let lastTrigger = null;
  function openProject(card, trigger) {
    if (!modal) return;
    lastTrigger = trigger;
    const details = $(".project__details", card);
    const img = $(".project__media img", card);
    const ph = $(".project__ph", card);
    $(".modal__thumb", modal).innerHTML = img ? `<img src="${img.getAttribute("src")}" alt="">` : (ph ? ph.outerHTML : "");
    $(".modal__title", modal).textContent = $(".project__title", card).textContent.trim();
    $(".modal__date", modal).textContent = ($(".project__date", card) || {}).textContent || "";
    $(".modal__cats", modal).innerHTML = ($(".project__cats", card) || {}).innerHTML || "";

    const sections = $$("section[data-tab]", details);
    const tabs = $(".tabs", modal), body = $(".modal__body", modal);
    const uid = card.id || "p" + Math.random().toString(36).slice(2, 7);
    tabs.innerHTML = sections.map((s, i) => `<button type="button" role="tab" class="tab" id="tab-${uid}-${i}" aria-controls="panel-${uid}-${i}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${s.dataset.tab}</button>`).join("");
    body.innerHTML = sections.map((s, i) => `<div role="tabpanel" id="panel-${uid}-${i}" aria-labelledby="tab-${uid}-${i}"${i ? " hidden" : ""}>${s.innerHTML}</div>`).join("");
    tabs.hidden = sections.length < 2;
    body.scrollTop = 0;

    const links = $("[data-links]", details);
    const foot = $(".modal__foot", modal);
    foot.innerHTML = links ? links.innerHTML : "";
    foot.hidden = !links;

    const tabBtns = $$(".tab", tabs);
    const select = (i, focus) => {
      tabBtns.forEach((t, j) => { t.setAttribute("aria-selected", String(i === j)); t.tabIndex = i === j ? 0 : -1; });
      $$("[role='tabpanel']", body).forEach((p, j) => (p.hidden = i !== j));
      body.scrollTop = 0;
      focus && tabBtns[i].focus();
    };
    tabBtns.forEach((t, i) => {
      t.addEventListener("click", () => select(i));
      t.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight") select((i + 1) % tabBtns.length, true);
        if (e.key === "ArrowLeft") select((i - 1 + tabBtns.length) % tabBtns.length, true);
      });
    });
    openDialog(modal);
  }
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-open]");
    if (!t) return;
    const card = t.closest(".project");
    if (card) openProject(card, t);
  });
  modal && modal.addEventListener("close", () => lastTrigger && lastTrigger.focus && lastTrigger.focus());

  // Photo viewer for single photos and galleries
  const lb = $("#lightbox");
  if (lb) {
    const lbImg = $(".lightbox__img", lb), lbCap = $(".lightbox__caption", lb), lbCount = $(".lightbox__count", lb);
    const prev = $(".lightbox__nav--prev", lb), next = $(".lightbox__nav--next", lb);
    let items = [], pos = 0, lbTrigger = null;
    const show = (i) => {
      pos = (i + items.length) % items.length;
      const it = items[pos];
      lbImg.classList.add("is-loading");
      lbImg.onload = () => lbImg.classList.remove("is-loading");
      lbImg.src = it.src;
      lbImg.alt = it.caption || "";
      lbCap.innerHTML = "";
      lbCap.append(document.createTextNode(it.caption || ""));
      const a = document.createElement("a");
      a.href = it.src; a.target = "_blank"; a.rel = "noopener";
      a.innerHTML = '<i class="bi bi-box-arrow-up-right"></i> Open full size';
      lbCap.append(a);
      lbCount.textContent = items.length > 1 ? `${pos + 1} / ${items.length}` : "";
      prev.hidden = next.hidden = items.length < 2;
    };
    document.addEventListener("click", (e) => {
      const t = e.target.closest("[data-lightbox]");
      if (!t) return;
      e.preventDefault();
      lbTrigger = t;
      const g = t.dataset.gallery;
      const group = g ? $$(`[data-lightbox][data-gallery="${g}"]`) : [t];
      items = group.map((el) => ({ src: el.dataset.lightbox, caption: el.dataset.caption || "" }));
      openDialog(lb);
      show(Math.max(0, group.indexOf(t)));
    });
    const stage = $(".lightbox__stage", lb);
    [stage, lb].forEach((el) => el.addEventListener("click", (e) => { if (e.target === el) lb.close(); }));
    prev.addEventListener("click", () => show(pos - 1));
    next.addEventListener("click", () => show(pos + 1));
    lb.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") show(pos + 1);
      if (e.key === "ArrowLeft") show(pos - 1);
    });
    let x0 = null;
    lb.addEventListener("touchstart", (e) => (x0 = e.touches[0].clientX), { passive: true });
    lb.addEventListener("touchend", (e) => {
      if (x0 === null || items.length < 2) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 50) show(pos + (dx < 0 ? 1 : -1));
      x0 = null;
    });
    lb.addEventListener("close", () => { lbImg.removeAttribute("src"); lbTrigger && lbTrigger.isConnected && lbTrigger.focus(); });
  }

  // Copy buttons
  $$("[data-copy]").forEach((btn) => btn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(btn.dataset.copy);
      btn.classList.add("is-done");
      btn.innerHTML = '<i class="bi bi-check2"></i>';
      setTimeout(() => { btn.classList.remove("is-done"); btn.innerHTML = '<i class="bi bi-copy"></i>'; }, 1600);
    } catch (_) { location.href = "mailto:" + btn.dataset.copy; }
  }));

  // Hide the CV button until the PDF is uploaded
  const cvLinks = $$("[data-cv]");
  if (cvLinks.length && location.protocol.startsWith("http")) {
    fetch(cvLinks[0].getAttribute("href"), { method: "HEAD" })
      .then((r) => { if (!r.ok) cvLinks.forEach((l) => (l.hidden = true)); })
      .catch(() => {});
  }

  // Contact form (sent through Web3Forms)
  const form = $("#contact-form");
  if (form) {
    const status = $(".form__status", form);
    const btn = $("button[type='submit']", form);
    const label = btn.innerHTML;
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      btn.classList.add("is-loading");
      btn.innerHTML = '<i class="bi bi-hourglass-split"></i> Sending…';
      status.className = "form__status";
      status.textContent = "";
      try {
        const res = await fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
        const data = await res.json();
        if (!data.success) throw new Error(data.message);
        status.classList.add("is-success");
        status.textContent = "Thank you! Your message has been sent — I'll get back to you soon.";
        form.reset();
      } catch (_) {
        status.classList.add("is-error");
        status.textContent = "Sorry, the message could not be sent. Please email me directly.";
      } finally {
        btn.classList.remove("is-loading");
        btn.innerHTML = label;
      }
    });
  }

  // Current year in the footer
  $$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));

  // Hero animation: a drone scanning trees and buildings, drawn as LiDAR points
  const canvas = $(".hero__canvas");
  if (canvas && !reduceMotion && canvas.getContext) {
    const ctx = canvas.getContext("2d");
    let W = 0, H = 0, DPR = 1, points = [], running = false, last = 0, droneX = -60, rafId = 0;
    const PALETTE = [ // colors from ground to treetop
      [196, 164, 110], [150, 190, 120], [111, 211, 168], [124, 196, 228], [190, 230, 240],
    ];
    const ramp = (t) => {
      const s = Math.min(PALETTE.length - 1.001, Math.max(0, t * (PALETTE.length - 1)));
      const i = Math.floor(s), f = s - i, a = PALETTE[i], b = PALETTE[i + 1];
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
    };
    const rand = (a, b) => a + Math.random() * (b - a);

    function build() {
      const rect = canvas.getBoundingClientRect();
      W = rect.width; H = rect.height;
      DPR = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      points = [];
      const ground = H - 4;
      const density = W < 640 ? 0.55 : 1;
      const groundY = (x) => ground - Math.sin(x / 180) * 4 - Math.sin(x / 63) * 1.5;
      // ground points
      for (let x = 0; x < W; x += 6 / density) points.push({ x: x + rand(-2, 2), y: groundY(x) + rand(-1.5, 1.5), h: 0, lit: 0 });
      // mostly trees with a few low buildings
      let x = rand(10, 50);
      while (x < W) {
        const gy = groundY(x);
        if (Math.random() < 0.16) {
          const bw = rand(34, 70), bh = rand(H * 0.18, H * 0.38);
          for (let i = 0; i < bw * bh * 0.03 * density; i++) {
            const px = x + rand(0, bw), onRoof = Math.random() < 0.45;
            const py = onRoof ? gy - bh + rand(-1, 1) : gy - rand(0, bh);
            const edge = onRoof || px - x < 2 || x + bw - px < 2;
            if (edge || Math.random() < 0.25) points.push({ x: px, y: py, h: (gy - py) / H, lit: 0 });
          }
          x += bw + rand(18, 40);
        } else {
          const th = rand(H * 0.32, H * 0.8), cw = rand(th * 0.42, th * 0.7), conifer = Math.random() < 0.3;
          const crownTop = gy - th, crownH = th * rand(0.55, 0.72);
          for (let i = 0; i < th * 0.18 * density; i++) points.push({ x: x + rand(-1.5, 1.5), y: gy - rand(0, th - crownH * 0.6), h: 0.05, lit: 0 });
          const n = Math.round(cw * crownH * 0.022 * density);
          for (let i = 0; i < n; i++) {
            let px, py;
            if (conifer) {
              const t = Math.pow(Math.random(), 0.8);
              py = crownTop + t * crownH;
              px = x + rand(-1, 1) * (cw * 0.5) * t;
            } else {
              const a = rand(0, Math.PI * 2), r = Math.sqrt(Math.random());
              px = x + Math.cos(a) * r * cw * 0.5;
              py = crownTop + crownH * 0.5 + Math.sin(a) * r * crownH * 0.5;
              if (Math.random() < 0.55 && r < 0.75) continue; // leave gaps so crowns look natural
            }
            points.push({ x: px, y: py, h: Math.min(1, (gy - py) / (H * 0.85)), lit: 0 });
          }
          x += cw * rand(0.55, 0.95) + rand(4, 26);
        }
      }
      droneX = -60;
      draw(0);
    }

    function drawDrone(x, y, t) {
      ctx.save();
      ctx.translate(x, y + Math.sin(t / 380) * 2.5);
      ctx.strokeStyle = "rgba(229,239,236,0.9)"; ctx.lineWidth = 1.6; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-15, 0); ctx.lineTo(15, 0); ctx.stroke(); // arms
      ctx.fillStyle = "rgba(229,239,236,0.95)";
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-6, -3, 12, 6, 2) : ctx.rect(-6, -3, 12, 6); ctx.fill();
      const blur = (Math.sin(t / 40) + 1) * 0.5;
      ctx.strokeStyle = `rgba(229,239,236,${0.35 + blur * 0.3})`; ctx.lineWidth = 1.2;
      [-15, 15].forEach((rx) => { ctx.beginPath(); ctx.ellipse(rx, -3, 8, 1.6, 0, 0, Math.PI * 2); ctx.stroke(); });
      ctx.fillStyle = Math.sin(t / 260) > 0 ? "#e7867e" : "rgba(231,134,126,0.25)";
      ctx.beginPath(); ctx.arc(0, 4.5, 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    function draw(t) {
      ctx.clearRect(0, 0, W, H);
      const droneY = Math.max(16, H * 0.08);
      const beamHalf = Math.max(40, H * 0.18);
      // beam
      if (droneX > -40 && droneX < W + 40) {
        const g = ctx.createLinearGradient(0, droneY, 0, H);
        g.addColorStop(0, "rgba(111,211,168,0.22)"); g.addColorStop(1, "rgba(111,211,168,0.02)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(droneX - 3, droneY + 5); ctx.lineTo(droneX + 3, droneY + 5);
        ctx.lineTo(droneX + beamHalf, H); ctx.lineTo(droneX - beamHalf, H); ctx.closePath(); ctx.fill();
      }
      // points
      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        const spread = beamHalf * ((p.y - droneY) / (H - droneY));
        if (Math.abs(p.x - droneX) < spread && Math.random() < 0.5) p.lit = 1;
        const c = ramp(p.h);
        const a = 0.13 + p.lit * 0.62;
        ctx.fillStyle = `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a.toFixed(3)})`;
        const s = p.lit > 0.6 ? 1.9 : 1.5;
        ctx.fillRect(p.x, p.y, s, s);
      }
      drawDrone(droneX, droneY, t);
    }

    function frame(t) {
      if (!running) return;
      const dt = Math.min(64, t - (last || t)); last = t;
      droneX += dt * Math.max(0.05, W / 16000);   // about 16 seconds per pass
      if (droneX > W + 80) droneX = -80;
      const decay = dt / 7000;                      // points fade out over about 7 seconds
      for (let i = 0; i < points.length; i++) if (points[i].lit > 0) points[i].lit = Math.max(0, points[i].lit - decay);
      draw(t);
      rafId = requestAnimationFrame(frame);
    }
    const start = () => { if (!running) { running = true; last = 0; rafId = requestAnimationFrame(frame); } };
    const stop = () => { running = false; cancelAnimationFrame(rafId); };

    build();
    let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(build, 200); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([en]) => (en.isIntersecting && !document.hidden ? start() : stop())).observe(canvas);
    } else start();
    document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
  }
})();
