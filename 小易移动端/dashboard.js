'use strict';

// 已生成看板 · Figma 307:867 & 内容超出 · Figma 376:1433
function createDashboardController(home, { onFollowup, onRegenerate }) {
  const conversation = home.querySelector('.conversation');
  const analysis = conversation.querySelector('.analysis');
  const composer = home.querySelector('.composer');
  const followupsEl = home.querySelector('#followups');
  const followupsWrap = followupsEl.parentElement;
  const scrollBottomBtn = home.querySelector('#scroll-bottom');
  const keyboard = home.querySelector('.keyboard');
  const queryOverlay = home.querySelector('.query-overlay');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const PERIOD_RANGES = {
    '最近15分钟': '2026.11.24 19:09-2026.11.24 19:24',
    '最近1小时': '2026.11.24 18:24-2026.11.24 19:24',
    '最近3小时': '2026.11.24 16:24-2026.11.24 19:24',
    '最近24小时': '2026.09.12 17:32-2026.11.24 19:24',
    '最近3天': '2026.11.21 19:24-2026.11.24 19:24',
    '最近1周': '2026.11.17 19:24-2026.11.24 19:24',
    '所有时间': '2026.09.12 17:32-2026.11.24 19:24'
  };

  // 20-bar distribution matching Figma 307:902 (heights in px, bars 11-15 highlighted).
  const TREND_BARS = [
    { h: 7, time: '14:00', count: 420 },
    { h: 10, time: '14:03', count: 610 },
    { h: 8, time: '14:06', count: 485 },
    { h: 12, time: '14:09', count: 740 },
    { h: 10, time: '14:12', count: 620 },
    { h: 11, time: '14:15', count: 690 },
    { h: 10, time: '14:18', count: 635 },
    { h: 14, time: '14:21', count: 890 },
    { h: 12, time: '14:24', count: 760 },
    { h: 20, time: '14:27', count: 1320 },
    { h: 42, time: '14:30', count: 3180, peak: true },
    { h: 62, time: '14:33', count: 4690, peak: true },
    { h: 74, time: '14:35', count: 5580, peak: true },
    { h: 65, time: '14:38', count: 4920, peak: true },
    { h: 52, time: '14:40', count: 3910, peak: true },
    { h: 34, time: '14:43', count: 2480 },
    { h: 22, time: '14:46', count: 1520 },
    { h: 13, time: '14:49', count: 810 },
    { h: 9, time: '14:54', count: 560 },
    { h: 8, time: '15:00', count: 466 }
  ];

  // Exact TOP10 stacked bar rows matching Figma 359:12158.
  const TOP10_ROWS = [
    { path: 'POST/v2/charge', count: 779, segs: [49.94, 36.07, 13.99] },
    { path: 'POST/v2/refund', count: 580, segs: [35.43, 17.84, 21.18] },
    { path: 'GET/v2/methods', count: 568, segs: [47.88, 18.62, 6.41] },
    { path: 'POST/v2/refund/stripe', count: 551, segs: [38.0, 16.17, 16.56] },
    { path: 'GET/v2/orders', count: 478, segs: [16.3, 31.07, 13.99] },
    { path: 'POST/v2/payment/confirm', count: 468, segs: [21.18, 36.07, 2.83] },
    { path: 'GET/v2/customers', count: 412, segs: [6.03, 21.95, 24.91] },
    { path: 'POST/v2/subscriptions', count: 390, segs: [18.87, 4.62, 26.57] },
    { path: 'GET/v2/invoices', count: 276, segs: [17.2, 17.07, 1.16] },
    { path: 'DELETE/v2/payment/method', count: 185, segs: [6.29, 16.3, 1.16] }
  ];

  const ADVICE_ITEMS = [
    '优先检查高频错误接口与超时配置',
    '关联异常时段的发布记录，确认是否有配置变更',
    '结合trace ID查看完整调用链，进一步定位原因'
  ];

  const DEFAULT_FOLLOWUPS = [
    '错误从什么时候开始增加？',
    '请告诉我接下来最好的处理方式'
  ];

  const FOLLOWUP_ANSWERS = {
    '错误从什么时候开始增加？': {
      status: '已完成分析 1.2s',
      lead: '异常日志从 14:27 开始抬升，14:30 起出现陡增并在 14:35 达到峰值（5,580 次 / 3 分钟）。',
      points: [
        '14:24 前基线平稳，平均每 3 分钟约 650 次告警。',
        '14:27 上游计费网关超时率由 0.4% 攀升至 6.8%，主要集中在 POST/v2/charge 与 POST/v2/refund。',
        '14:43 后流量降级生效，错误量逐步回落至正常水位。'
      ],
      next: ['请告诉我接下来最好的处理方式', '哪些接口的 504 超时占比最高？']
    },
    '请告诉我接下来最好的处理方式': {
      status: '已完成分析 1.4s',
      lead: '建议按「止血降级 → 核对变更 → 链路复盘」三步处理：',
      points: [
        '优先对 POST/v2/charge、POST/v2/refund 启用超时熔断与幂等重试退避，避免上游雪崩。',
        '核对 14:20–14:30 计费网关与连接池配置发布记录，确认是否存在超时阈值下调。',
        '抽取 14:35 峰值窗口的 504 trace ID，定位慢 SQL 或下游三方支付通道阻塞点。'
      ],
      next: ['错误从什么时候开始增加？', '对比前段时间的集中报错原因']
    }
  };

  function buildReportElement(criteria = {}) {
    const period = criteria.period || '最近24小时';
    const metric = criteria.metric || '告警日志数量';
    const limit = criteria.limit || 'TOP10';
    const timeRange = PERIOD_RANGES[period] || PERIOD_RANGES['最近24小时'];
    const rowLimit = limit === 'TOP5' ? 5 : TOP10_ROWS.length;
    const rows = TOP10_ROWS.slice(0, rowLimit);
    const tags = [metric, '服务端口名称', '按来源', limit];

    const report = document.createElement('article');
    report.className = 'dashboard-report';
    report.setAttribute('aria-label', '数据看板分析结果');

    const barsHTML = TREND_BARS.map((bar, index) => `
      <button type="button" class="trend-bar${bar.peak ? ' is-peak' : ''}"
        style="--bar-h:${bar.h}px"
        data-bar-index="${index}"
        aria-label="${bar.time} ${bar.count.toLocaleString()} 次错误"></button>`).join('');

    const rowsHTML = rows.map(row => `
      <div class="top10-row">
        <div class="top10-meta">
          <span class="top10-path">${escapeHTML(row.path)}</span>
          <span class="top10-count">${row.count}</span>
        </div>
        <div class="top10-track" aria-hidden="true">
          <span class="top10-seg is-504" style="width:${row.segs[0]}%"></span>
          <span class="top10-seg is-503" style="width:${row.segs[1]}%"></span>
          <span class="top10-seg is-502" style="width:${row.segs[2]}%"></span>
        </div>
      </div>`).join('');

    const adviceHTML = ADVICE_ITEMS.map(item =>
      `<li class="advice-item">${escapeHTML(item)}</li>`).join('');

    report.innerHTML = `
      <p class="dashboard-status">已完成查询 12m22s</p>
      <p class="dashboard-summary">已完成查询，此次共有32286次错误数，集中在下午14:30前后。</p>
      <div class="dashboard-tag dashboard-tag--time">${escapeHTML(timeRange)}</div>
      <div class="dashboard-tags">
        ${tags.map(tag => `<span class="dashboard-tag">${escapeHTML(tag)}</span>`).join('')}
      </div>
      <section class="dashboard-card dashboard-card--summary" aria-label="错误总数分析结论">
        <div class="ds-data-card-background" aria-hidden="true"></div>
        <div class="dashboard-card-head">
          <h3 class="dashboard-card-title">错误总数</h3>
        </div>
        <p class="dashboard-metric">32286</p>
        <p class="dashboard-desc">错误集中在14:30至14:40，上游计费网关响应超时，P99 延迟飙升至4.8s。</p>
      </section>
      <section class="dashboard-card dashboard-card--trend" aria-label="最近一小时错误分布">
        <div class="dashboard-card-head">
          <h3 class="dashboard-card-title">最近一小时错误分布</h3>
          <button type="button" class="dashboard-detail-btn" aria-expanded="false">查看详情</button>
        </div>
        <div class="trend-bars" role="group" aria-label="近一小时每3分钟错误柱状分布">${barsHTML}</div>
        <div class="trend-axis" aria-hidden="true">
          <span>14:00</span><span>14:35</span><span>15:00</span>
        </div>
        <div class="trend-detail-panel" hidden>
          <div>峰值时段：<strong>14:30 – 14:40</strong>（占全时段 69.0%）</div>
          <div class="trend-detail-bucket">峰值采样：<strong>14:35</strong> · <strong>5,580</strong> 次错误 · P99 延迟 <strong>4.8s</strong></div>
        </div>
      </section>
      <section class="dashboard-card dashboard-card--top10" aria-label="接口错误数${escapeHTML(limit)}">
        <div class="dashboard-card-head">
          <h3 class="dashboard-card-title">接口错误数${escapeHTML(limit)}</h3>
        </div>
        <div class="top10-legend" aria-label="错误类型图例">
          <span class="top10-legend-item"><i class="top10-swatch is-504" aria-hidden="true"></i>504 超时</span>
          <span class="top10-legend-item"><i class="top10-swatch is-503" aria-hidden="true"></i>503 不可用</span>
          <span class="top10-legend-item"><i class="top10-swatch is-502" aria-hidden="true"></i>502 网关错误</span>
        </div>
        <div class="top10-list">
          <div class="top10-cols"><span>接口</span><span>错误数</span></div>
          ${rowsHTML}
        </div>
      </section>
      <section class="dashboard-card dashboard-card--advice" aria-label="排查建议">
        <div class="dashboard-card-head">
          <h3 class="dashboard-card-title">排查建议</h3>
        </div>
        <ul class="advice-list">${adviceHTML}</ul>
      </section>
      ${buildActionsMarkup(true)}
    `;

    wireActions(report, {
      copyText: [
        '已完成查询，此次共有32286次错误数，集中在下午14:30前后。',
        '错误集中在14:30至14:40，上游计费网关响应超时，P99 延迟飙升至4.8s。',
        '排查建议：' + ADVICE_ITEMS.join('；')
      ].join('\n'),
      allowRegenerate: true
    });

    // Interactive 查看详情 toggle & bar selection inside Card 2.
    const detailBtn = report.querySelector('.dashboard-detail-btn');
    const detailPanel = report.querySelector('.trend-detail-panel');
    const detailBucket = report.querySelector('.trend-detail-bucket');
    const barButtons = report.querySelectorAll('.trend-bar');

    function setDetailOpen(open) {
      detailPanel.hidden = !open;
      detailBtn.setAttribute('aria-expanded', String(open));
      detailBtn.textContent = open ? '收起详情' : '查看详情';
      if (!open) barButtons.forEach(btn => btn.classList.remove('is-selected'));
      updateScrollButton();
    }

    detailBtn.addEventListener('click', () => setDetailOpen(detailPanel.hidden));
    barButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const bar = TREND_BARS[Number(btn.dataset.barIndex)];
        if (!bar) return;
        barButtons.forEach(other => other.classList.toggle('is-selected', other === btn));
        detailBucket.innerHTML =
          `采样窗口：<strong>${escapeHTML(bar.time)}</strong> · <strong>${bar.count.toLocaleString()}</strong> 次错误${bar.peak ? '（异常高峰）' : ''}`;
        if (detailPanel.hidden) setDetailOpen(true);
      });
    });

    return report;
  }

  function buildActionsMarkup(allowRegenerate) {
    return `
      <div class="reply-actions" role="toolbar" aria-label="回答底部操作">
        <button type="button" class="reply-action-btn" data-reply-action="copy" aria-label="复制">
          <img src="assets/action-copy.svg" width="18.7" height="18.7" data-ink="icon-canvas" alt="">
        </button>
        <button type="button" class="reply-action-btn" data-reply-action="share" aria-label="分享">
          <img src="assets/action-share.svg" width="20" height="20" data-ink="icon-canvas" alt="">
        </button>
        <button type="button" class="reply-action-btn" data-reply-action="more" aria-label="更多操作" aria-expanded="false">
          <span class="reply-action-dots" aria-hidden="true">
            <img src="assets/action-dot.svg" width="2.6" height="2.6" data-ink="icon-canvas" alt="">
            <img src="assets/action-dot.svg" width="2.6" height="2.6" data-ink="icon-canvas" alt="">
            <img src="assets/action-dot.svg" width="2.6" height="2.6" data-ink="icon-canvas" alt="">
          </span>
        </button>
        <span class="reply-action-toast" role="status" hidden></span>
        <div class="reply-more-menu" hidden>
          ${allowRegenerate ? '<button type="button" data-more-action="regenerate">重新拆解查询</button>' : ''}
          <button type="button" data-more-action="copy">复制分析摘要</button>
        </div>
      </div>
    `;
  }

  function closeAllActionMenus() {
    conversation.querySelectorAll('.reply-more-menu').forEach(menu => { menu.hidden = true; });
    conversation.querySelectorAll('[data-reply-action="more"]').forEach(btn => {
      btn.setAttribute('aria-expanded', 'false');
    });
  }

  document.addEventListener('pointerdown', event => {
    if (!event.target.closest('.reply-actions')) closeAllActionMenus();
  });

  function wireActions(container, { copyText, allowRegenerate }) {
    const actions = container.querySelector('.reply-actions');
    if (!actions) return;
    const toast = actions.querySelector('.reply-action-toast');
    const moreBtn = actions.querySelector('[data-reply-action="more"]');
    const menu = actions.querySelector('.reply-more-menu');
    let toastTimer;

    function showToast(text) {
      clearTimeout(toastTimer);
      toast.textContent = text;
      toast.hidden = false;
      toastTimer = setTimeout(() => { toast.hidden = true; }, 1600);
    }

    function copySummary() {
      navigator.clipboard?.writeText(copyText).catch(() => {});
      showToast('已复制');
    }

    actions.addEventListener('click', event => {
      const moreItem = event.target.closest('[data-more-action]');
      if (moreItem) {
        closeAllActionMenus();
        if (moreItem.dataset.moreAction === 'copy') copySummary();
        else if (moreItem.dataset.moreAction === 'regenerate' && allowRegenerate) onRegenerate?.();
        return;
      }
      const btn = event.target.closest('[data-reply-action]');
      if (!btn) return;
      const action = btn.dataset.replyAction;
      if (action === 'copy') {
        closeAllActionMenus();
        copySummary();
      } else if (action === 'share') {
        closeAllActionMenus();
        if (navigator.share) {
          navigator.share({ title: '日志分析助手 · 看板结果', text: copyText }).catch(() => {});
        } else {
          navigator.clipboard?.writeText(window.location.href).catch(() => {});
          showToast('已复制分享链接');
        }
      } else if (action === 'more') {
        const opening = menu.hidden;
        closeAllActionMenus();
        if (opening) {
          menu.hidden = false;
          moreBtn.setAttribute('aria-expanded', 'true');
        }
      }
    });
  }

  // Prevent tapping a follow-up chip (or the gap between chips) from stealing focus
  // and dismissing the keyboard, while leaving touch horizontal scrolling intact.
  followupsEl.addEventListener('mousedown', event => event.preventDefault());
  followupsEl.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch') event.preventDefault();
  });

  function updateFollowupsFade() {
    if (!followupsWrap) return;
    if (followupsEl.hidden) {
      followupsWrap.removeAttribute('data-fade-left');
      followupsWrap.removeAttribute('data-fade-right');
      return;
    }
    const maxScroll = followupsEl.scrollWidth - followupsEl.clientWidth;
    const fadeLeft = followupsEl.scrollLeft > 2;
    const fadeRight = maxScroll > 2 && followupsEl.scrollLeft < maxScroll - 2;
    followupsWrap.toggleAttribute('data-fade-left', fadeLeft);
    followupsWrap.toggleAttribute('data-fade-right', fadeRight);
  }

  function renderFollowups(questions) {
    const items = Array.isArray(questions) ? questions.filter(Boolean) : [];
    followupsEl.replaceChildren(...items.map(text => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'followup-chip';
      btn.textContent = text;
      btn.addEventListener('click', () => {
        btn.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reducedMotion.matches ? 'auto' : 'smooth' });
        onFollowup?.(text);
      });
      return btn;
    }));
    const visible = items.length > 0;
    followupsEl.hidden = !visible;
    if (followupsWrap) followupsWrap.hidden = !visible;
    followupsEl.scrollLeft = 0;
    composer.classList.toggle('has-followups', visible);
    updateFollowupsFade();
    requestAnimationFrame(updateFollowupsFade);
    updateScrollButton();
  }

  function clearFollowups() {
    followupsEl.hidden = true;
    if (followupsWrap) followupsWrap.hidden = true;
    followupsEl.replaceChildren();
    composer.classList.remove('has-followups');
    updateFollowupsFade();
    updateScrollButton();
  }

  function renderDashboard(criteria, anchorEl) {
    const report = buildReportElement(criteria);
    analysis.before(report);
    renderFollowups(DEFAULT_FOLLOWUPS);
    // Keep the top of the current Q&A turn in view so overflowing content surfaces the ↓ button.
    requestAnimationFrame(() => {
      const targetTop = anchorEl ? Math.max(0, anchorEl.offsetTop - 24) : Math.max(0, report.offsetTop - 24);
      conversation.scrollTo({ top: targetTop, behavior: 'auto' });
      updateScrollButton();
    });
    return report;
  }

  function renderFollowupReply(questionText, anchorEl) {
    const preset = FOLLOWUP_ANSWERS[questionText] || {
      status: '已完成分析 1.1s',
      lead: '结合当前 32,286 条异常日志统计，14:30–14:40 的集中报错与上游计费网关响应超时强相关。',
      points: [
        'TOP3 报错接口 POST/v2/charge、POST/v2/refund、GET/v2/methods 合计贡献超过半数 504 超时。',
        '建议优先排查该时段的网关超时配置与发布变更，并结合 trace ID 验证慢请求链路。'
      ],
      next: DEFAULT_FOLLOWUPS
    };

    const reply = document.createElement('article');
    reply.className = 'followup-reply';
    reply.innerHTML = `
      <p class="dashboard-status">${escapeHTML(preset.status)}</p>
      <p class="dashboard-summary">${escapeHTML(preset.lead)}</p>
      <div class="followup-reply-card">
        <ul>${preset.points.map(point => `<li>${escapeHTML(point)}</li>`).join('')}</ul>
      </div>
      ${buildActionsMarkup(false)}
    `;
    wireActions(reply, {
      copyText: [preset.lead, ...preset.points].join('\n'),
      allowRegenerate: false
    });
    analysis.before(reply);
    renderFollowups(preset.next);
    requestAnimationFrame(() => {
      const targetTop = anchorEl
        ? Math.max(0, anchorEl.offsetTop - 24)
        : conversation.scrollHeight;
      conversation.scrollTo({
        top: targetTop,
        behavior: reducedMotion.matches ? 'auto' : 'smooth'
      });
      updateScrollButton();
    });
    return reply;
  }

  function updateScrollButton() {
    const blocked =
      conversation.hidden ||
      home.hasAttribute('data-followup') ||
      home.dataset.voice === 'listening' ||
      home.dataset.voice === 'cancel' ||
      !keyboard.hidden ||
      queryOverlay.getAttribute('aria-hidden') === 'false';
    const remaining = conversation.scrollHeight - conversation.scrollTop - conversation.clientHeight;
    const show = !blocked && remaining > 16;
    scrollBottomBtn.setAttribute('aria-hidden', String(!show));
    scrollBottomBtn.inert = !show;
    home.toggleAttribute('data-conversation-fade-top', !conversation.hidden && conversation.scrollTop > 2);
  }

  scrollBottomBtn.addEventListener('click', () => {
    conversation.scrollTo({
      top: conversation.scrollHeight,
      behavior: reducedMotion.matches ? 'auto' : 'smooth'
    });
  });

  conversation.addEventListener('scroll', updateScrollButton, { passive: true });
  followupsEl.addEventListener('scroll', updateFollowupsFade, { passive: true });
  document.fonts?.ready?.then(updateFollowupsFade);
  if (typeof ResizeObserver === 'function') {
    const observer = new ResizeObserver(() => {
      updateScrollButton();
      updateFollowupsFade();
    });
    observer.observe(conversation);
    observer.observe(composer);
    observer.observe(followupsEl);
  }

  function reset() {
    conversation.querySelectorAll('.dashboard-report, .followup-reply').forEach(node => node.remove());
    clearFollowups();
    updateScrollButton();
  }

  return {
    renderDashboard,
    renderFollowupReply,
    clearFollowups,
    updateScrollButton,
    reset
  };
}
