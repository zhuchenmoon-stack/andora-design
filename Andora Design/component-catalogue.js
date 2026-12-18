'use strict';

const catalogueAssetBase=document.currentScript?.dataset.assetBase??'assets/';
function catalogueAssetURL(file) {
  return `${catalogueAssetBase}${file}.svg`;
}

const copyButtonFeedback=new WeakMap();

function showCopyButtonSuccess(button) {
  const icon=button.querySelector('img');
  if(!icon?.getClientRects().length)return;
  const active=copyButtonFeedback.get(button);
  clearTimeout(active?.timer);
  const state=active??{
    source:icon.getAttribute('src'),width:icon.style.width,height:icon.style.height
  };
  if(!active){
    const {width,height}=getComputedStyle(icon);
    icon.style.width=width;
    icon.style.height=height;
    icon.src=catalogueAssetURL(checkIconAsset);
    button.setAttribute('data-copy-succeeded','');
  }
  state.timer=setTimeout(()=>{
    icon.setAttribute('src',state.source);
    icon.style.width=state.width;
    icon.style.height=state.height;
    button.removeAttribute('data-copy-succeeded');
    copyButtonFeedback.delete(button);
  },2000);
  copyButtonFeedback.set(button,state);
}

async function copyButtonText(button,text,{fallback=false}={}) {
  try{
    await navigator.clipboard.writeText(text);
  }catch(error){
    if(!fallback)throw error;
    const doc=button.ownerDocument;
    const buffer=doc.createElement('textarea');
    buffer.className='clipboard-buffer';
    buffer.value=text;
    (button.closest('dialog')??doc.body).append(buffer);
    try{
      buffer.select();
      if(!doc.execCommand('copy'))throw error;
    }finally{
      buffer.remove();
      button.focus({preventScroll:true});
    }
  }
  showCopyButtonSuccess(button);
}

// A quiet gallery: one live specimen, its caption, and disabled variants below.
const emptyArtworkExamples=[
  ['search','搜索内容为空','1034:1280'],
  ['messages','暂无消息','1034:1319'],
  ['content','暂无内容','1034:1342'],
  ['data','暂无数据','1034:1373'],
  ['network','网络异常','1034:1404'],
  ['permission','暂无权限','1034:1431']
];
const cataloguePagesWithRail={components:'通用组件目录','data-display':'内容展示目录'};
const dataDisplayCards=new Set([
  'data-button','tags','icon-tags','table-actions','table','scroll-table','batch-table','table-bulk',
  'small-value','chart-tooltip','code-container','content-card','event-timeline','info-bar','important-info-bar','tool-entry-card','personal-card','accordion','list','description-list','settings-list',
  'left-label-form','top-label-form','empty-artwork','multi-select-list','title-description'
]);
const agentCards=new Set(['xiaoyi-states','ai-conversation','ai-result-card']);
function componentCataloguePage(id) {
  if(agentCards.has(id))return 'agent-components';
  return dataDisplayCards.has(id)?'data-display':'components';
}
const sections = [
  {id:'text-button',title:'文字按钮',node:'241:2824',kind:'button',type:'text-button',label:'文字按钮',leadingIcon:{node:'476:3223',asset:'image-upload/0ac39'}},
  {id:'background-button',title:'背景按钮',node:'421:1127',kind:'button',type:'background-button',label:'背景按钮',smallLabel:'导出',smallDisabled:false},
  {id:'buttons',title:'按钮',node:'126:770',kind:'button',type:'regular',label:'按钮'},
  {id:'primary-button',title:'主要按钮',node:'241:2703',kind:'button',type:'primary',label:'按钮'},
  {id:'inverse-button',title:'反白按钮',node:'334:3290',kind:'button',type:'inverse',label:'按钮',smallDisabled:false},
  {id:'caution-button',title:'谨慎按钮',node:'334:3317',kind:'button',type:'caution',label:'删除',smallDisabled:false},
  {id:'icon-primary',title:'图标主要按钮',node:'241:2733',kind:'button',type:'primary left-icon',label:'运行',icon:'icons/7d3bd'},
  {id:'icon-label',title:'图标按钮',node:'126:800',kind:'button',type:'left-icon',label:'运行',icon:'icons/43cc1'},
  {id:'data-button',title:'数据按钮',node:'542:1924',kind:'data-button'},
  {id:'text-icon',title:'带图标文字按钮',node:'241:2840',kind:'button',type:'text-button text-right',label:'文字按钮',icon:'inside-stroke/b3b88',variants:{leftIcon:'542:1957'}},
  {id:'dropdown',title:'下拉按钮',node:'241:2798',kind:'button',type:'right-icon',label:'按钮',icon:'inside-stroke/1053d',aliases:['下拉操作框','无图标'],variants:{noIcons:'341:1105'}},
  {id:'split-button',title:'带更多选项的按钮',node:'520:6421',kind:'split-button'},
  {id:'bottom-button-group',title:'底部按钮组合',node:'697:6736',kind:'bottom-button-group'},
  {id:'small-icon',title:'小图标按钮',node:'241:2754',kind:'button',type:'icon-button',label:'收起侧边栏',icon:'inside-stroke/695e0'},
  {id:'large-icon',title:'大图标按钮',node:'241:2776',kind:'button',type:'icon-button large',label:'搜索',icon:'inside-stroke/9c030'},
  {id:'input',title:'输入框',node:'542:1592',kind:'input',variants:{default:'542:1593',disabled:'542:1605',steppers:'680:6710',stepHover:'680:6733'}},
  {id:'search',title:'输入框-左侧图标',node:'542:1609',kind:'input',aliases:['带图标输入框','搜索框'],variants:{default:'542:1610',disabled:'542:1635'}},
  {id:'textarea',title:'文本域',node:'671:6349',kind:'textarea',aliases:['多行输入框'],variants:{default:'671:6348',typing:'671:6360',limited:'676:6367'}},
  {id:'verification-code',title:'验证码输入',node:'676:6536',kind:'verification',aliases:['数字验证码','OTP'],variants:{default:'676:6535',typing:'676:6537',filled:'676:6549'}},
  {id:'number',title:'数字输入框',node:'126:708',kind:'number'},
  {id:'slider',title:'滑动条',node:'680:6619',kind:'slider',aliases:['滑块','范围选择'],variants:{single:'680:6601',hover:'686:1259',range:'686:1271',withInput:'686:1278'}},
  {id:'checkbox',title:'多选框',node:'314:690',kind:'choice'},
  {id:'risk-filter',title:'带数字的筛选',node:'381:3578',kind:'risk-filter',aliases:['风险筛选']},
  {id:'select',title:'下拉选择框',node:'542:2429',kind:'select'},
  {id:'image-upload',title:'上传图片',node:'357:3036',kind:'image-upload'},
  {id:'file-upload',title:'上传文件',node:'363:3421',kind:'file-upload'},
  {id:'time-select',title:'时间选择下拉框',node:'300:729',kind:'time-select',aliases:['时间选择框']},
  {id:'notifications',title:'通知',node:'542:2837',kind:'notifications'},
  {id:'info-bar',title:'信息条',node:'542:3940',kind:'info-bar'},
  {id:'important-info-bar',title:'重要信息条',node:'775:4548',kind:'important-info-bar'},
  {id:'radio',title:'单选框',node:'125:629',kind:'choice'},
  {id:'switch',title:'开关',node:'241:3602',kind:'switch'},
  {id:'side-navigation',title:'侧边导航',node:'542:1679',kind:'navigation',aliases:['一级导航','二级导航']},
  {id:'tabs',title:'选项卡',node:'241:2909',kind:'tabs'},
  {id:'underline-tabs',title:'描边选项卡',node:'488:2092',kind:'underline-tabs'},
  {id:'top-filters',title:'单选/多选-顶部筛选',node:'542:3254',kind:'top-filters'},
  {id:'header-examples',title:'Header 页眉',node:'930:1116',kind:'header-examples'},
  {id:'xiaoyi-states',title:'小易 · 智能体形象',node:'1015:3509',kind:'xiaoyi-states'},
  {id:'breadcrumbs',title:'面包屑',node:'349:2737',kind:'breadcrumbs'},
  {id:'steps',title:'步骤条',node:'962:4285',kind:'steps',variants:{default:'962:4284',description:'962:4286'}},
  {id:'vertical-steps',title:'纵向步骤条',node:'698:7659',kind:'vertical-steps',variants:{default:'698:7296',failed:'701:4036'}},
  {id:'pagination',title:'翻页器',node:'201:418',kind:'pagination'},
  {id:'code-container',title:'SPL 语句容器',node:'175:499',kind:'code-container',aliases:['SPL语句容器','代码容器']},
  {id:'content-card',title:'内容卡片容器',node:'228:1394',kind:'content-card'},
  {id:'event-timeline',title:'事件时间线',node:'881:6967',kind:'event-timeline',variants:{default:'881:6966',problem:'881:6968'}},
  {id:'accordion',title:'折叠面板',node:'542:4064',kind:'accordion'},
  {id:'list',title:'列表',node:'542:4174',kind:'list'},
  {id:'description-list',title:'描述列表',node:'617:4483',kind:'description-list'},
  {id:'settings-list',title:'设置列表',node:'610:3894',kind:'settings-list'},
  {id:'multi-select-list',title:'多选列表',node:'697:5134',kind:'multi-select-list'},
  {id:'title-description',title:'标题+描述',node:'697:5154',kind:'title-description'},
  {id:'left-label-form',title:'左标表单列',node:'656:4027',kind:'grid-form',formLayout:'left',variants:{error:'666:6064'}},
  {id:'top-label-form',title:'上标题表单',node:'656:4476',kind:'grid-form',formLayout:'top',variants:{error:'666:6200'}},
  {id:'anchor',title:'锚点',node:'524:7534',kind:'anchor'},
  {id:'tool-entry-card',title:'卡片入口',node:'476:3547',kind:'tool-entry-card',aliases:['工具卡片','检索小工具']},
  {id:'small-value',title:'小单值',node:'247:5840',kind:'small-value'},
  {id:'chart-tooltip',title:'tooltip-图表',node:'247:6115',kind:'chart-tooltip'},
  {id:'general-tooltip-example',title:'tooltip-通用',node:'344:1423',kind:'general-tooltip'},
  {id:'tags',title:'标签',node:'775:5478',kind:'tag',aliases:['TAG']},
  {id:'icon-tags',title:'带图标标签',node:'542:1973',kind:'icon-tag',aliases:['TAG-带ICON','TAG-带 ICON']},
  {id:'table-actions',title:'表格内按钮',node:'149:398',kind:'table-actions'},
  {id:'table',title:'表格',node:'542:2099',kind:'table'},
  {id:'scroll-table',title:'滚动表格',node:'241:3087',kind:'table'},
  {id:'batch-table',title:'表格 · 批量选择',node:'314:941',kind:'batch-table'},
  {id:'table-bulk',title:'表格批量操作',node:'205:513',kind:'table-bulk'},
  {id:'modals',title:'弹窗',node:'241:2945',kind:'modal'},
  {id:'drawer',title:'侧栏示例',node:'375:2292',kind:'drawer',aliases:['侧栏抽屉']},
  {id:'avatar-dropdown',title:'头像下拉框',node:'645:2293',kind:'avatar-dropdown'},
  {id:'personal-card',title:'个人卡片',node:'330:2863',kind:'personal-card'},
  {id:'confirmation',title:'对话框',node:'608:2825',kind:'confirmation'},
  {id:'ai-conversation',title:'AI 对话框',node:'542:3478',kind:'ai-conversation'},
  {id:'ai-result-card',title:'AI 结果卡片',node:'542:3991',kind:'ai-result-card'},
  {id:'empty-artwork',title:'空状态',node:'1034:1454',kind:'empty-artwork',aliases:['缺省图标',...emptyArtworkExamples.map(([,title])=>title)]}
];
function renderSidebarNavItem(label,icon,attributes='',{example=false,chevron=false}={}) {
  const artwork=icon?`<span class="nav-icon">${specimenAsset(icon,'text-secondary')}</span>`:'';
  const arrow=chevron?specimenAsset('home/12eeb','icon-canvas','nav-chevron'):'';
  return `<button type="button" class="nav-item${icon?'':' secondary-nav'}${example?' specimen-nav':''}" ${attributes}>${artwork}<span>${escapeHTML(label)}</span>${arrow}<span class="ds-data-card-background" aria-hidden="true"></span></button>`;
}
function renderEmptyArtwork(name) {
  const lightFile=name==='search'?'search-light':name;
  const artwork=[['light',lightFile],['dark',`${name}-dark`]].map(([theme,file])=>
    `<img src="assets/empty-artwork/${file}.svg" data-preview-theme="${theme}" data-ink="none" alt="" loading="lazy">`).join('');
  return `<div class="ds-empty-artwork" aria-hidden="true">${artwork}</div>`;
}
function renderToolEntryCard({title,description,illustration,artworkSources,icon,attributes='',hover=false,demo=false,node=hover?'476:3548':'476:3546'}) {
  const art=illustration||artworkSources?['light','dark'].map(theme=>{
    const asset=artworkSources?.[theme]??`tool-entry-card/${illustration}${theme==='dark'?'-dark':''}.svg`;
    return `<img src="assets/${escapeHTML(asset)}" alt="" width="80" height="80" data-ink="none" data-preview-theme="${theme}">`;
  }).join(''):'';
  const iconMarkup=!art&&icon?specimenAsset(icon):'';
  return `<button type="button" class="ds-tool-entry" data-node-id="${escapeHTML(node)}"${hover?' data-state="hover"':''}${demo?` data-demo-action="${escapeHTML(title)}"`:''}${attributes?` ${attributes}`:''}>
    <span class="ds-tool-entry-art${art?'':' is-placeholder'}${iconMarkup?' has-icon':''}" aria-hidden="true">${art||iconMarkup}</span>
    <span class="ds-tool-entry-copy">
      <span class="ds-tool-entry-heading"><span class="ds-tool-entry-title">${escapeHTML(title)}</span>${specimenAsset('tool-entry-card/922fe','text-primary','ds-tool-entry-arrow')}</span>
      ${description?`<span class="ds-tool-entry-description">${escapeHTML(description)}</span>`:''}
    </span>
  </button>`;
}
function renderToolEntryCardExamples() {
  return renderToolEntryCard({title:'检索小工具',description:'这里是工具介绍'.repeat(4),demo:true});
}
function renderBottomButtonGroup({small=false,description='',node='',demo=false,label,buttons}={}) {
  const size=small?'28px':'32px';
  const groupLabel=label??(description?`${size}，带左侧说明`:`${size}，按钮右对齐`);
  const controls=buttons??(
    catalogueButton({title:'取消',label:'取消',type:'regular'},false,small,{demo})+
    catalogueButton({title:'确认',label:'确认',type:'primary'},false,small,{demo})
  );
  return `<div class="ds-bottom-actions" role="group" aria-label="${escapeHTML(groupLabel)}"${node?` data-node-id="${escapeHTML(node)}"`:''}>
    ${description?`<p class="ds-bottom-actions-description">${escapeHTML(description)}</p>`:''}
    <div class="ds-bottom-actions-buttons">${controls}</div>
  </div>`;
}
function renderBottomButtonGroupExamples() {
  const variants=[
    {node:'697:6735'},
    {node:'697:6737',small:true},
    {node:'697:6746',description:'请确认选择'}
  ];
  return `<div class="bottom-button-group-examples">${variants.map(variant=>renderBottomButtonGroup({...variant,demo:true})).join('')}</div>`;
}
function renderSplitButton({label,node,small=false,demo=false}) {
  const action=catalogueButton({title:label,label,type:'regular ds-split-button-action'},false,small,{demo,labelSlot:true});
  const more=catalogueButton({title:'更多选项',label:'',type:'regular ds-split-button-more',icon:'split-button/6716e',ink:'text-primary'},false,small,{demo:false,menu:demo?'split':undefined});
  return `<div class="ds-split-button" role="group" aria-label="${escapeHTML(label)}${small?'（28px）':''}"${node?` data-node-id="${escapeHTML(node)}"`:''}>${action}${more}</div>`;
}
function wireActionMenuExamples() {
  const items=[
    {id:'pin',label:'置顶',icon:'icons/b594d'},
    {id:'rename',label:'重命名',icon:'icons/a2f02',separatorBefore:true},
    {id:'copy',label:'复制',icon:'icons/4b33a',children:[
      {id:'copy-png',label:'复制为PNG'}, {id:'copy-svg',label:'复制为SVG'},
      {id:'copy-style',label:'复制样式'}, {id:'copy-only',label:'仅复制'}
    ]},
    {id:'share',label:'分享',icon:'icons/edfe8'},
    {id:'delete',label:'删除',icon:'icons/d13d7',danger:true,separatorBefore:true}
  ];
  const flatItems=items.map(({id,label,separatorBefore,danger})=>({id,label,separatorBefore,danger}));
  $$('[data-action-menu-demo]').forEach(trigger=>{
    const variant=trigger.dataset.actionMenuDemo;
    const split=variant==='split';
    createActionMenu(trigger,{
      items:split?flatItems:items,
      compact:variant==='compact'||split,
      onAction:item=>toast(`${item.label} · 已选择`)
    });
  });
}
function wireCatalogueVerification(field) {
  const input=$('input',field),cells=$$('.catalogue-verification-cell',field);
  let displayed,pendingEdit,composition;
  const selection=()=>({value:input.value,start:input.selectionStart,end:input.selectionEnd});
  function sync() {
    if(composition)return;
    const digits=verificationDigits(input.value);
    if(digits!==input.value){
      const caret=verificationDigits(input.value.slice(0,input.selectionStart)).length;
      input.value=digits;
      input.setSelectionRange(caret,caret);
    }
    const focused=input===document.activeElement;
    const start=input.selectionStart??0;
    cells.forEach((cell,index)=>{
      if(displayed!==digits)cell.innerHTML=verificationDigitIcon(digits[index]);
      cell.toggleAttribute('data-active',focused&&index===Math.min(start,cells.length-1));
    });
    displayed=digits;
  }
  function overwrite(text,edit=selection()) {
    const digits=verificationDigits(text??'');
    if(!digits){
      if(input.value!==edit.value){
        input.value=edit.value;
        input.setSelectionRange(edit.start,edit.end);
      }
      return false;
    }
    const start=digits.length===verificationCodeLength?0:Math.min(edit.start,verificationCodeLength-1);
    const insert=digits.slice(0,verificationCodeLength-start);
    const next=start+insert.length;
    input.value=edit.value.slice(0,start)+insert+edit.value.slice(Math.max(edit.end,next));
    input.setSelectionRange(next,next);
    return true;
  }
  const notifyInput=()=>input.dispatchEvent(new Event('input',{bubbles:true}));
  input.addEventListener('keydown',event=>{
    if(!event.isComposing&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&event.key.length===1&&!verificationDigits(event.key))event.preventDefault();
  });
  input.addEventListener('beforeinput',event=>{
    if(input.readOnly||input.disabled||composition||event.isComposing||!event.inputType?.startsWith('insert')||event.data==null)return;
    if(!event.cancelable){
      pendingEdit={...selection(),text:event.data};
      return;
    }
    event.preventDefault();
    if(overwrite(event.data))notifyInput();
  });
  input.addEventListener('input',event=>{
    if(event.isComposing||composition)return;
    if(pendingEdit){
      const edit=pendingEdit;
      pendingEdit=null;
      overwrite(edit.text,edit);
    }
    sync();
  });
  input.addEventListener('compositionstart',()=>{composition=selection();});
  input.addEventListener('compositionend',event=>{
    if(!composition)return;
    const edit=composition;
    composition=null;
    if(overwrite(event.data,edit))notifyInput();
    else sync();
  });
  ['focus','blur','keyup','select','change'].forEach(type=>input.addEventListener(type,sync));
  field.addEventListener('pointerdown',event=>{
    if(event.button!==0||input.disabled)return;
    event.preventDefault();
    input.focus({preventScroll:true});
    const index=cells.indexOf(event.target.closest('.catalogue-verification-cell'));
    if(index>=0){
      const start=Math.min(index,input.value.length);
      input.setSelectionRange(start,Math.min(start+1,input.value.length));
    }
    sync();
  });
  input.addEventListener('paste',event=>{
    if(input.readOnly||input.disabled||!event.clipboardData)return;
    event.preventDefault();
    if(overwrite(event.clipboardData.getData('text/plain')))notifyInput();
  });
  sync();
}
function wireCatalogueTextarea(field) {
  const input=$('textarea',field);
  const counter=$('.catalogue-textarea-count',field);
  const needsFallback=field.hasAttribute('data-auto-grow')&&!CSS.supports('field-sizing','content');
  const syncHeight=()=>{
    if(!needsFallback||!input.clientWidth)return;
    input.style.height='auto';
    input.style.height=`${input.scrollHeight}px`;
  };
  if(needsFallback){
    let lastWidth;
    new ResizeObserver(([{contentRect}])=>{
      if(contentRect.width===lastWidth)return;
      lastWidth=contentRect.width;
      syncHeight();
    }).observe(input);
  }
  if(needsFallback||counter){
    const sync=()=>{
      if(counter)counter.textContent=`${input.value.length}/${input.maxLength}`;
      syncHeight();
    };
    input.addEventListener('input',sync);
    sync();
  }
  const handle=$('.catalogue-textarea-resize',field);
  if(handle)wireResizeHandle(handle,{target:field,direction:'height',resize:(_width,height)=>{
    field.style.setProperty('--textarea-height',`${height}px`);
    syncHeight();
  }});
}
function wirePasswordField(field) {
  const input=$('input',field),toggle=$('.catalogue-reveal',field);
  toggle.addEventListener('click',()=>{
    const shown=input.type==='password';
    input.type=shown?'text':'password';
    toggle.setAttribute('aria-pressed',String(shown));
    toggle.setAttribute('aria-label',shown?'隐藏密码':'显示密码');
    $('img',toggle).src=`assets/${shown?passwordRevealIcons.shown:passwordRevealIcons.hidden}.svg`;
  });
}
function catalogueNumber({id='',label='分钟',required=false}={}) {
  return `<label class="field number-field" data-tooltip-anchor data-name="输入框-带标签-默认"><input${id?` id="${escapeHTML(id)}"`:''} type="number" step="1" min="0" aria-label="${escapeHTML(label)}" value="0"${required?' required':''}>${catalogueSteppers('分钟')}<span class="number-addon">分钟</span></label>`;
}
function catalogueSlider({label,node,hoverNode,min=0,max=100,value,lower,withInput=false}) {
  const thumb=(name,current)=>`<div class="ds-slider-thumb">
    <input type="range" min="${min}" max="${max}" step="1" value="${current}" aria-label="${escapeHTML(name)}">
    <div class="ds-slider-value" aria-hidden="true">${renderGeneralTooltip(String(current),undefined,'top')}</div>
  </div>`;
  const number=withInput?catalogueField('number',false,{label:'滑动条数值',value,min,max,node:'682:6752'}):'';
  return `<div class="ds-slider"${withInput?' data-with-input':''} data-node-id="${escapeHTML(node)}"${hoverNode?` data-hover-node-id="${escapeHTML(hoverNode)}"`:''} role="group" aria-label="${escapeHTML(label)}">
    <div class="ds-slider-track"><div class="ds-slider-scale">
      ${lower===undefined?'':thumb('范围下限',lower)}${thumb(lower===undefined?label:'范围上限',value)}
    </div></div>${number}
  </div>`;
}
function wireCatalogueSlider(slider) {
  const track=$('.ds-slider-track',slider), scale=$('.ds-slider-scale',slider);
  const thumbs=$$('.ds-slider-thumb',slider), ranges=thumbs.map(thumb=>$('input',thumb));
  const upper=ranges.at(-1), lower=ranges.length===2?ranges[0]:null;
  const number=$('.catalogue-field-number > input',slider);
  const min=Number(upper.min),max=Number(upper.max);
  const percent=value=>(value-min)/(max-min)*100;
  let drag;
  function sync(source) {
    if(lower){
      if(source===lower&&lower.valueAsNumber>upper.valueAsNumber)lower.value=upper.value;
      if(source===upper&&upper.valueAsNumber<lower.valueAsNumber)upper.value=lower.value;
      lower.setAttribute('aria-valuemax',upper.value);
      upper.setAttribute('aria-valuemin',lower.value);
    }
    scale.style.setProperty('--slider-start',`${percent(lower?lower.valueAsNumber:min)}%`);
    scale.style.setProperty('--slider-end',`${percent(upper.valueAsNumber)}%`);
    ranges.forEach((range,index)=>{
      thumbs[index].style.setProperty('--slider-position',`${percent(range.valueAsNumber)}%`);
      $('.ds-general-tooltip-text',thumbs[index]).textContent=range.value;
    });
    if(number&&source!==number)number.value=upper.value;
  }
  function setRange(range,value) {
    range.value=String(value);
    range.dispatchEvent(new Event('input',{bubbles:true}));
  }
  ranges.forEach(range=>range.addEventListener('input',()=>sync(range)));
  if(number){
    number.addEventListener('input',()=>{
      if(!number.value||!number.validity.valid)return;
      upper.value=number.value;
      sync(number);
    });
    number.addEventListener('change',()=>{
      const value=number.valueAsNumber;
      if(Number.isFinite(value))setRange(upper,Math.min(max,Math.max(min,Math.round(value))));
      else number.value=upper.value;
    });
    number.addEventListener('blur',()=>{number.value=upper.value;});
  }
  function valueAt(x) {
    const {left,width}=scale.getBoundingClientRect();
    return Math.min(max,Math.max(min,Math.round(min+(x-left)/width*(max-min))));
  }
  function selectThumb(index) {
    drag.index=index;
    thumbs[index].setAttribute('data-dragging','');
    ranges[index].focus({preventScroll:true});
  }
  track.addEventListener('pointerdown',event=>{
    if(event.button!==0||drag)return;
    const hit=thumbs.indexOf(event.target.closest('.ds-slider-thumb'));
    const target=valueAt(event.clientX);
    const index=ranges.length===1?0:Math.abs(target-lower.valueAsNumber)<Math.abs(target-upper.valueAsNumber)?0:1;
    const {left,width}=scale.getBoundingClientRect();
    const offset=hit<0?0:event.clientX-left-width*percent(ranges[hit].valueAsNumber)/100;
    drag={id:event.pointerId,index:null,offset,initial:ranges.map(range=>range.value)};
    track.setPointerCapture(event.pointerId);
    event.preventDefault();
    if(hit>=0&&lower&&lower.value===upper.value)return;
    selectThumb(hit<0?index:hit);
    if(hit<0)setRange(ranges[index],target);
  });
  track.addEventListener('pointermove',event=>{
    if(drag?.id!==event.pointerId)return;
    const target=valueAt(event.clientX-drag.offset);
    if(drag.index===null){
      if(target===upper.valueAsNumber)return;
      selectThumb(target<upper.valueAsNumber?0:1);
    }
    setRange(ranges[drag.index],target);
  });
  track.addEventListener('pointerup',event=>{
    if(drag?.id!==event.pointerId||drag.index===null)return;
    const thumb=thumbs[drag.index];
    thumb.setAttribute('data-retained','');
    track.ownerDocument.addEventListener('pointerdown',()=>thumb.removeAttribute('data-retained'),{capture:true,once:true});
  });
  track.addEventListener('lostpointercapture',event=>{
    if(drag?.id!==event.pointerId)return;
    const {index,initial}=drag;
    drag=null;
    if(index===null)return;
    thumbs[index].removeAttribute('data-dragging');
    if(ranges[index].value!==initial[index])ranges[index].dispatchEvent(new Event('change',{bubbles:true}));
  });
  sync();
}
function catalogueChoice(kind,{disabled=false,checked=false,label='选项',description='',id='',name='',mixed=false,value,artwork,suffix=''}={}) {
  const radio=kind==='radio';
  const art=artwork??(radio?`<img class="choice-default" src="assets/7034e.svg" alt=""><img class="choice-hover" src="assets/1b1e4.svg" alt=""><img class="choice-disabled" src="assets/1b1e4.svg" alt=""><img class="choice-checked" src="assets/b3e56.svg" alt=""><img class="choice-checked-disabled" src="assets/2e410.svg" alt="">`:['unchecked','mixed','checked','checked-disabled'].map(checkboxMark).join(''));
  const mark=art?`<span class="choice-art" aria-hidden="true">${art}</span>`:'';
  const title=`<span>${escapeHTML(label)}</span>`;
  const copy=description?`<span class="choice-copy">${title}<span class="choice-description">${escapeHTML(description)}</span></span>`:title;
  return `<label class="choice-control ${radio?'radio-control':'checkbox-control'}"><input type="${kind}"${id?` id="${escapeHTML(id)}"`:''}${mixed?' data-mixed="true"':''}${name?` name="${escapeHTML(name)}"`:''}${value===undefined?'':` value="${escapeHTML(value)}"`}${disabled?' disabled':''}${checked?' checked':''}>${mark}${copy}${suffix}</label>`;
}
function renderRiskFilter(options,{name='risk-level',label='风险筛选',horizontal=false,node='381:3578'}={}) {
  const selected=Math.max(0,options.findIndex(option=>option.checked));
  return `<div class="ds-risk-filter${horizontal?' ds-risk-filter--horizontal':''}" role="radiogroup" aria-label="${escapeHTML(label)}" data-node-id="${escapeHTML(node)}">${options.map((option,index)=>catalogueChoice('radio',{
    label:option.label, name, value:option.value, checked:index===selected, artwork:'',
    suffix:`<strong class="ds-risk-count">${escapeHTML(option.count)}</strong><span class="ds-data-card-background" aria-hidden="true"></span>`
  })).join('')}</div>`;
}
function catalogueContentCard({
  title='这里是小标题',titleId,headingLevel=3,titlePrefix='',titleSuffix='',
  actions=catalogueTabs({labels:['今日','本周'],label:'内容时间范围',small:true,node:'228:1383'}),
  body='<div class="content-card-placeholder">内容区域</div>',className='',node='228:1394',id,kind
}={}) {
  const element=titleId?'section':'div';
  const heading=headingLevel===2?'h2':'h3';
  const headingId=titleId?escapeHTML(titleId):'';
  const headingContent=titlePrefix||titleSuffix
    ?`${titlePrefix}<span>${escapeHTML(title)}</span>${titleSuffix}`
    :escapeHTML(title);
  return `<${element} class="ds-content-card ${escapeHTML(className)}"${id?` id="${escapeHTML(id)}"`:''}${kind?` data-kind="${escapeHTML(kind)}"`:''} data-node-id="${escapeHTML(node)}"${headingId?` aria-labelledby="${headingId}"`:''}>
    <header class="ds-content-card-header"><${heading}${headingId?` id="${headingId}"`:''}>${headingContent}</${heading}>${actions}</header>
    <div class="ds-content-card-body">${body}</div>
  </${element}>`;
}
function renderEventTimeline(events,{label='事件时间线',node}={}) {
  const variantNode=node??(events.some(event=>event.problem)?'881:6968':'881:6966');
  const items=events.map(({time,dateTime,title,description,problem=false})=>{
    const stamp=escapeHTML(time);
    const timestamp=dateTime?`<time datetime="${escapeHTML(dateTime)}">${stamp}</time>`:`<span>${stamp}</span>`;
    const marker=specimenAsset(problem?'event-timeline/problem-node':'event-timeline/node','none');
    return `<li class="ds-event-timeline-item"${problem?' data-state="problem"':''}>
      <div class="ds-event-timeline-rail" aria-hidden="true"><span class="ds-event-timeline-marker">${marker}</span></div>
      <div class="ds-event-timeline-copy">
        ${timestamp}
        <strong>${problem?'<span class="visually-hidden">问题节点：</span>':''}${escapeHTML(title)}</strong>
        ${description?`<p>${escapeHTML(description)}</p>`:''}
      </div>
    </li>`;
  }).join('');
  return `<div class="ds-event-timeline" role="region" aria-label="${escapeHTML(label)}" tabindex="0" data-node-id="${escapeHTML(variantNode)}">
    <ol role="list">${items}</ol>
  </div>`;
}
function renderEventTimelineExamples(variants) {
  const events=['第一个名称','第二个名称','第三个名称'].map(title=>({
    title,time:'2026.12.12 17:08:11',dateTime:'2026-12-12T17:08:11',description:'这里是说明文字'.repeat(5)
  }));
  const problemEvents=[events[0],{...events[1],problem:true},events[2]];
  const examples=[['默认',variants.default,events],['含有问题节点',variants.problem,problemEvents]];
  return `<div class="event-timeline-examples">${examples.map(([caption,node,entries])=>`
    <figure>
      <figcaption>${caption}</figcaption>
      ${renderEventTimeline(entries,{label:`${caption}事件时间线`,node})}
    </figure>`).join('')}</div>`;
}
function renderAccordion(items,{bordered=false,label='折叠面板',node}={}) {
  return `<div class="ds-accordion${bordered?' ds-accordion-bordered':''}" role="group" aria-label="${escapeHTML(label)}"${node?` data-node-id="${escapeHTML(node)}"`:''}>
    ${items.map(({title,summary,body,expanded=false})=>`<details class="ds-accordion-item"${expanded?' open':''}>
      <summary class="ds-accordion-trigger">
        ${specimenAsset('home/12eeb','icon-canvas','ds-accordion-icon-closed')}
        ${specimenAsset('accordion/e021e','icon-canvas','ds-accordion-icon-open')}
        ${summary??`<span>${escapeHTML(title)}</span>`}
      </summary>
      <div class="ds-accordion-content">${body}</div>
    </details>`).join('')}
  </div>`;
}
function renderAccordionExamples() {
  const title='这里是折叠面板'.repeat(5);
  const body=`<p>${'描述文字'.repeat(13)}</p>`;
  const borderless=[{title,body},{title,body}];
  const bordered=['第一行','这里是带边框的折叠面板','这里是带边框的折叠面板','这里是带边框的折叠面板','最后一行']
    .map(title=>({title,body}));
  return `<div class="accordion-examples">
    ${renderAccordion(borderless,{label:'无边框 · 收起',node:'542:4065'})}
    ${renderAccordion(bordered,{bordered:true,label:'带边框 · 收起',node:'542:4090'})}
  </div>`;
}
function renderMultiSelectList(items,{label='多选列表',node,name=label}={}) {
  const rows=items.map(({title,description,checked,disabled,node,value})=>({
    node,
    content:catalogueChoice('checkbox',{label:title,description,checked,disabled,name,value})
  }));
  return renderDataList([{rows}],{label,node,className:'ds-list--multiple'});
}
function renderMultiSelectListExample() {
  const title='这里是标题';
  const short='这里是描述这里是描述这';
  const long='这里是描述'.repeat(8)+'这里是描';
  return renderMultiSelectList([
    {title,description:short,node:'697:5143'},
    {title,description:'这里是描述'.repeat(5)+'这里',node:'697:5115'},
    {title,description:long,checked:true,node:'697:5110'},
    {title,description:short,node:'697:5105'},
    {title,description:long,node:'697:5120'},
    {title:'不带描述的选项',node:'697:5100'}
  ].map((item,index)=>({...item,value:String(index+1)})),{node:'697:5134'});
}
function renderTitleDescription({title,description,size=14,heading=false,node}={}) {
  const Title=heading?'h3':'p';
  return `<div class="ds-title-description${size===16?' ds-title-description--large':''}"${node?` data-node-id="${escapeHTML(node)}"`:''}>
    <${Title} class="ds-title-description-title">${escapeHTML(title)}</${Title}>
    <p class="ds-title-description-text">${escapeHTML(description)}</p>
  </div>`;
}
function renderTitleDescriptionExamples() {
  const examples=[14,16].map(size=>renderTitleDescription({
    size,
    title:`加粗标题${size}`,
    description:size===16?'加粗标题16的描述':'加粗标题的描述',
    node:size===16?'697:5155':'697:5153'
  })).join('');
  return `<div class="title-description-examples">${examples}</div>`;
}
function renderSettingsProfileButton() {
  const label='设置个人资料';
  return catalogueButton({title:label,label,type:'text-button text-right',icon:'home/12eeb'},false,true,{demo:false})
    .replace('<button ','<button data-profile-edit data-node-id="652:2350" ');
}
function renderSettingsListExample() {
  const monitorDescription='查看所有已设置的监控';
  const monitorAction=catalogueButton({title:'查看所有监控',label:'查看所有监控',type:'text-button text-right',icon:'home/12eeb'},false,true);
  const rows=[
    {node:'610:3768',text:'王怼怼',description:'wangdudiui8972@outlook.com',leading:'settings-avatar',trailing:renderSettingsProfileButton()},
    {node:'609:2934',text:'个人资料',trailing:catalogueButton({title:'导出',label:'导出',type:'background-button'},false,true)},
    {node:'610:3781',text:'监控节点',description:monitorDescription,trailing:monitorAction},
    {node:'659:4849',text:'监控节点',description:monitorDescription.repeat(6),trailing:monitorAction},
    {node:'610:3786',text:'系统主题',trailing:catalogueTabs({labels:['系统','浅色','深色'],label:'系统主题',small:true,node:'610:3822'})},
    {node:'610:3796',text:'PLUS会员续费',trailing:renderSplitButton({label:'去处理',node:'610:3833',small:true,demo:true})},
    {node:'611:4155',text:'系统通知',trailing:catalogueSwitch(false,false,{label:'系统通知'})},
    {node:'610:3791',text:'个人数据',trailing:catalogueButton({title:'删除个人数据',label:'删除',type:'caution'},false,true,{demo:false})},
    {node:'647:2335',text:'系统版本',trailingText:'39.1.02.1.0989'}
  ];
  return renderSettingsList([{title:'通用设置',rows}],{node:'610:3894'});
}
function wireDataList(frame) {
  const viewport=$('.ds-list-scroll',frame);
  viewport.setAttribute('data-overlay-scroll','');
  wireVerticalScrollbar(viewport,$('.ds-list-scrollbar',frame));
}
function renderListExamples() {
  const text='这里是列表内容';
  const secondary='可删减内容';
  const leading='list/69adf';
  const redTag=catalogueTagVariants.find(variant=>variant.color==='red');
  const trailing=catalogueTag({...redTag,asset:'list/1c9ce'},true);
  const defaultRows=Array.from({length:5},(_,index)=>({
    text:text.repeat(index===0?1:4),secondary:secondary.repeat(index===0?1:3),leading,trailing
  }));
  const singleColumnRows=Array.from({length:8},(_,index)=>({text:text.repeat(index===3?8:1)}));
  const twoColumnRows=Array.from({length:7},(_,index)=>({text:text.repeat(index===2?8:1),leading}));
  const describedRows=Array.from({length:4},(_,index)=>({
    text:'这里是标题',leading:'list/10b82',description:'这里是描述'.repeat(index===2?30:6)
  }));
  const examples=[
    {label:'默认 · 带标题',node:'542:4175',height:450,rows:defaultRows},
    {label:'一列 · 带标题',node:'542:4218',height:428,rows:singleColumnRows},
    {label:'默认 · 不带标题',node:'542:4245',rows:defaultRows},
    {label:'两列 · 不带标题',node:'542:4286',rows:twoColumnRows},
    {label:'悬停 · 带标题',node:'542:4315',height:450,rows:defaultRows,hover:true},
    {label:'两列带描述 · 带标题',node:'542:4358',height:348,rows:describedRows},
    {label:'背景色 · 无标题',node:'722:11688',background:true,rows:defaultRows}
  ];
  return `<div class="list-examples">${examples.map(({label,node,height,rows,hover,background})=>{
    const groups=height?[
      {title:'产品列表1-50',rows:hover?rows.map((row,index)=>({...row,hover:index===2})):rows},
      {title:'产品列表51-100',rows},
      {title:'产品列表101-150',rows}
    ]:[{rows}];
    return `<div class="list-example"${height?` style="--list-viewport-height:${height}px"`:''}>${renderDataList(groups,{label,node,scrollable:Boolean(height),background})}</div>`;
  }).join('')}</div>`;
}
const descriptionListHardware='CPU：2 核；内存：8 GB；系统盘：100 GB。字数变多时，文字在这个格子内部往下换行。';
const descriptionListBordered=[
  [['项目名称','Cloud Database',1],['计费模式','Prepaid',1],['使用时长','1892小时',1],['金额','¥89.22',1]],
  [['硬件信息',descriptionListHardware,3],['实付金额','¥16.22',1]],
  [['项目描述','Cloud Database'.repeat(14),2],['填充容器','这里是就一行',2]]
];
const descriptionListPlain=[
  [['项目名称','Cloud Database',1],['计费模式','Prepaid',1],['使用时长','1892小时',1],['金额','¥89.22',1]],
  [['硬件信息',descriptionListHardware,3],['实付金额','¥89.22',1]]
];
const descriptionListVertical=[
  descriptionListPlain[0],
  [['硬件信息',descriptionListHardware,3],['实付金额','¥15.22',1]],
  [['项目描述','Cloud Database'.repeat(14),4]]
];
function renderDescriptionListExamples() {
  return `<div class="desc-examples">
    ${renderDescriptionList(descriptionListBordered,{bordered:true,label:'带边框',node:'617:4482'})}
    ${renderDescriptionList(descriptionListPlain,{label:'不带边框',node:'617:4484'})}
    ${renderDescriptionList(descriptionListVertical,{vertical:true,label:'垂直排列',node:'631:4729'})}
  </div>`;
}
function renderAnchorNavigation(items,{label='锚点导航',node}={}) {
  return `<nav class="ds-anchor-nav" aria-label="${escapeHTML(label)}"${node?` data-node-id="${escapeHTML(node)}"`:''}>
    <ul role="list">${items.map(({id,label},index)=>`<li><a class="ds-anchor-link" href="#${encodeURIComponent(id)}"${index===0?' aria-current="location"':''}>${escapeHTML(label)}</a></li>`).join('')}</ul>
  </nav>`;
}
function wireAnchorNavigation(nav,viewport,{navigationScroll}={}) {
  const entries=$$('.ds-anchor-link',nav).map(link=>({link,target:document.getElementById(decodeURIComponent(link.hash.slice(1)))}))
    .filter(({target})=>viewport.contains(target));
  if(!entries.length)return;

  const viewportTop=()=>viewport.getBoundingClientRect().top+viewport.clientTop
    +(parseFloat(getComputedStyle(viewport).scrollPaddingTop)||0);
  let activeLink;
  function sync() {
    if(!viewport.clientHeight||!nav.getClientRects().length)return;
    const edge=viewportTop()+1;
    const maxScroll=viewport.scrollHeight-viewport.clientHeight;
    const atEnd=maxScroll>0&&viewport.scrollTop>=maxScroll-1;
    const current=atEnd?entries.at(-1):entries.findLast(({target})=>target.getBoundingClientRect().top<=edge)??entries[0];
    if(current.link===activeLink)return;
    activeLink=current.link;
    for(const {link} of entries) {
      if(link===activeLink)link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
    if(navigationScroll){
      const bounds=navigationScroll.getBoundingClientRect();
      const link=activeLink.getBoundingClientRect();
      const top=link.top<bounds.top?link.top-bounds.top:Math.max(0,link.bottom-bounds.bottom);
      const left=link.left<bounds.left?link.left-bounds.left:Math.max(0,link.right-bounds.right);
      if(top||left)navigationScroll.scrollBy({top,left,behavior:'instant'});
    }
  }

  nav.addEventListener('click',event=>{
    if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    const entry=entries.find(({link})=>link===event.target.closest('.ds-anchor-link'));
    if(!entry)return;
    event.preventDefault();
    viewport.scrollTo({
      top:viewport.scrollTop+entry.target.getBoundingClientRect().top-viewportTop(),
      behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'
    });
  });
  viewport.addEventListener('scroll',sync,{passive:true});
  const observer=new ResizeObserver(sync);
  observer.observe(viewport);
  entries.forEach(({target})=>observer.observe(target));
  sync();
}
function renderAnchorExample() {
  const items=['锚点一','锚点二','这里是锚点三','锚点四'].map((label,index)=>({id:`anchor-example-${index+1}`,label}));
  return `<div class="anchor-example">
    ${renderAnchorNavigation(items,{node:'524:7534'})}
    <div class="anchor-example-scroll" role="region" aria-label="锚点示例内容" tabindex="0">
      ${items.map(({id,label})=>`<section class="anchor-example-section" id="${id}"><h3>${label}</h3></section>`).join('')}
    </div>
  </div>`;
}
function renderSmallValue(value='10972',label='异常日志总数',{tone='danger',node='247:5840'}={}) {
  return `<div class="ds-small-value${tone==='danger'?' ds-small-value-danger':tone==='warning'?' ds-small-value-warning':''}" data-node-id="${escapeHTML(node)}"><strong>${escapeHTML(value)}</strong><span>${escapeHTML(label)}</span></div>`;
}
const switchArtwork={off:'8d97d',on:'b5314','off-disabled':'08328','on-disabled':'379e0'};
function catalogueSwitch(checked=false,disabled=false,{id='',label=disabled?(checked?'开关（开启禁用）':'开关（关闭禁用）'):'开关',describedBy=''}={}) {
  const state=(checked?'on':'off')+(disabled?'-disabled':'');
  const track=`${catalogueAssetBase}switch/${switchArtwork.on}.svg`;
  const artwork=disabled&&checked
    ?`<img src="${catalogueAssetBase}switch/${switchArtwork[state]}.svg" alt="" aria-hidden="true">`
    :`<span class="ds-switch-track" aria-hidden="true">
      <img src="${track}" alt="">
      ${disabled?'':`<img class="ds-switch-track-active" src="${track}" alt="">`}
    </span><span class="ds-switch-thumb" aria-hidden="true"><img src="${catalogueAssetBase}switch/${switchArtwork[disabled?'off-disabled':'off']}.svg" alt=""></span>`;
  return `<button type="button"${id?` id="${escapeHTML(id)}"`:''} class="ds-switch" role="switch" aria-label="${escapeHTML(label)}"${describedBy?` aria-describedby="${escapeHTML(describedBy)}"`:''} aria-checked="${checked}" data-switch-state="${state}"${disabled?' disabled':''}>${artwork}</button>`;
}
function wireCatalogueSwitch(control) {
  control.addEventListener('click',()=>{
    const checked=control.getAttribute('aria-checked')!=='true';
    control.setAttribute('aria-checked',String(checked));
    control.dataset.switchState=checked?'on':'off';
    control.dispatchEvent(new Event('change',{bubbles:true}));
  });
}
const stepStatus={complete:'已完成',current:'进行中',pending:'待进行'};
const stepNumberArtwork={2:'steps/horizontal-2',3:'steps/horizontal-3',4:'steps/horizontal-4'};
function renderStepIcon(state,number) {
  const ink=state==='current'?'text-primary':'text-secondary';
  let artwork=String(number);
  if(state==='complete')artwork=specimenAsset('steps/horizontal-check','none');
  else if(stepNumberArtwork[number])artwork=specimenAsset(stepNumberArtwork[number],ink);
  else if(number<=9)artwork=specimenAsset(`icons/password-${number}`,ink,'ds-step-number');
  return `<span class="ds-step-icon" aria-hidden="true">${artwork}</span>`;
}
function renderSteps(steps,{label='步骤条',node='962:4284',current=0}={}) {
  return `<div class="ds-steps-scroll"><ol class="ds-steps" role="list" aria-label="${escapeHTML(label)}" data-node-id="${escapeHTML(node)}">${steps.map((step,index)=>{
    const {title,description}=typeof step==='string'?{title:step}:step;
    const state=index<current?'complete':index===current?'current':'pending';
    const accessibleLabel=[title,stepStatus[state],description].filter(Boolean).join('，');
    return `<li class="ds-step" data-step-index="${index}" data-state="${state}"${index===current?' aria-current="step"':''} aria-label="${escapeHTML(accessibleLabel)}">
      <div class="ds-step-track" aria-hidden="true">${renderStepIcon(state,index+1)}</div>
      <div class="ds-step-content">
        <span class="ds-step-label">${escapeHTML(title)}</span>
        ${description?`<span class="ds-step-description">${escapeHTML(description)}</span>`:''}
      </div>
    </li>`;
  }).join('')}</ol></div>`;
}
function catalogueSteps(variants) {
  const titles=['预览搜索字段','选择数据表','创建定时任务','字段映射'];
  const described=titles.map(title=>({title,description:'可选的说明文字'}));
  return `<div class="catalogue-horizontal-steps">
    ${renderSteps(titles,{label:'默认步骤条',node:variants.default,current:1})}
    ${renderSteps(described,{label:'带说明文字的步骤条',node:variants.description,current:1})}
  </div>`;
}
function renderStepActions({submit=false,demo=false,small=false}={}) {
  const previous=catalogueButton({id:'steps-previous',title:'上一步',label:'上一步',type:'regular'},false,small,{demo});
  const next=catalogueButton({id:'steps-next',title:'下一步',label:'下一步',type:'primary'},false,small,{demo,labelSlot:true,submit});
  return `<div class="ds-steps-actions">${previous}${next}</div>`;
}
const verticalStepStatus={...stepStatus,failed:'处理失败'};
const verticalStepSymbols={
  complete:'M4.548 8.47688L6.529 10.4579C6.65543 10.5844 6.82692 10.6556 7.00579 10.6558C7.18467 10.656 7.3563 10.5852 7.483 10.4589L11.452 6.49688C11.5757 6.36977 11.6444 6.19907 11.6433 6.02169C11.6421 5.84431 11.5712 5.67452 11.4458 5.54903C11.3205 5.42354 11.1508 5.35243 10.9734 5.35109C10.796 5.34976 10.6252 5.41829 10.498 5.54188L7.006 9.02688L5.502 7.52288C5.37404 7.40365 5.2048 7.33874 5.02993 7.34182C4.85506 7.34491 4.68821 7.41575 4.56454 7.53942C4.44087 7.66309 4.37003 7.82994 4.36694 8.00481C4.36386 8.17968 4.42877 8.34892 4.548 8.47688Z',
  failed:'M9.50399 5.54139C9.63058 5.41481 9.80227 5.34369 9.98129 5.34369C10.1603 5.34369 10.332 5.41481 10.4586 5.54139C10.5852 5.66798 10.6563 5.83967 10.6563 6.01869C10.6563 6.19772 10.5852 6.36941 10.4586 6.49599L8.95459 7.99999L10.4586 9.50399C10.5852 9.63058 10.6563 9.80227 10.6563 9.98129C10.6563 10.1603 10.5852 10.332 10.4586 10.4586C10.332 10.5852 10.1603 10.6563 9.98129 10.6563C9.80227 10.6563 9.63058 10.5852 9.50399 10.4586L7.99999 8.95459L6.49599 10.4586C6.36941 10.5852 6.19772 10.6563 6.01869 10.6563C5.83967 10.6563 5.66798 10.5852 5.54139 10.4586C5.41481 10.332 5.34369 10.1603 5.34369 9.98129C5.34369 9.80227 5.41481 9.63058 5.54139 9.50399L7.04539 7.99999L5.54139 6.49599C5.41481 6.36941 5.34369 6.19772 5.34369 6.01869C5.34369 5.83967 5.41481 5.66798 5.54139 5.54139C5.66798 5.41481 5.83967 5.34369 6.01869 5.34369C6.19772 5.34369 6.36941 5.41481 6.49599 5.54139L7.99999 7.04539L9.50399 5.54139Z',
  current:'M12.5 8.61225C12.3821 9.44422 12.0347 10.2269 11.4968 10.8725C10.959 11.518 10.2519 12.001 9.45484 12.2671C8.65782 12.5333 7.80242 12.5721 6.98456 12.3793C6.1667 12.1865 5.41874 11.7696 4.82457 11.1754C4.2304 10.5813 3.81352 9.8333 3.62069 9.01544C3.42786 8.19758 3.4667 7.34218 3.73286 6.54516C3.99902 5.74814 4.48197 5.04104 5.12755 4.50317C5.77312 3.96529 6.55578 3.61792 7.38775 3.5'
};
function renderVerticalStepMarker(state) {
  if(state==='pending')return `<svg class="ds-vertical-step-marker" width="16" height="16" viewBox="0 0 16 16" fill="none">
    <circle cx="8" cy="8" r="6" fill="var(--color-overlay-12)"/>
    <circle cx="8" cy="8" r="7" stroke="var(--color-overlay-4)" stroke-width="2"/>
  </svg>`;
  const spinning=state==='current';
  return `<svg class="ds-vertical-step-marker" width="16" height="16" viewBox="0 0 16 16" fill="none">
    <circle cx="8" cy="8" r="7.5" fill="var(--step-marker-color,var(--color-brand))"/>
    <path d="${verticalStepSymbols[state]}" ${spinning?'class="ds-loading-icon" stroke="var(--color-ff)" stroke-linecap="round" stroke-linejoin="round"':'fill="var(--color-ff)" fill-rule="evenodd" clip-rule="evenodd"'}/>
  </svg>`;
}
function renderVerticalSteps(items,{label='纵向步骤条',node='698:7296'}={}) {
  const artwork='steps/vertical/';
  const rows=items.map(({title,titleSuffix='',description,actions,marker,state:requestedState},index)=>{
    const number=index+1;
    const state=Object.hasOwn(verticalStepStatus,requestedState)?requestedState:'pending';
    const current=state==='current';
    const numeral=number<=5
      ?specimenAsset(artwork+'number-'+number,state==='pending'?'text-tertiary':'text-primary')
      :String(number);
    return `<li class="ds-vertical-step" data-state="${state}"${current?' aria-current="step"':''}>
      <span class="ds-vertical-step-number" aria-hidden="true">${numeral}</span>
      <span class="ds-vertical-step-rail" aria-hidden="true">${marker?specimenAsset(marker.asset,'none','ds-vertical-step-marker'):renderVerticalStepMarker(state)}</span>
      <div class="ds-vertical-step-detail">
        <div class="ds-vertical-step-title">
          <span class="visually-hidden">${marker?escapeHTML(marker.label):verticalStepStatus[state]}：</span>
          <span${current?' class="ds-loading-text-sweep"':''}>${escapeHTML(title)}</span>
          ${titleSuffix}
        </div>
        ${description?`<p class="ds-vertical-step-description">${escapeHTML(description)}</p>`:''}
        ${actions?`<div class="ds-vertical-step-actions">${actions}</div>`:''}
      </div>
    </li>`;
  }).join('');
  return `<ol class="ds-vertical-steps" role="list" aria-label="${escapeHTML(label)}" data-node-id="${escapeHTML(node)}">${rows}</ol>`;
}
const catalogueVerticalStepPanels=['vertical-steps-default','vertical-steps-failed'];
function catalogueVerticalSteps(variants) {
  const completed={title:'第一步成功完成',description:'成功完成后的说明',state:'complete'};
  const pending={title:'等待处理中'};
  const failed={
    title:'第二步处理失败',description:'失败的原因'.repeat(24),state:'failed',
    actions:
      catalogueButton({title:'跳过该步骤',label:'跳过该步骤',type:'background-button'})+
      catalogueButton({title:'重新尝试',label:'重新尝试',type:'primary'})
  };
  const examples=[
    renderVerticalSteps([completed,{title:'正在思考中',state:'current'},{title:pending.title.repeat(22)},pending,pending],{node:variants.default}),
    renderVerticalSteps([completed,failed,pending,pending,pending],{node:variants.failed})
  ];
  return examples.map((example,index)=>{
    const id=catalogueVerticalStepPanels[index];
    return `<div class="catalogue-vertical-step-example" id="${id}" role="tabpanel" aria-labelledby="${id}-tab"${index?' hidden':''}>${example}</div>`;
  }).join('');
}
function selectCatalogueVerticalStepsVariant(tab) {
  const active=tab.getAttribute('aria-controls');
  catalogueVerticalStepPanels.forEach(id=>{document.getElementById(id).hidden=id!==active;});
}
function wireSteps(container,{form,canAdvance=()=>true,onConfirm=()=>toast('步骤已确认'),lastLabel='确认'}={}) {
  // One set of actions may drive several step bars (e.g. the catalogue's default and described variants).
  const roots=$$('.ds-steps',container),root=roots[0],items=$$('.ds-step',root);
  const groups=roots.map(r=>$$('.ds-step',r));
  const [previous,nextButton]=$$('.ds-steps-actions > button',container);
  const nextLabel=$('[data-button-label]',nextButton);
  previous.dataset.stepsPrevious='';
  nextButton.dataset.stepsNext='';
  let current=0;
  const select=index=>{
    current=index;
    const previousHadFocus=document.activeElement===previous;
    previous.hidden=index===0;
    nextLabel.textContent=index===items.length-1?lastLabel:'下一步';
    nextButton.setAttribute('aria-label',nextLabel.textContent);
    if(index===0&&previousHadFocus)nextButton.focus();
    groups.flat().forEach(item=>{
      const i=Number(item.dataset.stepIndex);
      const state=i<index?'complete':i===index?'current':'pending';
      if(item.dataset.state===state)return;
      item.dataset.state=state;
      if(i===index)item.setAttribute('aria-current','step');else item.removeAttribute('aria-current');
      const title=$('.ds-step-label',item).textContent;
      const description=$('.ds-step-description',item)?.textContent;
      item.setAttribute('aria-label',[title,stepStatus[state],description].filter(Boolean).join('，'));
      $('.ds-step-icon',item).outerHTML=renderStepIcon(state,i+1);
    });
    const viewport=root.parentElement,selected=items[index];
    const item=selected.getBoundingClientRect(),frame=viewport.getBoundingClientRect();
    if(item.left<frame.left)viewport.scrollLeft-=frame.left-item.left+2;
    else if(item.right>frame.right)viewport.scrollLeft+=item.right-frame.right+2;
  };
  previous.addEventListener('click',()=>{if(current>0)select(current-1);});
  (form||nextButton).addEventListener(form?'submit':'click',event=>{
    event.preventDefault();
    if(!canAdvance())return;
    if(current===items.length-1)onConfirm();
    else select(current+1);
  });
  select(0);
}
const confirmationVariants={
  single:{label:'单行',node:'608:2824',description:'删除后无法恢复，请谨慎删除删除'},
  icon:{label:'带图标',node:'608:2826',description:'删除后无法恢复，请谨慎删除删除后无法'},
  multiline:{label:'多行',node:'609:2849',description:'删除后无法恢复，请谨慎删除删除后无法恢复，请谨慎删除删除后无法恢复，请谨慎删除。'.repeat(3)}
};

// Figma 608:2825. All variants share the same modal and action row.
function confirmationMarkup({id='confirmation-example',title='确认删除该内容？',description,variant='single'}={}) {
  const state=Object.hasOwn(confirmationVariants,variant)?variant:'single';
  const spec=confirmationVariants[state];
  return `<div class="ds-modal ds-confirmation" data-name="对话框" data-node-id="${spec.node}" data-variant="${state}">
    <div class="ds-confirmation-content">
      ${state==='icon'?specimenAsset('confirmation-warning','yellow','ds-confirmation-icon'):''}
      <h3 id="${id}-title">${escapeHTML(title)}</h3>
      <p id="${id}-description" class="ds-confirmation-description">${escapeHTML(description??spec.description)}</p>
    </div>
    <footer class="ds-modal-footer ds-confirmation-footer"><button type="button" class="button" data-confirmation-action="cancel">取消</button><button type="button" class="button primary" data-confirmation-action="confirm">确认</button></footer>
  </div>`;
}
function openConfirmation({id='confirmation-active',title,description,variant}={}) {
  const dialog=document.createElement('dialog');
  dialog.className='ds-modal-dialog confirmation-dialog';
  dialog.setAttribute('aria-labelledby',`${id}-title`);
  dialog.setAttribute('aria-describedby',`${id}-description`);
  dialog.innerHTML=confirmationMarkup({id,title,description,variant});
  return new Promise(resolve=>{
    dialog.addEventListener('click',event=>{
      const button=event.target.closest('[data-confirmation-action]');
      if(button)dialog.close(button.dataset.confirmationAction);
    });
    dialog.addEventListener('close',()=>{
      dialog.remove();
      resolve(dialog.returnValue==='confirm');
    },{once:true});
    document.body.append(dialog);
    dialog.showModal();
  });
}
function renderCatalogueCard(s) {
  let live='',disabled='',actions='';
  if(s.kind==='button') {
    const sizes=s.type.startsWith('icon-button')?[false]:[false,true];
    const disabledSizes=s.smallDisabled===false?[false]:sizes;
    const loading=s.id==='icon-primary'
      ?catalogueButton({id:s.id,title:'加载中',type:s.type,loadingLabel:'加载中'},false,false,{demo:false,loading:true}).replace('<button ','<button data-node-id="476:1723" ')
      :'';
    const leadingIcon=s.leadingIcon
      ?catalogueButton({...s,title:`${s.title}（带 ICON）`,type:'text-button left-icon',icon:s.leadingIcon.asset})
        .replace('<button ',`<button data-node-id="${s.leadingIcon.node}" `)
      :'';
    const backButton=s.variants?.leftIcon
      ?renderBackButton(s.label,{title:`${s.title}（左侧图标）`,demo:true})
        .replace('<button ',`<button data-node-id="${s.variants.leftIcon}" `)
      :'';
    const extraSmall=s.id==='text-button'
      ?catalogueButton({...s,title:'超小号文字按钮',label:'超小号文字按钮'},false,false,{size:'extra-small'})
        .replace('<button ','<button data-node-id="498:7735" ')
      :'';
    const floating=s.id==='large-icon'?[
      {node:'499:8407',title:'悬浮图标',icon:s.icon},
      {node:'499:8414',title:'悬浮图标（小）',icon:'inside-stroke/233d0'}
    ].map(({node,title,icon})=>catalogueButton({...s,title,icon},false,false,{floating:true})
      .replace('<button ',`<button data-node-id="${node}" `)).join(''):'';
    live=`<div class="specimen-sizes">${sizes.map(small=>catalogueButton(s,false,small)).join('')}${loading}${leadingIcon}${backButton}${extraSmall}${floating}</div>`;
    disabled=`<div class="specimen-sizes">${disabledSizes.map(small=>catalogueButton(s,true,small)).join('')}</div>`;
  }
  if(s.kind==='data-button')live=`<div class="specimen-data-buttons">${renderDataButton(s.title,31,{demo:true})}${renderDataButton(s.title,31,{hover:true,demo:true})}</div>`;
  if(s.kind==='split-button')live=`<div class="specimen-sizes">
    ${renderSplitButton({label:s.title,node:'520:6420',demo:true})}
    ${renderSplitButton({label:s.title,node:'524:7549',small:true,demo:true})}
  </div>`;
  if(s.kind==='input'){
    live=catalogueField(s.id,false,{node:s.variants?.default});
    disabled=catalogueField(s.id,true,{node:s.variants?.disabled});
    if(s.id==='input')live=`<div class="input-specimens">
      ${live}
      ${catalogueField('input',false,{label:'输入框（错误示例）',value:'这里是错误样式',readOnly:true,error:true})}
      ${catalogueField('input',false,{label:'小尺寸输入框',size:'small'})}
      ${catalogueField('number',false,{label:'输入框（带上下调整）',placeholder:'请输入数字',node:s.variants.steppers})}
    </div>`;
  }
  if(s.kind==='textarea'){
    const example={autoGrow:true,placeholder:'请输入文本'};
    live=`<div class="textarea-specimens">
      ${catalogueField('textarea',false,{...example,label:'文本域（默认）',node:s.variants.default})}
      ${catalogueField('textarea',false,{...example,label:'文本域（正在输入中）',node:s.variants.typing,value:'这里是正在输入的文本这里是正在输入的文本这里是正在输入的文本这里是正在输入的文本这里是正在输入的文本这本这本这本这里是正在输入的文本这里是正在输入的文本这本这本这本这里是正在输入的文本这里是正在输入的文本这本这本这本这里是正在输入的文本这里是正在输入的文本这本这本这本这里是正在输入的文本这里是正在输入的文本这本这本这本这'})}
      ${catalogueField('textarea',false,{...example,label:'文本域（带字数限制）',node:s.variants.limited,maxLength:200})}
    </div>`;
  }
  if(s.kind==='verification')live=catalogueField('verification',false,{id:'verification-code-empty',label:'六位验证码',node:s.variants.default});
  if(s.kind==='select'){live=renderSelectExamples();disabled=renderSelectDisabled();}
  if(s.kind==='image-upload')live=renderImageUploadExamples();
  if(s.kind==='file-upload')live=renderFileUploadExamples();
  if(s.kind==='time-select')live=renderTimeTriggerExamples();
  if(s.kind==='risk-filter'){
    const options=[
      {value:'all',label:'全部',count:90721,checked:true},
      {value:'high',label:'高风险',count:94},
      {value:'medium',label:'中风险',count:507},
      {value:'low',label:'低风险',count:90721}
    ];
    live=renderRiskFilter(options,{label:s.title,horizontal:true});
  }
  if(s.kind==='notifications'){
    live=renderNotificationExamples();
    actions=catalogueButton({title:'预览折叠',label:'预览折叠',type:'regular notification-stack-preview'},false,false,{demo:false,size:'small'});
  }
  if(s.kind==='info-bar')live=renderInfoBarExamples();
  if(s.kind==='important-info-bar')live=renderImportantInfoBarExamples();
  if(s.kind==='number')live=catalogueNumber();
  if(s.kind==='slider'){
    // The examples use different ranges to place 56 and 64 at the same point on the track.
    live=`<div class="slider-specimens">
      ${catalogueSlider({label:'单向滑动条',value:56,max:170,node:s.variants.single,hoverNode:s.variants.hover})}
      ${catalogueSlider({label:'双向滑动条',value:26,lower:10,node:s.variants.range})}
      ${catalogueSlider({label:'带输入框的滑动条',value:64,max:194,withInput:true,node:s.variants.withInput})}
    </div>`;
  }
  if(s.kind==='switch'){live=catalogueSwitch();disabled=`<div class="switch-disabled-examples">${catalogueSwitch(false,true)}${catalogueSwitch(true,true)}</div>`;}
  if(s.kind==='choice') {
    live=s.id==='checkbox'?`<div class="checkbox-family">${catalogueChoice('checkbox',{label:'全选通知',mixed:true,name:'all-notices'})}<div class="checkbox-children">${catalogueChoice('checkbox',{label:'系统通知',checked:true,name:'notice'})}${catalogueChoice('checkbox',{label:'活动通知',name:'notice'})}</div></div>`:`<div class="choice-group" role="radiogroup" aria-label="运行方式">${catalogueChoice('radio',{label:'自动运行',name:'demo-run-mode'})}${catalogueChoice('radio',{label:'手动运行',name:'demo-run-mode'})}</div>`;
    disabled=`<div class="choice-group">${catalogueChoice(s.id,{disabled:true,label:'未选中禁用'})}${catalogueChoice(s.id,{disabled:true,checked:true,label:'选中禁用'})}</div>`;
  }
  if(s.kind==='navigation') {
    const submenuId='specimen-component-navigation';
    const subitems=['基础组件','图标库','颜色变量'];
    live=`<nav class="specimen-nav-list" aria-label="侧边导航示例">
      ${renderSidebarNavItem('首页','ef64c','aria-pressed="false"',{example:true})}
      ${renderSidebarNavItem('图表库','icons/4d7fb','aria-pressed="false"',{example:true})}
      ${renderSidebarNavItem('组件库','icons/310f7',`aria-expanded="true" aria-controls="${submenuId}" data-selected="true"`,{example:true,chevron:true})}
      <div class="subnavigation" id="${submenuId}" data-node-id="542:1705">
        ${subitems.map((label,index)=>renderSidebarNavItem(label,null,`aria-pressed="${index===0}"`,{example:true})).join('')}
      </div>
    </nav>`;
  }
  if(s.kind==='tabs') {
    live=`<div class="specimen-tab-sizes">${catalogueTabs({node:'241:2910'})}${catalogueTabs({label:'小尺寸选项卡',small:true,node:'241:2938'})}</div>`;
    disabled=catalogueTabs({labels:['选项一','选项二','禁用的选项三'],label:'含禁用项的选项卡',disabledLast:true,node:'241:2931'});
  }
  if(s.kind==='underline-tabs') {
    live=catalogueTabs({labels:['列表','统计','模式'],label:'描边选项卡 · 列表选中',underline:true,node:'488:2091'});
  }
  if(s.kind==='top-filters')live=renderTopFilterExamples();
  if(s.kind==='header-examples')live=renderHeaderExamples();
  if(s.kind==='xiaoyi-states')live='<div class="loading-icon-sizes">'+[
    ['entry','入场','1015:3505'],['idle','待机','1015:3506'],
    ['viewing','查看','1015:3507'],['listening','聆听','1021:1516'],
    ['working','工作','1015:3508'],['found','有发现'],['complete','分析完成']
  ].map(([state,label,node])=>`
    <figure${node?` data-node-id="${node}"`:''}>
      <search-owl state="${state}" preview-loop max-fps="30" style="--ai-dot-size:100px" aria-hidden="true"></search-owl>
      <figcaption>${label}</figcaption>
    </figure>`).join('')+'</div>';
  if(s.kind==='breadcrumbs')live='<div class="breadcrumb-examples"><button type="button" class="button" data-breadcrumb-preview>预览页眉面包屑</button></div>';
  if(s.kind==='steps'){
    live=catalogueSteps(s.variants);
    actions=`<div class="catalogue-header-actions" data-steps-header>${renderStepActions({small:true})}</div>`;
  }
  if(s.kind==='vertical-steps'){
    live=catalogueVerticalSteps(s.variants);
    actions=`<div class="catalogue-header-actions">${catalogueTabs({labels:['默认','失败'],label:'纵向步骤条状态',small:true,panels:catalogueVerticalStepPanels})}</div>`;
  }
  if(s.kind==='bottom-button-group')live=renderBottomButtonGroupExamples();
  if(s.kind==='pagination'){
    live=cataloguePagination();
    actions=cataloguePaginationActions();
  }
  if(s.kind==='code-container')live=renderSplContainer(splContainerExample,{highlightedLines:[2]});
  if(s.kind==='content-card')live=catalogueContentCard();
  if(s.kind==='event-timeline')live=renderEventTimelineExamples(s.variants);
  if(s.kind==='accordion')live=renderAccordionExamples();
  if(s.kind==='list')live=renderListExamples();
  if(s.kind==='settings-list')live=renderSettingsListExample();
  if(s.kind==='description-list')live=renderDescriptionListExamples();
  if(s.kind==='multi-select-list')live=renderMultiSelectListExample();
  if(s.kind==='title-description')live=renderTitleDescriptionExamples();
  if(s.kind==='anchor')live=renderAnchorExample();
  if(s.kind==='grid-form'){
    live=renderCatalogueGridForm(s);
    actions=renderCatalogueGridFormActions(s);
  }
  if(s.kind==='tool-entry-card')live=renderToolEntryCardExamples();
  if(s.kind==='small-value')live=renderSmallValue();
  if(s.kind==='chart-tooltip')live=`<div class="tooltip-specimens">${renderChartTooltip([{label:'周一 20:00-21:00',value:2781}])}${renderChartTooltip([{label:'数值一',value:10982},{label:'数值二',value:3671,tone:'yellow'}])}</div>`;
  if(s.kind==='general-tooltip')live=renderGeneralTooltipExamples();
  if(s.kind==='tag'||s.kind==='icon-tag'){
    const withIcon=s.kind==='icon-tag';
    const tags=catalogueTagVariants.map(variant=>catalogueTag(variant,withIcon,{label:withIcon?variant.label:variant.plainLabel}));
    live=`<div class="specimen-tags" role="group" aria-label="${s.title}的五种只读样式">${tags.join('')}</div>`;
  }
  if(s.kind==='table-actions')live='<div class="ds-table-actions"><button type="button" class="table-action" data-demo-action="查看详情">查看详情</button><button type="button" class="table-action danger" data-demo-action="删除">删除</button></div>';
  if(s.kind==='table')live=catalogueTable(s.id==='scroll-table');
  if(s.kind==='batch-table')live=catalogueBulkTable('variant',true,false);
  if(s.kind==='table-bulk'){
    live=catalogueBulkTable('normal',false);
    actions=catalogueBulkTableActions();
  }
  if(s.kind==='modal'){
    live=modalExamples();
    actions=modalExampleActions();
  }
  if(s.kind==='avatar-dropdown')live=avatarMenuMarkup({id:'avatar-menu-example',preview:true});
  if(s.kind==='personal-card'){
    live=personalCardExamples();
    actions=personalCardExampleActions();
  }
  if(s.kind==='empty-artwork')live=emptyArtworkExamples.map(([artwork,title,node])=>`
    <figure class="empty-artwork-example"${node?` data-node-id="${node}"`:''}>
      ${renderEmptyArtwork(artwork)}
      <figcaption>${escapeHTML(title)}</figcaption>
    </figure>`).join('');
  if(s.kind==='drawer')live='<button type="button" class="button" id="drawer-open" aria-haspopup="dialog" aria-expanded="false" aria-controls="catalogue-drawer">打开侧边栏</button>';
  if(s.kind==='confirmation'){
    live=confirmationExamples();
    actions=confirmationExampleActions();
  }
  if(s.kind==='ai-conversation')live=renderAiConversationExample();
  if(s.kind==='ai-result-card')live=renderAiAnalysisCardExamples();
  const noIcons=s.id==='dropdown'
    ?catalogueButton({...s,title:'无图标',label:'无图标'},false,false,{menu:'compact'})
      .replace('<button ',`<button data-node-id="${s.variants.noIcons}" `)
    :'';
  const body=`<div class="specimen-live">${live}</div>${disabled?`<div class="specimen-disabled" role="group" aria-label="${s.title}禁用示例"><div class="specimen-disabled-content">${disabled}</div></div>`:''}${noIcons}`;
  const wide=['modal','confirmation','ai'].includes(s.kind)?' catalogue-card-wide':'';
  if(Object.hasOwn(cataloguePagesWithRail,componentCataloguePage(s.id))){
    return catalogueContentCard({
      id:s.id,kind:s.kind,node:s.node,title:s.title,titleId:`heading-${s.id}`,headingLevel:2,
      className:`catalogue-content-card${wide}`,actions,body
    });
  }
  return `<section class="catalogue-card${wide}" id="${s.id}" data-kind="${s.kind}"${s.node?` data-node-id="${s.node}"`:''} aria-labelledby="heading-${s.id}"><header class="catalogue-card-heading"><h2 id="heading-${s.id}">${s.title}</h2></header><div class="panel-body catalogue-card-body">${body}</div></section>`;
}
// General components and data display use full-width cards.
const catalogueLayout = [
  ['text-button',2,208],['background-button',2,168],['buttons',2,196],['primary-button',2,196],['inverse-button',2,196],['caution-button',2,196],['icon-label',2,196],['icon-primary',2,196],['text-icon',2,224],
  ['dropdown',2,180],['split-button',2,192],['small-icon',2,140],['large-icon',2,140],['data-button',2,136],['tags',4,254],['icon-tags',4,380],['table-actions',2,160],['number',4,180],
  ['select',12,700],['image-upload',6,402],['file-upload',6,672],['time-select',4,330],['notifications',3,316],['input',4,280],['search',4,280],['checkbox',4,300],
  ['textarea',12,660],['verification-code',6,412],['risk-filter',6,525],['slider',6,346],['xiaoyi-states',12,0],['ai-result-card',4,357],['radio',4,300],['switch',2,140],['small-value',2,200],['chart-tooltip',3,242],['general-tooltip-example',3,272],['side-navigation',4,220],
  ['tabs',6,300],['underline-tabs',6,234],['top-filters',6,516],['header-examples',12,0],['breadcrumbs',6,343],['steps',12,0],['vertical-steps',12,506],['pagination',6,412],['code-container',6,664],['content-card',6,632],['event-timeline',12,0],
  ['ai-conversation',4,428],['modals',6,510],['drawer',6,240],['confirmation',6,460],['table',6,724],['scroll-table',6,724],['batch-table',12,724],['table-bulk',12,1000],
  ['info-bar',6,600],['important-info-bar',12,860],['tool-entry-card',6,426],['avatar-dropdown',3,220],['personal-card',9,800],['accordion',12,672],['list',12,675],['anchor',12,584],
  ['description-list',12,1200],['settings-list',6,575],['left-label-form',12,747],['top-label-form',12,1039],
  ['multi-select-list',12,0],['title-description',12,0],['empty-artwork',12,0],
  ['bottom-button-group',12,440]
];
function renderHeaderExamples() {
  const source=document.querySelector('.app-shell > .topbar');
  return [['默认','930:1115'],['收起侧栏','930:1117'],['面包屑','931:1214']].map(([label,node])=>{
    const bar=source.cloneNode(true);
    bar.inert=true;
    bar.querySelector('.ai-entry-dot').removeAttribute('follow-pointer');
    bar.dataset.nodeId=node;
    bar.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));
    bar.querySelectorAll('[aria-controls]').forEach(el=>el.removeAttribute('aria-controls'));
    bar.querySelector('.topbar-title').outerHTML='<span class="topbar-title">首页</span>';
    if(label==='面包屑')bar.querySelector('.topbar-heading').replaceChildren(
      createBreadcrumbs(['数据库配置','数据库输出','新建输出'].map(label=>({label}))));
    return `<div class="header-example${label==='收起侧栏'?' sidebar-collapsed':''}"><div class="header-example-label">${label}</div>${bar.outerHTML}</div>`;
  }).join('');
}

function renderComponentCatalogue() {
  const orderedSections=catalogueLayout.map(([id])=>sections.find(section=>section.id===id));
  const rails=Object.entries(cataloguePagesWithRail).map(([page,label])=>{
    const anchors=orderedSections
      .filter(section=>componentCataloguePage(section.id)===page)
      .map(section=>({id:section.id,label:section.title}));
    return `<aside class="catalogue-anchor-rail" data-catalogue-page="${page}" hidden>
      <div class="catalogue-anchor-scroll">${renderAnchorNavigation(anchors,{label})}</div>
    </aside>`;
  });
  return `${rails.join('')}<div class="catalogue-grid">${orderedSections.map(renderCatalogueCard).join('')}</div>`;
}
function showComponentCatalogue(page) {
  const grid=$('#components .catalogue-grid');
  $$('#components .catalogue-anchor-rail').forEach(rail=>{rail.hidden=rail.dataset.cataloguePage!==page;});
  for(const card of grid.children)card.hidden=componentCataloguePage(card.id)!==page;
  layoutComponentCatalogue();
}
function layoutComponentCatalogue() {
  const grid=$('#components .catalogue-grid'),width=grid.clientWidth;
  if(!width)return;
  const gap=parseFloat(getComputedStyle(grid).columnGap),unit=(width+gap)/12;
  let row=[],used=0;
  const finish=()=>{
    if(!row.length)return;
    // Give spare tracks to the longest component; never leave a partial row.
    const longest=row.reduce((a,b)=>b.minimum>a.minimum?b:a);
    longest.span+=12-used;
    row.forEach(item=>$('#'+item.id).style.setProperty('--catalogue-span',item.span));
    row=[];used=0;
  };
  for(const [id,preferred,minimum] of catalogueLayout){
    if(document.getElementById(id).hidden||Object.hasOwn(cataloguePagesWithRail,componentCataloguePage(id)))continue;
    const span=[2,3,4,6,12].find(n=>n>=preferred&&n*unit-gap>=minimum)||12;
    if(used+span>12)finish();
    row.push({id,span,minimum});used+=span;
    if(used===12)finish();
  }
  finish();
}

function wireComponentCatalogue() {
  layoutComponentCatalogue();
  $$('#components .catalogue-anchor-scroll').forEach(scroll=>{
    wireAnchorNavigation($('.ds-anchor-nav',scroll),$('#workspace'),{navigationScroll:scroll});
  });
  const anchorExample=$('#anchor .anchor-example');
  wireAnchorNavigation($('.ds-anchor-nav',anchorExample),$('.anchor-example-scroll',anchorExample));
  $$('#components .ds-list-frame').forEach(wireDataList);
  $$('.info-bar-examples .ds-info-bar').forEach(root=>wireInfoBar(root,{
    onAction:()=>toast(root.querySelector('[data-info-bar-action]').getAttribute('aria-label')+' · 示例操作')
  }));
  $$('.ds-switch:not(:disabled)').forEach(wireCatalogueSwitch);
  $$('[data-hover-asset]').forEach(button=>{
    const icon=$('img',button),normal=icon.getAttribute('src');
    button.addEventListener('pointerenter',()=>{icon.src=button.dataset.hoverAsset;});
    button.addEventListener('pointerleave',()=>{icon.src=normal;});
  });
  new ResizeObserver(layoutComponentCatalogue).observe($('#components .catalogue-grid'));
  $$('.catalogue-field:has(.catalogue-clear)').forEach(wireCatalogueField);
  $$('.catalogue-field:has(.catalogue-reveal)').forEach(wirePasswordField);
  $$('.catalogue-field-verification').forEach(wireCatalogueVerification);
  $$('.ds-slider').forEach(wireCatalogueSlider);
  $$('.catalogue-field-multiline:is([data-auto-grow],:has(> .catalogue-textarea-count))').forEach(wireCatalogueTextarea);
  $$('[data-demo-action]').forEach(b=>b.addEventListener('click',()=>toast(`${b.dataset.demoAction} · 已点击`)));
  $$('.specimen-nav').forEach(b=>b.addEventListener('click',()=>{
    if(b.hasAttribute('aria-expanded')){
      setNavExpanded(b,b.getAttribute('aria-expanded')!=='true');
      return;
    }
    const list=b.closest('.specimen-nav-list');
    $$('.specimen-nav[aria-pressed]',list).forEach(item=>item.setAttribute('aria-pressed',String(item===b)));
    $('.specimen-nav[aria-expanded]',list).dataset.selected=String(Boolean(b.closest('.subnavigation')));
  }));
  wireActionMenuExamples();
  const stepsCard=$('#steps');
  if(stepsCard&&$('[data-steps-header]',stepsCard))wireSteps(stepsCard,{lastLabel:'完成',onConfirm:()=>toast('步骤已完成')});
  $('#settings-list .ds-settings-list .button.caution').addEventListener('click',async()=>{
    const confirmed=await openConfirmation({variant:'icon',title:'确认删除个人数据？',description:'删除后无法恢复，请谨慎操作。'});
    if(confirmed)toast('已确认删除（示例）');
  });
  wireAiConversationExample();
  const resultCards=$$('#ai-result-card .ds-ai-result');
  resultCards.forEach(card=>card.addEventListener('click',()=>{
    resultCards.forEach(item=>item.setAttribute('aria-pressed',String(item===card)));
  }));
  $$('#top-filters [data-top-filters]').forEach(wireTopFilters);
  wireBreadcrumbExamples($('#breadcrumbs .breadcrumb-examples'));
  $$('[data-image-upload]').forEach(wireImageUpload);
  $$('[data-file-upload]').forEach(wireFileUpload);
  wireCatalogueTables();
  wireBulkTables();
  wirePaginationExamples();
  wireSelectExamples();
  $$('#components .ds-grid-form').forEach(form=>{
    wireProjectFormDirectory(form);
    form.addEventListener('submit',event=>event.preventDefault());
  });
  const all=$('[name="all-notices"]'),children=$$('[name="notice"]');
  const sync=()=>{all.checked=children.every(n=>n.checked);all.indeterminate=children.some(n=>n.checked)&&!all.checked;};
  all.addEventListener('change',()=>{children.forEach(n=>n.checked=all.checked);sync();});
  children.forEach(n=>n.addEventListener('change',sync));sync();
}
