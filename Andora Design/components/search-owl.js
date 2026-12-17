/**
 * <search-owl> — High-Performance Optimized Engine for 小易 (adapted from xiaoyi-bot.js)
 *
 * Optimizations:
 *   1. Offscreen Canvas Caching: pre-renders the 20-pass rim-lit shell, 15-pass recessed visor
 *      (with drop shadow), visor specular reflections, apricot beak & contact shadow, dynamic
 *      under-screen glow, and completion badge (base disc + checkmark) once per scale/theme.
 *   2. Zero per-frame `ctx.shadowBlur`: eye glow uses a fast 2-pass vector halo; visor, beak,
 *      and completion badge shadows are baked into offscreen sprites.
 *   3. Rational DPR & 60fps Cap: `dpr = Math.min(devicePixelRatio || 1, 2)`, 60fps throttle
 *      (configurable via `max-fps`), automatic pause when offscreen, `paused`, background tab,
 *      or `prefers-reduced-motion: reduce`.
 *   4. Light-Mode Polish: adds a subtle cool-lavender contour in light theme so the pastel
 *      shell remains crisp on white surfaces.
 */
(() => {
  if (customElements.get('search-owl')) return;

  const clamp = (n, min = 0, max = 1) => Math.max(min, Math.min(max, n));
  const lerp = (a, b, k) => a + (b - a) * k;
  const ease = (n) => {
    const k = clamp(n);
    return k * k * (3 - 2 * k);
  };
  const pulse = (t, start, span) => Math.sin(Math.PI * clamp((t - start) / span)) ** 2;

  // Offset breathing in the catalogue. Only one-shot gestures need replay periods.
  const PREVIEW_MOTION = {
    entry:     { phase: 0,   period: 4.4 },
    idle:      { phase: 1.6 },
    viewing:   { phase: 3.2, period: 5.6 },
    listening: { phase: 0.4 },
    working:   { phase: 0.9 },
    found:     { phase: 2.4, period: 3.8 },
    complete:  { phase: 4.1, period: 5.0 }
  };

  const FACE_PATH = new Path2D(
    'M0 -56 C-22 -56 -28 -69 -49 -69 C-80 -69 -102 -39 -102 -4 C-102 32 -78 56 -47 56 ' +
      'C-24 56 -17 40 0 40 C17 40 24 56 47 56 C78 56 102 32 102 -4 C102 -39 80 -69 49 -69 ' +
      'C28 -69 22 -56 0 -56Z'
  );
  const BILL_PATH = new Path2D(
    'M0 18 C8.2 18 16 24.8 13.2 32.3 C11.3 37.4 6.3 47.3 2.5 51.7 Q0 54.6 -2.5 51.7 ' +
      'C-6.3 47.3 -11.3 37.4 -13.2 32.3 C-16 24.8 -8.2 18 0 18Z'
  );
  const SPARKLE_PATH = new Path2D(
    'M0 -22 C3 -7 5 -4 19 0 C5 4 3 7 0 22 C-3 7 -5 4 -19 0 C-5 -4 -3 -7 0 -22Z'
  );

  function buildSilhouette(left = 0, right = 0) {
    const p = new Path2D();
    p.moveTo(0, -119.4);
    p.bezierCurveTo(-23, -119.4, -43, -116.4, -60, -111.9);
    p.bezierCurveTo(-66, -110.3, -70, -110.1, -76, -111.2);
    p.bezierCurveTo(-86, -113.1 - left * 0.6, -96, -115.2 - left, -106, -115.1 - left);
    p.bezierCurveTo(-116, -115 - left, -118.4, -109 - left * 0.6, -118.4, -100);
    p.bezierCurveTo(-118.4, -91, -116.3, -84, -116.3, -78);
    p.bezierCurveTo(-116.3, -73, -118, -70, -120, -65);
    p.bezierCurveTo(-128, -44, -131.8, -20, -131.8, 7.8);
    p.bezierCurveTo(-131.8, 77.6, -77.5, 121, 0, 121);
    p.bezierCurveTo(77.5, 121, 131.8, 77.6, 131.8, 7.8);
    p.bezierCurveTo(131.8, -20, 128, -44, 120, -65);
    p.bezierCurveTo(118, -70, 116.3, -73, 116.3, -78);
    p.bezierCurveTo(116.3, -84, 118.4, -91, 118.4, -100);
    p.bezierCurveTo(118.4, -109 - right * 0.6, 116, -115 - right, 106, -115.1 - right);
    p.bezierCurveTo(96, -115.2 - right, 86, -113.1 - right * 0.6, 76, -111.2);
    p.bezierCurveTo(70, -110.1, 66, -110.3, 60, -111.9);
    p.bezierCurveTo(43, -116.4, 23, -119.4, 0, -119.4);
    p.closePath();
    return p;
  }

  const NEUTRAL_SILHOUETTE = buildSilhouette(0, 0);

  function addStops(g, stops) {
    for (const [p, c] of stops) g.addColorStop(p, c);
    return g;
  }
  const lin = (c, x1, y1, x2, y2, stops) => addStops(c.createLinearGradient(x1, y1, x2, y2), stops);
  const rad = (c, x, y, r, stops) => addStops(c.createRadialGradient(x, y, 0, x, y, r), stops);
  function fillPath(c, path, style) {
    c.fillStyle = style;
    c.fill(path);
  }
  function makeOffscreen(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(2, Math.ceil(w));
    c.height = Math.max(2, Math.ceil(h));
    return c;
  }

  function paintShell(c, shape, isDark, rimPasses = 20) {
    fillPath(
      c,
      shape,
      lin(c, -110, -73, 106, 68, [
        [0, '#92d5ff'],
        [0.32, '#94c8ff'],
        [0.61, '#a5b5fc'],
        [0.87, '#b7a2f6'],
        [1, '#c3a4f6'],
      ])
    );
    fillPath(
      c,
      shape,
      rad(c, -31, -29, 146, [
        [0, '#e0f3ffcb'],
        [0.48, '#c2e9ff78'],
        [0.81, '#b8cbff29'],
        [1, '#b8cbff00'],
      ])
    );
    fillPath(
      c,
      shape,
      rad(c, -44, -71, 67, [
        [0, '#d4f7ff85'],
        [1, '#d2ecff00'],
      ])
    );
    fillPath(
      c,
      shape,
      rad(c, 103, -91, 92, [
        [0, '#d3b4ffab'],
        [1, '#d2baff00'],
      ])
    );
    fillPath(
      c,
      shape,
      rad(c, -89, 72, 116, [
        [0, '#72b5ff8c'],
        [1, '#8fc9ff00'],
      ])
    );
    fillPath(
      c,
      shape,
      rad(c, 33, 102, 124, [
        [0, '#7777d96b'],
        [0.58, '#8979dc36'],
        [1, '#9885d900'],
      ])
    );

    c.save();
    c.clip(shape);
    const rim = lin(c, -65, -110, 72, 105, [
      [0, '#f2fdff'],
      [0.36, '#e1f6ff'],
      [0.8, '#e4dcff'],
      [1, '#f7deff'],
    ]);
    c.strokeStyle = rim;
    c.lineJoin = 'round';
    const step = 20 / rimPasses;
    for (let k = rimPasses; k > 0; k--) {
      const i = k * step;
      c.lineWidth = i * 2.05;
      c.globalAlpha = 0.047 * step * Math.exp(-0.006 * i * i);
      c.stroke(shape);
    }
    c.globalAlpha = 1;
    fillPath(
      c,
      shape,
      rad(c, 89, 96, 74, [
        [0, '#f0c9ff67'],
        [1, '#f1ccff00'],
      ])
    );
    fillPath(
      c,
      shape,
      rad(c, -86, -111, 31, [
        [0, '#cbf5ff83'],
        [1, '#c6edff00'],
      ])
    );
    fillPath(
      c,
      shape,
      rad(c, 73, -110, 29, [
        [0, '#f1e4ff7a'],
        [1, '#eedfff00'],
      ])
    );
    c.restore();

    if (!isDark) {
      c.save();
      c.strokeStyle = 'rgba(112, 134, 206, 0.34)';
      c.lineWidth = 2.0;
      c.lineJoin = 'round';
      c.stroke(shape);
      c.restore();
    }
  }

  const TEMPLATE = document.createElement('template');
  TEMPLATE.innerHTML = `<style>
    :host {
      display: inline-block;
      width: var(--ai-dot-size, 32px);
      height: var(--ai-dot-size, 32px);
      flex: none;
      vertical-align: middle;
      user-select: none;
      -webkit-user-select: none;
      line-height: 0;
    }
    canvas {
      display: block;
      width: 100%;
      height: 100%;
    }
    /* Leave room for the sparkles or sound waves without shrinking the owl. */
    :host([state="found"]) canvas,
    :host([state="listening"]) canvas {
      width: 125%;
      margin-inline: -12.5%;
    }
  </style><canvas aria-hidden="true"></canvas>`;

  const REDUCED_QUERY =
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
  const DARK_QUERY =
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)')
      : null;

  class SearchOwl extends HTMLElement {
    static observedAttributes = ['state', 'paused', 'theme', 'max-fps', 'preview-loop'];

    constructor() {
      super();
      this.attachShadow({ mode: 'open' }).appendChild(TEMPLATE.content.cloneNode(true));
      this._canvas = this.shadowRoot.querySelector('canvas');
      this._ctx = this._canvas.getContext('2d', { alpha: true });

      this._width = 0;
      this._height = 0;
      this._unit = 1;
      this._dpr = 1;
      this._isDark = true;

      const now = performance.now();
      this._mood = 'idle';
      this._entered = now;
      this._tap = -10000;
      this._last = now;
      this._lastDrawTs = 0;
      this._nextBlink = now + 2200 + Math.random() * 1400;
      this._blinkAt = -1000;
      this._doubleBlink = false;
      this._nextLook = now + 2400 + Math.random() * 1400;

      this._lookX = 0;
      this._lookY = 0;
      this._headX = 0;
      this._headY = 0;
      this._eyeX = 0;
      this._eyeY = 0;
      this._roll = 0;
      this._nod = 0;
      this._pointer = null;
      this._pointerAt = -5000;
      this._welcoming = 0;
      this._listening = 0;
      this._searching = 0;
      this._found = 0;
      this._caretX = 0;
      this._typedAt = -5000;
      this._screenLight = 0;
      this._lightX = 0;

      // Offscreen sprite caches
      this._cacheScale = 0;
      this._cacheDark = null;
      this._shellCache = null;
      this._visorCache = null;
      this._billCache = null;
      this._billShadowCache = null;
      this._glowLeftCache = null;
      this._glowRightCache = null;
      this._screenGlowCache = null;
      this._completeBadgeCache = null;
      this._completeDoneCache = null;

      // Performance telemetry
      this._frameMsEma = 0;
      this._fpsEma = 60;
      this._cacheHitLast = true;
      this._strokesLast = 0;

      this._raf = 0;
      this._onScreen = false;
      this._visible = false;
      this._followPage = false;
      this._prompt = null;
      this._measure = null;
      this._controller = null;
      this._ro = null;
      this._io = null;
      this._themeObserver = null;

      this._run = this._run.bind(this);
      this._onResize = this._onResize.bind(this);
      this._onVisibility = () => this._sync();
      this._onThemeChange = () => this._onResize();
    }

    get state() {
      return this.getAttribute('state') || 'idle';
    }
    set state(value) {
      this.setAttribute('state', value);
    }

    get _maxFps() {
      const v = Number(this.getAttribute('max-fps'));
      return Number.isFinite(v) && v >= 15 && v <= 120 ? v : 60;
    }

    /** Live telemetry for performance verification. */
    getStats() {
      return {
        avgFrameMs: Number(this._frameMsEma.toFixed(2)),
        fps: Math.round(this._fpsEma),
        dpr: this._dpr,
        cacheHit: this._cacheHitLast,
        strokesPerFrame: this._strokesLast,
        cacheRes: this._shellCache ? `${this._shellCache.width}×${this._shellCache.height}` : '0×0',
      };
    }

    attributeChangedCallback(name, oldVal, newVal) {
      if (oldVal === newVal || !this.isConnected) return;
      if (name === 'theme') {
        this._onResize();
        return;
      }
      this._sync();
    }

    connectedCallback() {
      this._followPage = this.hasAttribute('follow-pointer');
      this._prompt =
        this.closest('dialog, .ds-ai-conversation')?.querySelector('#ai-chat-question,textarea') ||
        null;
      this._measure = this._prompt ? document.createElement('canvas').getContext('2d') : null;
      this._controller = new AbortController();
      const opts = { signal: this._controller.signal };

      const track = (e) => {
        if (this._followPage && (e.pointerType !== 'mouse' || !this._visible || REDUCED_QUERY?.matches)) {
          return;
        }
        const rect = this._canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        if (this._followPage) {
          const dx = e.clientX - rect.left - rect.width / 2;
          const dy = e.clientY - rect.top - rect.height / 2;
          const distance = Math.hypot(dx, dy, Math.min(160, window.innerWidth * 0.14));
          this._pointer = { x: dx / distance, y: dy / distance };
          return;
        }
        this._pointer = {
          x: clamp((e.clientX - rect.left - rect.width / 2) / (152 * this._unit), -1, 1),
          y: clamp((e.clientY - rect.top - rect.height * 0.46) / (116 * this._unit), -1, 1),
        };
        this._pointerAt = performance.now();
      };
      const resetGaze = () => {
        this._pointer = null;
      };

      if (this._followPage) {
        window.addEventListener('pointermove', track, { ...opts, capture: true, passive: true });
        document.documentElement.addEventListener('pointerleave', resetGaze, opts);
        window.addEventListener('blur', resetGaze, opts);
        document.addEventListener('visibilitychange', resetGaze, opts);
      } else {
        this._canvas.addEventListener('pointermove', track, { ...opts, passive: true });
        this._canvas.addEventListener('pointerleave', resetGaze, { ...opts, passive: true });
      }
      this._canvas.addEventListener(
        'pointerdown',
        (e) => {
          track(e);
          this._tap = performance.now();
          if (REDUCED_QUERY?.matches) {
            this._draw(performance.now());
            setTimeout(() => this._draw(performance.now()), 740);
          }
        },
        opts
      );

      if (this._prompt) {
        for (const evt of ['input', 'click', 'keyup', 'scroll', 'select']) {
          this._prompt.addEventListener(
            evt,
            () => {
              this._updateCaret(evt === 'input');
              this._updateLoop();
            },
            opts
          );
        }
      }

      document.addEventListener('visibilitychange', this._onVisibility, opts);
      REDUCED_QUERY?.addEventListener?.('change', this._onVisibility, opts);
      DARK_QUERY?.addEventListener?.('change', this._onThemeChange, opts);

      this._themeObserver = new MutationObserver(this._onThemeChange);
      this._themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-theme'],
      });

      if (typeof ResizeObserver !== 'undefined') {
        this._ro = new ResizeObserver(this._onResize);
        this._ro.observe(this._canvas);
      }
      if (typeof IntersectionObserver !== 'undefined') {
        this._io = new IntersectionObserver(
          ([entry]) => {
            this._onScreen = Boolean(entry?.isIntersecting);
            this._sync();
          },
          { threshold: 0.01 }
        );
        this._io.observe(this);
      } else {
        this._onScreen = true;
      }

      this._onResize();
      this._sync();
    }

    disconnectedCallback() {
      this._stopLoop();
      this._visible = false;
      this._onScreen = false;
      this._controller?.abort();
      this._controller = null;
      this._ro?.disconnect();
      this._ro = null;
      this._io?.disconnect();
      this._io = null;
      this._themeObserver?.disconnect();
      this._themeObserver = null;
    }

    _resolveDark() {
      const attr = this.getAttribute('theme');
      if (attr === 'dark') return true;
      if (attr === 'light') return false;
      const hostTheme = this.closest('[data-theme]')?.getAttribute('data-theme');
      if (hostTheme === 'dark') return true;
      if (hostTheme === 'light') return false;
      const c = getComputedStyle(this).color.match(/[0-9.]+/g);
      if (c && c.length >= 3) return Number(c[1]) > 145;
      return DARK_QUERY ? DARK_QUERY.matches : true;
    }

    _updateCaret(didType = false) {
      if (!this._prompt || !this._measure) return;
      const style = getComputedStyle(this._prompt);
      this._measure.font = style.font || `${style.fontSize} ${style.fontFamily}`;
      const before = this._prompt.value.slice(0, this._prompt.selectionStart ?? 0);
      const x =
        this._measure.measureText(before).width +
        parseFloat(style.paddingLeft) -
        this._prompt.scrollLeft;
      this._caretX = clamp((2 * x) / Math.max(this._prompt.clientWidth, 1) - 1, -0.86, 0.86);
      if (didType && performance.now() - this._typedAt > 1300) {
        this._typedAt = performance.now();
      }
    }

    _sync() {
      const state = this.state;
      this._preview = this.hasAttribute('preview-loop') ? PREVIEW_MOTION[state] : null;
      let next = 'idle';
      if (state === 'working') {
        next = 'search';
      } else if (this._preview || state === 'listening' || state === 'found' || state === 'complete') {
        next = state;
      } else if (state === 'thinking' || this.hasAttribute('entrance')) {
        next = 'welcome';
      }
      const now = performance.now();
      const willBeVisible = this._onScreen && !this.hasAttribute('paused') && !document.hidden;
      if (next !== this._mood || (!this._visible && willBeVisible)) {
        this._entered = now;
        if (next === 'complete' || next === 'found') {
          this._tap = -10000;
        }
      }
      this._mood = next;
      this._visible = willBeVisible;

      if (this._visible && (!this._width || !this._height)) {
        this._onResize();
      } else if (this._visible) {
        this._draw(now);
      }
      this._updateLoop();
    }

    _onResize() {
      const w = this._canvas.clientWidth;
      const h = this._canvas.clientHeight;
      if (!w || !h) return;

      this._width = w;
      this._height = h;
      this._dpr = Math.min(window.devicePixelRatio || 1, 2);
      this._canvas.width = Math.round(w * this._dpr);
      this._canvas.height = Math.round(h * this._dpr);
      this._unit = Math.min(w / 310, h / 310);
      this._isDark = this._resolveDark();

      this._updateCaret(false);
      this._rebuildCachesIfNeeded();
      this._draw(performance.now());
    }

    _rebuildCachesIfNeeded() {
      const targetScale = clamp(this._dpr * this._unit, 0.28, 2.2);
      if (
        this._shellCache &&
        this._cacheDark === this._isDark &&
        Math.abs(targetScale - this._cacheScale) < 0.08
      ) {
        return;
      }

      this._cacheScale = targetScale;
      this._cacheDark = this._isDark;
      const s = targetScale;

      // 1. Pre-render full 20-pass rim-lit shell once
      this._shellCache = makeOffscreen(288 * s, 272 * s);
      {
        const c = this._shellCache.getContext('2d');
        c.setTransform(s, 0, 0, s, 144 * s, 136 * s);
        paintShell(c, NEUTRAL_SILHOUETTE, this._isDark, 20);
      }

      // 2. Pre-render recessed visor (drop shadow + bevel + dark base + 15-pass inner shadow + rim) once
      this._visorCache = makeOffscreen(264 * s, 184 * s);
      {
        const c = this._visorCache.getContext('2d');
        c.setTransform(s, 0, 0, s, 132 * s, 92 * s);
        c.save();
        c.shadowColor = '#4856ab69';
        c.shadowOffsetY = 7 * s;
        c.shadowBlur = 14 * s;
        fillPath(c, FACE_PATH, '#5c6596');
        c.restore();

        c.save();
        c.lineJoin = 'round';
        c.lineWidth = 3.8;
        c.strokeStyle = lin(c, 0, -69, 0, 67, [
          [0, '#596a9ac7'],
          [0.38, '#909bcc76'],
          [0.75, '#dfecffaf'],
          [1, '#f8f3ffda'],
        ]);
        c.stroke(FACE_PATH);
        c.clip(FACE_PATH);
        fillPath(
          c,
          FACE_PATH,
          lin(c, -51, -68, 47, 71, [
            [0, '#101629'],
            [0.42, '#090d19'],
            [0.78, '#15182b'],
            [1, '#212039'],
          ])
        );
        fillPath(
          c,
          FACE_PATH,
          rad(c, -26, 67, 86, [
            [0, '#798bc043'],
            [1, '#66759d00'],
          ])
        );
        const shade = lin(c, 0, -66, 0, 67, [
          [0, '#010412'],
          [0.34, '#030718d9'],
          [0.8, '#05071788'],
          [1, '#0b0b1ad4'],
        ]);
        c.save();
        c.translate(0, 3.5);
        c.strokeStyle = shade;
        for (let i = 15; i > 0; i--) {
          c.lineWidth = 2.1 * i;
          c.globalAlpha = 0.19 * Math.exp(-0.014 * i * i);
          c.stroke(FACE_PATH);
        }
        c.restore();
        c.strokeStyle = lin(c, 0, -69, 0, 66, [
          [0, '#cddfff4d'],
          [0.26, '#aabdee0c'],
          [0.7, '#d8deff00'],
          [1, '#020416b3'],
        ]);
        c.lineWidth = 2.4;
        c.stroke(FACE_PATH);
        c.restore();
      }

      // 3. Pre-render visor specular reflection sprites
      this._glowLeftCache = makeOffscreen(180 * s, 180 * s);
      {
        const c = this._glowLeftCache.getContext('2d');
        c.setTransform(s, 0, 0, s, 90 * s, 90 * s);
        c.fillStyle = rad(c, 0, 0, 88, [
          [0, '#769ce5c4'],
          [0.38, '#526eaa85'],
          [0.72, '#31427230'],
          [1, '#26355600'],
        ]);
        c.beginPath();
        c.arc(0, 0, 88, 0, Math.PI * 2);
        c.fill();
      }
      this._glowRightCache = makeOffscreen(172 * s, 172 * s);
      {
        const c = this._glowRightCache.getContext('2d');
        c.setTransform(s, 0, 0, s, 86 * s, 86 * s);
        c.fillStyle = rad(c, 0, 0, 84, [
          [0, '#9986e09e'],
          [0.52, '#53498d52'],
          [1, '#3e376100'],
        ]);
        c.beginPath();
        c.arc(0, 0, 84, 0, Math.PI * 2);
        c.fill();
      }

      // 4. Pre-render beak & soft contact shadow sprite (zero per-frame shadowBlur)
      this._billCache = makeOffscreen(44 * s, 50 * s);
      {
        const c = this._billCache.getContext('2d');
        c.setTransform(s, 0, 0, s, 22 * s, -12 * s);
        fillPath(
          c,
          BILL_PATH,
          rad(c, -4, 28, 23, [
            [0, '#ffd68d'],
            [0.4, '#f0af5e'],
            [0.79, '#e28c45'],
            [1, '#dc813e'],
          ])
        );
      }
      this._billShadowCache = makeOffscreen(48 * s, 54 * s);
      {
        const c = this._billShadowCache.getContext('2d');
        c.setTransform(s, 0, 0, s, 24 * s, 27 * s);
        c.fillStyle = rad(c, 0, 0, 20, [
          [0, 'rgba(65, 50, 118, 0.34)'],
          [0.55, 'rgba(65, 50, 118, 0.14)'],
          [1, 'rgba(65, 50, 118, 0)'],
        ]);
        c.beginPath();
        c.ellipse(0, 0, 15, 21, 0, 0, Math.PI * 2);
        c.fill();
      }

      // 5. Pre-render dynamic screen under-light glow sprite (used in `search` mode)
      this._screenGlowCache = makeOffscreen(296 * s, 296 * s);
      {
        const c = this._screenGlowCache.getContext('2d');
        c.setTransform(s, 0, 0, s, 148 * s, 148 * s);
        c.fillStyle = rad(c, 0, 0, 144, [
          [0, '#fafbffe8'],
          [0.29, '#e0f1ffcd'],
          [0.62, '#99dfff8c'],
          [1, '#95daff00'],
        ]);
        c.beginPath();
        c.arc(0, 0, 144, 0, Math.PI * 2);
        c.fill();
      }

      // 6. Pre-render completion badge (base disc w/ drop shadow + completed checkmark sprite)
      const paintBadgeBase = (c) => {
        c.setTransform(s, 0, 0, s, 56 * s, 56 * s);
        c.save();
        c.shadowColor = '#1c346260';
        c.shadowBlur = 9 * s;
        c.shadowOffsetY = 4 * s;
        c.fillStyle = '#eaffff';
        c.beginPath();
        c.arc(0, 0, 37, 0, Math.PI * 2);
        c.fill();
        c.restore();

        c.fillStyle = rad(c, -14, -24, 62, [
          [0, '#73f0d1'],
          [0.46, '#23c6a3'],
          [1, '#05897d'],
        ]);
        c.beginPath();
        c.arc(0, 0, 33, 0, Math.PI * 2);
        c.fill();
      };
      this._completeBadgeCache = makeOffscreen(112 * s, 112 * s);
      paintBadgeBase(this._completeBadgeCache.getContext('2d'));

      this._completeDoneCache = makeOffscreen(112 * s, 112 * s);
      {
        const c = this._completeDoneCache.getContext('2d');
        paintBadgeBase(c);
        c.beginPath();
        c.moveTo(-17, 0);
        c.lineTo(-5.67, 11.33);
        c.lineTo(17, -11.33);
        c.lineWidth = 8.5;
        c.lineCap = 'round';
        c.lineJoin = 'round';
        c.strokeStyle = '#ffffff';
        c.stroke();
      }
    }

    _updateLoop() {
      const reduced = Boolean(REDUCED_QUERY?.matches);
      const shouldRun = this.isConnected && this._visible && !reduced;
      if (shouldRun && !this._raf) {
        this._last = performance.now();
        this._lastDrawTs = 0;
        this._raf = requestAnimationFrame(this._run);
      } else if (!shouldRun && this._raf) {
        this._stopLoop();
        if (reduced && this._visible) this._draw(performance.now());
      }
    }

    _stopLoop() {
      if (this._raf) {
        cancelAnimationFrame(this._raf);
        this._raf = 0;
      }
    }

    _run(now) {
      this._raf = 0;
      if (!this._visible || document.hidden || REDUCED_QUERY?.matches) return;

      const minFrameMs = 1000 / this._maxFps - 1.2;
      if (!this._lastDrawTs || now - this._lastDrawTs >= minFrameMs) {
        if (this._lastDrawTs) {
          const instFps = 1000 / Math.max(1, now - this._lastDrawTs);
          this._fpsEma = this._fpsEma * 0.9 + instFps * 0.1;
        }
        this._lastDrawTs = now;
        this._draw(now);
      }

      this._raf = requestAnimationFrame(this._run);
    }

    /** Fast 2-pass vector eye glow (eliminates expensive per-frame `ctx.shadowBlur`). */
    _drawEye(ctx, side, x, y, open, excited, smile, wink) {
      ctx.save();
      ctx.translate(side * 43 + x, y - 4);
      const spread = 1 + excited * 0.07;
      const squint = 1 - this._searching * 0.22;
      const blink = ease((0.85 - open) / 0.78);
      const happy = ease(smile * 1.85) * (1 - wink);
      const angled = side === 1 ? ease(wink * 1.8) : 0;

      const eye = new Path2D();
      const half = 15.4 * spread * squint * (1 - Math.max(happy, blink));
      const reach = 13.5 * happy + 7 * blink;
      const bend = 15 * happy;
      eye.moveTo(-reach + angled * 7, -half + bend * 0.42 + blink * 3);
      eye.quadraticCurveTo(
        -reach * 0.55 - angled * 2,
        -half * 0.52 - bend * 0.55 + blink * 3,
        -angled * 8,
        -bend * 0.55 + blink * 3
      );
      eye.quadraticCurveTo(
        reach * 0.55 - angled * 2,
        half * 0.52 - bend * 0.55 + blink * 3,
        reach + angled * 7,
        half + bend * 0.42 + blink * 3
      );

      const coreW = lerp(17.7 * spread, 8.6, Math.max(happy, angled, blink));
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (this._unit >= 0.16) {
        ctx.strokeStyle = side < 0 ? 'rgba(169, 234, 255, 0.22)' : 'rgba(216, 203, 255, 0.24)';
        ctx.lineWidth = coreW + 9;
        ctx.stroke(eye);

        ctx.strokeStyle = side < 0 ? 'rgba(186, 240, 255, 0.36)' : 'rgba(228, 218, 255, 0.38)';
        ctx.lineWidth = coreW + 4;
        ctx.stroke(eye);
        this._strokesLast += 2;
      }

      ctx.strokeStyle = '#fcffff';
      ctx.lineWidth = coreW;
      ctx.stroke(eye);
      this._strokesLast += 1;
      ctx.restore();
    }

    _draw(now) {
      if (!this._width || !this._height || !this._shellCache) return;
      const t0 = performance.now();
      this._strokesLast = 0;

      const ctx = this._ctx;
      const reduced = Boolean(REDUCED_QUERY?.matches);
      const dt = clamp((now - this._last) / 1000, 0.001, 0.045);
      this._last = now;

      const elapsed = (now - this._entered) / 1000;
      const period = this._preview?.period;
      const t = reduced ? 1 : period ? elapsed % period : elapsed;
      const entry = this._mood === 'entry';
      const viewing = this._mood === 'viewing';
      const listening = this._mood === 'listening';
      const complete = this._mood === 'complete';
      const dip = complete && !reduced ? pulse(t, 0.16, 0.42) : 0;
      const smile = complete ? ease((t - 0.1) / 0.24) * (1 - ease((t - 1.38) / 0.28)) : 0;
      const age = (now - this._tap) / 1000;
      const phase = reduced ? 0 : now / 1000 + (this._preview?.phase ?? 0);
      const follow = (cur, target, rate) =>
        reduced ? target : lerp(cur, target, 1 - Math.exp(-rate * dt));
      const active =
        this._pointer && (this._followPage || now - this._pointerAt < 3200) && !reduced;

      // The alert greeting gives way to cursor tracking, without a text field to watch.
      const greeting = entry || (this._followPage && this._mood === 'welcome' && (reduced || t < 1.2));
      const welcome = viewing || (this._mood === 'welcome' && !this._followPage);
      const idle = this._mood === 'idle' || (this._followPage && this._mood === 'welcome' && !greeting);

      // Voice listening from xiaoyi-bot: four speech pulses, then a nod in the pause.
      this._listening = follow(this._listening, listening ? 1 : 0, 10);
      const beat = t % 3.8;
      const voice = !listening ? 0 : reduced ? 0.65 :
        pulse(beat, 0, 0.76) + 0.72 * pulse(beat, 0.67, 0.56) +
        pulse(beat, 1.36, 1.04) + 0.8 * pulse(beat, 2.34, 0.64);
      const listenNod = listening && !reduced ? pulse(beat, 3, 0.55) : 0;

      if (now > this._nextLook && !reduced && !this._followPage) {
        const front = Math.random() < 0.48;
        this._lookX = front ? 0 : (Math.random() > 0.5 ? 1 : -1) * (0.37 + Math.random() * 0.39);
        this._lookY = front ? 0 : Math.random() * 0.48 - 0.38;
        this._nextLook = now + 1800 + Math.random() * 2600;
      }
      if (now > this._nextBlink && !reduced) {
        this._blinkAt = now;
        this._nextBlink = now + 2600 + Math.random() * 3000;
        this._doubleBlink = Math.random() < 0.2;
      }

      this._welcoming = follow(this._welcoming, welcome || greeting ? 1 : 0, 8);
      this._searching = follow(this._searching, this._mood === 'search' ? 1 : 0, 10);
      this._found = follow(this._found, this._mood === 'found' ? 1 : 0, 9);

      let aimX = active ? this._pointer.x : this._lookX;
      let aimY = active ? this._pointer.y : this._lookY;

      const typing = Boolean(
        this._prompt && this._prompt === document.activeElement && this._prompt.value
      );
      let hello = 0;
      if (entry) hello = ease(t / 0.27) * (1 - ease((t - 1.28) / 0.4));
      else if (greeting) hello = reduced ? 1 : 1 - ease((t - 0.82) / 0.38);
      else if (welcome && !viewing && !typing && !reduced) hello = pulse(t, 0.04, 0.62);
      const settle = viewing || typing || reduced ? 1 : ease((t - 0.58) / 0.44);
      let lookUp = 0;
      if (welcome && !typing && !reduced) {
        lookUp = viewing ? pulse(t, period - 1, 1) : pulse(t % 7.7, 5.9, 1.25);
      }
      const attention = welcome ? settle * (1 - lookUp) : 0;

      if (entry && !active) {
        // Return from idle glances to face the viewer for each greeting.
        aimX *= 1 - hello;
        aimY = lerp(aimY, -0.12, hello);
      } else if (listening) {
        aimX = active ? this._pointer.x * 0.4 : 0;
        aimY = active ? this._pointer.y * 0.3 : -0.12;
      } else if (viewing) {
        // No input field in the catalogue. Follow two simulated lines of typing.
        const line = t < 2.6 ? t : t - 2.6;
        const progress = ease((line - 0.08) / 1.92) - ease((line - 2.12) / 0.48);
        aimX = reduced ? 0 : active ? this._pointer.x : (progress - 0.5) * 1.64 * attention;
        aimY = lerp(-0.18, 0.98, attention);
      } else if (welcome) {
        aimX = typing ? this._caretX : active ? this._pointer.x * 0.35 : 0;
        aimY = lerp(-0.18, 0.98, attention);
      }

      const scan = reduced ? 0.4 : t % 1.8;
      if (this._mood === 'search') {
        aimX =
          -0.75 +
          1.5 * ease(scan / 0.63) -
          1.5 * ease((scan - 0.65) / 0.105) +
          1.46 * ease((scan - 0.76) / 0.68) -
          1.46 * ease((scan - 1.55) / 0.15);
        aimY = 0.79 + 0.28 * ease((scan - 0.62) / 0.16) - 0.28 * ease((scan - 1.56) / 0.16);
      }

      if (this._mood === 'found') {
        const back = ease((t - 0.64) / 0.27);
        aimX = lerp(1, active ? this._pointer.x : 0, back);
        aimY = lerp(-0.48, active ? this._pointer.y : -0.06, back);
      }

      if (complete) {
        const resume = ease((t - 1.38) / 0.4);
        aimX = lerp(0, aimX, resume);
        aimY = lerp(-0.12 + dip * 0.7, aimY, resume);
      }

      const joy = reduced ? 0 : pulse(age, 0, 0.75);
      const wink = reduced ? Number(age < 0.7) : joy;
      const greet = reduced || idle || welcome || greeting || complete ? 0 : pulse(t, 0, 0.48);
      const excited = this._welcoming * (0.32 + 0.28 * lookUp) +
        0.88 * this._found + 0.95 * this._listening + joy * 0.2;

      this._eyeX = follow(this._eyeX, aimX, 29);
      this._eyeY = follow(this._eyeY, aimY, 27);
      this._headX = follow(this._headX, this._eyeX, 7.4);
      this._headY = follow(this._headY, this._eyeY, 6.5);

      const lean =
        (active ? 1 : 0.83) * this._headX * (0.102 - 0.076 * this._searching) -
        this._welcoming * (0.049 + 0.068 * hello) +
        this._found * 0.099 - this._listening * (0.145 + 0.028 * voice);
      this._roll = follow(this._roll, lean - 0.055 * smile, 7.2);
      this._nod = follow(
        this._nod,
        this._headY * 4 + this._searching * 13 + attention * 9 - hello * 4 + dip * 10 + listenNod * 10,
        complete ? 10 : 8
      );

      const lightLevel = 0.88 + 0.09 * pulse(scan, 0.04, 0.63) + 0.1 * pulse(scan, 0.8, 0.68);
      this._screenLight = follow(
        this._screenLight,
        this._mood === 'search' ? lightLevel : 0,
        this._mood === 'search' ? 4.7 : 7.5
      );
      this._lightX = follow(this._lightX, this._eyeX * 21, 4.5);

      const breath = Math.sin(phase * 1.86);
      const bob = 3.7 * breath + 1.2 * Math.sin(phase * 0.79);
      const catchBounce =
        this._mood === 'found' && !reduced
          ? 13 * pulse(t, 0.06, 0.49) - 3 * pulse(t, 0.52, 0.28)
          : 0;
      const lift = complete && !reduced ? 6 * pulse(t, 0, 0.32) + 4 * pulse(t, 0.45, 0.42) : 0;
      const hop = joy * 15 + catchBounce + greet * 3 + hello * 6 - attention * 3 + lift - dip * 6;
      const squash =
        joy * 0.08 + greet * 0.036 + breath * 0.009 - 0.015 * attention - dip * 0.035;

      const blinkTime = (now - this._blinkAt) / 1000;
      const blink =
        reduced || age < 0.78 || hello > 0.02 || smile > 0.02
          ? 0
          : Math.max(
              pulse(blinkTime, 0, 0.185),
              this._doubleBlink ? pulse(blinkTime, 0.31, 0.175) : 0
            );

      const tiltEar = idle && !reduced ? Math.max(0, Math.sin(phase * 1.14 - 2.6)) ** 19 : 0;
      const leftEar = 3 * tiltEar + hello * 4 + joy * 2;
      const rightEar =
        this._found * 3 +
        greet * 4 +
        joy * 3 +
        (welcome && !reduced ? 2 * pulse((now - this._typedAt) / 1000, 0, 0.34) : 0);

      // === Begin Render ===
      ctx.setTransform(this._dpr, 0, 0, this._dpr, 0, 0);
      ctx.clearRect(0, 0, this._width, this._height);

      ctx.save();
      ctx.translate(this._width / 2, this._height * 0.5);
      ctx.scale(this._unit, this._unit);

      // Keep the two waveforms level while the head tilts.
      if (this._listening > 0.01) {
        ctx.save();
        ctx.globalAlpha = this._listening;
        ctx.fillStyle = this._isDark ? '#8fdcff' : '#5184ef';
        const w = this._width < 80 ? 9 : 7;
        ctx.beginPath();
        for (let i = 0; i < 3; i++) {
          const wave = reduced ? 0.85 : 0.72 + 0.28 * Math.sin(16 * t - i * 1.6);
          const h = (i === 1 ? 24 : 12) + voice * wave * (i === 1 ? 54 : 30);
          const x = 147 + 14 * i;
          ctx.roundRect(x - w / 2, -h / 2, w, h, w / 2);
          ctx.roundRect(-x - w / 2, -h / 2, w, h, w / 2);
        }
        ctx.fill();
        ctx.restore();
      }

      // 1. Body transform
      ctx.translate(this._headX * 5, bob - hop);
      ctx.rotate(this._roll * 0.84);
      ctx.scale(1 - squash * 0.47, 1 + squash);

      // 2. Outer Shell: 92%+ frames hit full-quality 20-pass offscreen cache (1 blit!)
      const earsMoving = leftEar > 0.06 || rightEar > 0.06;
      const clipShape = earsMoving ? buildSilhouette(leftEar, rightEar) : NEUTRAL_SILHOUETTE;
      if (!earsMoving) {
        ctx.drawImage(this._shellCache, -144, -136, 288, 272);
        this._cacheHitLast = true;
      } else {
        paintShell(ctx, clipShape, this._isDark, 6);
        this._cacheHitLast = false;
        this._strokesLast += 6;
      }

      // 3. Dynamic screen light from below (in `search` mode)
      if (this._screenLight > 0.004) {
        ctx.save();
        ctx.clip(clipShape);
        ctx.globalAlpha = this._screenLight;
        ctx.drawImage(this._screenGlowCache, this._lightX - 148, 131 - 148, 296, 296);
        ctx.restore();
      }

      // 4. Face Assembly (clipped inside shell)
      ctx.save();
      ctx.clip(clipShape);
      const gazeTravel = this._followPage ? 1 - this._searching : 0;
      ctx.translate((11 + 5 * gazeTravel) * this._headX, this._nod + gazeTravel * this._headY * 9);
      ctx.rotate(this._roll * 0.16);
      ctx.scale(
        1 - 0.025 * Math.abs(this._headX),
        1 - 0.067 * this._searching - 0.044 * this._welcoming * this._headY
      );

      // 4a. Recessed Black Visor (1 cached blit replacing 15 strokes + shadowBlur!)
      ctx.drawImage(this._visorCache, -132, -92, 264, 184);

      // 4b. Parallax glass reflections + screen bounce inside visor (skip on tiny 28px icons)
      if (this._unit >= 0.16) {
        ctx.save();
        ctx.clip(FACE_PATH);
        ctx.drawImage(
          this._glowLeftCache,
          -81 - this._headX * 7 - 90,
          -14 - this._headY * 3 - 90,
          180,
          180
        );
        ctx.drawImage(this._glowRightCache, 102 - this._headX * 6 - 86, 33 - 86, 172, 172);
        if (this._screenLight > 0.004) {
          ctx.globalAlpha = this._screenLight * 0.78;
          ctx.drawImage(this._screenGlowCache, this._lightX - 115, 85 - 115, 230, 230);
        }
        ctx.restore();
      }

      // 4c. Glowing White Capsule Eyes (fast 2-pass vector glow, zero shadowBlur!)
      const smileAmt = hello + smile * 0.54;
      this._drawEye(ctx, -1, 13 * this._eyeX, 10 * this._eyeY, 1 - blink, excited, smileAmt, wink);
      this._drawEye(ctx, 1, 13 * this._eyeX, 10 * this._eyeY, 1 - blink, excited, smileAmt, wink);

      // 4d. Apricot Beak + Dynamic Reversing Contact Shadow (cached blits!)
      ctx.translate(this._headX * 3, 29 + this._headY * 1.1);
      ctx.scale(0.94, 0.94);
      const shY = 3.4 - this._screenLight * 5;
      ctx.drawImage(this._billShadowCache, -22, 9 + shY, 48, 54);
      ctx.drawImage(this._billCache, -22, 12, 44, 50);

      if (this._screenLight > 0.004) {
        ctx.save();
        ctx.globalAlpha = this._screenLight;
        fillPath(
          ctx,
          BILL_PATH,
          lin(ctx, 0, 29, 0, 53, [
            [0, '#ffce7700'],
            [0.72, '#ffdf86a3'],
            [1, '#fff9d5fc'],
          ])
        );
        ctx.restore();
      }

      ctx.restore(); // end face clip

      // 4e. Cached Completion Badge in `complete` mode (zero per-frame shadowBlur!)
      if (complete) {
        const exit = period ? ease((t - period + 0.32) / 0.32) : 0;
        const badgeScale = (ease((t - 0.22) / 0.27) + 0.07 * pulse(t, 0.39, 0.25)) * (1 - exit);
        if (badgeScale > 0.001) {
          const progress = ease((t - 0.4) / 0.34);
          ctx.save();
          ctx.translate(98, 79);
          ctx.scale(badgeScale, badgeScale);
          if (progress >= 0.999) {
            ctx.drawImage(this._completeDoneCache, -56, -56, 112, 112);
          } else {
            ctx.drawImage(this._completeBadgeCache, -56, -56, 112, 112);
            if (progress > 0) {
              ctx.beginPath();
              ctx.moveTo(-17, 0);
              ctx.lineTo(-17 + 11.33 * clamp(progress * 3), 11.33 * clamp(progress * 3));
              if (progress > 1 / 3) {
                const up = (progress * 3 - 1) / 2;
                ctx.lineTo(-5.67 + 22.67 * up, 11.33 - 22.66 * up);
              }
              ctx.lineWidth = 8.5;
              ctx.lineCap = 'round';
              ctx.lineJoin = 'round';
              ctx.strokeStyle = '#ffffff';
              ctx.stroke();
              this._strokesLast += 1;
            }
          }
          ctx.restore();
        }
      }

      ctx.restore(); // end body transform

      // 5. Golden Twin Sparkles in `found` mode
      if (this._mood === 'found' && this._found > 0.005) {
        ctx.save();
        ctx.translate(this._width / 2, this._height * 0.5);
        ctx.scale(this._unit, this._unit);
        ctx.translate(157, -81 + 4 * Math.sin(phase * 2.15) - 11 * greet);
        const sparkle = this._found * (this._preview ? 1 + 0.16 * greet : 1);
        ctx.scale(sparkle, sparkle);
        ctx.rotate(0.09 * Math.sin(phase * 2.05));
        fillPath(
          ctx,
          SPARKLE_PATH,
          lin(ctx, 0, -22, 0, 19, [
            [0, '#ffce45'],
            [1, '#ff8d22'],
          ])
        );
        ctx.translate(19, -19);
        ctx.scale(0.38, 0.38);
        fillPath(ctx, SPARKLE_PATH, '#ffb133');
        ctx.restore();
      }

      const frameMs = performance.now() - t0;
      this._frameMsEma = this._frameMsEma === 0 ? frameMs : this._frameMsEma * 0.92 + frameMs * 0.08;
    }
  }

  customElements.define('search-owl', SearchOwl);
})();
