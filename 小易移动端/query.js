'use strict';

// The shared Andora renderers use this helper from the desktop page shell.
const escapeHTML = value => String(value).replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function createQuerySheet(home, onStart, onCancel) {
  const overlay = home.querySelector('.query-overlay');
  const form = overlay.querySelector('form');
  const title = form.querySelector('h2');
  const cancel = form.querySelector('#cancel-query');
  const footer = form.querySelector('footer');
  // The mobile sheet uses the time presets and metric/limit options from Andora.
  const fields = [
    { name: 'period', label: '查询时间', initial: '最近24小时',
      options: ['最近15分钟', '最近1小时', '最近3小时', '最近24小时', '最近3天', '最近1周', '所有时间'] },
    { name: 'metric', label: '查询字段', initial: '告警日志数量',
      options: ['告警日志数量', '异常日志数量', '日志总量'] },
    { name: 'limit', label: '数据范围', initial: 'TOP10', options: ['TOP5', 'TOP10', 'TOP20'] }
  ];

  // A native picker covers the full row. Its visible value follows the Figma text button.
  const rows = fields.map(({ name, label, initial, options }) => ({
    text: label,
    labelFor: 'query-' + name,
    trailing: `<span class="query-value" aria-hidden="true">${initial}</span>
      <span class="query-arrow" aria-hidden="true"></span>
      <select id="query-${name}" name="${name}">${options.map(value =>
        `<option${value === initial ? ' selected' : ''}>${value}</option>`).join('')}</select>`
  }));
  rows.push({ text: '筛选依据', trailingText: '按来源' });
  footer.insertAdjacentHTML('beforebegin', renderSettingsList([{ rows }], {
    label: '查询条件', node: '350:11567'
  }));
  footer.innerHTML = catalogueButton({
    type: 'primary', title: '开始查询', label: '开始查询'
  }, false, false, { demo: false, submit: true });
  const submit = footer.querySelector('button');

  function syncValues() {
    for (const select of form.querySelectorAll('select')) {
      select.parentElement.querySelector('.query-value').textContent = select.value;
    }
  }
  form.addEventListener('change', syncValues);

  // Only preselect explicit, supported choices. The voice example keeps the
  // artboard defaults when no preset is specified.
  function prefill(text) {
    const numbers = { 一: 1, 三: 3, 五: 5, 十: 10, 十五: 15, 二十: 20, 二十四: 24 };
    const request = text.toUpperCase().replace(/\s+/g, '')
      .replace(/二十四|二十|十五|一|三|五|十/g, word => numbers[word]);
    const period = request.match(/(?:近|过去)(\d+)个?(分钟|小时|天|周)/);
    const limit = request.match(/(?:TOP|前)(\d+)/);
    form.reset();
    for (const { name, options } of fields) {
      let choice = options.find(value => request.includes(value));
      if (name === 'period' && period) choice = '最近' + period[1] + period[2];
      if (name === 'limit' && limit) choice = 'TOP' + limit[1];
      if (options.includes(choice)) form.elements.namedItem(name).value = choice;
    }
    syncValues();
  }

  function setOpen(open, text) {
    if (open === (overlay.getAttribute('aria-hidden') === 'false')) return;
    if (!open) document.activeElement?.blur();
    for (const sibling of home.children) {
      if (sibling !== overlay) sibling.inert = open;
    }
    overlay.inert = !open;
    overlay.setAttribute('aria-hidden', String(!open));
    if (open) {
      prefill(text);
      form.querySelector('.ds-settings-list').scrollTop = 0;
      title.focus({ preventScroll: true });
    }
  }

  function dismiss() {
    setOpen(false);
    onCancel();
  }
  cancel.addEventListener('click', dismiss);
  overlay.addEventListener('click', event => {
    if (event.target === overlay) dismiss();
  });
  overlay.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !event.isComposing) {
      event.preventDefault();
      event.stopPropagation();
      dismiss();
    } else if (event.key === 'Tab') {
      if (event.shiftKey && (event.target === cancel || event.target === title)) {
        event.preventDefault();
        submit.focus();
      } else if (!event.shiftKey && event.target === submit) {
        event.preventDefault();
        cancel.focus();
      }
    }
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const criteria = Object.fromEntries(new FormData(form));
    setOpen(false);
    onStart(criteria);
  });

  return { open: text => setOpen(true, text), close: () => setOpen(false) };
}
