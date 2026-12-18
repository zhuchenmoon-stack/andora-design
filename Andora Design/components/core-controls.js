'use strict';

function specimenAsset(file,ink='icon-canvas',cls='') {
  return `<img src="${catalogueAssetURL(file)}" alt="" data-ink="${ink}"${cls?` class="${cls}"`:''}>`;
}

const checkIconAsset='icons/check-large';
const checkboxCheckIconAsset='checkbox/check';
const closeIconAssets={large:'icons/close-large',small:'icons/close-small'};

function renderModalCloseButton(label='关闭弹窗',{submit=false}={}) {
  return `<button type="${submit?'submit':'button'}" class="icon-button ds-modal-close" data-modal-close="cancel" aria-label="${escapeHTML(label)}">${specimenAsset(closeIconAssets.large,'icon-canvas')}</button>`;
}

function renderBackButton(label,{title=label,className='',demo=false}={}) {
  return catalogueButton({
    title,label,type:`text-button left-icon ds-back-button ${className}`.trim(),icon:'icons/back-chevron'
  },false,false,{demo});
}

function catalogueButton(s,disabled=false,compact=false,{menu,demo=true,labelSlot=false,submit=false,loading=false,floating=false,size=compact?'small':'regular'}={}) {
  const small=size==='small';
  const isIcon=s.type.startsWith('icon-button'),primary=s.type.includes('primary');
  let ink=disabled?(isIcon?'button-border':primary?'color-ff':'text-disabled'):primary?'color-ff':isIcon?'icon-canvas':s.id==='text-icon'?'text-secondary':'icon-canvas';
  if(['icon-label','text-icon','dropdown'].includes(s.id))ink=disabled?'button-border':'icon-input';
  if(!disabled&&s.type.includes('text-button')&&s.type.includes('left-icon'))ink='icon-input';
  if(!disabled&&s.ink)ink=s.ink;
  const disabledAssets={'icon-label':'icons/618e8','dropdown':'inside-stroke/cfc49','text-icon':'inside-stroke/39c89','small-icon':'inside-stroke/9b9cc','large-icon':'inside-stroke/17d35'};
  const iconFile=disabled&&disabledAssets[s.id]?disabledAssets[s.id]:s.icon;
  const title=escapeHTML(s.title);
  const label=escapeHTML(small ? (s.smallLabel ?? s.label) : s.label);
  let content=isIcon?specimenAsset(iconFile,ink):labelSlot?`<span data-button-label>${label}</span>`:label;
  if(s.icon&&!isIcon)content=s.type.includes('left-icon')?specimenAsset(iconFile,ink)+content:content+specimenAsset(iconFile,s.id==='dropdown'&&!disabled?'icon-input':ink,s.id==='dropdown'?'source-arrow':'');
  const accessibleLabel=s.loadingLabel?'':` aria-label="${title}${small&&demo?'（28px）':''}${disabled?'（禁用）':''}"`;
  if(s.loadingLabel){
    const spinner=specimenAsset('inside-stroke/47ea9',ink,'ds-loading-icon');
    content=`<span class="ds-button-idle-content">${content}</span><span class="ds-button-loading-content">${spinner}${escapeHTML(s.loadingLabel)}</span>`;
  }
  const hoverAsset=!disabled&&isIcon&&!floating?(s.id==='small-icon'?'056e2':'538e5'):'';
  const menuVariant=menu??(s.id==='dropdown'?'icons':undefined);
  const dropdownKey=menuVariant==='compact'?'compact':size;
  const dropdownIds=s.id==='dropdown'?` id="demo-dropdown-${dropdownKey}" aria-controls="demo-dropdown-menu-${dropdownKey}"`:'';
  const behavior=disabled?' disabled':menuVariant?`${dropdownIds} data-action-menu-demo="${menuVariant}"`:demo?` data-demo-action="${title}"`:'';
  const busy=loading?' aria-busy="true" aria-disabled="true"':'';
  return `<button type="${submit?'submit':'button'}" class="${isIcon?'':'button '}${s.type}${small?' button-small':''}${floating?' icon-button-floating':''} specimen-button"${accessibleLabel}${busy} data-size="${size}"${hoverAsset?` data-hover-asset="assets/inside-stroke/${hoverAsset}.svg"`:''} data-name="${title}-${loading?'加载中':disabled?'禁用':'默认'}${small?'-小':''}"${behavior}>${content}</button>`;
}

const catalogueTagVariants = [
  {name:'默认',color:'',label:'病毒',plainLabel:'新内容',asset:'tags/virus',ink:'text-secondary',plainNode:'775:5479',node:'542:1974'},
  {name:'变色',color:'brand',label:'MESH',plainLabel:'文档内容',asset:'tags/mesh',ink:'color-brand',plainNode:'775:5481',node:'542:1982'},
  {name:'黄色',color:'yellow',label:'代码容器',plainLabel:'有出入',asset:'tags/code-container',ink:'yellow-text',plainNode:'775:5483',node:'542:1989'},
  {name:'红色',color:'red',label:'DEBUG',plainLabel:'有错误',asset:'tags/debug',ink:'red-text',plainNode:'775:5485',node:'542:1996'},
  {name:'绿色',color:'green',label:'修复中',plainLabel:'全对',asset:'tags/repair',ink:'green-text',plainNode:'775:5487',node:'542:2003'}
];
function catalogueTag(variant,withIcon=false,{label=withIcon?variant.label:'标签',info=false}={}) {
  const tone=info?'info':variant.color;
  const node=withIcon?variant.node:info?null:variant.plainNode;
  return `<span class="tag specimen-tag${tone?' tag-'+tone:''}${withIcon?' tag-with-icon':''}" data-name="${withIcon?'TAG-带ICON':'标签'}-${variant.name}"${node?` data-node-id="${node}"`:''}>${withIcon?`<span class="tag-icon" aria-hidden="true">${specimenAsset(variant.asset,variant.ink)}</span>`:''}<span>${escapeHTML(label)}</span></span>`;
}
const passwordRevealIcons={hidden:'icons/fa130',shown:'icons/9cd3e'};
const verificationCodeLength=6;
function verificationDigits(value) {
  return String(value).replace(/[０-９]/g,digit=>String.fromCharCode(digit.charCodeAt(0)-0xfee0)).replace(/[^0-9]/g,'').slice(0,verificationCodeLength);
}
function verificationDigitIcon(digit) {
  return digit===undefined?'':specimenAsset(`icons/password-${digit}`,'text-primary');
}
function catalogueField(kind,disabled=false,{label,id='',placeholder='请输入文字',required=false,value='',readOnly=false,error=false,describedBy='',clearable=true,footer='',className='',autocomplete='',size='regular',autoGrow=false,maxLength,node,min=0,max,searchIcon='fields/search-leading',trailing=''}={}) {
  const description=describedBy?` aria-describedby="${escapeHTML(describedBy)}"`:'';
  if(kind==='textarea'){
    const text=String(value).replace(/\r\n?/g,'\n');
    const limited=Number.isSafeInteger(maxLength)&&maxLength>=0;
    const leadingBreak=(autoGrow||limited)&&text.startsWith('\n')?'\n':'';
    const counter=limited?`<span class="catalogue-textarea-count">${text.length}/${maxLength}</span>`:'';
    const name=label||'多行输入框';
    const inputLabel=limited?`${name}，最多 ${maxLength} 字`:name;
    const handle=autoGrow&&!disabled&&!readOnly?`<button type="button" class="catalogue-textarea-resize" aria-label="调整文本域高度" title="拖动或用上下方向键调整高度">${specimenAsset('fields/textarea-resize','icon-input')}</button>`:'';
    return `<div class="field catalogue-field catalogue-field-multiline" data-tooltip-anchor${autoGrow?' data-auto-grow':''}${node?` data-node-id="${escapeHTML(node)}"`:''}>
      <textarea${id?` id="${escapeHTML(id)}"`:''} aria-label="${escapeHTML(inputLabel)}" placeholder="${escapeHTML(placeholder)}" rows="${autoGrow?4:3}"${limited?` maxlength="${maxLength}"`:''}${description}${error?' aria-invalid="true"':''}${required?' required':''}${disabled?' disabled':''}${readOnly?' readonly':''}>${leadingBreak}${escapeHTML(text)}</textarea>${handle}${footer?`<div class="catalogue-field-footer">${footer}</div>`:''}${counter}
    </div>`;
  }
  const withIcon=kind==='search', password=kind==='password', verification=kind==='verification';
  const number=kind==='number';
  const digits=verification?verificationDigits(value):number?String(value):value;
  const cells=verification?Array.from({length:verificationCodeLength},(_,index)=>`<span class="catalogue-verification-cell" aria-hidden="true">${verificationDigitIcon(digits[index])}</span>`).join(''):'';
  const codeAttributes=verification?` inputmode="numeric" pattern="[0-9]{${verificationCodeLength}}"`:'';
  const icon=withIcon?`<span class="input-icon">${specimenAsset(searchIcon,disabled?'button-border':'icon-input')}</span>`:'';
  const clear=disabled||readOnly||!clearable||password||verification||number?'':`<button type="button" class="catalogue-clear" aria-label="${withIcon?'清空搜索':'清空输入'}"${value?'':' hidden'}>${specimenAsset(closeIconAssets.small,'icon-input')}</button>`;
  const reveal=password&&!disabled?`<button type="button" class="catalogue-reveal" aria-label="显示密码" aria-pressed="false"${id?` aria-controls="${escapeHTML(id)}"`:''}>${specimenAsset(passwordRevealIcons.hidden,'icon-input')}</button>`:'';
  const type=withIcon?' type="search"':password?' type="password"':number?` type="number" step="1" min="${escapeHTML(min)}"${max===undefined?'':` max="${escapeHTML(max)}"`}`:'';
  const fill=autocomplete||(withIcon?'off':verification?'one-time-code':'');
  const name=withIcon?'输入框-左侧图标':password?'输入框-密码':verification?'验证码输入':number?'输入框-带上下调整':'输入框';
  const inputLabel=label||(withIcon?'带图标输入框':verification?'六位验证码':'输入框');
  const prompt=verification?'':` placeholder="${escapeHTML(placeholder)}"`;
  const small=size==='small';
  const state=disabled?'禁用':error?'错误':small?'小尺寸':'默认';
  const stateNode=node||(error?'542:1607':small?'652:2366':'');
  const steppers=number&&!disabled&&!readOnly?catalogueSteppers(inputLabel,{tabIndex:-1}):'';
  return `<div class="field catalogue-field${withIcon?' with-search':''}${password?' with-reveal':''}${verification?' catalogue-field-verification':''}${number?' catalogue-field-number':''}${className?' '+escapeHTML(className):''}" data-tooltip-anchor data-name="${name}-${state}"${small?' data-size="small"':''}${stateNode?` data-node-id="${escapeHTML(stateNode)}"`:''}>
    ${icon}<input${id?` id="${escapeHTML(id)}"`:''}${type}${fill?` autocomplete="${escapeHTML(fill)}"`:''} aria-label="${escapeHTML(inputLabel)}${disabled?'（禁用）':''}"${prompt}${digits?` value="${escapeHTML(digits)}"`:''}${codeAttributes}${description}${error?' aria-invalid="true"':''}${required?' required':''}${disabled?' disabled':''}${readOnly?' readonly':''}>${clear}${reveal}${cells}${steppers}${trailing}
  </div>`;
}

function wireCatalogueField(field) {
  const input=$('input',field),clear=$('.catalogue-clear',field);
  const controller=new AbortController();
  const options={signal:controller.signal};
  const update=()=>{clear.hidden=!input.value;};
  const reset=()=>{input.value='';input.dispatchEvent(new Event('input',{bubbles:true}));};
  input.addEventListener('input',update,options);
  clear.addEventListener('click',()=>{reset();input.focus();},options);
  input.addEventListener('keydown',event=>{
    if(event.key!=='Escape'||event.isComposing)return;
    if(generalTooltip?.dismissPrompt(input)){event.preventDefault();return;}
    if(!input.value)return;
    event.preventDefault();
    reset();
  },options);
  update();
  return ()=>controller.abort();
}
function catalogueSteppers(label,{tabIndex}={}) {
  const tab=tabIndex===undefined?'':` tabindex="${tabIndex}"`;
  return `<span class="steppers"><button type="button" class="step" data-step="1" aria-label="增加${escapeHTML(label)}"${tab}><span class="step-art">${img('inside-stroke/eef7b')}</span></button><button type="button" class="step" data-step="-1" aria-label="减少${escapeHTML(label)}"${tab}><span class="step-art">${img('inside-stroke/cf8e7')}</span></button></span>`;
}

function checkboxMark(state) {
  if(state==='checked'||state==='checked-disabled'){
    return `<span class="choice-check-mark choice-${state}">${specimenAsset(checkboxCheckIconAsset,'none','choice-check-glyph')}</span>`;
  }
  return state==='mixed'?'<img class="choice-mixed" src="assets/checkbox/9781e.svg" alt="">':'<span class="choice-box"></span>';
}
