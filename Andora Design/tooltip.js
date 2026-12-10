'use strict';

const generalTooltipArrows={
  top:{node:'365:3712',opposite:'bottom',protrusion:6},
  bottom:{node:'365:3718',opposite:'top',protrusion:6},
  right:{node:'367:3726',opposite:'left',protrusion:7},
  left:{node:'367:3732',opposite:'right',protrusion:7}
};

function renderGeneralTooltip(text,node='344:1423',placement='') {
  const arrow=Object.hasOwn(generalTooltipArrows,placement)?generalTooltipArrows[placement]:null;
  return `<div class="ds-general-tooltip" data-node-id="${escapeHTML(arrow?.node??node)}"${arrow?` data-placement="${placement}"`:''}><span class="ds-general-tooltip-text">${escapeHTML(text)}</span><span class="ds-general-tooltip-arrow" aria-hidden="true">${specimenAsset('tooltip/a087d','bg-tooltip-usual')}</span></div>`;
}

function renderGeneralTooltipExamples() {
  const examples=[
    {text:'达到套餐使用上限',node:'344:1424'},
    {text:'达到套餐使用上限后，你仍可使用额度继续工作',node:'344:1452'},
    {text:'达到套餐使用上限',placement:'top'},
    {text:'请填写必填项',placement:'bottom'},
    {text:'请继续填写请继续填写请继续填写请继续填写',placement:'right'},
    {text:'达到套餐使用上限',placement:'left'}
  ];
  return `<div class="tooltip-specimens general-tooltip-specimens">${examples.map(({text,node,placement})=>renderGeneralTooltip(text,node,placement)).join('')}</div>`;
}

function positionTooltipLayer(layer,anchor) {
  const {clientWidth,clientHeight}=document.documentElement;
  const {width,height}=layer.getBoundingClientRect();
  const gap=8;
  const left=anchor.left+(anchor.width-width)/2;
  const above=anchor.top-height-gap;
  const top=above>=gap?above:anchor.bottom+gap;
  layer.style.left=`${Math.max(gap,Math.min(left,clientWidth-width-gap))}px`;
  layer.style.top=`${Math.max(gap,Math.min(top,clientHeight-height-gap))}px`;
}

function positionArrowTooltip(layer,bubble,anchor,preferred) {
  const {clientWidth,clientHeight}=document.documentElement;
  const {width,height}=layer.getBoundingClientRect();
  const gap=8;
  const verticalOffset=gap+generalTooltipArrows.top.protrusion;
  const horizontalOffset=gap+generalTooltipArrows.left.protrusion;
  const remaining={
    top:anchor.top-height-verticalOffset-gap,
    bottom:clientHeight-anchor.bottom-height-verticalOffset-gap,
    right:clientWidth-anchor.right-width-horizontalOffset-gap,
    left:anchor.left-width-horizontalOffset-gap
  };
  const sides=Object.keys(remaining);
  const placement=[preferred,generalTooltipArrows[preferred].opposite,...sides].find(side=>remaining[side]>=0)
    ??sides.reduce((best,side)=>remaining[side]>remaining[best]?side:best,preferred);
  const centerX=anchor.left+anchor.width/2,centerY=anchor.top+anchor.height/2;
  const vertical=placement==='top'||placement==='bottom';
  const x=vertical?centerX-width/2:placement==='left'?anchor.left-width-horizontalOffset:anchor.right+horizontalOffset;
  const y=vertical?(placement==='top'?anchor.top-height-verticalOffset:anchor.bottom+verticalOffset):centerY-height/2;
  const left=Math.max(gap,Math.min(x,clientWidth-width-gap));
  const top=Math.max(gap,Math.min(y,clientHeight-height-gap));
  const arrowOffset=vertical?centerX-left:centerY-top;
  const edge=12;
  const arrowLimit=(vertical?width:height)-edge;
  layer.style.left=`${left}px`;
  layer.style.top=`${top}px`;
  bubble.dataset.placement=placement;
  bubble.dataset.nodeId=generalTooltipArrows[placement].node;
  bubble.style.setProperty('--tooltip-arrow-offset',`${Math.max(edge,Math.min(arrowOffset,arrowLimit))}px`);
}

let generalTooltip;

document.addEventListener('DOMContentLoaded',()=>{
  const selector='[data-tooltip]';
  const hoverDelay=600;
  const layer=document.createElement('div');
  layer.className='ds-tooltip-layer general-tooltip-layer';
  layer.id='general-tooltip';
  layer.setAttribute('role','tooltip');
  layer.innerHTML=renderGeneralTooltip('');
  layer.hidden=true;
  document.body.append(layer);
  const bubble=layer.firstElementChild;
  const content=bubble.querySelector('.ds-general-tooltip-text');
  let activeTrigger,activeAnchor,activePlacement,prompt,hideTimer;
  let hoverTrigger,hoverTimer;

  function cancelHover() {
    clearTimeout(hoverTimer);
    hoverTrigger=null;
  }

  function describe(trigger,include) {
    const ids=(trigger.getAttribute('aria-describedby')||'').split(/\s+/).filter(Boolean);
    if(ids.includes(layer.id)===include)return;
    const next=include?[...ids,layer.id]:ids.filter(id=>id!==layer.id);
    if(next.length)trigger.setAttribute('aria-describedby',next.join(' '));
    else trigger.removeAttribute('aria-describedby');
  }

  function hide() {
    clearTimeout(hideTimer);
    if(activeTrigger)describe(activeTrigger,false);
    activeTrigger=null;
    prompt=false;
    layer.hidden=true;
  }

  function position() {
    if(!activeTrigger)return;
    const anchor=activeAnchor.getBoundingClientRect();
    const {clientWidth,clientHeight}=document.documentElement;
    if(!anchor.width||!anchor.height||anchor.bottom<=0||anchor.top>=clientHeight||anchor.right<=0||anchor.left>=clientWidth){hide();return;}
    if(Object.hasOwn(generalTooltipArrows,activePlacement))positionArrowTooltip(layer,bubble,anchor,activePlacement);
    else{
      delete bubble.dataset.placement;
      bubble.dataset.nodeId='344:1423';
      bubble.style.removeProperty('--tooltip-arrow-offset');
      positionTooltipLayer(layer,anchor);
    }
  }

  function show(trigger,{message,anchor=trigger,placement=trigger.dataset.tooltipPlacement}={}) {
    const label=trigger.getAttribute('aria-label')?.trim()||trigger.textContent.trim();
    const text=message??(trigger.dataset.tooltip?.trim()||label);
    if(!text)return;
    cancelHover();
    if(trigger!==activeTrigger)hide();
    else clearTimeout(hideTimer);
    activeTrigger=trigger;
    activeAnchor=anchor;
    activePlacement=placement;
    prompt=message!==undefined;
    content.textContent=text;
    layer.toggleAttribute('data-tooltip-prompt',prompt);
    layer.hidden=false;
    describe(trigger,text!==label);
    position();
  }

  generalTooltip={
    showPrompt(trigger,message){
      show(trigger,{message,anchor:trigger.closest('[data-tooltip-anchor]')??trigger,placement:'bottom'});
    },
    dismiss(trigger){
      if(hoverTrigger===trigger)cancelHover();
      if(activeTrigger===trigger)hide();
    },
    dismissPrompt(trigger){
      if(!prompt||activeTrigger!==trigger)return false;
      hide();
      return true;
    }
  };

  function scheduleHide() {
    clearTimeout(hideTimer);
    hideTimer=setTimeout(()=>{
      if(activeTrigger&&!activeTrigger.matches(':focus-visible,:hover')&&!layer.matches(':hover'))hide();
    },160);
  }

  function scheduleHover(trigger) {
    cancelHover();
    if(trigger===activeTrigger&&!prompt){
      clearTimeout(hideTimer);
      return;
    }
    hoverTrigger=trigger;
    hoverTimer=setTimeout(()=>{
      hoverTrigger=null;
      if(trigger.isConnected&&trigger.matches(':hover'))show(trigger);
    },hoverDelay);
  }

  document.addEventListener('pointerover',event=>{
    if(event.pointerType==='touch')return;
    if(prompt&&activeAnchor.contains(event.target)&&!activeAnchor.contains(event.relatedTarget)){
      hide();
      return;
    }
    const trigger=event.target.closest(selector);
    if(trigger&&!trigger.contains(event.relatedTarget))scheduleHover(trigger);
  });
  document.addEventListener('pointerout',event=>{
    if(hoverTrigger?.contains(event.target)&&!hoverTrigger.contains(event.relatedTarget))cancelHover();
    if(!prompt&&activeTrigger?.contains(event.target)&&!activeTrigger.contains(event.relatedTarget))scheduleHide();
  });
  document.addEventListener('pointercancel',cancelHover);
  document.addEventListener('focusin',event=>{
    if(event.target.matches(`${selector}:focus-visible`))show(event.target);
  });
  document.addEventListener('focusout',event=>{
    if(event.target!==activeTrigger)return;
    if(prompt)hide();
    else scheduleHide();
  });
  document.addEventListener('input',event=>{
    if(prompt&&activeAnchor.contains(event.target))hide();
  });
  function dismiss() {
    cancelHover();
    hide();
  }
  document.addEventListener('click',dismiss);
  document.addEventListener('keydown',event=>{if(event.key==='Escape')dismiss();});
  layer.addEventListener('pointerenter',()=>clearTimeout(hideTimer));
  layer.addEventListener('pointerleave',scheduleHide);
  window.addEventListener('scroll',position,{capture:true,passive:true});
  window.addEventListener('resize',position);
});
