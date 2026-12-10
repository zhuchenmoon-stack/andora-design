'use strict';

function renderDataCard({title, value, unit='', detail, icon, node, titleId='', variant='', className='', plain=false, flow}) {
  const heading=variant?'h3':'h2';
  const label=variant?` aria-label="${escapeHTML(variant)}"`:` aria-labelledby="${escapeHTML(titleId)}"`;
  const id=titleId?` id="${escapeHTML(titleId)}"`:'';
  let background=plain?'':'<span class="ds-data-card-background" aria-hidden="true"></span>';
  const flowGlass=flow?.glass;
  if(flow) {
    const {base='purple',cool='cyan',warm='blue',speed=1.45,inheritPalette=false}=flow;
    const colors=[base,cool,warm].map((hue,i)=>`--flow-color-${i}:var(--chart-color-${escapeHTML(hue)}-100)`).join(';');
    background=`<span class="ds-data-card-background ds-data-card-background--flow" aria-hidden="true"${inheritPalette?'':' data-chart-color-fallback="141:10"'} style="${colors}">
      <andora-card-flow data-speed="${escapeHTML(String(speed))}"></andora-card-flow></span>`;
  }
  return `<article class="ds-data-card${plain?' ds-data-card--plain':''}${flowGlass?' ds-data-card--flow-glass':''} ${escapeHTML(className)}" data-node-id="${escapeHTML(node)}"${label}>
    ${background}
    <${heading} class="ds-data-card-title"${id}>${escapeHTML(title)}</${heading}>
    <p class="ds-data-card-value"><strong>${escapeHTML(value)}</strong>${unit?`<span class="ds-data-card-unit">${escapeHTML(unit)}</span>`:''}</p>
    ${detail}
    <span class="ds-data-card-icon" aria-hidden="true">${icon}</span>
  </article>`;
}

function renderDataCardBars(heights, {label, artwork={}}) {
  return `<div class="ds-data-card-bars" role="img" aria-label="${escapeHTML(label)}">${heights.map((height,index)=>artwork[index]
    ?`<img src="${escapeHTML(artwork[index])}" alt="">`
    :`<span class="ds-data-card-bar" style="--bar-height:${height}px"></span>`).join('')}</div>`;
}
