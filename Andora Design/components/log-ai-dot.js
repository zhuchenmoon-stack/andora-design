/* Log AI Dot · original SVG motion with additive state transitions */
(() => {
  if (customElements.get('log-ai-dot')) return;
  const states = {
    default: { x: 0, y: 0, mouth: .8, eyeWidth: 5.4, scan: 0, look: 0 },
    searching: { x: 0, y: 9, mouth: 0, eyeWidth: 5.4, scan: 1, look: 0 },
    typing: { x: 7, y: -1, mouth: .8, eyeWidth: 4, scan: 0, look: 1 }
  };
  const labels = { default: '默认状态', searching: 'AI 运行中', typing: '输入中' };
  class LogAiDot extends HTMLElement {
    static get observedAttributes() { return ['state', 'paused']; }
    constructor() {
      super();
      this.attachShadow({ mode: 'open' }).innerHTML = `
        <style>
          :host { --dot-blink-animation:dot-blink-default 2s infinite; display:inline-block; width:var(--ai-dot-size,32px); height:var(--ai-dot-size,32px); flex-shrink:0; vertical-align:middle; }
          :host([state="searching"]), :host([state="typing"]) { --dot-blink-animation:dot-blink 6.4s infinite; }
          svg { display:block; width:100%; height:100%; overflow:visible; }
          :host([data-motion-paused]) .dot-float,
          :host([data-motion-paused]) .dot-body,
          :host([data-motion-paused]) .dot-eyes { animation-play-state:paused; }
        </style>
        <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 64 64" part="artwork" aria-hidden="true">
  <title id="dot-title">日志 AI · 蓝青小精灵</title>
  <desc id="dot-desc">蓝青渐变的圆润小精灵，轻轻呼吸并偶尔眨眼。</desc>
  <defs>
    <linearGradient id="dot-base" x1="12" y1="51" x2="49" y2="12" gradientUnits="userSpaceOnUse">
      <stop stop-color="#3965F5" />
      <stop offset=".48" stop-color="#179FEF" />
      <stop offset="1" stop-color="#54EBD9" />
    </linearGradient>
    <radialGradient id="dot-light" cx=".68" cy=".16" r=".76">
      <stop stop-color="#D7FFF7" stop-opacity=".72" />
      <stop offset=".6" stop-color="#A3F9F4" stop-opacity=".1" />
      <stop offset="1" stop-color="#FFFFFF" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="dot-rim" x1="32" y1="8" x2="32" y2="56" gradientUnits="userSpaceOnUse">
      <stop stop-color="#E5FFFA" stop-opacity=".6" />
      <stop offset=".55" stop-color="#C8F5FF" stop-opacity=".08" />
      <stop offset="1" stop-color="#215CE6" stop-opacity=".18" />
    </linearGradient>
  </defs>
  <style>
    .dot-float{animation:dot-float 4s ease-in-out infinite;transform-origin:32px 34px}
    .dot-body{animation:dot-breathe 4s ease-in-out infinite;transform-origin:32px 34px}
    .dot-eyes{animation:var(--dot-blink-animation);transform-origin:32px 31px}
    .dot-face{transition:transform .25s ease}
    svg:hover .dot-face{transform:translateY(-1.3px)}
    @keyframes dot-float{0%,100%{transform:translateY(.7px)}50%{transform:translateY(-.7px)}}
    @keyframes dot-breathe{0%,100%{transform:scale(1.015,.985)}50%{transform:scale(.985,1.015)}}
    @keyframes dot-blink{0%,43%,47%,100%{transform:scaleY(1)}44.6%,45.4%{transform:scaleY(.12)}}
    @keyframes dot-blink-default{0%,87.2%,100%{transform:scaleY(1)}92.32%,94.88%{transform:scaleY(.12)}}
    @media(prefers-reduced-motion:reduce){.dot-float,.dot-body,.dot-eyes{animation:none}.dot-face{transition:none}}
  </style>
    <g class="dot-float" part="body-motion" data-float="">
      <g class="dot-body" part="body-motion" data-body="">
        <path d="M32 7.5C47.4 7.5 56.5 16.4 56.5 31.5C56.5 47.6 47.6 56 32 56C16.4 56 7.5 47.6 7.5 31.5C7.5 16.4 16.6 7.5 32 7.5Z" fill="url(#dot-base)" />
        <path d="M32 7.5C47.4 7.5 56.5 16.4 56.5 31.5C56.5 47.6 47.6 56 32 56C16.4 56 7.5 47.6 7.5 31.5C7.5 16.4 16.6 7.5 32 7.5Z" fill="url(#dot-light)" stroke="url(#dot-rim)" stroke-width="1" />
        <g class="dot-face">
          <g data-face="">
            <g class="dot-eyes" fill="#074878" data-eyes="">
              <rect x="22" y="25.5" width="5.4" height="10.5" rx="2.7" />
              <rect x="36.6" y="25.5" width="5.4" height="10.5" rx="2.7" data-right-eye="" />
            </g>
            <path d="M29 40Q32 42.5 35 40" fill="none" stroke="#074878" stroke-width="1.9" stroke-linecap="round" opacity=".8" data-mouth="" />
          </g>
        </g>
      </g>
    </g>
</svg>`;
      this.parts = Object.fromEntries(['float', 'body', 'face', 'eyes', 'right-eye', 'mouth'].map(name => [name, this.shadowRoot.querySelector(`[data-${name}]`)]));
      this.values = { ...states.default };
      this.velocity = Object.fromEntries(Object.keys(this.values).map(key => [key, 0]));
      this.phase = 0;
      this.frame = 0;
      this.visible = true;
      this.onVisibility = () => this.syncMotion();
      this.onPreference = () => this.syncMotion();
      this.tick = now => {
        this.frame = 0;
        if (!this.isConnected) return;
        const dt = this.lastTime == null ? 0 : Math.min((now - this.lastTime) / 1000, .05);
        this.lastTime = now;
        this.phase += dt;
        const target = states[this.state], omega = 15, decay = Math.exp(-omega * dt);
        for (const key of Object.keys(target)) {
          const offset = this.values[key] - target[key];
          const j = this.velocity[key] + omega * offset;
          this.values[key] = target[key] + (offset + j * dt) * decay;
          this.velocity[key] = (this.velocity[key] - omega * j * dt) * decay;
        }
        this.paint(true);
        this.frame = requestAnimationFrame(this.tick);
      };
    }
    get state() { return Object.hasOwn(states, this.getAttribute('state')) ? this.getAttribute('state') : 'default'; }
    set state(value) {
      if (!Object.hasOwn(states, value)) throw new TypeError('state must be default, searching, or typing');
      this.setAttribute('state', value);
    }
    connectedCallback() {
      this.setAttribute('role', 'img');
      this.setAttribute('aria-label', labels[this.state]);
      this.values = { ...states[this.state] };
      this.velocity = Object.fromEntries(Object.keys(this.values).map(key => [key, 0]));
      this.motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
      this.motionPreference.addEventListener('change', this.onPreference);
      document.addEventListener('visibilitychange', this.onVisibility);
      this.visible = true;
      this.observer = new IntersectionObserver(entries => {
        this.visible = entries[0].isIntersecting;
        this.syncMotion();
      });
      this.observer.observe(this);
      this.syncMotion();
    }
    disconnectedCallback() {
      cancelAnimationFrame(this.frame);
      this.frame = 0;
      this.lastTime = null;
      this.observer?.disconnect();
      this.motionPreference?.removeEventListener('change', this.onPreference);
      document.removeEventListener('visibilitychange', this.onVisibility);
    }
    attributeChangedCallback(name) {
      if (!this.isConnected) return;
      if (name === 'state') {
        this.setAttribute('aria-label', labels[this.state]);
      }
      this.syncMotion();
    }
    syncMotion() {
      if (!this.isConnected) return;
      const still = this.hasAttribute('paused') || this.motionPreference?.matches;
      const suspended = still || document.hidden || !this.visible;
      this.toggleAttribute('data-motion-paused', Boolean(suspended));
      if (suspended) {
        cancelAnimationFrame(this.frame);
        this.frame = 0;
        this.lastTime = null;
        if (still) {
          this.values = { ...states[this.state] };
          for (const key of Object.keys(this.velocity)) this.velocity[key] = 0;
          this.paint(false);
        }
        return;
      }
      this.paint(true);
      if (!this.frame) {
        this.lastTime = null;
        this.frame = requestAnimationFrame(this.tick);
      }
    }
    paint(animated) {
      const p = this.parts, v = this.values, t = this.phase;
      const scan = animated ? .9 * Math.sin(t * Math.PI * 2 / 3.2) * v.scan : 0;
      const reading = animated ? .32 * Math.sin(t * Math.PI * 2 / 2.6) * v.look : 0;
      const nod = animated ? .28 * Math.sin(t * Math.PI * 2 / 2.8) * v.scan : 0;
      // Original float, breathing, blink and hover run on their own SVG groups.
      // State motion is nested inside the original hover group to keep both effects.
      p.face.setAttribute('transform', `translate(${v.x + scan + reading} ${v.y + nod})`);
      p['right-eye'].setAttribute('width', v.eyeWidth);
      p.mouth.setAttribute('opacity', Math.max(0, Math.min(.8, v.mouth)));
    }
  }
  customElements.define('log-ai-dot', LogAiDot);
})();
