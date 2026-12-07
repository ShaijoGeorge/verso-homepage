/* ---------- App Version & GitHub Releases Config ---------- */
const GITHUB_REPO = "ShaijoGeorge/Verso";
const FALLBACK_VERSION = "2.0.3";
const FALLBACK_APK_URL = `https://github.com/${GITHUB_REPO}/releases/download/v${FALLBACK_VERSION}/verso-v${FALLBACK_VERSION}.apk`;
const RELEASE_CACHE_KEY = "verso-latest-apk-v2";
const RELEASE_CACHE_TTL_MS = 15 * 60 * 1000;

/* ---------- Download links ---------- */
const DOWNLOADS = {
  android: FALLBACK_APK_URL,
  windows: "#faq-platforms",
  source:  "#"
};

function applyAndroidDownload(url) {
  document.querySelectorAll('[data-dl="android"]').forEach(a => {
    a.href = url;
  });
}

document.querySelectorAll("[data-dl]").forEach(a => {
  const url = DOWNLOADS[a.dataset.dl];
  if (url) a.href = url;
});

document.querySelectorAll("[data-open-faq]").forEach(a => {
  a.addEventListener("click", () => {
    const target = document.getElementById(a.dataset.openFaq);
    if (target && target.tagName === "DETAILS") target.open = true;
  });
});

const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const safeGet = k => { try { return localStorage.getItem(k); } catch { return null; } };
const safeSet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };

async function resolveLatestApk() {
  try {
    const cachedRaw = safeGet(RELEASE_CACHE_KEY);
    if (cachedRaw) {
      const cached = JSON.parse(cachedRaw);
      if (cached && cached.url && Date.now() - cached.ts < RELEASE_CACHE_TTL_MS) {
        applyAndroidDownload(cached.url);
        return;
      }
    }

    const res = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`, {
      headers: { Accept: "application/vnd.github.v3+json" }
    });
    if (!res.ok) return;

    const data = await res.json();
    const assets = Array.isArray(data.assets) ? data.assets : [];
    const apk = assets.find(a => typeof a.name === "string" && a.name.toLowerCase().endsWith(".apk"));
    if (apk && apk.browser_download_url) {
      applyAndroidDownload(apk.browser_download_url);
      safeSet(RELEASE_CACHE_KEY, JSON.stringify({
        url: apk.browser_download_url,
        ts: Date.now()
      }));
    }
  } catch {
    // Keep fallback GitHub Release URL silently on network/rate-limit errors
  }
}
resolveLatestApk();

/* ---------- Hero: field of chapters that fill in ---------- */
const field = document.getElementById("field");
function buildField() {
  field.innerHTML = "";
  const size = 34;
  const cols = Math.max(12, Math.floor(window.innerWidth / size));
  const rows = Math.max(8, Math.floor(window.innerHeight / size));
  field.style.setProperty("--cols", cols);
  const frag = document.createDocumentFragment();
  const cells = [];
  for (let i = 0; i < cols * rows; i++) {
    const c = document.createElement("i");
    frag.appendChild(c);
    cells.push(c);
  }
  field.appendChild(frag);
  fillField(cells, cols);
}
let fieldTimer;
function fillField(cells, cols) {
  clearInterval(fieldTimer);
  const order = cells.map((_, i) => i);
  // fill in reading order with a little jitter, like working through a book
  order.sort((a, b) => (a + Math.random() * cols * 2) - (b + Math.random() * cols * 2));
  const target = Math.floor(cells.length * 0.34);
  if (reduced) { order.slice(0, target).forEach(i => cells[i].classList.add("on")); return; }
  let n = 0;
  fieldTimer = setInterval(() => {
    for (let k = 0; k < 3 && n < target; k++, n++) cells[order[n]].classList.add("on");
    if (n >= target) clearInterval(fieldTimer);
  }, 40);
}
buildField();
let resizeT;
window.addEventListener("resize", () => { clearTimeout(resizeT); resizeT = setTimeout(buildField, 250); });

/* ---------- Phone: ring, bars, mini grid ---------- */
const phGrid = document.getElementById("phGrid");
for (let i = 0; i < 40; i++) {
  const c = document.createElement("i");
  if (i < 14) c.style.transitionDelay = `${1 + i * 0.05}s`;
  phGrid.appendChild(c);
}
requestAnimationFrame(() => {
  document.getElementById("ring").classList.add("go");
  document.querySelector(".ph-bars").classList.add("go");
  [...phGrid.children].slice(0, 14).forEach(c => c.classList.add("on"));
});

/* ---------- Count-up numbers ---------- */
function countUp(el) {
  const to = +el.dataset.count;
  const suffix = el.dataset.suffix || "";
  if (reduced) { el.textContent = to + suffix; return; }
  const start = performance.now(), dur = 1600;
  const tick = now => {
    const t = Math.min(1, (now - start) / dur);
    el.textContent = Math.round(to * (1 - Math.pow(1 - t, 3))) + suffix;
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
document.querySelectorAll(".phone [data-count]").forEach(el => setTimeout(() => countUp(el), 700));

const io = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target;
    if (el.dataset.count) countUp(el);
    if (el.classList.contains("bars")) el.classList.add("go");
    io.unobserve(el);
  });
}, { threshold: 0.4 });
document.querySelectorAll(".t-streak [data-count], .bars").forEach(el => io.observe(el));

/* ---------- Genesis try-it ---------- */
const chapters = document.getElementById("chapters");
const readCount = document.getElementById("readCount");
const KEY = "verso-demo-genesis";
let saved = [];
try { saved = JSON.parse(safeGet(KEY) || "[]"); } catch { saved = []; }
for (let n = 1; n <= 50; n++) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = n;
  b.setAttribute("aria-label", `Genesis chapter ${n}`);
  b.setAttribute("aria-pressed", saved.includes(n) ? "true" : "false");
  b.addEventListener("click", () => {
    b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") === "true" ? "false" : "true");
    update();
  });
  chapters.appendChild(b);
}
function update() {
  const on = [...chapters.children].filter(b => b.getAttribute("aria-pressed") === "true");
  readCount.textContent = on.length;
  safeSet(KEY, JSON.stringify(on.map(b => +b.textContent)));
}
document.getElementById("resetChapters").addEventListener("click", () => {
  [...chapters.children].forEach(b => b.setAttribute("aria-pressed", "false"));
  update();
});
update();

/* ---------- Theme switch ---------- */
const sw = document.getElementById("themeSwitch");
function setTheme(light) {
  document.documentElement.dataset.theme = light ? "light" : "dark";
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.content = light ? "#f4f1fa" : "#1b1830";
  sw.setAttribute("aria-checked", String(light));
  safeSet("verso-theme", light ? "light" : "dark");
}
setTheme(safeGet("verso-theme") === "light");
sw.addEventListener("click", () => setTheme(sw.getAttribute("aria-checked") !== "true"));

document.getElementById("year").textContent = new Date().getFullYear();

/* ---------- Interactive Pinned Walkthrough (#journey) ---------- */
const journeyEl = document.getElementById("journey");
const jSteps = [...document.querySelectorAll(".j-step")];
const stPanels = [...document.querySelectorAll(".st-panel")];
const stagePhone = document.getElementById("stagePhone");
let activeStepIdx = 0;

function setJourneyStep(idx) {
  const clamped = Math.max(0, Math.min(3, idx));
  if (clamped === activeStepIdx && jSteps[clamped]?.classList.contains("is-active")) return;
  activeStepIdx = clamped;
  jSteps.forEach((btn, i) => {
    const on = i === clamped;
    btn.classList.toggle("is-active", on);
    btn.setAttribute("aria-selected", String(on));
  });
  stPanels.forEach((panel, i) => {
    panel.classList.toggle("is-active", i === clamped);
  });
}

// Panel 0: Canon & Language preview
const CANON_DATA = {
  catholic: {
    title: "Catholic Canon \u2022 73 Books",
    en: { book: "Psalms \u2022 150 chapters", sub: "Old Testament \u2022 Progress kept across canons" },
    ml: { book: "\u0D38\u0D19\u0D4D\u0D15\u0D40\u0D7C\u0D24\u0D4D\u0D24\u0D28\u0D19\u0D4D\u0D19\u0D7E \u2022 150 \u0D05\u0D27\u0D4D\u0D2F\u0D3E\u0D2F\u0D19\u0D4D\u0D19\u0D7E", sub: "\u0D2A\u0D34\u0D2F \u0D28\u0D3F\u0D2F\u0D2E\u0D02 \u2022 POC Malayalam" }
  },
  protestant: {
    title: "Protestant Canon \u2022 66 Books",
    en: { book: "Genesis \u2022 50 chapters", sub: "Old Testament \u2022 Switch anytime without data loss" },
    ml: { book: "\u0D09\u0D32\u0D4D\u0D2A\u0D24\u0D4D\u0D24\u0D3F \u2022 50 \u0D05\u0D27\u0D4D\u0D2F\u0D3E\u0D2F\u0D19\u0D4D\u0D19\u0D7E", sub: "\u0D2A\u0D34\u0D2F \u0D28\u0D3F\u0D2F\u0D2E\u0D02 \u2022 BSI Malayalam" }
  },
  orthodox: {
    title: "Orthodox Canon \u2022 77 Books",
    en: { book: "Psalm 151 \u2022 1 chapter", sub: "Eastern Orthodox \u2022 Full canon support" },
    ml: { book: "\u0D38\u0D19\u0D4D\u0D15\u0D40\u0D7C\u0D24\u0D4D\u0D24\u0D28\u0D02 151 \u2022 1 \u0D05\u0D27\u0D4D\u0D2F\u0D3E\u0D2F\u0D02", sub: "Orthodox Tradition \u2022 Bilingual" }
  }
};
let previewCanon = "catholic";
let previewLang = "en";

function renderCanonPreview() {
  const titleEl = document.getElementById("stCanonTitle");
  const bookEl = document.getElementById("stBookName");
  const subEl = document.getElementById("stBookSub");
  const entry = CANON_DATA[previewCanon];
  if (!entry || !titleEl || !bookEl || !subEl) return;
  titleEl.textContent = entry.title;
  bookEl.textContent = entry[previewLang].book;
  subEl.textContent = entry[previewLang].sub;
}

document.querySelectorAll("[data-canon]").forEach(btn => {
  btn.addEventListener("click", () => {
    previewCanon = btn.dataset.canon;
    document.querySelectorAll("[data-canon]").forEach(b => b.classList.toggle("is-on", b === btn));
    renderCanonPreview();
  });
});
document.querySelectorAll("[data-lang]").forEach(btn => {
  btn.addEventListener("click", () => {
    previewLang = btn.dataset.lang;
    document.querySelectorAll("[data-lang]").forEach(b => b.classList.toggle("is-on", b === btn));
    renderCanonPreview();
  });
});

// Panel 1: Offline sample chapter checklist
const stChGrid = document.getElementById("stChGrid");
if (stChGrid) {
  const stHeading = document.getElementById("stChapterHeading");
  const stNtPct = document.getElementById("stNtPct");
  const stNtBar = document.getElementById("stNtBar");
  const updateStageChapters = () => {
    const checked = [...stChGrid.children].filter(b => b.getAttribute("aria-pressed") === "true").length;
    const pct = 49 + checked;
    if (stHeading) stHeading.textContent = `John \u2022 ${checked} of 8 read`;
    if (stNtPct) stNtPct.textContent = `${pct}%`;
    if (stNtBar) stNtBar.style.width = `${pct}%`;
  };
  for (let i = 1; i <= 8; i++) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = i;
    b.setAttribute("aria-label", `John chapter ${i}`);
    b.setAttribute("aria-pressed", i <= 5 ? "true" : "false");
    b.addEventListener("click", () => {
      b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") === "true" ? "false" : "true");
      updateStageChapters();
    });
    stChGrid.appendChild(b);
  }
  updateStageChapters();
}

// Panel 2: Streak Freeze interactive preview
const stFreezeToggle = document.getElementById("stFreezeToggle");
if (stFreezeToggle) {
  let frozen = false;
  const card = document.getElementById("stFreezeCard");
  const pill = document.getElementById("stStreakPill");
  const statusEl = document.getElementById("stFreezeStatus");
  const noteEl = document.getElementById("stFreezeNote");
  stFreezeToggle.addEventListener("click", () => {
    frozen = !frozen;
    if (card) card.classList.toggle("is-frozen", frozen);
    if (pill) {
      pill.classList.toggle("is-frozen", frozen);
      pill.textContent = frozen ? "Freeze active \u2022 21d" : "21-day streak";
    }
    if (statusEl) statusEl.textContent = frozen ? "Streak Freeze Active" : "Active daily streak";
    if (noteEl) {
      noteEl.textContent = frozen
        ? "Protected! Your 21-day streak stays safe until you read next."
        : "Tap to see how a streak freeze protects your progress on a busy day.";
    }
    stFreezeToggle.textContent = frozen ? "Reset Preview" : "Preview Streak Freeze";
  });
}

// Panel 3: Phone preview theme (Dark / AMOLED / Light)
document.querySelectorAll("[data-ptheme]").forEach(btn => {
  btn.addEventListener("click", () => {
    const mode = btn.dataset.ptheme;
    if (stagePhone) stagePhone.dataset.previewTheme = mode;
    document.querySelectorAll("[data-ptheme]").forEach(b => b.classList.toggle("is-on", b === btn));
  });
});

/* ---------- 3D Biblical Stories Chronicle (#stories) ---------- */
const STORIES = [
  {
    ref: "Genesis 1 \u2022 Creation",
    quote: "\u201CAnd God said, Let there be light, and there was light.\u201D",
    desc: "Where every reading plan begins. Watch darkness give way to morning light across fifty foundational chapters.",
    floatLabel: "Genesis 1:3",
    chapterLabel: "Genesis 1"
  },
  {
    ref: "Exodus 14 \u2022 Deliverance",
    quote: "\u201CDo not be afraid. Stand firm and you will see the deliverance the Lord will bring you today.\u201D",
    desc: "A reminder to step forward in faith even when the road ahead feels impossible.",
    floatLabel: "Exodus 14:13",
    chapterLabel: "Exodus 14"
  },
  {
    ref: "Psalm 23 \u2022 Still Waters",
    quote: "\u201CHe leads me beside quiet waters, he refreshes my soul.\u201D",
    desc: "Return to quiet pastures in the middle of a noisy week \u2014 one calm psalm at a time.",
    floatLabel: "Psalm 23:2\u20133",
    chapterLabel: "Psalm 23"
  },
  {
    ref: "John 1 \u2022 The Living Word",
    quote: "\u201CThe light shines in the darkness, and the darkness has not overcome it.\u201D",
    desc: "Step into the Gospels and trace the story of grace chapter by chapter.",
    floatLabel: "John 1:5",
    chapterLabel: "John 1"
  }
];

const storiesEl = document.getElementById("stories");
const storyTabs = [...document.querySelectorAll(".st-tab")];
const storyArts = [...document.querySelectorAll(".story-art")];
const storyRefEl = document.getElementById("storyRef");
const storyQuoteEl = document.getElementById("storyQuote");
const storyDescEl = document.getElementById("storyDesc");
const storyFloatLabelEl = document.getElementById("storyFloatLabel");
const storyMarkBtn = document.getElementById("storyMarkBtn");
const storyMarkedCountEl = document.getElementById("storyMarkedCount");
const storySealEl = document.getElementById("storySeal");
const storyFrameEl = document.getElementById("storyFrame");

const STORY_KEY = "verso-story-reads";
let activeStoryIdx = 0;
let markedStories = [];
try { markedStories = JSON.parse(safeGet(STORY_KEY) || "[]"); } catch { markedStories = []; }
if (!Array.isArray(markedStories)) markedStories = [];

function syncStoryReadUi() {
  const s = STORIES[activeStoryIdx];
  const isMarked = markedStories.includes(activeStoryIdx);
  if (storyMarkBtn && s) {
    storyMarkBtn.setAttribute("aria-pressed", String(isMarked));
    storyMarkBtn.textContent = isMarked ? `${s.chapterLabel} marked read` : `Mark ${s.chapterLabel} read`;
  }
  if (storySealEl) storySealEl.classList.toggle("is-visible", isMarked);
  if (storyMarkedCountEl) {
    storyMarkedCountEl.textContent = `${markedStories.length} of ${STORIES.length} marked`;
  }
}

function setStory(idx) {
  const clamped = Math.max(0, Math.min(STORIES.length - 1, idx));
  const changed = clamped !== activeStoryIdx;
  activeStoryIdx = clamped;
  const s = STORIES[clamped];
  if (!s) return;

  storyTabs.forEach((t, i) => {
    const on = i === clamped;
    t.classList.toggle("is-active", on);
    t.setAttribute("aria-selected", String(on));
  });
  storyArts.forEach((img, i) => img.classList.toggle("is-active", i === clamped));

  if (storyRefEl) storyRefEl.textContent = s.ref;
  if (storyQuoteEl) storyQuoteEl.textContent = s.quote;
  if (storyDescEl) storyDescEl.textContent = s.desc;
  if (storyFloatLabelEl) storyFloatLabelEl.textContent = s.floatLabel;
  syncStoryReadUi();

  if (changed && !reduced && window.gsap && storyQuoteEl) {
    window.gsap.fromTo(
      [storyRefEl, storyQuoteEl, storyDescEl],
      { opacity: 0.35, y: 8 },
      { opacity: 1, y: 0, duration: 0.4, stagger: 0.04, ease: "power2.out", overwrite: true }
    );
  }
}

if (storyMarkBtn) {
  storyMarkBtn.addEventListener("click", () => {
    const exists = markedStories.includes(activeStoryIdx);
    if (exists) {
      markedStories = markedStories.filter(i => i !== activeStoryIdx);
    } else {
      markedStories = [...markedStories, activeStoryIdx];
    }
    safeSet(STORY_KEY, JSON.stringify(markedStories));
    syncStoryReadUi();

    // Sync Genesis 1 directly with the Genesis 50-chapter demo below
    if (activeStoryIdx === 0 && chapters && chapters.firstElementChild) {
      chapters.firstElementChild.setAttribute("aria-pressed", exists ? "false" : "true");
      update();
    }
  });
}
syncStoryReadUi();

/* ---------- Three.js Sacred Gold Particle Canvas (#storiesCanvas) ---------- */
const storiesCanvas = document.getElementById("storiesCanvas");
if (!reduced && window.THREE && storiesCanvas && storiesEl) {
  const THREE = window.THREE;
  const renderer = new THREE.WebGLRenderer({ canvas: storiesCanvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  camera.position.z = 12;

  // Soft radial glow sprite generated cleanly in memory
  const dotCanvas = document.createElement("canvas");
  dotCanvas.width = 64;
  dotCanvas.height = 64;
  const dctx = dotCanvas.getContext("2d");
  const grad = dctx.createRadialGradient(32, 32, 2, 32, 32, 32);
  grad.addColorStop(0, "rgba(242, 196, 109, 1)");
  grad.addColorStop(0.45, "rgba(242, 196, 109, 0.45)");
  grad.addColorStop(1, "rgba(242, 196, 109, 0)");
  dctx.fillStyle = grad;
  dctx.fillRect(0, 0, 64, 64);
  const particleTex = new THREE.CanvasTexture(dotCanvas);

  const count = 150;
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 24;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 14;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 10;
    speeds[i] = 0.002 + Math.random() * 0.004;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    size: 0.34,
    map: particleTex,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const points = new THREE.Points(geometry, material);
  scene.add(points);

  let targetRotX = 0;
  let targetRotY = 0;
  let storiesVisible = false;
  let rafId = null;

  function resizeThree() {
    const w = storiesEl.clientWidth || window.innerWidth;
    const h = storiesEl.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  resizeThree();
  window.addEventListener("resize", resizeThree);

  storiesEl.addEventListener("pointermove", e => {
    const nx = (e.clientX / window.innerWidth - 0.5) * 0.25;
    const ny = (e.clientY / window.innerHeight - 0.5) * 0.18;
    targetRotY = nx;
    targetRotX = -ny;
  });

  function renderThree() {
    if (!storiesVisible) { rafId = null; return; }
    const pos = geometry.attributes.position.array;
    for (let i = 0; i < count; i++) {
      pos[i * 3 + 1] += speeds[i];
      if (pos[i * 3 + 1] > 7.5) pos[i * 3 + 1] = -7.5;
    }
    geometry.attributes.position.needsUpdate = true;
    points.rotation.y += (targetRotY - points.rotation.y) * 0.04;
    points.rotation.x += (targetRotX - points.rotation.x) * 0.04;
    renderer.render(scene, camera);
    rafId = requestAnimationFrame(renderThree);
  }

  const threeObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      storiesVisible = entry.isIntersecting;
      if (storiesVisible && !rafId) renderThree();
    });
  }, { threshold: 0.05 });
  threeObserver.observe(storiesEl);
}

/* ---------- Lenis Smooth Scroll & GSAP ScrollTrigger ---------- */
let lenis = null;
let storiesTrigger = null;
let journeyTrigger = null;

if (!reduced && window.Lenis) {
  lenis = new window.Lenis({
    duration: 1.1,
    easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true
  });
}

function scrollToTarget(el, offset = -72) {
  if (!el) return;
  if (lenis) {
    lenis.scrollTo(el, { offset });
  } else {
    el.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
  }
}

document.querySelectorAll('a[href^="#"]').forEach(link => {
  const href = link.getAttribute("href");
  if (!href || href === "#") return;
  link.addEventListener("click", e => {
    const target = document.querySelector(href);
    if (!target) return;
    e.preventDefault();
    scrollToTarget(target, href === "#top" ? 0 : -72);
  });
});

function jumpToStory(idx) {
  const clamped = (idx + STORIES.length) % STORIES.length;
  setStory(clamped);
  if (storiesTrigger && window.innerWidth >= 881) {
    const targetY = storiesTrigger.start + (clamped / (STORIES.length - 1)) * (storiesTrigger.end - storiesTrigger.start);
    if (lenis) {
      lenis.scrollTo(targetY);
    } else {
      window.scrollTo({ top: targetY, behavior: reduced ? "auto" : "smooth" });
    }
  }
}

storyTabs.forEach((tab, idx) => tab.addEventListener("click", () => jumpToStory(idx)));
document.getElementById("storyPrev")?.addEventListener("click", () => jumpToStory(activeStoryIdx - 1));
document.getElementById("storyNext")?.addEventListener("click", () => jumpToStory(activeStoryIdx + 1));

jSteps.forEach((btn, idx) => {
  btn.addEventListener("click", () => {
    setJourneyStep(idx);
    if (journeyTrigger && window.innerWidth >= 881) {
      const targetY = journeyTrigger.start + (idx / 3) * (journeyTrigger.end - journeyTrigger.start);
      if (lenis) {
        lenis.scrollTo(targetY);
      } else {
        window.scrollTo({ top: targetY, behavior: reduced ? "auto" : "smooth" });
      }
    }
  });
});

if (!reduced && window.gsap && window.ScrollTrigger) {
  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);

  if (lenis) {
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(time => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  // Global scroll progress bar under fixed navbar
  const progressBar = document.querySelector("#scrollProgress span");
  if (progressBar) {
    gsap.to(progressBar, {
      scaleX: 1,
      ease: "none",
      scrollTrigger: {
        trigger: document.documentElement,
        start: "top top",
        end: "bottom bottom",
        scrub: true
      }
    });
  }

  const mm = gsap.matchMedia();
  mm.add("(min-width: 881px)", () => {
    // Hero subtle depth parallax on scroll
    gsap.to(".hero .field", {
      yPercent: 16,
      ease: "none",
      scrollTrigger: {
        trigger: ".hero",
        start: "top top",
        end: "bottom top",
        scrub: 0.6
      }
    });

    gsap.to(".hero .hero-copy", {
      y: -24,
      ease: "none",
      scrollTrigger: {
        trigger: ".hero",
        start: "top top",
        end: "bottom top",
        scrub: 0.6
      }
    });

    // Pinned 4-story Biblical Chronicle
    if (storiesEl) {
      storiesTrigger = ScrollTrigger.create({
        trigger: storiesEl,
        start: "top top",
        end: "+=2000",
        pin: true,
        scrub: 0.45,
        snap: {
          snapTo: [0, 0.3333, 0.6666, 1],
          duration: { min: 0.2, max: 0.45 },
          ease: "power2.out"
        },
        onUpdate(self) {
          const idx = Math.min(STORIES.length - 1, Math.floor(self.progress * (STORIES.length - 0.001)));
          setStory(idx);
        }
      });
    }

    // Pinned 4-step interactive walkthrough
    if (journeyEl) {
      journeyTrigger = ScrollTrigger.create({
        trigger: journeyEl,
        start: "top top",
        end: "+=2000",
        pin: true,
        scrub: 0.4,
        snap: {
          snapTo: [0, 0.3333, 0.6666, 1],
          duration: { min: 0.2, max: 0.45 },
          ease: "power2.out"
        },
        onUpdate(self) {
          const step = Math.min(3, Math.floor(self.progress * 3.999));
          setJourneyStep(step);
        }
      });

      gsap.fromTo(
        "#stagePhone",
        { y: 12, rotate: -1 },
        {
          y: -10,
          rotate: 1,
          ease: "none",
          scrollTrigger: {
            trigger: journeyEl,
            start: "top top",
            end: "+=2000",
            scrub: 0.8
          }
        }
      );
    }

    return () => {
      storiesTrigger = null;
      journeyTrigger = null;
    };
  });

  // 3D pointer tilt for Biblical Stories frame & subtle magnetic pull on primary buttons
  if (window.matchMedia("(pointer: fine)").matches) {
    if (storyFrameEl) {
      const rotX = gsap.quickTo(storyFrameEl, "rotateX", { duration: 0.45, ease: "power3.out" });
      const rotY = gsap.quickTo(storyFrameEl, "rotateY", { duration: 0.45, ease: "power3.out" });
      storyFrameEl.addEventListener("pointermove", e => {
        const r = storyFrameEl.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        rotY(px * 10);
        rotX(-py * 8);
      });
      storyFrameEl.addEventListener("pointerleave", () => {
        rotX(0);
        rotY(0);
      });
    }

    document.querySelectorAll(".btn.primary").forEach(btn => {
      btn.addEventListener("pointermove", e => {
        const r = btn.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * 0.16;
        const dy = (e.clientY - (r.top + r.height / 2)) * 0.22;
        gsap.to(btn, { x: dx, y: dy, duration: 0.25, ease: "power2.out" });
      });
      btn.addEventListener("pointerleave", () => {
        gsap.to(btn, { x: 0, y: 0, duration: 0.4, ease: "elastic.out(1, 0.5)" });
      });
    });
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => ScrollTrigger.refresh());
  }
} else if (lenis) {
  function raf(time) {
    lenis.raf(time);
    requestAnimationFrame(raf);
  }
  requestAnimationFrame(raf);
}
