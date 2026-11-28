'use strict';

function renderDataCard({title, value, unit='', detail, icon, node, titleId='', variant='', className='', plain=false}) {
  const heading=variant?'h3':'h2';
  const label=variant?` aria-label="${escapeHTML(variant)}"`:` aria-labelledby="${escapeHTML(titleId)}"`;
  const id=titleId?` id="${escapeHTML(titleId)}"`:'';
  return `<article class="ds-data-card${plain?' ds-data-card--plain':''} ${escapeHTML(className)}" data-node-id="${escapeHTML(node)}"${label}>
    ${plain?'':'<span class="ds-data-card-background" aria-hidden="true"></span>'}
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
