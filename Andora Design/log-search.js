'use strict';

const logSearchExampleQuery='index=your_index sourcetype=your_sourcetype error OR fail OR "exception" | table _time, host, source, message | sort -_time | head 100';

const logSearchGuideQueries=[
  logSearchExampleQuery,
  'index=your_index sourcetype=your_sourcetype error | stats count AS error_count BY host | sort -error_count'
];
const logSearchShortcutItems=[
  ['guide','搜索指南'],['properties','搜索属性'],['config','搜索配置'],['saved','已存搜索'],['monitor','新建监控']
];

function logSearchTextButton(label,icon,ink) {
  return catalogueButton({type:'text-button left-icon',title:label,label,icon,ink},false,false,{demo:false});
}
function renderLogSearchShortcuts({includeMonitor=false,node}={}) {
  const items=includeMonitor?logSearchShortcutItems:logSearchShortcutItems.slice(0,4);
  return `<div class="log-search-shortcuts" role="group" aria-label="搜索快捷操作" data-node-id="${node}">
    ${items.map(([icon,label])=>logSearchTextButton(label,'log-search/'+icon,'text-secondary')).join('')}
  </div>`;
}
function wireLogSearchShortcuts(group,{fillQuery,getEditor}) {
  const [guide,properties,...destinations]=group.querySelectorAll('button');
  createActionMenu(guide,{compact:true,items:[
    {label:'查询错误日志',value:logSearchGuideQueries[0]},
    {label:'按主机统计错误',value:logSearchGuideQueries[1]}
  ],onAction:item=>fillQuery(item.value)});
  createActionMenu(properties,{compact:true,items:['index','sourcetype','host','source'].map(label=>({label})),
    onAction:item=>{
      const query=getEditor(),start=query.selectionStart;
      const prefix=start&&!/\s/.test(query.value[start-1])?' ':'';
      query.setRangeText(prefix+item.label+'=',start,query.selectionEnd,'end');
      query.dispatchEvent(new Event('input',{bubbles:true}));
      query.focus();
    }
  });
  destinations.forEach(button=>button.addEventListener('click',()=>toast(`${button.textContent}页面尚未接入`)));
}

function wireLogSearchEditor(form) {
  const query=form.querySelector('textarea'),submit=form.querySelector('[type="submit"]');
  const autoSize=CSS.supports('field-sizing','content');
  function sync() {
    submit.disabled=!query.value.trim();
    if(autoSize||!query.clientWidth)return;
    query.style.height='auto';
    query.style.height=`${query.scrollHeight}px`;
  }
  if(!autoSize){
    let lastWidth;
    new ResizeObserver(([{contentRect}])=>{
      if(contentRect.width===lastWidth)return;
      lastWidth=contentRect.width;
      sync();
    }).observe(form);
  }
  query.addEventListener('input',sync);
  query.addEventListener('keydown',event=>{
    if(!event.isComposing&&event.key==='Enter'&&(event.metaKey||event.ctrlKey)){
      event.preventDefault();
      form.requestSubmit();
    }
  });
  sync();
  return sync;
}

(() => {
  const root = document.getElementById('log-search-view');
  const examples = [
    ...logSearchGuideQueries,
    'index=web_access earliest=-24h latest=now | where status>=500 | tablindex=web_access earliest=-24h latest=now | where status>=500 | tablindex=web_access earliest=-24h latest=now | where status>| tablindex=web_accearliest=-24h latest=now | where status>=500 | tabl',
    'index=web_access sourcetype=nginx | stats count AS request_count, avg(response_time) AS avg_rt, max',
    'index=web_access earliest=-1h | stats',
    'index=web_access sourcetype=nginx | stats count BY status | sort -count'
  ];
  const recommended = [examples[0], examples[1], examples[4]];
  const tools = [
    {title:'时间戳转换', description:'在秒级、毫秒级时间戳和日期时间之间互转，支持本地时区与UTC', illustration:'timestamp-convert', node:'476:3818'},
    {title:'正则测试', description:'粘贴一段样例日志，查看匹配位置和捕获的结果', illustration:'regex-test', node:'476:4055'},
    {title:'语句检查', description:'检查当前搜索语句，标出引号、括号或管道符等语法错误', illustration:'query-check', node:'476:4064'},
    {title:'JSON格式化', description:'粘贴原始日志，展开嵌套字段并复制字段路径，方便编写筛选条件', illustration:'json-format', node:'476:4073'}
  ];
  const toolCards=tools.map(tool=>renderToolEntryCard({...tool,artworkSources:{
    light:`log-search/${tool.illustration}-light.png`,
    dark:`log-search/${tool.illustration}-dark.png`
  }})).join('');
  const storageKey = 'design-system-log-search-history';
  function readHistory(fallback) {
    try {
      const value = JSON.parse(localStorage.getItem(storageKey));
      if (Array.isArray(value) && value.every(item => typeof item === 'string' && item.trim())) return value;
    } catch {}
    return fallback;
  }
  let history = readHistory(examples);

  const upload = logSearchTextButton('上传语句', 'image-upload/0ac39');
  const time = renderTimeTrigger('log-search-time', {chevron:'time-notifications/73ae5'});
  const submit = catalogueButton({type:'primary', title:'搜索', label:'搜索'}, false, false, {demo:false, submit:true});
  const footer = `${upload}<div class="log-search-submit">${time}${submit}</div>`;
  root.innerHTML = `
    <form class="log-search-form" aria-labelledby="log-search-prompt" data-node-id="476:3199">
      <header class="log-search-heading" data-node-id="476:4171">
        <h2 id="log-search-prompt"><label for="log-search-query">请输入搜索语句进行搜索</label></h2>
        ${renderLogSearchShortcuts({includeMonitor:true,node:'476:4134'})}
      </header>
      ${catalogueField('textarea', false, {id:'log-search-query', label:'搜索语句', placeholder:'请输入搜索语句', footer})}
      <input type="file" accept=".txt,.log,.spl,.sql,.csv,.json,text/*" aria-label="选择搜索语句文件" hidden>
    </form>
    <section class="log-search-tools" aria-labelledby="log-search-tools-title" data-node-id="476:4133">
      <h2 id="log-search-tools-title">推荐工具</h2>
      <div class="log-search-tool-grid" data-node-id="476:4124">${toolCards}</div>
    </section>
    <section class="log-search-history" aria-labelledby="log-search-history-title" data-node-id="476:3359">
      <header><h2 id="log-search-history-title"></h2>${logSearchTextButton('清空历史', 'log-search/450dc')}</header>
      <ul class="log-search-list" data-node-id="636:406"></ul>
    </section>`;

  const form = root.querySelector('form');
  const query = form.querySelector('textarea');
  const syncQueryInput=wireLogSearchEditor(form);
  const fileInput = form.querySelector('[type="file"]');
  const timeTrigger = form.querySelector('[data-time-picker]');
  const clear = root.querySelector('.log-search-history header button');
  const list = root.querySelector('ul');

  function renderHistory() {
    const hasHistory = history.length > 0;
    root.querySelector('#log-search-history-title').textContent = hasHistory ? '搜索历史' : '推荐搜索';
    clear.hidden = !hasHistory;
    const rows = (hasHistory ? history : recommended).map(value => {
      const row = document.createElement('li');
      row.className = 'log-search-row';
      row.innerHTML = catalogueButton({type:'background-button', title:'使用搜索语句', label:value}, false, false, {demo:false});
      row.firstElementChild.removeAttribute('aria-label');
      row.firstElementChild.title=value;
      if (hasHistory) {
        row.insertAdjacentHTML('beforeend', catalogueButton({type:'icon-button inline-icon-button', title:'删除这条历史', label:'', icon:'fields/41afe',ink:'icon-input'}, false, false, {demo:false}));
        row.lastElementChild.setAttribute('aria-label', '删除历史记录 ' + value);
      }
      return row;
    });
    list.replaceChildren(...rows);
  }
  function saveHistory(next) {
    history = next;
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch {}
    renderHistory();
  }
  function rememberQuery(value) {
    saveHistory([value,...readHistory(history).filter(item=>item!==value)]);
  }
  function fillQuery(value) {
    query.value = value;
    syncQueryInput();
    query.focus();
    query.setSelectionRange(value.length, value.length);
  }
  root.addEventListener('logsearchreturn', ({detail}) => {
    window.dsTimePicker.attach(timeTrigger).setValue(detail.range);
    fillQuery(detail.query);
  });
  root.addEventListener('logsearchremember',({detail})=>rememberQuery(detail));
  renderHistory();
  window.addEventListener('storage', event => {
    if (event.key === storageKey || event.key === null) {
      history = readHistory(examples);
      renderHistory();
    }
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const value = query.value.trim();
    if (!value) return;
    rememberQuery(value);
    logSearchResults.open(value,window.dsTimePicker.attach(timeTrigger).getValue());
  });
  form.querySelector('.catalogue-field-footer .text-button').addEventListener('click', () => fileInput.click());
  let lastSelection = 0;
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files[0];
    if (!file) return;
    const selection = ++lastSelection;
    fileInput.value = '';
    try {
      const content = await file.text();
      if (selection !== lastSelection) return;
      if (!content.trim() || content.includes('\0')) {
        toast('请选择包含搜索语句的文本文件', {tone:'warning'});
        return;
      }
      fillQuery(content.trim());
    } catch {
      if (selection === lastSelection) toast('读取语句文件失败', {tone:'error'});
    }
  });
  list.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const row = button.closest('li');
    const value = row.firstElementChild.textContent;
    if (!button.classList.contains('icon-button')) { fillQuery(value); return; }
    const index = Array.from(list.children).indexOf(row);
    saveHistory(readHistory(history).filter(item => item !== value));
    (list.children[index] || list.lastElementChild)?.firstElementChild.focus();
  });
  clear.addEventListener('click', async () => {
    if (await openConfirmation({id:'log-search-clear', title:'清空搜索历史', description:'确认清空全部搜索历史？'})) {
      saveHistory([]);
      query.focus();
    }
  });
  wireLogSearchShortcuts(root.querySelector('.log-search-shortcuts'),{fillQuery,getEditor:()=>query});
  root.querySelectorAll('.log-search-tool-grid .ds-tool-entry').forEach((card, index) => {
    const {title,description,illustration}=tools[index];
    const isConverter=illustration==='timestamp-convert';
    card.setAttribute('aria-haspopup','dialog');
    card.setAttribute('aria-expanded','false');
    let drawer;
    card.addEventListener('click', () => {
      drawer??=isConverter?createTimestampConverter(title):createDrawer({
        id:`log-tool-${illustration}`,title,footer:false,
        body:`<div class="log-tool-placeholder"><p>${escapeHTML(description)}</p><p role="status">功能待接入</p></div>`
      });
      drawer.panel.classList.add('log-tool-drawer');
      card.setAttribute('aria-controls',drawer.panel.id);
      drawer.open(card);
    });
  });
})();
