/* Deutsch Lernen — progressive motion enhancement */
(() => {
  "use strict";
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const body = document.body;
  if (!body || body.dataset.dlMotionReady === "1") return;
  body.dataset.dlMotionReady = "1";
  body.classList.add("modern-theme");
  if (reduce) return;

  // Reading progress: lightweight, passive and independent of page logic.
  const bar = document.createElement("div");
  bar.id = "dl-scroll-progress";
  bar.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar);
  let ticking = false;
  const updateProgress = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
    ticking = false;
  };
  window.addEventListener("scroll", () => {
    if (!ticking) { window.requestAnimationFrame(updateProgress); ticking = true; }
  }, { passive: true });
  updateProgress();

  // Ambient pointer light; no pointer tracking on touch devices.
  if (window.matchMedia("(hover:hover) and (pointer:fine)").matches) {
    const glow = document.createElement("div");
    glow.className = "dl-spotlight";
    glow.setAttribute("aria-hidden", "true");
    document.body.appendChild(glow);
    let pointerFrame = 0;
    window.addEventListener("pointermove", event => {
      if (pointerFrame) return;
      pointerFrame = window.requestAnimationFrame(() => {
        glow.style.setProperty("--dl-x", `${event.clientX}px`);
        glow.style.setProperty("--dl-y", `${event.clientY}px`);
        pointerFrame = 0;
      });
    }, { passive: true });
  }

  // Reveal only visual content. Interactive forms and hidden panels are excluded.
  const selector = [
    ".hero", ".page-head", ".section-title", ".card", ".topic-card",
    ".feature-card", ".feat-card", ".level-card", ".journey-card",
    ".challenge-card", ".stat-card", ".scard", ".passage-card",
    ".audio-card", ".dict-card", ".score-card"
  ].join(",");
  const candidates = Array.from(document.querySelectorAll(selector))
    .filter(el => !el.closest("[hidden],.panel:not(.active),.modal[style*='display: none']"));
  candidates.forEach((el, i) => {
    el.classList.add("dl-reveal");
    el.style.setProperty("--dl-delay", `${Math.min(i % 5, 4) * 65}ms`);
  });
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("dl-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -35px 0px" });
    candidates.forEach(el => observer.observe(el));
  } else {
    candidates.forEach(el => el.classList.add("dl-visible"));
  }

  // Animate numeric dashboard counters when Firebase-backed values arrive.
  const counterIds = ["h-xp", "h-done", "h-streak", "h-words", "xp-current", "s-correct", "s-sessions", "s-topics", "a1-mastered", "a2-mastered", "b1-mastered", "b2-mastered", "c1-mastered", "c2-mastered"];
  const counterNodes = counterIds.map(id => document.getElementById(id)).filter(Boolean);
  if ("MutationObserver" in window && counterNodes.length) {
    const countObserver = new MutationObserver(records => records.forEach(record => {
      const node = record.target;
      const raw = (node.textContent || "").replace(/,/g, "");
      const match = raw.match(/(-?\d+(?:\.\d+)?)/);
      if (!match || node.dataset.dlCounting === "1") return;
      const target = Number(match[1]);
      const previous = Number(node.dataset.dlLastValue || 0);
      if (!Number.isFinite(target) || target === previous || reduce) { node.dataset.dlLastValue = String(target); return; }
      node.dataset.dlCounting = "1";
      const start = performance.now(), duration = 520;
      const suffix = raw.slice(match.index + match[1].length);
      const prefix = raw.slice(0, match.index);
      const tick = now => {
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        node.textContent = prefix + Math.round(previous + (target - previous) * eased).toLocaleString() + suffix;
        if (progress < 1) requestAnimationFrame(tick);
        else { node.dataset.dlLastValue = String(target); node.dataset.dlCounting = "0"; }
      };
      requestAnimationFrame(tick);
    }));
    counterNodes.forEach(node => {
      const initial = Number((node.textContent || "").replace(/[^0-9.-]/g, ""));
      if (Number.isFinite(initial)) node.dataset.dlLastValue = String(initial);
      countObserver.observe(node, { childList: true, characterData: true, subtree: true });
    });
  }

  // Observe newly-created cards without touching their application behavior.
  if ("MutationObserver" in window && document.body) {
    const observer = new MutationObserver(records => {
      records.forEach(record => record.addedNodes.forEach(node => {
        if (!(node instanceof Element)) return;
        const found = [];
        if (node.matches && node.matches(selector)) found.push(node);
        if (node.querySelectorAll) found.push(...node.querySelectorAll(selector));
        found.forEach(el => {
          if (el.classList.contains("dl-reveal")) return;
          el.classList.add("dl-reveal");
          el.classList.add("dl-visible");
        });
      }));
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }
})();
