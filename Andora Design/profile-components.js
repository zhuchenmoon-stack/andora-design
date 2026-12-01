'use strict';

// Figma 645:2293 / 330:2863. The catalogue and account entry share these renderers.
const profileNavigation = [
  {label:'偏好',node:'336:742',items:[
    ['personal','个人中心','profile/113ae'],
    ['guide','功能指南','profile/c430f'],
    ['metadata','元数据管理','profile/314e2'],
    ['language','日志语言','profile/ae849']
  ]},
  {label:'自定义',node:'336:775',items:[
    ['billing','我的账单','profile/b50d9'],
    ['permissions','权限设置','profile/4136b'],
    ['settings','系统设置','profile/b0c76']
  ]}
];
function profileIcon(asset, ink='icon-canvas') {
  return `<span class="ds-profile-icon" aria-hidden="true">${specimenAsset(asset,ink)}</span>`;
}
function profilePortrait() {
  return specimenAsset('profile/67ea0','none','ds-avatar-portrait-light')+
    specimenAsset('profile/3c2ce','none','ds-avatar-portrait-dark');
}
function avatarMenuMarkup({id='avatar-menu',preview=false}={}) {
  const entries=[
    ['personal','个人中心','profile/113ae'],
    ['messages','消息中心','profile/e55f7'],
    ['settings','系统设置','home/7a221'],
    ['logout','退出登录','icons/10f88']
  ];
  const divider='<span class="ds-avatar-menu-divider" role="separator"></span>';
  return `<div class="ds-avatar-menu" id="${id}" data-node-id="645:2293" data-name="头像下拉框">
    <div class="ds-avatar-identity">
      ${profilePortrait()}
      <div><strong>${escapeHTML(preview?profileDefaults.name:profileSavedSettings().name)}</strong><span>管理员</span></div>
    </div>
    ${divider}<div role="menu" aria-label="账户菜单">${entries.map(([key,label,asset],index)=>`${index===3?divider:''}<button type="button" role="menuitem" class="ds-avatar-menu-item" data-account-action="${key}">${profileIcon(asset,'text-primary')}<span>${label}</span></button>`).join('')}</div>
  </div>`;
}
function personalCardMarkup({id='personal-card'}={}) {
  const navigation = profileNavigation.map(({label,node,items}) => `
    <div class="ds-profile-nav-group" role="presentation" data-node-id="${node}">
      <h3>${label}</h3>
      <div class="ds-profile-nav-items">
        ${items.map(([key,text,asset]) => `<button type="button" role="tab" id="${id}-tab-${key}" class="ds-profile-nav-item" data-profile-section="${key}" aria-controls="${id}-panel-${key}" aria-selected="${key==='personal'}" tabindex="${key==='personal'?0:-1}">${profileIcon(asset,'text-secondary')}<span>${text}</span></button>`).join('')}
      </div>
    </div>`).join('');
  return `<section class="ds-personal-card" id="${id}" data-node-id="330:2863" data-name="个人卡片" aria-label="个人卡片">
    <div class="ds-profile-nav" role="tablist" aria-label="个人卡片导航" aria-orientation="vertical">${navigation}</div>
    <div class="ds-profile-body">
      <div class="ds-profile-content" id="${id}-content"><div></div></div>
      <div class="ds-profile-scrollbar" role="scrollbar" aria-label="个人卡片内容滚动条" aria-controls="${id}-content" aria-orientation="vertical" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0" hidden><span aria-hidden="true"></span></div>
    </div>
    <button type="button" class="icon-button ds-modal-close ds-profile-close" data-profile-close aria-label="关闭个人卡片">${specimenAsset(closeIconAssets.large,'icon-canvas')}</button>
  </section>`;
}
function personalCardExamples() {
  return `<div class="ds-personal-example">${personalCardMarkup({id:'personal-card-example'})}</div>`;
}
function personalCardExampleActions() {
  return '<div class="modal-demo-tools"><button type="button" class="button" data-personal-open>打开个人卡片</button><button type="button" class="button text-button" data-profile-reset>重置预览</button></div>';
}


const profileTabs=profileNavigation.flatMap(({items})=>items);
const profileStorageKey='andora-profile-settings';
const profileDefaults={
  name:'Sonic Zhang', email:'sonic.zhang@example.com',
  defaultIndex:'web_access', systemFields:true, lineNumbers:true, wrapQuery:false,
  period:'2026-11', loginAlerts:true, systemNotifications:true, timezone:'Asia/Shanghai',
  theme:'dark'
};
const profileSelectOptions={
  defaultIndex:['web_access','app_logs','security_events'],
  period:[
    {value:'2026-11',label:'2026 年 11 月'},
    {value:'2026-10',label:'2026 年 10 月'},
    {value:'2026-09',label:'2026 年 9 月'}
  ],
  timezone:[
    {value:'Asia/Shanghai',label:'北京时间 (UTC+8)'},
    {value:'UTC',label:'协调世界时 (UTC)'},
    {value:'Asia/Tokyo',label:'东京时间 (UTC+9)'}
  ],
  theme:[{value:'light',label:'浅色'},{value:'dark',label:'深色'}]
};
const profileBilling={
  '2026-11':['128.00','96.00','32.00'],
  '2026-10':['116.00','88.00','28.00'],
  '2026-09':['104.00','80.00','24.00']
};

function profileSavedSettings() {
  const settings={...profileDefaults,theme:document.documentElement.dataset.theme};
  try {
    const saved=JSON.parse(localStorage.getItem(profileStorageKey))??{};
    for(const [key,fallback] of Object.entries(settings)){
      if(key==='theme')continue;
      const value=saved[key], options=profileSelectOptions[key];
      if(typeof value!==typeof fallback)continue;
      if(options&&!options.some(option=>(option.value??option)===value))continue;
      if(typeof value==='string'&&(!value.trim()||value.length>254))continue;
      settings[key]=value;
    }
  } catch {}
  return settings;
}

function profileSettingsList(title,rows) {
  return renderSettingsList([{title,rows}],{label:title});
}

function profileTag(label,info=false) {
  return catalogueTag(catalogueTagVariants[0],false,{label,info});
}

function profileQueryPreview(settings) {
  return catalogueCodeContainer({
    source:['index='+settings.defaultIndex+' sourcetype=nginx (error OR fail OR "exception")','| where status >= 500','| stats count BY host','| sort -count'],
    highlightedLines:new Set(), label:'日志语句预览', lineNumbers:settings.lineNumbers, language:'plain'
  });
}

function profileBillMarkup(period) {
  const [total,storage,search]=profileBilling[period];
  return profileSettingsList('账单概览',[
    {text:'账单状态',description:'当前账期为示例账单',trailing:profileTag('已结算',true)},
    {text:'账单金额',trailing:'<strong>¥'+total+'</strong>'}
  ])+profileSettingsList('费用明细',[
    {text:'日志存储',description:'日志保留与索引存储',trailing:'¥'+storage},
    {text:'日志检索',description:'查询与统计分析',trailing:'¥'+search}
  ]);
}

function profileSettingsMarkup(key,id,settings) {
  const select=(name,text,description)=>({
    text,description,trailing:'<div data-profile-select="'+name+'">'+selectControl(id+'-'+name,text,false,{size:'small'})+'</div>'
  });
  const toggle=(name,text,description)=>({
    text,description,trailing:'<div data-profile-switch="'+name+'">'+catalogueSwitch(settings[name],false,{label:text})+'</div>'
  });
  const button=(label,type='regular',attrs='')=>catalogueButton({title:label,label,type},false,true,{demo:false,submit:type==='primary'})
    .replace('<button ','<button '+attrs+' ');
  const link=(text,description,label,view)=>({text,description,trailing:button(label,'regular','data-profile-view="'+view+'"')});
  const field=(name,text)=>{
    const inputId=id+'-'+name;
    return {
      text,labelFor:inputId,
      trailing:catalogueField('text',false,{id:inputId,label:text,value:settings[name],required:true,size:'small'})
    };
  };
  let body;
  switch(key){
    case 'personal':
      body=`<div data-profile-account>
        ${profileSettingsList('账户信息',[{text:settings.name,description:'管理员',leading:'settings-avatar',trailing:renderSettingsProfileButton()}])}
      </div>
      <form class="ds-profile-form" data-profile-form>
        ${profileSettingsList('资料设置',[field('name','显示名称'),field('email','通知邮箱')])}
        <div class="ds-profile-form-actions"><p role="status" data-profile-save-status></p>${button('保存资料','primary')}</div>
      </form>`;
      break;
    case 'guide':
      body=profileSettingsList('快速开始',[
        link('检索日志','输入查询语句，再选择需要排查的时间范围。','打开日志搜索','log-search'),
        link('查看图表','对照不同的图表样式，选择适合展示的数据形式。','打开图表库','charts'),
        link('查看组件示例','浏览输入框、按钮和弹窗等通用组件。','打开组件库','components')
      ])+profileSettingsList('常见问题',[
        {title:'如何定位某个服务的错误？',body:'<p>先缩小时间范围，再用 <code>index</code> 和 <code>sourcetype</code> 限定数据来源。</p>'},
        {title:'如何查看日志中的全部字段？',body:'<p>在搜索结果的展示方式里选择「完整事件展示」，再展开需要查看的日志。</p>'}
      ].map(question=>({content:renderAccordion([question],{label:question.title})})));
      break;
    case 'metadata':
      body=profileSettingsList('字段偏好',[
        select('defaultIndex','默认索引','用于生成日志语言中的示例查询。'),
        toggle('systemFields','显示系统字段','在下方列出系统生成的时间与来源字段。')
      ])+profileSettingsList('业务字段',[
        {text:'host',description:'生成日志的主机名',trailingText:'关键词'},
        {text:'status',description:'请求返回的状态码',trailingText:'数值'}
      ])+'<div data-profile-system-fields>'+profileSettingsList('系统字段',[
        {text:'_time',description:'日志事件的时间',trailingText:'日期'},
        {text:'sourcetype',description:'日志来源类型',trailingText:'关键词'}
      ])+'</div>';
      break;
    case 'language':
      body=profileSettingsList('语句显示',[
        {text:'查询语言',description:'使用管道连接筛选和统计命令。',trailing:profileTag('SPL',true)},
        toggle('lineNumbers','显示行号','在语句预览中显示每一行的编号。'),
        toggle('wrapQuery','长行换行','超出显示区域的语句自动换行。')
      ])+profileSettingsList('语句预览',[
        {content:'<div class="ds-profile-query-preview" data-profile-query-preview></div>'}
      ]);
      break;
    case 'billing':
      body=profileSettingsList('账期',[
        select('period','选择账期','切换下方费用明细。')
      ])+'<div class="ds-profile-detail-stack" data-profile-billing aria-live="polite"></div>';
      break;
    case 'permissions':
      body=profileSettingsList('角色与访问范围',[
        {text:'当前账户角色',description:'示例工作区角色',trailing:profileTag('管理员',true)},
        {text:'日志查询与导出',description:'查看日志并导出检索结果。',trailing:profileTag('已允许')},
        {text:'元数据维护',description:'维护索引与字段配置。',trailing:profileTag('已允许')}
      ])+profileSettingsList('账户安全',[
        toggle('loginAlerts','新设备登录提醒','保存提醒偏好。')
      ]);
      break;
    case 'settings':
      body=renderSettingsList([
        {title:'显示与时间',rows:[
          select('theme','系统主题','选择 Andora 的浅色或深色外观。'),
          select('timezone','首选时区','保存时间显示的时区偏好。')
        ]},
        {title:'通知偏好',rows:[
          toggle('systemNotifications','系统通知','保存接收系统通知的偏好。')
        ]}
      ],{label:'系统设置'});
      break;
  }
  return `<section class="ds-profile-panel" id="${id}-panel-${key}" role="tabpanel" aria-labelledby="${id}-tab-${key}" tabindex="0" hidden>${body}</section>`;
}

function wirePersonalCard(card,{preview=false}={}) {
  const nav=card.querySelector('.ds-profile-nav'), viewport=card.querySelector('.ds-profile-content');
  const content=viewport.firstElementChild;
  const tabs=[...nav.querySelectorAll('[role="tab"]')];
  const settings=preview?{...profileDefaults,theme:document.documentElement.dataset.theme}:profileSavedSettings();
  const initial={...settings};
  content.innerHTML=profileTabs.map(([key])=>profileSettingsMarkup(key,card.id,settings)).join('');
  const syncScrollbar=wireVerticalScrollbar(viewport,card.querySelector('.ds-profile-scrollbar'));
  const panels=[...content.children];
  const form=content.querySelector('[data-profile-form]');
  const [name,email]=form.querySelectorAll('input');
  const status=form.querySelector('[data-profile-save-status]');
  const accountName=content.querySelector('[data-profile-account] .ds-list-copy > div');
  name.maxLength=40;
  email.type='email';
  email.maxLength=254;
  content.querySelectorAll('.catalogue-field:has(.catalogue-clear)').forEach(wireCatalogueField);

  function save() {
    if(preview)return;
    try {localStorage.setItem(profileStorageKey,JSON.stringify(settings));} catch {}
  }
  function renderDependencies() {
    accountName.textContent=settings.name;
    content.querySelector('[data-profile-system-fields]').hidden=!settings.systemFields;
    const query=content.querySelector('[data-profile-query-preview]');
    query.classList.toggle('is-wrapped',settings.wrapQuery);
    query.innerHTML=profileQueryPreview(settings);
    content.querySelector('[data-profile-billing]').innerHTML=profileBillMarkup(settings.period);
  }
  function update(key,value) {
    settings[key]=value;
    if(!preview&&key==='theme')setTheme(value);
    if(['defaultIndex','systemFields','lineNumbers','wrapQuery','period'].includes(key))renderDependencies();
    save();
  }
  const selects=[...content.querySelectorAll('[data-profile-select]')].map(wrapper=>{
    const key=wrapper.dataset.profileSelect,host=wrapper.firstElementChild;
    const control=createSelect(host,{
      label:host.querySelector('button').getAttribute('aria-label'),
      options:profileSelectOptions[key],fitOptions:true,align:'end',
      preventPageScroll:true,onChange:value=>update(key,value)
    });
    return {key,control};
  });
  const switches=[...content.querySelectorAll('[data-profile-switch]')].map(wrapper=>{
    const key=wrapper.dataset.profileSwitch, button=wrapper.firstElementChild;
    function set(checked) {
      button.setAttribute('aria-checked',String(checked));
      button.dataset.switchState=checked?'on':'off';
    }
    button.addEventListener('click',()=>{
      update(key,!settings[key]);
      set(settings[key]);
    });
    return {key,set};
  });
  function syncControls() {
    name.value=settings.name;
    email.value=settings.email;
    [name,email].forEach(input=>input.dispatchEvent(new Event('input')));
    selects.forEach(({key,control})=>control.setValue(settings[key]));
    switches.forEach(({key,set})=>set(settings[key]));
    renderDependencies();
  }
  name.addEventListener('input',()=>name.setCustomValidity(''));
  form.addEventListener('input',()=>{status.textContent='';});
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const value=name.value.trim();
    if(!value){
      name.setCustomValidity('请输入显示名称');
      name.reportValidity();
      return;
    }
    settings.name=value;
    settings.email=email.value.trim();
    name.value=value;
    accountName.textContent=value;
    if(!preview)document.querySelector('#avatar-menu .ds-avatar-identity strong').textContent=value;
    save();
    status.textContent=preview?'预览已更新':'资料已保存';
  });

  function selectSection(key,{focus=false}={}) {
    const selected=tabs.find(tab=>tab.dataset.profileSection===key)??tabs[0];
    closeActiveSelect();
    tabs.forEach((tab,index)=>{
      const active=tab===selected;
      tab.setAttribute('aria-selected',String(active));
      tab.tabIndex=active?0:-1;
      panels[index].hidden=!active;
    });
    viewport.scrollTop=0;
    syncScrollbar();
    if(focus){
      selected.focus({preventScroll:true});
      selected.scrollIntoView({block:'nearest',inline:'nearest'});
    }
    return selected.dataset.profileSection;
  }
  function activate(tab) {
    const section=selectSection(tab.dataset.profileSection,{focus:true});
    card.dispatchEvent(new CustomEvent('profile-section-change',{bubbles:true,detail:{section}}));
  }
  nav.addEventListener('click',event=>{
    const tab=event.target.closest('[data-profile-section]');
    if(tab)activate(tab);
  });
  nav.addEventListener('keydown',event=>{
    const tab=event.target.closest('[data-profile-section]');
    if(!tab)return;
    const index=tabs.indexOf(tab);
    const target={
      ArrowUp:(index+tabs.length-1)%tabs.length, ArrowLeft:(index+tabs.length-1)%tabs.length,
      ArrowDown:(index+1)%tabs.length, ArrowRight:(index+1)%tabs.length,
      Home:0,End:tabs.length-1
    }[event.key];
    if(target===undefined)return;
    event.preventDefault();
    activate(tabs[target]);
  });
  const orientation=matchMedia('(max-width:560px)');
  function syncOrientation() {
    nav.setAttribute('aria-orientation',orientation.matches?'horizontal':'vertical');
  }
  orientation.addEventListener('change',syncOrientation);
  syncOrientation();
  syncControls();
  selectSection('personal');
  return {
    selectSection,
    refreshTheme(){
      settings.theme=document.documentElement.dataset.theme;
      selects.find(({key})=>key==='theme').control.setValue(settings.theme);
    },
    reset(){
      Object.assign(settings,initial,{theme:document.documentElement.dataset.theme});
      name.setCustomValidity('');
      syncControls();
      card.hidden=false;
      selectSection('personal');
    }
  };
}

document.addEventListener('DOMContentLoaded',()=>{
  const previewCard=document.getElementById('personal-card-example');
  const preview=wirePersonalCard(previewCard,{preview:true});
  const avatar=document.getElementById('account-menu-toggle');
  document.body.insertAdjacentHTML('beforeend',avatarMenuMarkup());
  const menu=document.getElementById('avatar-menu');
  menu.hidden=true;
  menu.classList.add('ds-avatar-menu-floating');
  const dialog=document.createElement('dialog');
  dialog.id='personal-card-dialog';
  dialog.className='ds-modal-dialog ds-personal-dialog';
  dialog.setAttribute('aria-label','个人卡片');
  document.body.append(dialog);
  dialog.innerHTML=personalCardMarkup({id:'personal-card-active'});
  const personal=wirePersonalCard(dialog.firstElementChild);
  let returnFocus=avatar;

  function refreshAvatar() {
    const signedIn=hasDemoLogin();
    avatar.setAttribute('aria-label',signedIn?'打开头像菜单':'登录 Andora');
    if(signedIn){
      avatar.setAttribute('aria-haspopup','menu');
      avatar.setAttribute('aria-controls',menu.id);
      avatar.setAttribute('aria-expanded',String(!menu.hidden));
    }else{
      for(const name of ['aria-haspopup','aria-controls','aria-expanded'])avatar.removeAttribute(name);
    }
  }
  refreshAvatar();

  function positionMenu() {
    const bounds=avatar.getBoundingClientRect();
    menu.style.left=Math.max(8,Math.min(bounds.right-menu.offsetWidth,innerWidth-menu.offsetWidth-8))+'px';
    menu.style.top=Math.max(8,Math.min(bounds.bottom+6,innerHeight-menu.offsetHeight-8))+'px';
  }
  function closeMenu(focus=false) {
    menu.hidden=true;
    if(avatar.hasAttribute('aria-haspopup'))avatar.setAttribute('aria-expanded','false');
    if(focus)avatar.focus({preventScroll:true});
  }
  function openMenu(focus=false,last=false) {
    menu.hidden=false;
    avatar.setAttribute('aria-expanded','true');
    positionMenu();
    if(focus)menu.querySelectorAll('[role="menuitem"]')[last?3:0].focus();
  }
  function openPersonal(selected='personal',trigger=avatar) {
    returnFocus=trigger;
    closeMenu();
    personal.refreshTheme();
    if(!dialog.open){
      personal.selectSection(selected);
      dialog.showModal();
    }
    personal.selectSection(selected,{focus:true});
  }
  function activateAvatar(focus=false,last=false) {
    if(!hasDemoLogin()){
      openLoginForAvatar(()=>openMenu(true,last));
    }else if(menu.hidden||focus){
      openMenu(focus,last);
    }else{
      closeMenu();
    }
  }
  avatar.addEventListener('click',()=>activateAvatar());
  avatar.addEventListener('keydown',event=>{
    if(['ArrowDown','ArrowUp'].includes(event.key)){event.preventDefault();activateAvatar(true,event.key==='ArrowUp');}
  });
  menu.addEventListener('keydown',event=>{
    const items=[...menu.querySelectorAll('[role="menuitem"]')],index=items.indexOf(document.activeElement);
    const target={ArrowDown:(index+1)%items.length,ArrowUp:(index+items.length-1)%items.length,Home:0,End:items.length-1}[event.key];
    if(target!==undefined){event.preventDefault();items[target].focus();}
    if(event.key==='Escape'){event.preventDefault();closeMenu(true);}
  });
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!menu.hidden){event.preventDefault();closeMenu(true);}});
  document.addEventListener('pointerdown',event=>{if(!menu.hidden&&!menu.contains(event.target)&&!avatar.contains(event.target))closeMenu();});
  document.addEventListener('focusin',event=>{if(!menu.hidden&&!menu.contains(event.target)&&!avatar.contains(event.target))closeMenu();});
  window.addEventListener('resize',()=>{if(!menu.hidden)positionMenu();});
  document.addEventListener('click',event=>{
    const action=event.target.closest('[data-account-action]');
    if(action){
      const key=action.dataset.accountAction;
      if(key==='personal'||key==='settings')openPersonal(key,action.closest('.ds-avatar-menu-floating')?avatar:action);
      else if(key==='messages'){closeMenu();openMessagesPage();}
      else if(menu.contains(action)){
        setDemoLogin(false);
        closeMenu();
        refreshAvatar();
        avatar.focus({preventScroll:true});
        toast('已退出登录（示例）');
      }else{
        toast('退出登录（示例）');
      }
      return;
    }
    const editProfile=event.target.closest('[data-profile-edit]');
    if(editProfile){
      const card=editProfile.closest('.ds-personal-card');
      if(!card)openPersonal('personal',editProfile);
      (card??dialog).querySelector('[data-profile-form] input').focus();
      return;
    }
    const trigger=event.target.closest('[data-personal-open]');
    if(trigger){openPersonal('personal',trigger);return;}
    if(event.target.closest('[data-profile-reset]')){preview.reset();return;}
    const close=event.target.closest('[data-profile-close]');
    if(close){
      closeActiveSelect();
      if(dialog.contains(close))dialog.close();
      else previewCard.hidden=true;
      return;
    }
    const destination=event.target.closest('[data-profile-view]');
    if(destination){
      if(dialog.open)dialog.close();
      showContentView(destination.dataset.profileView);
    }
  });
  dialog.addEventListener('click',event=>{
    if(event.target!==dialog)return;
    const rect=dialog.getBoundingClientRect();
    if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();
  });
  dialog.addEventListener('close',()=>{
    closeActiveSelect();
    if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});
  });
  window.dsProfile={open:openPersonal,close:()=>dialog.close(),closeMenu,refreshAvatar};
});
