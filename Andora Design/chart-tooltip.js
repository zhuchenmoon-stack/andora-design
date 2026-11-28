'use strict';

function renderChartTooltip(rows,heading='') {
  const node=rows.length===1?'247:6106':'255:6146';
  return `<div class="ds-chart-tooltip" data-node-id="${node}">
    ${heading?`<span class="ds-chart-tooltip-heading">${escapeHTML(heading)}</span>`:''}
    ${rows.map(({label,value,tone='red'})=>`<div class="ds-chart-tooltip-row">
      <span class="ds-chart-tooltip-label"><span class="ds-chart-tooltip-swatch" aria-hidden="true" data-tone="${escapeHTML(tone)}"${tone==='home-red'?' data-chart-color-fallback="141:10"':''}></span><span>${escapeHTML(label)}</span></span>
      <strong>${escapeHTML(value)}</strong>
    </div>`).join('')}
  </div>`;
}

function chartTooltipCell(label,value,tone,tabStop) {
  const name=escapeHTML(label);
  return `role="img" tabindex="${tabStop?0:-1}" aria-label="${name}，${value} 次（示例）" data-tooltip-label="${name}" data-tooltip-value="${value}" data-tooltip-tone="${tone}"`;
}

function chartTooltipTrigger(rows, label, tabStop, heading='') {
  const description = [label, ...rows.map(row => `${row.label} ${row.value}`)].join('，');
  return `role="img" tabindex="${tabStop ? 0 : -1}" aria-label="${escapeHTML(description)}" data-chart-tooltip="${escapeHTML(JSON.stringify(rows))}"${heading?` data-chart-tooltip-heading="${escapeHTML(heading)}"`:''}`;
}

const dismissChartTooltipWithin = (() => {
  const cellSelector='.weekly-chart-cell[data-tooltip-label]';
  const triggerSelector=`${cellSelector},[data-chart-tooltip]`;
  const layer=document.createElement('div');
  layer.className='ds-tooltip-layer chart-tooltip-layer';
  layer.setAttribute('aria-hidden','true');
  layer.hidden=true;
  document.body.append(layer);
  let activeTrigger;

  function hide() {
    layer.hidden=true;
    activeTrigger?.removeAttribute('data-chart-tooltip-active');
    activeTrigger=null;
  }
  function position() {
    const anchor=activeTrigger.getBoundingClientRect();
    const scrollport=activeTrigger.closest('.weekly-chart-scroll,.ds-column-scroll')?.getBoundingClientRect();
    const {clientWidth,clientHeight}=document.documentElement;
    if(!anchor.width||!anchor.height||anchor.right<=(scrollport?.left??0)||anchor.left>=(scrollport?.right??clientWidth)||anchor.bottom<=0||anchor.top>=clientHeight) {
      hide();
      return;
    }

    positionTooltipLayer(layer,anchor);
  }
  function show(trigger) {
    if(activeTrigger===trigger)return;
    hide();
    const {chartTooltip,tooltipLabel:label,tooltipValue:value,tooltipTone:tone}=trigger.dataset;
    const rows=chartTooltip ? JSON.parse(chartTooltip) : [{label,value,tone}];
    const palette=trigger.closest('[data-chart-color-fallback]')?.dataset.chartColorFallback;
    if(palette)layer.dataset.chartColorFallback=palette;
    else delete layer.dataset.chartColorFallback;
    layer.innerHTML=renderChartTooltip(rows,trigger.dataset.chartTooltipHeading);
    layer.hidden=false;
    activeTrigger=trigger;
    trigger.setAttribute('data-chart-tooltip-active','');
    position();
  }
  document.addEventListener('pointerover',event=>{
    const trigger=event.target.closest(triggerSelector);
    if(trigger&&event.pointerType!=='touch')show(trigger);
  });
  document.addEventListener('pointerout',event=>{
    if(activeTrigger?.contains(event.target)&&!activeTrigger.contains(event.relatedTarget)&&!activeTrigger.matches(':focus-visible'))hide();
  });
  document.addEventListener('click',event=>{
    const trigger=event.target.closest(triggerSelector);
    if(!trigger)hide();
    else if(event.pointerType==='touch')show(trigger);
  });
  document.addEventListener('focusin',event=>{
    const trigger=event.target.closest(triggerSelector);
    if(!trigger)return;
    const chart=trigger.closest('.weekly-chart,.horizontal-bar-chart,.axis-bar-chart,.ds-column-chart,.ds-multi-area-chart,.ds-pie-chart,[data-chart-tooltip-group]');
    if(!chart)return;
    const previous=chart.querySelector(`:is(${triggerSelector})[tabindex="0"]`);
    if(previous)previous.tabIndex=-1;
    trigger.tabIndex=0;
    if(trigger.matches(':focus-visible'))show(trigger);
  });
  document.addEventListener('focusout',event=>{
    if(event.target===activeTrigger)hide();
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape')hide();
    const bar=event.target.closest('[data-chart-tooltip]');
    if(bar) {
      const rows=[...bar.parentElement.querySelectorAll('[data-chart-tooltip]')];
      const index=rows.indexOf(bar);
      const next={ArrowUp:rows[index-1],ArrowDown:rows[index+1],ArrowLeft:rows[index-1],ArrowRight:rows[index+1],Home:rows[0],End:rows.at(-1)}[event.key];
      if(next) {
        event.preventDefault();
        next.focus();
      }
      return;
    }
    const cell=event.target.closest(cellSelector);
    if(!cell)return;
    const column=cell.closest('.weekly-chart-hour');
    const row=Array.from(cell.parentElement.children).indexOf(cell);
    let next;
    if(event.key==='ArrowUp')next=cell.previousElementSibling;
    if(event.key==='ArrowDown')next=cell.nextElementSibling;
    if(event.key==='ArrowLeft')next=column.previousElementSibling?.querySelectorAll(cellSelector)[row];
    if(event.key==='ArrowRight')next=column.nextElementSibling?.querySelectorAll(cellSelector)[row];
    if(next) {
      event.preventDefault();
      next.focus();
    }
  });
  window.addEventListener('scroll',()=>{
    if(activeTrigger?.isConnected&&activeTrigger.matches(':hover, :focus-visible'))position();
    else hide();
  },{capture:true,passive:true});
  window.addEventListener('resize',hide);
  return container => {
    if(activeTrigger && container.contains(activeTrigger))hide();
  };
})();
