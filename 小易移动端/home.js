(() => {
  'use strict';

  const home = document.querySelector('.home');
  const owl = home.querySelector('search-owl');
  const question = home.querySelector('#ai-chat-question');
  const mode = home.querySelector('#mode');
  const hold = home.querySelector('#hold');
  const file = home.querySelector('#file');
  const attachment = home.querySelector('#attachment');
  const add = home.querySelector('#add');
  const send = home.querySelector('#send');
  const keyboard = home.querySelector('.keyboard');
  const welcome = home.querySelector('.welcome');
  const title = home.querySelector('#title');
  const greeting = home.querySelector('#greeting');
  const transcript = home.querySelector('#transcript');
  const conversation = home.querySelector('.conversation');
  const messageTemplate = home.querySelector('#voice-message').content.firstElementChild;
  const sample = messageTemplate.textContent;
  const analysis = conversation.querySelector('.analysis');
  const analysisSpiral = analysis.querySelector('.analysis-spiral');
  const analysisThinking = analysis.querySelector('.analysis-thinking');
  const thinkingDots = [...analysisThinking.querySelectorAll('.dot')];
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  const toggleThemeBtn = home.querySelector('#toggle-theme');
  let currentTheme = 'light';
  const statusText = analysis.querySelector('span');
  const analyzingLabel = statusText.textContent;
  const panel = home.querySelector('.voice-panel');
  const hint = home.querySelector('#voice-hint');
  const wave = home.querySelector('#voice-wave');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const touch = window.matchMedia('(pointer: coarse)');
  const placeholder = question.placeholder;
  let focusHeight = 0;
  let previewTimer;

  function viewportHeight() {
    return window.visualViewport?.height ?? window.innerHeight;
  }

  function useScreenKeyboard() {
    const nativeOpen = focusHeight - viewportHeight() > 100 ||
      navigator.virtualKeyboard?.boundingRect.height > 0;
    keyboard.hidden = document.activeElement !== question || nativeOpen;
    dashboard?.updateScrollButton();
  }

  function sizeQuestion() {
    if (question.hidden) return;
    const top = question.scrollTop;
    question.style.height = '24px';
    question.style.height = Math.max(24, Math.min(120, question.scrollHeight)) + 'px';
    question.scrollTop = question.selectionEnd === question.value.length ? question.scrollHeight : top;
  }

  function syncComposer() {
    const voice = !hold.hidden;
    const focused = !voice && (
      document.activeElement === question ||
      Boolean(document.activeElement?.closest?.('.followups'))
    );
    const filled = !voice && question.value.length > 0;
    home.dataset.state = voice ? 'voice'
      : focused ? (filled ? 'keyboard-filled' : 'keyboard-empty')
      : filled ? 'draft' : 'home';
    question.placeholder = focused ? '发消息...' : placeholder;
    if (!focused) keyboard.hidden = true;
    add.hidden = mode.hidden = filled;
    send.hidden = !filled;
    send.disabled = !question.value.trim();
    sizeQuestion();
    dashboard?.updateScrollButton();
  }
  question.addEventListener('focus', () => {
    focusHeight = viewportHeight();
    // Give touch devices time to open the native IME before falling back to
    // the interactive keyboard in a device simulator or with a hardware keyboard.
    if (touch.matches) previewTimer = setTimeout(useScreenKeyboard, 500);
    else useScreenKeyboard();
    syncComposer();
    if (conversation.hidden) owl.state = 'thinking';
  });
  question.addEventListener('blur', event => {
    if (event.relatedTarget?.closest?.('.followups')) return;
    clearTimeout(previewTimer);
    focusHeight = 0;
    syncComposer();
    if (conversation.hidden) owl.state = 'idle';
  });
  home.querySelector('#followups').addEventListener('focusout', event => {
    if (event.relatedTarget === question || event.relatedTarget?.closest?.('.followups')) return;
    clearTimeout(previewTimer);
    focusHeight = 0;
    syncComposer();
  });
  question.addEventListener('input', () => {
    if (!question.value.trim()) pendingFollowup = false;
    syncComposer();
  });
  const bar = home.querySelector('.input-bar');
  bar.addEventListener('click', event => {
    if (event.target === bar && !question.hidden) question.focus({ preventScroll: true });
  });
  // Keep controls under the pointer until their click has run.
  bar.addEventListener('pointerdown', event => {
    if (event.target.closest('button:not(#hold)') || event.target === bar) event.preventDefault();
  });

  // The shared owl measures single-line input. For a wrapped question, measure
  // the caret on its current visual line instead of using the entire prefix.
  const mirror = document.createElement('div');
  mirror.className = 'caret-mirror';
  mirror.setAttribute('aria-hidden', 'true');
  bar.append(mirror);
  function trackWrappedCaret() {
    if (question.scrollHeight <= 24 || !question.clientWidth || document.activeElement !== question) return;
    const range = document.createRange();
    if (!range.getBoundingClientRect) return;
    mirror.style.width = question.clientWidth + 'px';
    mirror.textContent = question.value + '\u200b';
    range.setStart(mirror.firstChild, question.selectionStart);
    range.collapse(true);
    const x = range.getBoundingClientRect().left - mirror.getBoundingClientRect().left;
    owl._caretX = Math.max(-.86, Math.min(.86, 2 * x / question.clientWidth - 1));
    mirror.textContent = '';
  }
  for (const event of ['focus', 'input', 'click', 'keyup', 'scroll', 'select']) {
    question.addEventListener(event, trackWrappedCaret);
  }

  // Keyboard and voice messages share the same local demo, without uploading input.
  send.addEventListener('click', () => {
    const text = question.value.trim();
    if (!text || composing) return;
    const isFollowup = pendingFollowup && !conversation.hidden;
    pendingFollowup = false;
    const start = conversation.hidden ? takeOff() : null;
    question.value = '';
    question.blur();
    if (start) dockOwl();
    if (isFollowup) askFollowup(text);
    else showAnalysis(text);
    if (start) flyFrom(start, 840);
  });
  let composing = false;
  question.addEventListener('compositionstart', () => { composing = true; });
  question.addEventListener('compositionend', () => { composing = false; });

  function setInputMode(useVoice, focus = true) {
    question.hidden = useVoice;
    hold.hidden = !useVoice;
    mode.setAttribute('aria-label', useVoice ? '切换键盘' : analysis.hidden ? '切换语音' : '停止分析，切换到按住说话');
    if (useVoice) question.blur();
    else if (focus) question.focus({ preventScroll: true });
    syncComposer();
  }

  let flight;
  // Capture the visible position first, including any unfinished flight.
  function takeOff() {
    const start = owl.getBoundingClientRect();
    flight?.cancel();
    return start;
  }
  function flyFrom(start, duration, aboveOverlay = false) {
    if (reducedMotion.matches || !owl.animate || !start.width) return;
    const end = owl.getBoundingClientRect();
    if (!end.width) return;
    const dx = start.left + start.width / 2 - end.left - end.width / 2;
    const dy = start.top + start.height / 2 - end.top - end.height / 2;
    home.classList.toggle('owl-returning', aboveOverlay);
    flight = owl.animate([
      { translate: dx + 'px ' + dy + 'px', scale: String(start.width / end.width) },
      { translate: '0px 0px', scale: '1' }
    ], { duration, easing: 'cubic-bezier(.22,.8,.22,1)' });
    const clearReturn = () => home.classList.remove('owl-returning');
    flight.addEventListener('finish', clearReturn, { once: true });
    flight.addEventListener('cancel', clearReturn, { once: true });
  }

  function dockOwl() {
    home.removeAttribute('data-followup');
    home.removeAttribute('data-query-review');
    owl.setAttribute('theme', currentTheme);
    greeting.hidden = false;
    welcome.hidden = title.hidden = true;
    title.before(owl);
  }

  // Match the five-second language breakdown in Andora's ai-chat.js.
  const parseDuration = 5000;
  const queryDuration = 5000;
  const followupDuration = 1200;
  let parseTimer;
  let queryTimer;
  let followupTimer;
  let activeUserMessage = null;
  let pendingFollowup = false;

  let thinkingFrame = null;
  let thinkingStart = null;
  function renderThinkingDots(t) {
    const R = 154, TAU = 2 * Math.PI, ORBIT = 2.4;
    const HOLD = 0.3, STAGGER = 0.1, SPLIT_DURATION = 0.4;
    const SPLIT = HOLD + (thinkingDots.length - 1) * STAGGER + SPLIT_DURATION;
    const phase = TAU * Math.max(0, t - SPLIT) / ORBIT;
    const orbit = phase - 0.27 * Math.sin(phase);
    const pitch = Math.sin((31 + 12 * Math.cos(phase)) * Math.PI / 180);
    const roll = 0.42 * Math.sin(phase / 2) + 0.10 * Math.sin(phase * 1.5);
    const cos = Math.cos(roll), sin = Math.sin(roll);
    thinkingDots.forEach((dot, i) => {
      const u = Math.max(0, Math.min(1, (t - HOLD - i * STAGGER) / SPLIT_DURATION));
      const c1 = 1.70158, c3 = c1 + 1;
      const spread = 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
      const angle = orbit + TAU * i / thinkingDots.length - Math.PI / 2;
      const x = R * spread * Math.cos(angle);
      const y = R * spread * Math.sin(angle) * pitch;
      const scale = 1 - 0.17 * (1 - Math.sin(angle)) * Math.min(1, spread);
      dot.setAttribute('cx', (250 + x * cos - y * sin).toFixed(2));
      dot.setAttribute('cy', (250 + x * sin + y * cos).toFixed(2));
      dot.setAttribute('r', (57.2 * scale).toFixed(2));
    });
  }
  function stopThinkingAnimation() {
    if (thinkingFrame !== null) {
      cancelAnimationFrame(thinkingFrame);
      thinkingFrame = null;
    }
    thinkingStart = null;
  }
  function startThinkingAnimation() {
    stopThinkingAnimation();
    if (reducedMotion.matches) {
      renderThinkingDots(0.9);
      return;
    }
    renderThinkingDots(0);
    const tick = now => {
      if (thinkingStart === null) thinkingStart = now;
      renderThinkingDots((now - thinkingStart) / 1000);
      thinkingFrame = requestAnimationFrame(tick);
    };
    thinkingFrame = requestAnimationFrame(tick);
  }

  function setAnalysisIcon(kind) {
    const isThinking = kind === 'thinking';
    analysisSpiral.toggleAttribute('hidden', isThinking);
    analysisThinking.toggleAttribute('hidden', !isThinking);
    if (isThinking) startThinkingAnimation();
    else stopThinkingAnimation();
  }

  function fillFollowup(text) {
    closePopups();
    pendingFollowup = true;
    setInputMode(false, false);
    question.value = text;
    question.focus({ preventScroll: true });
    question.setSelectionRange(text.length, text.length);
    syncComposer();
    trackWrappedCaret();
  }
  const dashboard = createDashboardController(home, {
    onFollowup: fillFollowup,
    onRegenerate: () => {
      const lastText = activeUserMessage?.textContent?.trim() || sample;
      openQueryReview(lastText);
    }
  });
  const querySheet = createQuerySheet(home, startQuery, () => {
    const start = home.hasAttribute('data-query-review') ? takeOff() : null;
    if (start) dockOwl();
    stopAnalysis();
    setInputMode(false, false);
    focusComposerAction();
    if (start) flyFrom(start, 840, true);
  });

  function openQueryReview(text) {
    closePopups();
    question.blur();
    const fromHeader = conversation.hidden ? null : takeOff();
    const sheetHeight = home.querySelector('.query-sheet')?.offsetHeight || 362;
    home.style.setProperty('--query-sheet-height', sheetHeight + 'px');
    home.setAttribute('data-query-review', '');
    greeting.hidden = true;
    transcript.hidden = true;
    welcome.hidden = false;
    welcome.prepend(owl);
    owl.setAttribute('theme', 'dark');
    owl.state = 'found';
    owl.setAttribute('aria-label', '小易有发现，请确认查询条件');
    querySheet.open(text);
    dashboard.updateScrollButton();
    if (fromHeader) flyFrom(fromHeader, 420);
  }

  function focusComposerAction() {
    (mode.hidden ? send : mode).focus({ preventScroll: true });
  }

  function showAnalysis(text) {
    clearTimeout(parseTimer);
    clearTimeout(queryTimer);
    clearTimeout(followupTimer);
    closePopups();
    dashboard.clearFollowups();
    home.dataset.voice = 'analyzing';
    home.toggleAttribute('data-conversation', true);
    setAnalysisIcon('spiral');
    statusText.textContent = analyzingLabel;
    analysis.removeAttribute('aria-description');
    conversation.hidden = analysis.hidden = false;
    const message = messageTemplate.cloneNode(false);
    message.textContent = text;
    analysis.before(message);
    activeUserMessage = message;
    setInputMode(false, false);
    conversation.scrollTop = conversation.scrollHeight;
    dashboard.updateScrollButton();
    owl.state = 'working';
    owl.setAttribute('aria-label', '小易正在分析用户语言');
    parseTimer = setTimeout(() => openQueryReview(text), parseDuration);
  }

  // 开始查询 · 359:11808 -> 已生成看板 · 307:867 / 内容超出 · 376:1433
  function startQuery(criteria) {
    const { period, metric, limit } = criteria;
    clearTimeout(queryTimer);
    const start = home.hasAttribute('data-query-review') ? takeOff() : null;
    if (start) dockOwl();
    home.dataset.voice = 'querying';
    setAnalysisIcon('thinking');
    statusText.textContent = '正在查询字段并生成数据看板';
    analysis.hidden = false;
    analysis.setAttribute('aria-description', [period, metric, limit, '按来源'].join('，'));
    mode.setAttribute('aria-label', '停止查询，切换到按住说话');
    owl.state = 'working';
    owl.setAttribute('aria-label', '小易正在查询字段并生成数据看板');
    conversation.scrollTop = conversation.scrollHeight;
    dashboard.updateScrollButton();
    focusComposerAction();
    if (start) flyFrom(start, 840, true);
    queryTimer = setTimeout(() => {
      setAnalysisIcon('spiral');
      analysis.hidden = true;
      analysis.removeAttribute('aria-description');
      delete home.dataset.voice;
      owl.state = 'complete';
      owl.setAttribute('aria-label', '小易已完成查询分析');
      mode.setAttribute('aria-label', hold.hidden ? '切换语音' : '切换键盘');
      dashboard.renderDashboard(criteria, activeUserMessage);
    }, queryDuration);
  }

  function askFollowup(text) {
    clearTimeout(parseTimer);
    clearTimeout(queryTimer);
    clearTimeout(followupTimer);
    closePopups();
    question.blur();
    dashboard.clearFollowups();
    home.dataset.voice = 'analyzing';
    home.toggleAttribute('data-conversation', true);
    setAnalysisIcon('spiral');
    statusText.textContent = '正在结合看板分析追问';
    analysis.removeAttribute('aria-description');
    conversation.hidden = analysis.hidden = false;
    const message = messageTemplate.cloneNode(false);
    message.textContent = text;
    analysis.before(message);
    activeUserMessage = message;
    setInputMode(false, false);
    conversation.scrollTop = conversation.scrollHeight;
    dashboard.updateScrollButton();
    owl.state = 'working';
    owl.setAttribute('aria-label', '小易正在分析追问');
    followupTimer = setTimeout(() => {
      analysis.hidden = true;
      delete home.dataset.voice;
      owl.state = 'complete';
      owl.setAttribute('aria-label', '小易已完成追问分析');
      mode.setAttribute('aria-label', hold.hidden ? '切换语音' : '切换键盘');
      dashboard.renderFollowupReply(text, activeUserMessage);
    }, followupDuration);
  }

  function stopAnalysis() {
    clearTimeout(parseTimer);
    clearTimeout(queryTimer);
    clearTimeout(followupTimer);
    querySheet.close();
    if (home.hasAttribute('data-query-review')) dockOwl();
    setAnalysisIcon('spiral');
    analysis.hidden = true;
    delete home.dataset.voice;
    owl.state = 'idle';
    owl.setAttribute('aria-label', '小易');
    dashboard.updateScrollButton();
  }

  // A local scripted transcript. No microphone, network request or message delivery.
  let gesture = null;
  const revealAt = [];
  let time = 0;
  for (const character of sample) {
    revealAt.push(time);
    time += character === '？' ? 310 : 98;
  }

  function drawSpeech(now) {
    if (!gesture) return;
    const elapsed = now - gesture.start;
    let count = gesture.count;
    while (count < sample.length && revealAt[count] <= elapsed) count++;
    if (reducedMotion.matches) count = sample.length;
    if (count !== gesture.count) {
      transcript.textContent = sample.slice(0, count);
      gesture.count = count;
    }
    wave.drawFrame(elapsed);
    if (!reducedMotion.matches) gesture.frame = requestAnimationFrame(drawSpeech);
  }

  function setCancel(cancel) {
    if (!gesture || cancel === gesture.cancel) return;
    gesture.cancel = cancel;
    home.dataset.voice = cancel ? 'cancel' : 'listening';
    hint.textContent = cancel ? '松开取消' : '松开发送，上移取消';
  }

  function beginSpeech(id, y) {
    if (gesture || hold.hidden) return;
    const fromHeader = conversation.hidden ? null : takeOff();
    gesture = { id, y, start: performance.now(), count: 0 };
    setCancel(false);
    closePopups();
    greeting.hidden = true;
    transcript.hidden = false;
    if (fromHeader) {
      home.setAttribute('data-followup', '');
      welcome.hidden = false;
      welcome.prepend(owl);
    }
    panel.setAttribute('aria-hidden', 'false');
    hold.setAttribute('aria-pressed', 'true');
    owl.setAttribute('aria-label', '小易正在聆听');
    owl.state = 'listening';
    dashboard.updateScrollButton();
    if (fromHeader) flyFrom(fromHeader, 420);
    drawSpeech(gesture.start);
  }

  function finishSpeech(sendVoice) {
    if (!gesture) return;
    const current = gesture;
    const shouldSend = sendVoice && !current.cancel;
    const toHeader = shouldSend || !conversation.hidden;
    const start = toHeader ? takeOff() : null;
    gesture = null;
    cancelAnimationFrame(current.frame);
    if (current.id !== 'keyboard' && hold.hasPointerCapture?.(current.id)) {
      hold.releasePointerCapture(current.id);
    }
    panel.setAttribute('aria-hidden', 'true');
    hold.setAttribute('aria-pressed', 'false');
    transcript.hidden = true;
    transcript.textContent = '';
    greeting.hidden = false;
    if (toHeader) dockOwl();
    if (shouldSend) {
      showAnalysis(sample);
    } else {
      delete home.dataset.voice;
      owl.setAttribute('aria-label', '小易');
      owl.state = 'idle';
      dashboard.updateScrollButton();
    }
    if (toHeader) flyFrom(start, 840);
  }

  const stopListening = () => finishSpeech(false);
  mode.addEventListener('click', () => {
    stopListening();
    // Stopping a pending answer keeps the conversation available for follow-ups.
    if (!analysis.hidden) stopAnalysis();
    setInputMode(hold.hidden);
  });

  // Separate thresholds avoid flicker when a finger pauses near the boundary.
  function moveSpeech(event) {
    if (gesture?.id !== event.pointerId) return;
    const distance = gesture.y - event.clientY;
    setCancel(distance >= (gesture.cancel ? 32 : 48));
  }
  hold.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || gesture) return;
    event.preventDefault();
    hold.setPointerCapture(event.pointerId);
    beginSpeech(event.pointerId, event.clientY);
  });
  hold.addEventListener('pointermove', moveSpeech);
  hold.addEventListener('pointerup', event => {
    if (gesture?.id !== event.pointerId) return;
    moveSpeech(event);
    finishSpeech(true);
  });
  for (const action of ['pointercancel', 'lostpointercapture']) {
    hold.addEventListener(action, event => {
      if (gesture?.id === event.pointerId) stopListening();
    });
  }
  hold.addEventListener('blur', stopListening);
  hold.addEventListener('contextmenu', event => event.preventDefault());
  hold.addEventListener('keydown', event => {
    if (gesture?.id === 'keyboard' && ['ArrowUp', 'ArrowDown'].includes(event.key)) {
      event.preventDefault();
      setCancel(event.key === 'ArrowUp');
      return;
    }
    if (event.key !== ' ' && event.key !== 'Enter') return;
    event.preventDefault();
    if (!event.repeat) beginSpeech('keyboard', 0);
  });
  hold.addEventListener('keyup', event => {
    if (gesture?.id === 'keyboard' && (event.key === ' ' || event.key === 'Enter')) {
      finishSpeech(true);
    }
  });
  window.addEventListener('blur', stopListening);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopListening();
  });

  const toggles = home.querySelectorAll('.navigation [aria-controls]');
  function closePopups() {
    for (const toggle of toggles) {
      document.getElementById(toggle.getAttribute('aria-controls')).hidden = true;
      toggle.setAttribute('aria-expanded', 'false');
    }
  }
  for (const toggle of toggles) {
    toggle.addEventListener('click', () => {
      const popup = document.getElementById(toggle.getAttribute('aria-controls'));
      const opening = popup.hidden;
      closePopups();
      if (opening) {
        popup.hidden = false;
        toggle.setAttribute('aria-expanded', 'true');
      }
    });
  }
  document.addEventListener('pointerdown', event => {
    if (!event.target.closest('.navigation')) closePopups();
    if (!event.target.closest('.composer, .keyboard')) question.blur();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !event.isComposing) {
      question.blur();
      home.querySelector('[aria-expanded="true"]')?.focus();
      closePopups();
      stopListening();
    }
  });
  function setTheme(theme, { persist = true } = {}) {
    currentTheme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = currentTheme;
    if (themeColorMeta) themeColorMeta.content = currentTheme === 'dark' ? '#17181a' : '#ffffff';
    if (toggleThemeBtn) toggleThemeBtn.textContent = currentTheme === 'dark' ? '切换浅色模式' : '切换深色模式';
    owl.setAttribute('theme', home.hasAttribute('data-query-review') ? 'dark' : currentTheme);
    if (persist) {
      try { localStorage.setItem('xiaoyi-mobile-theme', currentTheme); } catch {}
    }
  }
  const requestedTheme = new URLSearchParams(window.location.search).get('theme');
  let initialTheme = ['dark', 'light'].includes(requestedTheme) ? requestedTheme : 'light';
  if (!['dark', 'light'].includes(requestedTheme)) {
    try {
      const savedTheme = localStorage.getItem('xiaoyi-mobile-theme');
      if (['dark', 'light'].includes(savedTheme)) initialTheme = savedTheme;
    } catch {}
  }
  setTheme(initialTheme, { persist: false });
  toggleThemeBtn?.addEventListener('click', () => {
    closePopups();
    setTheme(currentTheme === 'dark' ? 'light' : 'dark');
    home.querySelector('[aria-controls=options]')?.focus({ preventScroll: true });
  });

  const toggleStatusBtn = home.querySelector('#toggle-status');
  function toggleStatus(hidden) {
    closePopups();
    home.classList.toggle('status-hidden', hidden);
    toggleStatusBtn.textContent = hidden ? '显示状态栏' : '隐藏状态栏';
    home.querySelector('[aria-controls=options]')?.focus({ preventScroll: true });
  }
  toggleStatusBtn.addEventListener('click', () => {
    toggleStatus(!home.classList.contains('status-hidden'));
  });

  // Keep the selected file on this device. Only its name is shown.
  add.addEventListener('click', () => file.click());
  file.addEventListener('change', () => {
    const name = file.files[0]?.name;
    attachment.hidden = !name;
    attachment.firstElementChild.textContent = name || '';
  });
  attachment.addEventListener('click', () => {
    file.value = '';
    attachment.hidden = true;
    attachment.firstElementChild.textContent = '';
  });

  // Interactive desktop equivalent of the iOS keyboard from frame 319:7260.
  const layouts = {
    letters: ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'],
    numbers: ['1234567890', '-/:;()¥&@', '.,?!\'"+'],
    emoji: ['😀😃😄😁😆😅😂🥹😊🙂', '😉😍🥰😘😎🤔😮🥳😇', '👍👏🙌🤝🎉✨🌟'],
  };
  const rows = keyboard.querySelectorAll('[data-letters]');
  const shift = keyboard.querySelector('[data-action="shift"]');
  const numbers = keyboard.querySelector('[data-action="numbers"]');
  let layout = 'letters';
  let upper = true;
  function showKeys() {
    rows.forEach((row, i) => {
      const labels = layouts[layout][i];
      row.replaceChildren(...Array.from(upper ? labels : labels.toLowerCase(), text => {
        const key = document.createElement('button');
        key.type = 'button';
        key.dataset.text = key.textContent = text;
        return key;
      }));
    });
    shift.setAttribute('aria-pressed', String(upper && layout === 'letters'));
    numbers.textContent = layout === 'letters' ? '123' : 'ABC';
  }
  function editText(text, remove) {
    let start = question.selectionStart;
    const end = question.selectionEnd;
    if (remove && start === end) {
      if (!start) return;
      const before = question.value.slice(0, start);
      const segmenter = typeof Intl.Segmenter === 'function' && new Intl.Segmenter();
      start = segmenter ? segmenter.segment(before).containing(start - 1).index
        : start - Array.from(before).pop().length;
    }
    question.setRangeText(text, start, end, 'end');
    question.dispatchEvent(new InputEvent('input', {
      bubbles: true, data: text, inputType: remove ? 'deleteContentBackward' : 'insertText'
    }));
  }
  keyboard.addEventListener('pointerdown', event => event.preventDefault());
  keyboard.addEventListener('mousedown', event => event.preventDefault());
  keyboard.addEventListener('click', event => {
    const key = event.target.closest('button');
    if (!key) return;
    switch (key.dataset.action) {
      case 'shift':
        upper = layout !== 'letters' || !upper;
        layout = 'letters';
        showKeys();
        break;
      case 'numbers':
      case 'emoji':
        layout = layout === key.dataset.action || layout !== 'letters' && key === numbers
          ? 'letters' : key.dataset.action;
        showKeys();
        break;
      case 'voice': mode.click(); break;
      case 'delete': editText('', true); break;
      case 'return': editText('\n', false); break;
      default: editText(key.dataset.text, false);
    }
  });
  showKeys();

  // iOS can pan the visual viewport without resizing the layout viewport.
  function fitViewport() {
    const viewport = window.visualViewport;
    if (viewport && viewport.scale !== 1) return;
    const height = viewportHeight();
    if (focusHeight && touch.matches && focusHeight - height > 100) keyboard.hidden = true;
    home.style.setProperty('--viewport-height', height + 'px');
    home.style.setProperty('--viewport-top', (viewport?.offsetTop ?? 0) + 'px');
    home.classList.toggle('compact', height <= 440);
    home.classList.toggle('short', height <= 290);
    const style = getComputedStyle(home);
    const hasInsets = ['--safe-top', '--safe-bottom'].some(key => parseFloat(style.getPropertyValue(key)) > 0);
    home.classList.toggle('native-insets', hasInsets);
    sizeQuestion();
    dashboard.updateScrollButton();
  }
  syncComposer();
  fitViewport();
  const demoMode = new URLSearchParams(window.location.search).get('demo');
  if (demoMode === 'dashboard') {
    dockOwl();
    home.toggleAttribute('data-conversation', true);
    conversation.hidden = false;
    const message = messageTemplate.cloneNode(false);
    message.textContent = sample;
    analysis.before(message);
    activeUserMessage = message;
    owl.state = 'complete';
    owl.setAttribute('aria-label', '小易已完成查询分析');
    dashboard.renderDashboard({ period: '最近24小时', metric: '告警日志数量', limit: 'TOP10' }, message);
  } else if (demoMode === 'query') {
    dockOwl();
    home.toggleAttribute('data-conversation', true);
    conversation.hidden = analysis.hidden = false;
    const message = messageTemplate.cloneNode(false);
    message.textContent = sample;
    analysis.before(message);
    activeUserMessage = message;
    openQueryReview(sample);
  }
  window.addEventListener('resize', fitViewport);
  window.visualViewport?.addEventListener('resize', fitViewport);
  window.visualViewport?.addEventListener('scroll', fitViewport);
})();
