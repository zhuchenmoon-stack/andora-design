'use strict';
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const escapeHTML = (value) => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const img = (file, cls = '') => `<img src="assets/${file}.svg" alt=""${cls ? ` class="${cls}"` : ''}>`;
function renderDataButton(label, count, {hover=false, node=hover?'223:2347':'223:2338', demo=false}={}) {
  const text=escapeHTML(label), value=escapeHTML(count);
  return `<button type="button" class="button ds-data-button" data-node-id="${escapeHTML(node)}" aria-label="${text}，${value} 项"${hover?' data-state="hover"':''}${demo?' data-demo-action="数据按钮"':''}><span>${text}</span><strong>${value}</strong></button>`;
}
function renderNavigationLink(label,view,node,icon=null) {
  const source=node?` data-node-id="${node}"`:'';
  return renderSidebarNavItem(label,icon,`data-nav="${view}"${source}`);
}
function renderNavigationGroup(label,icon,id,node,links,expanded=false) {
  const button=renderSidebarNavItem(label,icon,`aria-expanded="${expanded}" aria-controls="${id}" data-node-id="${node}"`,{chevron:true});
  return `${button}<div class="subnavigation" id="${id}"${expanded?'':' hidden'}>${links.map(link=>renderNavigationLink(...link)).join('')}</div>`;
}
$('#navigation').innerHTML=[
  renderNavigationLink('首页','home','514:5051','6abb2'),
  renderNavigationGroup('色彩','icons/color-palette','color-navigation','502:1273',[
    ['颜色变量','tokens'],['图表颜色','chart-colors']
  ]),
  renderNavigationLink('布局','layout','502:1199','icons/13017'),
  renderNavigationLink('图标','icons','561:8711','icons/9f719'),
  renderNavigationGroup('组件库','home/fb178','component-navigation','502:1311',[
    ['通用组件','components','538:1514'],
    ['内容展示','data-display','538:1517'],
    ['智能体对话','agent-components','561:8761'],
    ['加载动画','loading-animations','561:8763']
  ],true),
  renderNavigationLink('图表','charts','502:1189','icons/4d7fb'),
  renderNavigationGroup('页面示例','icons/84974','example-navigation','502:1219',[
    ['日志搜索','log-search','561:8780'],
    ['智能体对话','ai-results','561:8781'],
    ['列表信息','threat-alerts','561:8778'],
    ['步骤表单','form','561:8779'],
    ['登录页','login'],
    ['日志分发','log-distribution']
  ],true)
].join('');
$('#components').innerHTML = renderComponentCatalogue();
$('#form-view').innerHTML = renderFormPage();
$('#login-view').innerHTML = renderLoginPage();
$('#threat-alerts-view').innerHTML = renderThreatAlerts();
$('#log-distribution-view').innerHTML = renderLogDistribution();
const interactive = selector => $$(selector).filter(node => !node.closest('[inert]'));
function toast(message, options) { return window.dsNotifications.show(message, options); }
function setTheme(theme) {
  document.documentElement.dataset.theme=theme;
  const button=$('#theme-toggle'), next=theme==='dark'?'白天模式':'黑夜模式';
  button.setAttribute('aria-label',`切换为${next}`);
  button.dataset.name=next;
  $('img',button).src=theme==='dark'?'assets/2ac25.svg':'assets/header/moon.svg';
  $('#account-menu-toggle img').src=`assets/header/avatar-${theme}.svg`;
  updateStepperFilters();
  try {localStorage.setItem('design-system-theme',theme);}catch{}
}
const requestedTheme=new URLSearchParams(location.search).get('theme');
let initialTheme=['dark','light'].includes(requestedTheme)?requestedTheme:'dark';
if(!['dark','light'].includes(requestedTheme)) { try { const saved=localStorage.getItem('design-system-theme'); if(['dark','light'].includes(saved)) initialTheme=saved; } catch {} }
setTheme(initialTheme);
// Keep the original SVG files and intrinsic geometry; bind their monochrome ink to Figma tokens.
// SVG filters operate on the source alpha without replacing or redrawing any icon paths.
const inkTokens=['button-border','button-border-hover','button-inverse-text','color-overlay-8','color-ff','icon-canvas','icon-input','text-primary','text-secondary','text-tertiary','text-disabled','bg-card-border','color-brand','yellow-text','yellow','red','red-text','green-text','red-icon','yellow-icon','green-icon','bg-switch','bg-switch-circle','bg-switch-circle-disabled','bg-tooltip-usual'];
const filterMarkup=inkTokens.map(token=>`<filter id="theme-${token}" color-interpolation-filters="sRGB"><feFlood flood-color="var(--${token})"/><feComposite in2="SourceGraphic" operator="in"/></filter>`).join('');
// Normalize the alpha of exported overlay artwork before applying theme colors.
const overlayFilters=[['menu-divider',4],['chart-axis',8]].map(([name,opacity])=>
  `<filter id="theme-${name}" color-interpolation-filters="sRGB"><feComponentTransfer in="SourceGraphic" result="ink-mask"><feFuncA type="linear" slope="${100/opacity}"/></feComponentTransfer><feFlood flood-color="var(--color-overlay-${opacity})"/><feComposite in2="ink-mask" operator="in"/></filter>`
).join('');
function transferTable(points) { return Array.from({length:256},(_,i)=>{if(i<=points[0][0])return points[0][1]/255;if(i>=points.at(-1)[0])return points.at(-1)[1]/255;const n=points.findIndex(p=>p[0]>=i);const a=points[n-1],b=points[n];return (a[1]+(b[1]-a[1])*(i-a[0])/(b[0]-a[0]))/255;}).map(n=>n.toFixed(6)).join(' '); }
document.body.insertAdjacentHTML('afterbegin',`<svg class="theme-filters" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><defs>${filterMarkup}${overlayFilters}${['theme-step','theme-step-hover','theme-vertical-step-pending'].map(id=>`<filter id="${id}" color-interpolation-filters="sRGB"></filter>`).join('')}</defs></svg>`);
function updateStepperFilters() {
  if (!$('#theme-step')) return;
  const style=getComputedStyle(document.documentElement);
  const rgb=token=>{const hex=style.getPropertyValue(token).trim().slice(1);return [0,2,4].map(i=>parseInt(hex.slice(i,i+2),16));};
  const border=rgb('--button-border'), normal=rgb('--icon-input'), hover=rgb('--text-primary');
  const overlay=style.getPropertyValue('--color-overlay-4').match(/\d+/g).slice(0,3).map(Number);
  const spinnerBorder=[214,215,216];
  const mappings=[
    ['theme-step',[129,135,137],normal,spinnerBorder,border],
    ['theme-step-hover',[129,135,137],hover,spinnerBorder,border],
    ['theme-vertical-step-pending',[11,11,11],overlay,[196,198,200],rgb('--button-border-hover')]
  ];
  for (const [id,sourceA,targetA,sourceB,targetB] of mappings) {
    const channels=[...'RGB'].map((channel,index)=>{
      const values=transferTable([[sourceA[index],targetA[index]],[sourceB[index],targetB[index]]]);
      return `<feFunc${channel} type="table" tableValues="${values}"/>`;
    });
    document.getElementById(id).innerHTML=`<feComponentTransfer>${channels.join('')}</feComponentTransfer>`;
  }
}
updateStepperFilters();
$$('img').forEach(image=>{const file=image.getAttribute('src').split('/').pop();let token='icon-canvas';if(image.closest('.choice-art,.step,.ds-switch')||image.dataset.ink)return;if(['15bb9.svg','888e4.svg','0b9eb.svg','84c89.svg','99a27.svg','7386f.svg','f7d48.svg','7f565.svg','d6219.svg'].includes(file))return;if(['d1175.svg','9f8d3.svg'].includes(file))token='text-primary';if(file==='f2906.svg')token='icon-input';if(['f192b.svg','d55a6.svg','e8019.svg','4037f.svg'].includes(file))token='text-secondary';if(file==='8028e.svg')token='text-disabled';image.dataset.ink=token;});
$('#theme-toggle').addEventListener('click',()=>setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark'));
function setNavExpanded(button,expanded) {
  button.setAttribute('aria-expanded',String(expanded));
  document.getElementById(button.getAttribute('aria-controls')).hidden=!expanded;
}
const navGroupToggles=$$('#navigation > .nav-item[aria-controls]');
navGroupToggles.forEach(button=>button.addEventListener('click',()=>setNavExpanded(button,button.getAttribute('aria-expanded')!=='true')));
{
  const toggle=$('#directory-toggle'), sidebar=$('#sidebar'), preview=$('#sidebar-preview');
  const shell=sidebar.parentElement, navigation=$('#navigation');
  let previewCloseTimer;
  function showSidebarPreview(visible) {
    clearTimeout(previewCloseTimer);
    if(visible===!preview.hidden)return;
    const scrollTop=navigation.scrollTop;
    preview.hidden=!visible;
    (visible?preview:sidebar).append(navigation);
    navigation.scrollTop=scrollTop;
  }
  function scheduleSidebarPreviewClose() {
    clearTimeout(previewCloseTimer);
    if(!preview.hidden)previewCloseTimer=setTimeout(()=>showSidebarPreview(false),160);
  }
  toggle.addEventListener('pointerenter',event=>{
    if(event.pointerType!=='touch'&&shell.classList.contains('sidebar-collapsed'))showSidebarPreview(true);
  });
  toggle.addEventListener('pointerleave',scheduleSidebarPreviewClose);
  toggle.addEventListener('pointercancel',()=>showSidebarPreview(false));
  preview.addEventListener('pointerenter',()=>clearTimeout(previewCloseTimer));
  preview.addEventListener('pointerleave',scheduleSidebarPreviewClose);
  preview.addEventListener('click',event=>{
    if(event.target.closest('[data-nav]'))showSidebarPreview(false);
  });
  document.addEventListener('pointerdown',event=>{
    if(!preview.hidden&&!preview.contains(event.target)&&!toggle.contains(event.target))showSidebarPreview(false);
  });
  document.addEventListener('keydown',event=>{
    if(event.key!=='Escape'||preview.hidden)return;
    if(preview.contains(document.activeElement))toggle.focus();
    showSidebarPreview(false);
  });
  toggle.addEventListener('click',()=>{
    showSidebarPreview(false);
    const collapsed=shell.classList.toggle('sidebar-collapsed');
    sidebar.inert=collapsed;
    toggle.toggleAttribute('data-tooltip',!collapsed);
    toggle.setAttribute('aria-expanded',String(!collapsed));
    toggle.setAttribute('aria-label',collapsed?'显示侧边栏':'隐藏侧边栏');
    $('img',toggle).src=collapsed?'assets/icons/9a6c8.svg':'assets/header/collapse-sidebar.svg';
  });
}
function selectNavigation(item) {
  $$('#navigation .nav-item[aria-current]').forEach(node=>node.removeAttribute('aria-current'));
  item?.setAttribute('aria-current','page');
  const group=item?.closest('.subnavigation');
  navGroupToggles.forEach(button=>{
    const selected=button.getAttribute('aria-controls')===group?.id;
    button.dataset.selected=String(selected);
    if(selected)setNavExpanded(button,true);
  });
}
const pageTitles={
  home:'今日数据',layout:'布局',foundations:'基础规范',spacing:'间距规范',icons:'图标库',
  tokens:'颜色变量','chart-colors':'图表颜色',components:'通用组件','data-display':'内容展示',
  'agent-components':'智能体对话组件','loading-animations':'加载动画',
  charts:'图表库','log-search':'日志搜索','log-search-results':'搜索结果',messages:'消息中心',
  'ai-results':'小易','threat-alerts':'威胁告警列表','threat-report':'分析报告结果',form:'步骤表单',login:'登录页','log-distribution':'日志分发'
};
const pageContents={
  foundations:['layout'],spacing:['layout'],
  'data-display':['components'],
  'agent-components':['components']
};
const navigationViews={
  'threat-report':'threat-alerts',foundations:'layout',spacing:'layout','log-search-results':'log-search'
};
let currentContentView='home';
let loginReturn;
let resumeAfterLogin;

function openLoginForAvatar(onSuccess) {
  resumeAfterLogin=onSuccess;
  showContentView('login');
}

function returnFromLogin() {
  const {view='home',scrollTop=0,trigger}=loginReturn??{};
  showContentView(view);
  $('#workspace').scrollTo({top:scrollTop,behavior:'instant'});
  (trigger??$('#account-menu-toggle')).focus({preventScroll:true});
}

function showContentView(view, item) {
  closeDrawer(false);
  closeActiveActionMenu?.();
  closeActiveSelect();
  const requestedView=view==='empty-artwork'?'data-display':view;
  let key=Object.hasOwn(pageTitles,requestedView)?requestedView:'components';
  if(key==='threat-report'&&!$('#threat-report-view').hasChildNodes())key='threat-alerts';
  const shell=$('.app-shell');
  const loginPage=$('#login-view');
  if(key==='login'){
    if(currentContentView!=='login'){
      const focused=document.activeElement;
      loginReturn={view:currentContentView,scrollTop:$('#workspace').scrollTop,trigger:shell.contains(focused)?focused:null};
    }
    currentContentView='login';
    shell.hidden=true;
    loginPage.hidden=false;
    document.title='登录 Andora · 设计系统-组件库';
    $('#login-account').focus();
    return;
  }
  if(currentContentView==='login'){
    loginReturn=undefined;
    resumeAfterLogin=undefined;
    resetLoginForm();
    loginPage.hidden=true;
    shell.hidden=false;
  }
  currentContentView=key;
  const visibleViews=Object.hasOwn(pageContents,key)?pageContents[key]:[key];
  $$('.content-view').forEach(node=>node.hidden=!visibleViews.includes(node.dataset.view));
  if(visibleViews.includes('components'))showComponentCatalogue(key);
  $('#page-title').textContent=pageTitles[key];
  document.title=`${key==='home'?'首页':pageTitles[key]} · 设计系统-组件库`;
  selectNavigation(item??$(`[data-nav="${navigationViews[key]??key}"]`));
  $('.workspace').scrollTo({top:0,behavior:'instant'});
  window.pageLayout?.showView(key);
  if(key==='spacing'||key==='foundations')$(`#${key}-view`).scrollIntoView({block:'start',behavior:'instant'});
}
$$('[data-nav]').forEach(item=>item.addEventListener('click',()=> {
  showContentView(item.dataset.nav,item);
}));

function confirmationExamples() {
  return `<div class="confirmation-example-live">${confirmationMarkup()}</div>`;
}
function confirmationExampleActions() {
  return `<div class="modal-demo-tools">
      ${catalogueTabs({labels:Object.values(confirmationVariants).map(v=>v.label),label:'对话框样式',small:true})}
      <button type="button" class="button" id="confirmation-open">打开对话框</button>
    </div>`;
}
const confirmationExample=$('.confirmation-example-live');
let confirmationVariant='single';
function selectConfirmationVariant(tab) {
  confirmationVariant=Object.keys(confirmationVariants)[[...tab.parentElement.children].indexOf(tab)];
  confirmationExample.innerHTML=confirmationMarkup({variant:confirmationVariant});
}
confirmationExample.addEventListener('click',event=>{
  const button=event.target.closest('[data-confirmation-action]');
  if(button)toast(button.dataset.confirmationAction==='confirm'?'已确认（示例）':'已取消');
});
$('#confirmation-open').addEventListener('click',async()=>{
  const confirmed=await openConfirmation({variant:confirmationVariant});
  if(confirmed)toast('已确认（示例）');
});
interactive('.step').forEach(button=>button.addEventListener('click',event=>{
  event.preventDefault();
  const input=$('input',button.closest('.field'));
  if(Number(button.dataset.step)>0)input.stepUp();
  else input.stepDown();
  input.dispatchEvent(new Event('input',{bubbles:true}));
}));
interactive('.number-field input').forEach(input=>input.addEventListener('change',()=>{
  if(input.form?.noValidate)return;
  if(!Number.isFinite(input.valueAsNumber)||input.valueAsNumber<0)input.value='0';
  else input.value=String(Math.round(input.valueAsNumber));
}));
document.addEventListener('DOMContentLoaded',()=>watchTabIndicators());
interactive('.tab').forEach(tab=>{
  const onSelect=tab.closest('.catalogue-content-card[data-kind="grid-form"]')?selectCatalogueGridFormVariant
    :tab.closest('#confirmation')?selectConfirmationVariant
    :tab.closest('#steps')?selectCatalogueStepsVariant
    :tab.hasAttribute('data-modal-variant')?selectModalExampleVariant
    :tab.closest('.pagination-size-switch')?selectCataloguePaginationSize:undefined;
  wireTab(tab,onSelect);
});

const searchDialog=$('#search-dialog');
$('#notifications-open').addEventListener('click',openMessagesPage);
// Rotate suggested questions while leaving the AI control and shortcut stable.
const aiPromptPhrases = [
  '问点什么，比如「过去一小时哪个接口最慢」',
  '问点什么，比如「帮我分析这次报错的原因」',
  '问点什么，比如「今天有哪些异常日志」',
  '问点什么，比如「哪些节点的负载偏高」',
  '问点什么，比如「帮我定位请求超时的原因」',
  '问点什么，比如「对比昨天的接口响应时间」'
];
const promptControl = $('#ai-prompt'), promptCopy = $('.ai-placeholder', promptControl);
let promptIndex = 0, promptTimer, promptFadeTimer;
function stopPromptRotation() {
  clearTimeout(promptTimer);
  clearTimeout(promptFadeTimer);
  promptCopy.classList.remove('is-changing');
}
function schedulePromptRotation() {
  stopPromptRotation();
  if(document.hidden || $('dialog:modal') || promptControl.matches(':hover, :focus-within')) return;
  promptTimer = setTimeout(() => {
    promptCopy.classList.add('is-changing');
    promptFadeTimer = setTimeout(() => {
      promptIndex = (promptIndex + 1) % aiPromptPhrases.length;
      promptCopy.textContent = aiPromptPhrases[promptIndex];
      promptCopy.classList.remove('is-changing');
      schedulePromptRotation();
    }, Math.max(0,parseFloat(getComputedStyle(promptCopy).getPropertyValue('--motion-duration-standard'))||0));
  }, 5000);
}
promptControl.addEventListener('mouseenter', stopPromptRotation);
promptControl.addEventListener('mouseleave', schedulePromptRotation);
promptControl.addEventListener('focusin', stopPromptRotation);
promptControl.addEventListener('focusout', schedulePromptRotation);
searchDialog.addEventListener('close', schedulePromptRotation);
document.addEventListener('visibilitychange', schedulePromptRotation);
window.addEventListener('pagehide', stopPromptRotation);
window.addEventListener('pageshow', schedulePromptRotation);
schedulePromptRotation();

// The modal hugs its content. The drawer reserves space for its header and footer.
function modalMarkup({
  id='modal-example', title='弹窗名称', description='', footer=true, close=true,
  resizable=true, drawer=false, body, actions
}={}) {
  const node=drawer?'375:2292':!footer?'241:2975':description?'241:2960':'241:2946';
  const closeLabel=drawer?'关闭侧边栏':'关闭弹窗';
  const slotLabel=drawer?'侧栏内容区域':'弹窗内容区域';
  const resizeButton=resizable?'<button type="button" class="ds-modal-resize" aria-label="调整内容区域大小" title="拖动调整大小；方向键微调"></button>':'';
  const content=body ?? `<div class="ds-modal-content" aria-label="${slotLabel}">${resizeButton}</div>`;
  const buttons=actions ?? `<button type="button" class="button" data-modal-close="cancel">取消</button><button type="button" class="button primary" data-modal-close="confirm">确认</button>`;
  return `<div class="ds-modal${drawer?' ds-drawer':''}" data-node-id="${node}">
    <header class="ds-modal-heading">
      <div class="ds-modal-titles">
        <h3 id="${id}-title">${escapeHTML(title)}</h3>
        ${description?`<p class="ds-modal-description" id="${id}-description">${escapeHTML(description)}</p>`:''}
      </div>
      ${close?renderModalCloseButton(closeLabel):''}
    </header>
    <div class="ds-modal-body">${content}</div>
    ${footer?`<footer class="ds-modal-footer">${buttons}</footer>`:''}
  </div>`;
}
function modalExamples() {
  return `<div class="modal-examples"><div class="modal-example-live">${modalMarkup()}</div></div>`;
}
function modalExampleActions() {
  return `<div class="modal-demo-tools">
    <div class="tabs" role="tablist" aria-label="弹窗配置">
      <button type="button" class="tab" role="tab" data-modal-variant="default" aria-selected="true" tabindex="0">默认</button>
      <button type="button" class="tab" role="tab" data-modal-variant="description" aria-selected="false" tabindex="-1">带说明</button>
      <button type="button" class="tab" role="tab" data-modal-variant="plain" aria-selected="false" tabindex="-1">无按钮</button>
    </div>
    <button class="button" type="button" data-modal-open>打开弹窗</button>
  </div>`;
}
function wireResizeHandle(handle,{target,resize,stateTarget=target,direction='both'}) {
  const resizeWidth=direction!=='height';
  const resizeHeight=direction!=='width';
  let drag;
  handle.addEventListener('pointerdown',event=>{
    if(event.button!==0||!event.isPrimary||drag)return;
    event.preventDefault();
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,width:target.offsetWidth,height:target.offsetHeight};
    handle.setPointerCapture(event.pointerId);
    stateTarget.classList.add('is-resizing');
  });
  handle.addEventListener('pointermove',event=>{
    if(event.pointerId!==drag?.id)return;
    resize(
      drag.width+(resizeWidth?event.clientX-drag.x:0),
      drag.height+(resizeHeight?event.clientY-drag.y:0)
    );
  });
  const finish=event=>{
    if(event.pointerId!==drag?.id)return;
    drag=null;
    stateTarget.classList.remove('is-resizing');
  };
  handle.addEventListener('lostpointercapture',finish);
  handle.addEventListener('pointerup',finish);
  handle.addEventListener('pointercancel',finish);
  handle.addEventListener('keydown',event=>{
    const delta={ArrowRight:[8,0],ArrowLeft:[-8,0],ArrowDown:[0,8],ArrowUp:[0,-8]}[event.key];
    if(!delta||(delta[0]&&!resizeWidth)||(delta[1]&&!resizeHeight))return;
    event.preventDefault();
    resize(target.offsetWidth+delta[0],target.offsetHeight+delta[1]);
  });
}

function wireModalResize(root) {
  const slot=$('.ds-modal-content',root), handle=$('.ds-modal-resize',root);
  if(!handle)return;
  const size=(width,height)=>{
    const dialog=root.closest('dialog');
    const availableWidth=dialog?innerWidth:$('#modals .ds-content-card-body').clientWidth;
    const limitWidth=Math.max(0,availableWidth-64);
    const minWidth=Math.min(360,limitWidth);
    slot.style.width=Math.max(minWidth,Math.min(width,limitWidth))+'px';
    let limitHeight=innerHeight-168;
    if(dialog){
      const body=slot.parentElement, modal=body.parentElement;
      const {paddingTop,paddingBottom}=getComputedStyle(body);
      const frameHeight=modal.offsetHeight-body.offsetHeight+parseFloat(paddingTop)+parseFloat(paddingBottom);
      limitHeight=parseFloat(getComputedStyle(dialog).maxHeight)-frameHeight;
    }
    const minHeight=Math.min(80,Math.max(0,limitHeight));
    slot.style.height=Math.max(minHeight,Math.min(height,limitHeight))+'px';
    handle.setAttribute('aria-label',`调整内容区域大小，当前 ${Math.round(slot.offsetWidth)} × ${Math.round(slot.offsetHeight)} 像素`);
  };
  wireResizeHandle(handle,{target:slot,resize:size,stateTarget:root});
}
let modalVariant='default';
const modalOptions=()=>({
  footer:modalVariant!=='plain',
  description:modalVariant==='description'?'这里是说明文字这里是说明文字':''
});
function wireModalExample(){
  wireModalResize($('.modal-example-live'));
  $$('.modal-example-live [data-modal-close]').forEach(button=>button.addEventListener('click',()=>toast(button.dataset.modalClose==='confirm'?'已确认（示例）':'已取消')));
}
wireModalExample();
function selectModalExampleVariant(button) {
  modalVariant=button.dataset.modalVariant;
  $('.modal-example-live').innerHTML=modalMarkup(modalOptions());
  wireModalExample();
}
const componentModal=document.createElement('dialog');
componentModal.className='ds-modal-dialog';
componentModal.setAttribute('aria-labelledby','modal-active-title');
document.body.append(componentModal);
$$('[data-modal-open]').forEach(button=>button.addEventListener('click',()=>{
  const options=modalOptions();
  componentModal.innerHTML=modalMarkup({...options,id:'modal-active'});
  if(options.description)componentModal.setAttribute('aria-describedby','modal-active-description');
  else componentModal.removeAttribute('aria-describedby');
  wireModalResize(componentModal);
  $$('[data-modal-close]',componentModal).forEach(control=>control.addEventListener('click',()=>componentModal.close(control.dataset.modalClose)));
  componentModal.showModal();
}));

const drawerTrigger=$('#drawer-open');
let activeDrawerClose;
function closeDrawer(restoreFocus=true) {
  activeDrawerClose?.(restoreFocus);
}
function createDrawer({id, panelId=`${id}-panel`, ...options}) {
  const layer=document.createElement('div');
  layer.className='ds-drawer-layer';
  layer.innerHTML=modalMarkup({...options,id,drawer:true,resizable:false});
  const panel=$('.ds-drawer',layer);
  panel.id=panelId;
  panel.setAttribute('role','dialog');
  panel.setAttribute('aria-labelledby',`${id}-title`);
  panel.inert=true;
  $('.app-shell').append(layer);
  let trigger;

  function close(restoreFocus) {
    closeActiveSelect();
    activeDrawerClose=null;
    layer.classList.remove('is-open');
    panel.inert=true;
    $('#main').inert=false;
    trigger.setAttribute('aria-expanded','false');
    if(restoreFocus)trigger.focus({preventScroll:true});
  }
  function open(button) {
    closeDrawer(false);
    closeActiveSelect();
    trigger=button;
    $('.ds-modal-body',panel).scrollTop=0;
    panel.inert=false;
    layer.classList.add('is-open');
    activeDrawerClose=close;
    $('#main').inert=true;
    trigger.setAttribute('aria-expanded','true');
    $('.ds-modal-close',panel).focus({preventScroll:true});
  }
  layer.addEventListener('click',event=>{
    if(activeDrawerClose===close&&(event.target===layer||event.target.closest('[data-modal-close]')))closeDrawer();
  });
  return {panel,open};
}
const drawerFields=['项目名称','这里是最长标','这里是最长标','这里是最长标','这里是最长标'].map((label,index)=>{
  const id=`drawer-field-${index+1}`;
  const required=index===0;
  const input=catalogueField('input',false,{id,label,placeholder:'请输入项目名称',required});
  return formExampleRow(id,label,input,{required});
}).join('');
const catalogueDrawer=createDrawer({
  id:'drawer-active',panelId:'catalogue-drawer',title:'侧栏名称',
  body:`<form id="drawer-example-form" class="ds-drawer-form" aria-label="侧栏表单" novalidate>${drawerFields}</form>`,
  actions:`<button type="button" class="button" data-modal-close="cancel">取消</button>
    <button type="submit" class="button primary" form="drawer-example-form">确认</button>`
});
const drawerForm=$('#drawer-example-form',catalogueDrawer.panel);
const drawerProject=$('#drawer-field-1',drawerForm);
drawerTrigger.addEventListener('click',()=>{
  drawerForm.reset();
  $$('.catalogue-clear',drawerForm).forEach(clear=>{clear.hidden=true;});
  catalogueDrawer.open(drawerTrigger);
});
drawerProject.addEventListener('focusout',()=>{
  drawerProject.removeAttribute('data-validation-focus');
  generalTooltip?.dismissPrompt(drawerProject);
});
drawerForm.addEventListener('submit',event=>{
  event.preventDefault();
  if(!drawerProject.value.trim()){
    drawerProject.setAttribute('data-validation-focus','');
    drawerProject.focus();
    generalTooltip?.showPrompt(drawerProject,'请填写必填项');
    return;
  }
  closeDrawer();
  toast('已确认（示例）');
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!event.defaultPrevented&&activeDrawerClose&&!$('dialog[open]')){
    event.preventDefault();
    closeDrawer();
  }
});
wireComponentCatalogue();
wireSystemSearch(searchDialog);
wireMessagesPage($('#messages-view'));
wireFormPage($('#form-view'));
const resetLoginForm=wireLoginPage($('#login-view'),()=>{
  const resume=resumeAfterLogin;
  window.dsProfile?.refreshAvatar();
  returnFromLogin();
  resume?.();
});
$('#login-view .login-back').addEventListener('click',returnFromLogin);
const openAiChat=wireAiChat(promptControl);
