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

function renderInfoBar(message,{tone='neutral',icon=true,iconAsset,leading,actionLabel='',actionIcon,actions='',detail,node='542:3943'}={}) {
  const assets={neutral:['4358a','text-secondary'],blue:['15d86','color-brand'],yellow:['dcbb2','yellow'],red:['76420','red']};
  if(!Object.hasOwn(assets,tone))tone='neutral';
  const [asset,ink]=assets[tone];
  const action=actions||(actionLabel?catalogueButton({id:'info-bar-action',title:actionLabel,label:actionLabel,type:actionIcon?'text-button text-right':'regular',icon:actionIcon,ink:'text-secondary'},false,true,{demo:false}).replace('<button ','<button data-info-bar-action '):'');
  const text=`<p>${escapeHTML(message)}</p>`;
  const copy=detail===undefined?text:`<div class="ds-info-bar-copy">${text}<strong>${escapeHTML(detail)}</strong></div>`;
  const artwork=leading??(icon?specimenAsset(iconAsset??`info-bar/${asset}`,ink):'');
  return `<div class="ds-info-bar" data-tone="${tone}" data-node-id="${escapeHTML(node)}">${artwork?`<span class="ds-info-bar-icon" aria-hidden="true">${artwork}</span>`:''}${copy}${action?`<div class="ds-info-bar-action">${action}</div>`:''}</div>`;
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
