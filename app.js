/* ==========================================================================
   Anuj Anand — Portfolio Runtime & Interactive Data Visualizations
   Zero external dependencies — works identically on file:// and GitHub Pages.
   ========================================================================== */
(function () {
  "use strict";

  const CONFIG = window.PORTFOLIO_CONFIG;
  const STATS = window.PORTFOLIO_STATS;
  if (!CONFIG || !STATS) return;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const fmtNum = (n) => Number(n).toLocaleString("en-US");
  const titleCase = (s) =>
    String(s || "").replace(/\b\w/g, (m) => m.toUpperCase());

  let activeChartPlatform = "codeforces";
  let activeHighlightTab = "contests";
  let activeTopicTab = "lc-advanced";
  let toastTimer = null;

  function showToast(msg) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2400);
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* ------------------------------------------------------------------------
     Theme & Mobile Navigation
     ------------------------------------------------------------------------ */
  function initTheme() {
    const saved = localStorage.getItem("anuj-portfolio-theme");
    const preferred =
      saved ||
      (window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: light)").matches
        ? "light"
        : "dark");
    document.documentElement.setAttribute("data-theme", preferred);

    const btn = $("#theme-toggle");
    if (btn) {
      btn.addEventListener("click", () => {
        const current = document.documentElement.getAttribute("data-theme");
        const next = current === "dark" ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", next);
        localStorage.setItem("anuj-portfolio-theme", next);
      });
    }
  }

  function initNav() {
    const toggle = $("#menu-toggle");
    const nav = $("#nav-links");
    if (toggle && nav) {
      toggle.addEventListener("click", () => {
        const open = nav.classList.toggle("open");
        toggle.setAttribute("aria-expanded", String(open));
      });
      $$("a", nav).forEach((link) => {
        link.addEventListener("click", () => {
          nav.classList.remove("open");
          toggle.setAttribute("aria-expanded", "false");
        });
      });
    }

    // Active section highlight
    const sections = $$("main section[id]");
    const links = $$("#nav-links a");
    if ("IntersectionObserver" in window && sections.length) {
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const id = entry.target.getAttribute("id");
            links.forEach((a) =>
              a.classList.toggle("active", a.getAttribute("href") === `#${id}`)
            );
          });
        },
        { rootMargin: "-35% 0px -55% 0px" }
      );
      sections.forEach((s) => obs.observe(s));
    }
  }

  /* ------------------------------------------------------------------------
     Hero & KPI Strip
     ------------------------------------------------------------------------ */
  function renderHero() {
    const { profile } = CONFIG;
    const { codeforces: cf, leetcode: lc, summary, avatars } = STATS;

    document.title = CONFIG.meta.siteTitle;
    $("#brand-name").textContent = profile.name;
    $("#hero-name").textContent = profile.name;
    $("#hero-role").textContent = profile.role;
    $("#hero-availability").textContent = profile.availability;
    $("#hero-bio").textContent = profile.bio;
    $("#card-name").textContent = profile.name;
    $("#card-sub").textContent = `${profile.institution} · ${profile.location}`;

    $("#hero-cf-btn").href = profile.links.codeforces;
    $("#hero-lc-btn").href = profile.links.leetcode;
    $("#hero-gh-btn").href = profile.links.github;
    $("#card-cf-link").href = profile.links.codeforces;
    $("#card-lc-link").href = profile.links.leetcode;

    // Avatar with graceful fallback chain (CF -> LC -> Initials)
    const img = $("#profile-avatar");
    const wrap = img.closest(".avatar-wrap");
    $("#avatar-fallback").textContent = profile.initials || "AA";
    let triedFallback = false;
    img.onerror = () => {
      if (!triedFallback && avatars.leetcode) {
        triedFallback = true;
        img.src = avatars.leetcode;
      } else {
        wrap.classList.add("is-fallback");
      }
    };
    img.src = avatars.codeforces || avatars.leetcode || "";

    // Dynamic optional CTA links (Resume, LinkedIn, Email)
    const actions = $("#hero-actions");
    $$("[data-optional-link]", actions).forEach((el) => el.remove());
    const optionalBtns = [
      { key: "resume", label: "Resume", external: true },
      { key: "linkedin", label: "LinkedIn", external: true },
      { key: "email", label: "Email", external: false, mailto: true },
    ];
    optionalBtns.forEach((b) => {
      const val = profile.links[b.key];
      if (!val) return;
      const a = document.createElement("a");
      a.className = "btn btn-ghost";
      a.dataset.optionalLink = b.key;
      a.href = b.mailto && !val.startsWith("mailto:") ? `mailto:${val}` : val;
      if (b.external) {
        a.target = "_blank";
        a.rel = "noopener noreferrer";
      }
      a.textContent = b.label;
      actions.appendChild(a);
    });

    // Executive snapshot values
    $("#card-lc-badge").textContent = lc.badge || "Guardian";
    $("#card-lc-rating").textContent = fmtNum(lc.rating);
    $("#card-lc-sub").textContent = `Peak ${fmtNum(lc.peakRating)} · Top ${lc.topPercentage}%`;

    $("#card-cf-badge").textContent = titleCase(cf.maxRank);
    $("#card-cf-rating").textContent = fmtNum(cf.maxRating);
    $("#card-cf-sub").textContent = `Peak · Current ${fmtNum(cf.rating)} (${titleCase(cf.rank)})`;

    const total = summary.totalProblemsSolved;
    const cfPct = Math.round((cf.uniqueSolved / total) * 100);
    $("#card-total-solved").textContent = fmtNum(total);
    $("#seg-cf").style.width = `${cfPct}%`;
    $("#seg-lc").style.width = `${100 - cfPct}%`;
    $("#legend-cf").textContent = fmtNum(cf.uniqueSolved);
    $("#legend-lc").textContent = fmtNum(lc.solved.all);

    // 4 KPI Tiles
    const bestOverallRank = Math.min(
      ...STATS.contestHighlights.map((h) => h.rank)
    );
    const kpis = [
      {
        label: "Problems Solved",
        value: `${fmtNum(total)}+`,
        foot: `${fmtNum(cf.uniqueSolved)} Codeforces · ${fmtNum(lc.solved.all)} LeetCode`,
      },
      {
        label: "LeetCode Guardian",
        value: `Top ${lc.topPercentage}%`,
        foot: `Peak ${fmtNum(lc.peakRating)} · Global #${fmtNum(lc.globalRanking)}`,
      },
      {
        label: "Codeforces Peak",
        value: fmtNum(cf.maxRating),
        foot: `${titleCase(cf.maxRank)} · Max solve ${cf.hardestProblems[0]?.rating || 2800}`,
      },
      {
        label: "Rated Contests",
        value: fmtNum(summary.totalContests),
        foot: `${cf.contests} CF · ${lc.contests} LC · Best #${bestOverallRank}`,
      },
    ];

    $("#kpi-grid").innerHTML = kpis
      .map(
        (k) => `
      <div class="kpi-tile">
        <div class="kpi-label">${escapeHtml(k.label)}</div>
        <div class="kpi-value mono">${escapeHtml(k.value)}</div>
        <div class="kpi-foot">${escapeHtml(k.foot)}</div>
      </div>`
      )
      .join("");

    $("#sync-stamp").textContent = `Synced ${STATS.syncedAt}`;
    $("#footer-sync").textContent = STATS.syncedAt;
    $("#footer-name").textContent = profile.name;
    $("#footer-year").textContent = String(new Date().getFullYear());
  }

  /* ------------------------------------------------------------------------
     Platform Spotlight Cards
     ------------------------------------------------------------------------ */
  function renderPlatformCards() {
    const { codeforces: cf, leetcode: lc, summary } = STATS;

    const cards = [
      {
        name: "Codeforces",
        color: "var(--cf-cm)",
        handle: cf.handle,
        badge: titleCase(cf.maxRank),
        badgeClass: "badge-cm",
        url: cf.profileUrl,
        stats: [
          { label: "Max Rating", val: fmtNum(cf.maxRating), note: titleCase(cf.maxRank) },
          { label: "Current", val: fmtNum(cf.rating), note: titleCase(cf.rank) },
          { label: "Unique Solved", val: fmtNum(cf.uniqueSolved), note: `${summary.highRatedSolved2100Plus} rated ≥2100` },
        ],
        footerLeft: `${cf.contests} rated contests · ${fmtNum(cf.friends)} friends · Since ${cf.memberSince}`,
      },
      {
        name: "LeetCode",
        color: "var(--lc-guardian)",
        handle: lc.username,
        badge: `${lc.badge} · Top ${lc.topPercentage}%`,
        badgeClass: "badge-guardian",
        url: lc.profileUrl,
        stats: [
          { label: "Contest Rating", val: fmtNum(lc.rating), note: `Peak ${fmtNum(lc.peakRating)}` },
          { label: "Global Rank", val: `#${fmtNum(lc.globalRanking)}`, note: `of ${fmtNum(lc.totalParticipants)}` },
          { label: "Solved", val: fmtNum(lc.solved.all), note: `${lc.solved.hard} Hard · ${lc.solved.medium} Med` },
        ],
        footerLeft: `${lc.contests} rated contests · Primary language: ${lc.languages[0]?.name || "C++"}`,
      },
    ];

    $("#platform-grid").innerHTML = cards
      .map(
        (p) => `
      <article class="panel platform-card">
        <div class="platform-card-head">
          <div>
            <div class="platform-title-row">
              <span class="platform-badge-dot" style="background:${p.color}"></span>
              <h3 class="panel-title">${escapeHtml(p.name)}</h3>
              <span class="platform-handle">@${escapeHtml(p.handle)}</span>
            </div>
          </div>
          <span class="badge-pill ${p.badgeClass}">${escapeHtml(p.badge)}</span>
        </div>
        <div class="platform-metrics">
          ${p.stats
            .map(
              (s) => `
            <div class="mini-stat">
              <div class="mini-stat-label">${escapeHtml(s.label)}</div>
              <div class="mini-stat-val mono">${escapeHtml(s.val)}</div>
              <div class="mini-stat-note">${escapeHtml(s.note)}</div>
            </div>`
            )
            .join("")}
        </div>
        <div class="platform-footer">
          <span>${escapeHtml(p.footerLeft)}</span>
          <a class="ext-link" href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer">
            View Profile ↗
          </a>
        </div>
      </article>`
      )
      .join("");

    $("#tab-cf-count").textContent = String(cf.ratingHistory.length);
    $("#tab-lc-count").textContent = String(lc.ratingHistory.length);
  }

  /* ------------------------------------------------------------------------
     Interactive SVG Rating Chart
     ------------------------------------------------------------------------ */
  function renderRatingChart(platform) {
    activeChartPlatform = platform;
    const svg = $("#rating-chart-svg");
    const tooltip = $("#chart-tooltip");
    const isCF = platform === "codeforces";
    const series = isCF
      ? STATS.codeforces.ratingHistory
      : STATS.leetcode.ratingHistory;

    if (!series || !series.length) return;

    const stage = $("#rating-chart-stage");
    const W = Math.max(360, Math.round(stage.clientWidth || 920));
    const H = W < 540 ? 250 : 310;
    stage.style.height = `${H}px`;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const pad = { top: 26, right: 20, bottom: 34, left: 48 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const ratings = series.map((p) => p.r);
    const minRaw = Math.min(...ratings);
    const maxRaw = Math.max(...ratings);
    const yMin = Math.floor((minRaw - 80) / 100) * 100;
    const yMax = Math.ceil((maxRaw + 120) / 100) * 100;

    const xAt = (i) =>
      pad.left + (series.length === 1 ? plotW / 2 : (i / (series.length - 1)) * plotW);
    const yAt = (r) =>
      pad.top + plotH - ((r - yMin) / Math.max(1, yMax - yMin)) * plotH;

    const strokeColor = isCF ? "#c084fc" : "#10b981";
    const gradId = isCF ? "cfAreaGrad" : "lcAreaGrad";

    // Tier reference lines
    const tiers = isCF
      ? [
          { v: 1200, label: "Pupil 1200", color: "#4ade80" },
          { v: 1400, label: "Specialist 1400", color: "#2dd4bf" },
          { v: 1600, label: "Expert 1600", color: "#60a5fa" },
          { v: 1900, label: "Candidate Master 1900", color: "#c084fc" },
        ]
      : [
          { v: 1850, label: "Knight ~1850", color: "#60a5fa" },
          { v: 2200, label: "Guardian ~2200", color: "#10b981" },
        ];

    const yTicks = 5;
    let gridHtml = "";
    for (let i = 0; i <= yTicks; i++) {
      const val = Math.round(yMin + ((yMax - yMin) * i) / yTicks);
      const y = yAt(val);
      gridHtml += `<line class="chart-grid-line" x1="${pad.left}" y1="${y}" x2="${W - pad.right}" y2="${y}" />`;
      gridHtml += `<text class="chart-axis-text" x="${pad.left - 10}" y="${y + 4}" text-anchor="end">${val}</text>`;
    }

    let tierHtml = "";
    tiers.forEach((t) => {
      if (t.v < yMin || t.v > yMax) return;
      const y = yAt(t.v);
      tierHtml += `<line class="chart-tier-line" x1="${pad.left}" y1="${y}" x2="${W - pad.right}" y2="${y}" stroke="${t.color}" />`;
      tierHtml += `<text class="chart-tier-text" x="${W - pad.right - 4}" y="${y - 5}" text-anchor="end" fill="${t.color}">${t.label}</text>`;
    });

    // X-axis labels (5 evenly spaced dates)
    let xAxisHtml = "";
    const labelCount = Math.min(5, series.length);
    for (let k = 0; k < labelCount; k++) {
      const idx = Math.round((k * (series.length - 1)) / Math.max(1, labelCount - 1));
      const x = xAt(idx);
      const dt = series[idx].dt ? series[idx].dt.slice(0, 7) : "";
      xAxisHtml += `<text class="chart-axis-text" x="${x}" y="${H - 10}" text-anchor="middle">${dt}</text>`;
    }

    // Path construction
    const points = series.map((p, i) => [xAt(i), yAt(p.r)]);
    const linePath = points
      .map((pt, i) => `${i === 0 ? "M" : "L"}${pt[0].toFixed(1)},${pt[1].toFixed(1)}`)
      .join(" ");
    const areaPath = `${linePath} L${points[points.length - 1][0].toFixed(1)},${(
      pad.top + plotH
    ).toFixed(1)} L${points[0][0].toFixed(1)},${(pad.top + plotH).toFixed(1)} Z`;

    // Peak index
    let peakIdx = 0;
    series.forEach((p, i) => {
      if (p.r > series[peakIdx].r) peakIdx = i;
    });
    const peakX = xAt(peakIdx);
    const peakY = yAt(series[peakIdx].r);

    svg.innerHTML = `
      <defs>
        <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${strokeColor}" stop-opacity="0.28" />
          <stop offset="100%" stop-color="${strokeColor}" stop-opacity="0.0" />
        </linearGradient>
      </defs>
      ${gridHtml}
      ${tierHtml}
      ${xAxisHtml}
      <path d="${areaPath}" fill="url(#${gradId})" />
      <path d="${linePath}" fill="none" stroke="${strokeColor}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" />
      <circle cx="${peakX}" cy="${peakY}" r="5" fill="${strokeColor}" stroke="var(--bg-elevated)" stroke-width="2.5" />
      <text class="chart-tier-text" x="${Math.min(peakX + 8, W - 115)}" y="${Math.max(peakY - 8, 16)}" fill="${strokeColor}">Peak ${series[peakIdx].r}</text>
      <line id="chart-crosshair" x1="0" y1="${pad.top}" x2="0" y2="${pad.top + plotH}" stroke="${strokeColor}" stroke-opacity="0.45" stroke-dasharray="3 3" style="display:none" />
      <circle id="chart-hover-dot" cx="0" cy="0" r="5.5" fill="${strokeColor}" stroke="var(--bg-elevated)" stroke-width="2.5" style="display:none" />
      <rect id="chart-hit-area" x="${pad.left}" y="${pad.top}" width="${plotW}" height="${plotH}" fill="transparent" style="cursor:crosshair" />
    `;

    const hitArea = $("#chart-hit-area", svg);
    const crosshair = $("#chart-crosshair", svg);
    const hoverDot = $("#chart-hover-dot", svg);

    function updateHover(clientX) {
      const rect = svg.getBoundingClientRect();
      const relX = ((clientX - rect.left) / rect.width) * W;
      const ratio = Math.max(0, Math.min(1, (relX - pad.left) / plotW));
      const idx = Math.round(ratio * (series.length - 1));
      const pt = series[idx];
      const cx = xAt(idx);
      const cy = yAt(pt.r);

      crosshair.setAttribute("x1", cx);
      crosshair.setAttribute("x2", cx);
      crosshair.style.display = "";
      hoverDot.setAttribute("cx", cx);
      hoverDot.setAttribute("cy", cy);
      hoverDot.style.display = "";

      const extraRow = isCF
        ? `<div class="tt-row"><span>Delta</span><strong class="mono ${pt.d >= 0 ? "delta-pos" : "delta-neg"}">${pt.d >= 0 ? "+" : ""}${pt.d}</strong></div>`
        : `<div class="tt-row"><span>Solved</span><strong class="mono">${escapeHtml(pt.s)}</strong></div>`;

      tooltip.innerHTML = `
        <div class="tt-title">${escapeHtml(pt.c)}</div>
        <div class="tt-row"><span>Rating</span><strong class="mono">${fmtNum(pt.r)}</strong></div>
        <div class="tt-row"><span>Rank</span><strong class="mono">#${fmtNum(pt.rk)}</strong></div>
        ${extraRow}
        <div class="tt-row"><span>Date</span><strong class="mono">${escapeHtml(pt.dt)}</strong></div>
      `;
      tooltip.classList.remove("hidden");

      const stageRect = stage.getBoundingClientRect();
      const px = (cx / W) * stageRect.width;
      const py = (cy / H) * stageRect.height;
      const ttW = tooltip.offsetWidth || 225;
      const left = px + ttW + 22 > stageRect.width ? Math.max(8, px - ttW - 14) : px + 14;
      const top = Math.max(8, Math.min(stageRect.height - 135, py - 32));
      tooltip.style.left = `${left}px`;
      tooltip.style.top = `${top}px`;
    }

    function clearHover() {
      crosshair.style.display = "none";
      hoverDot.style.display = "none";
      tooltip.classList.add("hidden");
    }

    hitArea.addEventListener("mousemove", (e) => updateHover(e.clientX));
    hitArea.addEventListener("mouseleave", clearHover);
    hitArea.addEventListener(
      "touchmove",
      (e) => {
        if (e.touches && e.touches[0]) updateHover(e.touches[0].clientX);
      },
      { passive: true }
    );
    hitArea.addEventListener("touchend", clearHover);
  }

  /* ------------------------------------------------------------------------
     CF Difficulty Histogram & LeetCode Donut
     ------------------------------------------------------------------------ */
  function cfRatingColor(r) {
    if (r < 1200) return "#94a3b8";
    if (r < 1400) return "#4ade80";
    if (r < 1600) return "#2dd4bf";
    if (r < 1900) return "#60a5fa";
    if (r < 2100) return "#c084fc";
    if (r < 2400) return "#f59e0b";
    return "#fb7185";
  }

  function renderBreakdowns() {
    const { codeforces: cf, leetcode: lc, summary } = STATS;

    // Codeforces Histogram
    $("#cf-2100-chip").textContent = `${summary.highRatedSolved2100Plus} solved ≥ 2100 · Max ${summary.maxProblemRating}`;
    const maxCount = Math.max(...cf.ratingBuckets.map((b) => b.count), 1);

    $("#cf-histogram").innerHTML = cf.ratingBuckets
      .map((b) => {
        const pct = Math.max(4, Math.round((b.count / maxCount) * 100));
        const notable = b.rating === 800 || b.rating === 1600 || b.rating === 2100 || b.rating >= 2600;
        return `
        <div class="hist-col ${notable ? "is-notable" : ""}" title="${b.rating}-rated: ${b.count} solved">
          <div class="hist-bar-track">
            <div class="hist-bar" style="height:${pct}%;background:${cfRatingColor(b.rating)}">
              <span class="hist-count">${b.count}</span>
            </div>
          </div>
          <span class="hist-label">${b.rating}</span>
        </div>`;
      })
      .join("");

    const bands = Object.entries(cf.solvedByBand);
    $("#cf-band-summary").innerHTML = bands
      .map(
        ([label, count]) => `
      <div class="band-pill">
        <span>${escapeHtml(label)}</span>
        <strong>${fmtNum(count)}</strong>
      </div>`
      )
      .join("");

    // LeetCode Donut SVG
    const s = lc.solved;
    const hardPct = ((s.hard / Math.max(1, s.all)) * 100).toFixed(1);
    $("#lc-hard-ratio").textContent = `${hardPct}% Hard Ratio`;

    const r = 56;
    const circ = 2 * Math.PI * r;
    const easyArc = (s.easy / s.all) * circ;
    const medArc = (s.medium / s.all) * circ;
    const hardArc = (s.hard / s.all) * circ;

    $("#lc-donut-box").innerHTML = `
      <svg viewBox="0 0 148 148" width="148" height="148" aria-label="LeetCode solved breakdown">
        <circle cx="74" cy="74" r="${r}" fill="none" stroke="var(--bg-subtle)" stroke-width="14" />
        <circle cx="74" cy="74" r="${r}" fill="none" stroke="#2dd4bf" stroke-width="14"
          stroke-dasharray="${easyArc.toFixed(1)} ${circ.toFixed(1)}"
          stroke-dashoffset="0" transform="rotate(-90 74 74)" />
        <circle cx="74" cy="74" r="${r}" fill="none" stroke="#f59e0b" stroke-width="14"
          stroke-dasharray="${medArc.toFixed(1)} ${circ.toFixed(1)}"
          stroke-dashoffset="${(-easyArc).toFixed(1)}" transform="rotate(-90 74 74)" />
        <circle cx="74" cy="74" r="${r}" fill="none" stroke="#fb7185" stroke-width="14"
          stroke-dasharray="${hardArc.toFixed(1)} ${circ.toFixed(1)}"
          stroke-dashoffset="${(-(easyArc + medArc)).toFixed(1)}" transform="rotate(-90 74 74)" />
      </svg>
      <div class="donut-center">
        <div class="donut-total mono">${fmtNum(s.all)}</div>
        <div class="donut-sub">Solved</div>
      </div>
    `;

    const diffRows = [
      { label: "Easy", cls: "diff-easy", color: "#2dd4bf", solved: s.easy, total: s.totalEasy },
      { label: "Medium", cls: "diff-medium", color: "#f59e0b", solved: s.medium, total: s.totalMedium },
      { label: "Hard", cls: "diff-hard", color: "#fb7185", solved: s.hard, total: s.totalHard },
    ];
    $("#lc-diff-bars").innerHTML = diffRows
      .map((d) => {
        const pct = Math.min(100, Math.round((d.solved / Math.max(1, d.total)) * 100));
        return `
        <div>
          <div class="diff-row-head">
            <span class="diff-name ${d.cls}">${d.label}</span>
            <span class="mono"><strong>${fmtNum(d.solved)}</strong> <span style="color:var(--text-muted)">/ ${fmtNum(d.total)}</span></span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${pct}%;background:${d.color}"></div>
          </div>
        </div>`;
      })
      .join("");

    $("#lc-lang-pills").innerHTML = lc.languages
      .map(
        (l) => `<span class="tag-chip">${escapeHtml(l.name)} <strong>${fmtNum(l.count)}</strong></span>`
      )
      .join("");

    $("#lc-earned-badges").innerHTML = lc.badges
      .map(
        (b) => `<span class="tag-chip">${escapeHtml(b.name)}</span>`
      )
      .join("");
  }

  /* ------------------------------------------------------------------------
     Standout Highlights Tabs
     ------------------------------------------------------------------------ */
  function renderHighlights(tab) {
    activeHighlightTab = tab;
    const container = $("#highlights-content");

    if (tab === "contests") {
      const items = STATS.contestHighlights.slice(0, 10);
      container.innerHTML = `<div class="highlights-grid">${items
        .map((c) => {
          const isCF = c.platform === "Codeforces";
          const deltaStr =
            c.delta !== null && c.delta !== undefined
              ? `${c.delta >= 0 ? "+" : ""}${c.delta}`
              : c.note;
          return `
          <a class="hl-card" href="${escapeHtml(c.url)}" target="_blank" rel="noopener noreferrer">
            <div class="hl-main">
              <div class="hl-title">${escapeHtml(c.contest)}</div>
              <div class="hl-meta">
                <span class="badge-pill ${isCF ? "badge-cm" : "badge-guardian"}">${escapeHtml(c.platform)}</span>
                <span>${escapeHtml(c.note)}</span>
                <span>· ${escapeHtml(c.date)}</span>
              </div>
            </div>
            <div class="hl-right">
              <div class="hl-rank">#${fmtNum(c.rank)}</div>
              <div class="hl-sub">Rating ${fmtNum(c.ratingAfter)} (${escapeHtml(deltaStr)})</div>
            </div>
          </a>`;
        })
        .join("")}</div>`;
      return;
    }

    if (tab === "hardest") {
      const items = STATS.codeforces.hardestProblems;
      container.innerHTML = `<div class="highlights-grid">${items
        .map(
          (p) => `
        <a class="hl-card" href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer">
          <div class="hl-main">
            <div class="hl-title"><span class="mono" style="color:var(--text-muted);margin-right:0.4rem">${escapeHtml(p.id)}</span>${escapeHtml(p.name)}</div>
            <div class="hl-meta">
              ${p.tags.map((t) => `<span class="chip">${escapeHtml(t)}</span>`).join("")}
            </div>
          </div>
          <div class="hl-right">
            <span class="prob-rating-pill ${p.rating >= 2400 ? "rating-red" : "rating-orange"}">${p.rating}</span>
          </div>
        </a>`
        )
        .join("")}</div>`;
      return;
    }

    // Recent LeetCode
    const items = STATS.leetcode.recentSubmissions;
    container.innerHTML = `<div class="highlights-grid">${items
      .map(
        (s) => `
      <a class="hl-card" href="${escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer">
        <div class="hl-main">
          <div class="hl-title">${escapeHtml(s.title)}</div>
          <div class="hl-meta">
            <span class="badge-pill badge-guardian">Accepted</span>
            <span class="mono">${escapeHtml(s.lang.toUpperCase())}</span>
            <span>· ${escapeHtml(s.date)}</span>
          </div>
        </div>
        <div class="hl-right">
          <span class="ext-link" style="font-size:0.82rem">Open ↗</span>
        </div>
      </a>`
      )
      .join("")}</div>`;
  }

  /* ------------------------------------------------------------------------
     Algorithmic Domains & Tech Stack
     ------------------------------------------------------------------------ */
  function renderTopics(tab) {
    activeTopicTab = tab;
    let items = [];
    if (tab === "lc-advanced") items = STATS.leetcode.tags.advanced;
    else if (tab === "lc-intermediate") items = STATS.leetcode.tags.intermediate;
    else items = STATS.codeforces.topTags.slice(0, 10);

    const maxVal = Math.max(...items.map((x) => x.count), 1);
    $("#topic-bars").innerHTML = items
      .map((item) => {
        const pct = Math.max(8, Math.round((item.count / maxVal) * 100));
        return `
        <div>
          <div class="topic-item-head">
            <span class="topic-name">${escapeHtml(item.name)}</span>
            <span class="topic-count">${fmtNum(item.count)} solved</span>
          </div>
          <div class="progress-track">
            <div class="topic-bar-fill" style="width:${pct}%"></div>
          </div>
        </div>`;
      })
      .join("");
  }

  function renderStack() {
    $("#stack-cards").innerHTML = CONFIG.additionalSkills
      .map(
        (g) => `
      <div class="panel stack-card">
        <div class="stack-group-title">${escapeHtml(g.group)}</div>
        <div class="pill-wrap">
          ${g.items.map((i) => `<span class="skill-pill">${escapeHtml(i)}</span>`).join("")}
        </div>
      </div>`
      )
      .join("");
  }

  /* ------------------------------------------------------------------------
     Projects, Experience, Education, Connect
     ------------------------------------------------------------------------ */
  function renderSegTreePreviewSvg() {
    return `
      <div class="project-visual" aria-hidden="true">
        <div class="visual-caption">
          <span>SegmentTree&lt;LazyProp&gt;</span>
          <span style="color:var(--accent)">O(log N) range query</span>
        </div>
        <svg viewBox="0 0 360 175" width="100%" height="175" fill="none">
          <!-- Edges -->
          <g stroke="var(--border-strong)" stroke-width="1.6">
            <line x1="180" y1="30" x2="98" y2="82" />
            <line x1="180" y1="30" x2="262" y2="82" />
            <line x1="98" y1="82" x2="54" y2="140" />
            <line x1="98" y1="82" x2="142" y2="140" />
            <line x1="262" y1="82" x2="218" y2="140" />
            <line x1="262" y1="82" x2="306" y2="140" />
          </g>
          <!-- Highlighted query path -->
          <g stroke="#2dd4bf" stroke-width="2.2">
            <line x1="180" y1="30" x2="98" y2="82" />
            <line x1="98" y1="82" x2="142" y2="140" />
            <line x1="180" y1="30" x2="262" y2="82" />
            <line x1="262" y1="82" x2="218" y2="140" />
          </g>
          <!-- Root -->
          <rect x="142" y="12" width="76" height="34" rx="9" fill="var(--bg-elevated)" stroke="#2dd4bf" stroke-width="1.8" />
          <text x="180" y="27" text-anchor="middle" fill="var(--text)" font-family="JetBrains Mono" font-size="10.5" font-weight="700">[0..7]</text>
          <text x="180" y="40" text-anchor="middle" fill="#2dd4bf" font-family="JetBrains Mono" font-size="9">sum=42</text>

          <!-- Level 1 -->
          <rect x="60" y="66" width="76" height="34" rx="9" fill="var(--bg-elevated)" stroke="#c084fc" stroke-width="1.8" />
          <text x="98" y="81" text-anchor="middle" fill="var(--text)" font-family="JetBrains Mono" font-size="10" font-weight="700">[0..3]</text>
          <text x="98" y="94" text-anchor="middle" fill="#c084fc" font-family="JetBrains Mono" font-size="9">lazy:+3</text>

          <rect x="224" y="66" width="76" height="34" rx="9" fill="var(--bg-elevated)" stroke="#2dd4bf" stroke-width="1.6" />
          <text x="262" y="81" text-anchor="middle" fill="var(--text)" font-family="JetBrains Mono" font-size="10" font-weight="700">[4..7]</text>
          <text x="262" y="94" text-anchor="middle" fill="var(--text-secondary)" font-family="JetBrains Mono" font-size="9">sum=24</text>

          <!-- Level 2 -->
          <g font-family="JetBrains Mono" font-size="9.5">
            <rect x="24" y="124" width="60" height="32" rx="8" fill="var(--bg-elevated)" stroke="var(--border-strong)" />
            <text x="54" y="143" text-anchor="middle" fill="var(--text-secondary)">[0..1]</text>

            <rect x="112" y="124" width="60" height="32" rx="8" fill="var(--bg-elevated)" stroke="#2dd4bf" stroke-width="1.6" />
            <text x="142" y="143" text-anchor="middle" fill="#2dd4bf" font-weight="700">[2..3]</text>

            <rect x="188" y="124" width="60" height="32" rx="8" fill="var(--bg-elevated)" stroke="#2dd4bf" stroke-width="1.6" />
            <text x="218" y="143" text-anchor="middle" fill="#2dd4bf" font-weight="700">[4..5]</text>

            <rect x="276" y="124" width="60" height="32" rx="8" fill="var(--bg-elevated)" stroke="var(--border-strong)" />
            <text x="306" y="143" text-anchor="middle" fill="var(--text-secondary)">[6..7]</text>
          </g>
        </svg>
        <div class="visual-caption">
          <span>+ Disjoint Set Union (Union-Find)</span>
          <span>SVG Canvas</span>
        </div>
      </div>`;
  }

  function renderProjects() {
    $("#projects-list").innerHTML = CONFIG.projects
      .map(
        (p) => `
      <article class="panel project-card">
        <div>
          <div class="project-meta-row">
            <span class="live-pill">● ${escapeHtml(p.status || "Live")}</span>
            ${p.year ? `<span class="mono" style="font-size:0.76rem;color:var(--text-muted)">${escapeHtml(p.year)}</span>` : ""}
          </div>
          <h3 class="project-title">${escapeHtml(p.title)}</h3>
          <p class="project-tagline">${escapeHtml(p.tagline)}</p>
          <p class="project-desc">${escapeHtml(p.description)}</p>
          ${
            p.highlights && p.highlights.length
              ? `<ul class="project-bullets">${p.highlights
                  .map((h) => `<li>${escapeHtml(h)}</li>`)
                  .join("")}</ul>`
              : ""
          }
          <div class="pill-wrap">
            ${p.tech.map((t) => `<span class="chip">${escapeHtml(t)}</span>`).join("")}
          </div>
          <div class="project-actions">
            ${
              p.liveUrl
                ? `<a class="btn btn-primary btn-sm" href="${escapeHtml(p.liveUrl)}" target="_blank" rel="noopener noreferrer">Open Live Demo ↗</a>`
                : ""
            }
            ${
              p.repoUrl
                ? `<a class="btn btn-secondary btn-sm" href="${escapeHtml(p.repoUrl)}" target="_blank" rel="noopener noreferrer">Source Code</a>`
                : ""
            }
          </div>
        </div>
        ${p.previewType === "segtree" ? renderSegTreePreviewSvg() : ""}
      </article>`
      )
      .join("");
  }

  function renderExperience() {
    const list = CONFIG.experience || [];
    if (!list.length) return;
    $("#experience").classList.remove("hidden");
    $("#nav-experience").classList.remove("hidden");
    $("#experience-list").innerHTML = list
      .map(
        (exp) => `
      <article class="panel edu-card">
        <div>
          <h3 class="edu-title">${escapeHtml(exp.role)} · ${escapeHtml(exp.organization)}</h3>
          <p class="edu-focus">${escapeHtml(exp.location || "")}</p>
          ${
            exp.highlights?.length
              ? `<ul class="edu-bullets">${exp.highlights
                  .map((h) => `<li>${escapeHtml(h)}</li>`)
                  .join("")}</ul>`
              : ""
          }
        </div>
        <span class="chip">${escapeHtml(exp.period || "")}</span>
      </article>`
      )
      .join("");
  }

  function renderEducation() {
    $("#education-list").innerHTML = CONFIG.education
      .map(
        (edu) => `
      <article class="panel edu-card">
        <div>
          <h3 class="edu-title">${escapeHtml(edu.institution)}</h3>
          <p class="edu-focus">${escapeHtml(edu.focus)}</p>
          <ul class="edu-bullets">
            ${edu.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}
          </ul>
        </div>
        <span class="chip">${escapeHtml(edu.location)}</span>
      </article>`
      )
      .join("");
  }

  function renderConnect() {
    const { links, handles } = CONFIG.profile;
    const cards = [
      {
        label: "Codeforces",
        handle: handles.codeforces,
        url: links.codeforces,
        badge: "CM Peak 1917",
      },
      {
        label: "LeetCode",
        handle: handles.leetcode,
        url: links.leetcode,
        badge: "Guardian · Top 0.1%",
      },
      {
        label: "GitHub",
        handle: handles.github,
        url: links.github,
        badge: "Open Source",
      },
    ];

    if (links.linkedin) {
      cards.push({ label: "LinkedIn", handle: "Connect", url: links.linkedin, badge: "Profile" });
    }
    if (links.email) {
      cards.push({
        label: "Email",
        handle: links.email,
        url: links.email.startsWith("mailto:") ? links.email : `mailto:${links.email}`,
        badge: "Direct",
      });
    }

    $("#connect-cards").innerHTML = cards
      .map(
        (c) => `
      <div class="connect-card">
        <div>
          <div class="connect-card-top">
            <span>${escapeHtml(c.label)}</span>
            <span>${escapeHtml(c.badge)}</span>
          </div>
          <div class="connect-handle">${escapeHtml(c.handle)}</div>
        </div>
        <div class="connect-card-actions">
          <button class="mini-action-btn" type="button" data-copy="${escapeHtml(c.handle)}">Copy</button>
          <a class="mini-action-btn" href="${escapeHtml(c.url)}" target="_blank" rel="noopener noreferrer">Open ↗</a>
        </div>
      </div>`
      )
      .join("");

    $$("[data-copy]", $("#connect-cards")).forEach((btn) => {
      btn.addEventListener("click", async () => {
        const text = btn.getAttribute("data-copy");
        try {
          await navigator.clipboard.writeText(text);
          showToast(`Copied "${text}" to clipboard`);
        } catch {
          showToast(`Handle: ${text}`);
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     Live Codeforces Refresh (Optional Client-Side Sync)
     ------------------------------------------------------------------------ */
  function initLiveCfRefresh() {
    const btn = $("#live-cf-sync");
    const label = $("#sync-btn-label");
    if (!btn) return;

    btn.addEventListener("click", async () => {
      btn.disabled = true;
      label.textContent = "Syncing...";
      try {
        const handle = encodeURIComponent(STATS.codeforces.handle);
        const [infoRes, ratingRes] = await Promise.all([
          fetch(`https://codeforces.com/api/user.info?handles=${handle}`),
          fetch(`https://codeforces.com/api/user.rating?handle=${handle}`),
        ]);
        const infoJson = await infoRes.json();
        const ratingJson = await ratingRes.json();

        if (infoJson.status === "OK" && infoJson.result?.[0]) {
          const u = infoJson.result[0];
          STATS.codeforces.rating = u.rating ?? STATS.codeforces.rating;
          STATS.codeforces.rank = u.rank ?? STATS.codeforces.rank;
          STATS.codeforces.maxRating = u.maxRating ?? STATS.codeforces.maxRating;
          STATS.codeforces.maxRank = u.maxRank ?? STATS.codeforces.maxRank;
          STATS.codeforces.friends = u.friendOfCount ?? STATS.codeforces.friends;
        }
        if (ratingJson.status === "OK" && Array.isArray(ratingJson.result)) {
          STATS.codeforces.contests = ratingJson.result.length;
          STATS.summary.totalContests =
            STATS.codeforces.contests + STATS.leetcode.contests;
          STATS.codeforces.ratingHistory = ratingJson.result.map((c) => ({
            c: c.contestName,
            r: c.newRating,
            d: c.newRating - c.oldRating,
            rk: c.rank,
            t: c.ratingUpdateTimeSeconds,
            dt: new Date(c.ratingUpdateTimeSeconds * 1000).toISOString().slice(0, 10),
          }));
        }

        const today = new Date().toISOString().slice(0, 10);
        STATS.syncedAt = `${today} (live)`;
        renderHero();
        renderPlatformCards();
        renderRatingChart(activeChartPlatform);
        showToast("Codeforces stats refreshed live!");
      } catch {
        showToast("Using cached snapshot (live API unavailable)");
      } finally {
        btn.disabled = false;
        label.textContent = "Refresh CF Live";
      }
    });
  }

  /* ------------------------------------------------------------------------
     Tabs & Scroll Reveal
     ------------------------------------------------------------------------ */
  function initTabs() {
    $$("[data-chart-platform]").forEach((btn) => {
      btn.addEventListener("click", () => {
        $$("[data-chart-platform]").forEach((b) => {
          b.classList.remove("active");
          b.setAttribute("aria-selected", "false");
        });
        btn.classList.add("active");
        btn.setAttribute("aria-selected", "true");
        renderRatingChart(btn.getAttribute("data-chart-platform"));
      });
    });

    $$("[data-highlight-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        $$("[data-highlight-tab]").forEach((b) => {
          b.classList.remove("active");
          b.setAttribute("aria-selected", "false");
        });
        btn.classList.add("active");
        btn.setAttribute("aria-selected", "true");
        renderHighlights(btn.getAttribute("data-highlight-tab"));
      });
    });

    $$("[data-topic-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        $$("[data-topic-tab]").forEach((b) => {
          b.classList.remove("active");
          b.setAttribute("aria-selected", "false");
        });
        btn.classList.add("active");
        btn.setAttribute("aria-selected", "true");
        renderTopics(btn.getAttribute("data-topic-tab"));
      });
    });
  }

  function initReveal() {
    const els = $$(".reveal");
    if (!("IntersectionObserver" in window)) {
      els.forEach((e) => e.classList.add("is-visible"));
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );
    els.forEach((el) => obs.observe(el));
  }

  /* Boot */
  initTheme();
  initNav();
  renderHero();
  renderPlatformCards();
  renderRatingChart(activeChartPlatform);
  renderBreakdowns();
  renderHighlights(activeHighlightTab);
  renderTopics(activeTopicTab);
  renderStack();
  renderProjects();
  renderExperience();
  renderEducation();
  renderConnect();
  initTabs();
  initLiveCfRefresh();
  initReveal();

  let resizeTimer = null;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => renderRatingChart(activeChartPlatform), 120);
  });
})();
