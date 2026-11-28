'use strict';

function renderDataList(groups,{label='列表',node,scrollable=false,background=false,className='',listboxId}={}) {
  const safeLabel=escapeHTML(label);
  const role=listboxId?'listbox':scrollable?'region':'group';
  const list=`<div class="ds-list${scrollable?' ds-list-scroll':''}${background?' ds-list--background':''}${className?' '+escapeHTML(className):''}" role="${role}" aria-label="${safeLabel}"${listboxId?` id="${escapeHTML(listboxId)}"`:''}${scrollable?' tabindex="0"':''}${node?` data-node-id="${escapeHTML(node)}"`:''}>
    <div class="ds-list-content">
      ${groups.map(({title,rows},groupIndex)=>`<section class="ds-list-group"${listboxId&&title?` role="group" aria-label="${escapeHTML(title)}"`:''}>
      ${title?`<h3 class="ds-list-heading">${escapeHTML(title)}</h3>`:''}
      <ul class="ds-list-rows" role="${listboxId?'none':'list'}">
        ${rows.map(({text,labelFor,leading,leadingInk='none',secondary,description,trailing,trailingText,content,hover=false,node:rowNode},rowIndex)=>`<li class="ds-list-row"${listboxId?` role="option" id="${escapeHTML(listboxId)}-${groupIndex}-${rowIndex}" aria-selected="false"`:''}${hover?' data-state="hover"':''}${rowNode?` data-node-id="${escapeHTML(rowNode)}"`:''}>
          ${content?`<div class="ds-list-cell">${content}</div>`:`
            ${leading?specimenAsset(escapeHTML(leading),escapeHTML(leadingInk),'ds-list-leading'):''}
            <div class="ds-list-cell ds-list-copy">
              ${labelFor?`<label for="${escapeHTML(labelFor)}">${escapeHTML(text)}</label>`:`<div>${escapeHTML(text)}</div>`}
              ${description?`<p class="ds-list-description">${escapeHTML(description)}</p>`:''}
            </div>
            ${secondary?`<div class="ds-list-cell">${escapeHTML(secondary)}</div>`:''}
            ${trailingText!=null?`<div class="ds-list-trailing"><span class="ds-list-text-value">${escapeHTML(trailingText)}</span></div>`:
              trailing?`<div class="ds-list-trailing">${trailing}</div>`:''}`}
        </li>`).join('')}
      </ul>
    </section>`).join('')}
    </div>
  </div>`;
  return scrollable?`<div class="ds-list-frame">${list}
    <div class="ds-list-scrollbar" role="scrollbar" aria-label="${safeLabel}滚动条" aria-orientation="vertical" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0" hidden>
      <span class="ds-list-scrollbar-thumb" aria-hidden="true"></span>
    </div>
  </div>`:list;
}
function renderSettingsList(groups,{label='设置列表',node}={}) {
  return renderDataList(groups,{label,node,className:'ds-settings-list'});
}

function renderDescriptionList(rows,{bordered=false,vertical=false,label='描述列表',node}={}) {
  const variant=vertical?' is-vertical':bordered?' is-bordered':'';
  const body=rows.flat().map(([term,detail,span])=>{
    const content=typeof detail==='function'?detail():escapeHTML(detail);
    return `<div class="ds-desc-item" style="--desc-span:${span}"><dt class="ds-desc-label">${escapeHTML(term)}</dt><dd class="ds-desc-value">${content}</dd></div>`;
  }).join('');
  return `<dl class="ds-desc${variant}" aria-label="${escapeHTML(label)}"${node?` data-node-id="${escapeHTML(node)}"`:''}>${body}</dl>`;
}
