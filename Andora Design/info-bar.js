'use strict';

const infoBarVariants=[
  {id:'plain',label:'单语句',node:'542:3941',icon:false},
  {id:'icon',label:'带ICON',node:'542:3943'},
  {id:'action',label:'带ICON和右侧操作',node:'542:3950',actionLabel:'去处理'},
  {id:'blue',label:'蓝色',node:'542:3958',tone:'blue'},
  {id:'yellow',label:'黄色',node:'542:3965',tone:'yellow',actionLabel:'去处理'},
  {id:'red',label:'红色',node:'542:3981',tone:'red',actionLabel:'去处理'},
  {id:'multiline',label:'换行效果',node:'542:3989',icon:false,repeat:4},
  {id:'multiline-icon',label:'带图标换行',node:'542:3973',tone:'yellow',actionLabel:'去处理',repeat:3}
];

const importantInfoBarNodes={green:'775:4547',yellow:'846:4591',red:'846:4607'};

function renderInfoBar(message,{tone='neutral',icon=true,iconAsset,leading,actionLabel='',actionIcon,actions='',detail,node='542:3943',important=false}={}) {
  const assets=important
    ? {blue:['threat-ai/conclusion-agent','color-brand'],green:['icons/todo','green-text'],yellow:['icons/todo','yellow-text'],red:['icons/todo','red-text']}
    : {neutral:['info-bar/4358a','text-secondary'],blue:['info-bar/15d86','color-brand'],yellow:['info-bar/dcbb2','yellow'],red:['info-bar/76420','red']};
  if(!Object.hasOwn(assets,tone))tone=important?'green':'neutral';
  const [asset,ink]=assets[tone];
  const action=actions||(actionLabel?catalogueButton({
    id:'info-bar-action',title:actionLabel,label:actionLabel,
    type:actionIcon?'text-button text-right':'regular',icon:actionIcon,ink:important?'icon-input':'text-secondary'
  },false,true,{demo:false}).replace('<button ','<button data-info-bar-action '):'');
  const text=`<p>${escapeHTML(message)}</p>`;
  const copy=detail===undefined?text:`<div class="ds-info-bar-copy">${text}<strong>${escapeHTML(detail)}</strong></div>`;
  const artwork=leading??(icon?specimenAsset(iconAsset??asset,ink):'');
  const background=important?'<span class="ds-data-card-background" aria-hidden="true"></span>':'';
  return `<div class="ds-info-bar${important?' ds-important-info-bar':''}" data-tone="${tone}" data-node-id="${escapeHTML(node)}">${background}${artwork?`<span class="ds-info-bar-icon" aria-hidden="true">${artwork}</span>`:''}${copy}${action?`<div class="ds-info-bar-action">${action}</div>`:''}</div>`;
}

function renderImportantInfoBar(message,{tone='green',node,actionIcon='ai-results/d50af',...options}={}) {
  const fallbackNode=Object.hasOwn(importantInfoBarNodes,tone)?importantInfoBarNodes[tone]:importantInfoBarNodes.green;
  return renderInfoBar(message,{...options,tone,node:node??fallbackNode,actionIcon,important:true});
}

function wireInfoBar(root,{onAction}={}) {
  const button=root.querySelector('[data-info-bar-action]');
  const handle=()=>{
    root.dispatchEvent(new CustomEvent('infobaraction',{bubbles:true,detail:{message:root.querySelector('p').textContent,tone:root.dataset.tone}}));
    onAction?.(root);
  };
  button?.addEventListener('click',handle);
  return {destroy:()=>button?.removeEventListener('click',handle)};
}

function renderInfoBarExamples() {
  const message='优先检查高频错误接口的上游依赖与超时配置';
  return `<div class="info-bar-examples">${infoBarVariants.map(variant=>renderInfoBar(message.repeat(variant.repeat||1),variant)).join('')}</div>`;
}

function renderImportantInfoBarExamples() {
  const message='结论待审查，请核对调查证据';
  const actionLabel='核对证据';
  const variants=Object.keys(importantInfoBarNodes).map(tone=>renderImportantInfoBar(message,{tone,actionLabel}));
  const multiline=renderImportantInfoBar(message.repeat(6),{node:'859:5535',actionLabel});
  return `<div class="info-bar-examples important-info-bar-examples">${variants.join('')}${multiline}</div>`;
}
