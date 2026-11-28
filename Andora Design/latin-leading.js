'use strict';

// Fixed single-line text gets 2px extra leading when it contains Latin letters.
// A mixed-language line shares one line box. Paragraph leading stays as designed.
(() => {
  const latin = /\p{Script=Latin}/u;
  const excluded = 'script,style,svg,canvas,template,.visually-hidden';
  const pending = new Set();
  let frame;

  function sync(element) {
    if (!element.isConnected || element.closest(excluded)) return;
    const text = element.matches('input,textarea')
      ? element.value || element.getAttribute('placeholder') || ''
      : [...element.childNodes].filter(node => node.nodeType === Node.TEXT_NODE).map(node => node.textContent).join('');

    element.classList.remove('latin-leading');
    element.style.removeProperty('--latin-line-height');
    if (!latin.test(text)) return;
    const style = getComputedStyle(element);
    const size = parseFloat(style.fontSize), height = parseFloat(style.lineHeight);
    if (!Number.isFinite(height) || height > size + 0.1) return;
    element.style.setProperty('--latin-line-height', `${size + (parseFloat(style.getPropertyValue('--line-height-latin-extra')) || 2)}px`);
    element.classList.add('latin-leading');
  }

  function collect(root) {
    if (root.nodeType === Node.TEXT_NODE) {
      if (root.parentElement) pending.add(root.parentElement);
      return;
    }
    if (root.nodeType !== Node.ELEMENT_NODE || root.closest(excluded)) return;
    pending.add(root);
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) pending.add(walker.currentNode.parentElement);
    root.querySelectorAll('input,textarea').forEach(element => pending.add(element));
  }

  function flush() {
    frame = undefined;
    pending.forEach(sync);
    pending.clear();
  }
  function schedule() {
    if (frame === undefined) frame = requestAnimationFrame(flush);
  }

  collect(document.body);
  flush();
  new MutationObserver(records => {
    records.forEach(record => {
      if (record.type === 'childList') {
        pending.add(record.target);
        record.addedNodes.forEach(collect);
      } else if (record.type === 'characterData') collect(record.target);
      else pending.add(record.target);
    });
    schedule();
  }).observe(document.body, {subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['value','placeholder']});
  document.addEventListener('input', event => {
    if (event.target.matches('input,textarea')) sync(event.target);
  }, true);
})();
