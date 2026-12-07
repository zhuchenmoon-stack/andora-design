'use strict';

function renderDataTable(rows,{scrolling=false,label='表格示例',rowCount=rows.length,numbered=false,extraColumns=[],columns,node='',actions=true,emptyContent}={}) {
  const fields=columns??[
    {title:'名称',className:'table-name-col',key:'name'},
    {title:'分类',className:'table-category-col',key:'category'},
    {title:'内容',className:'table-content-col',key:'description'},
    {title:'状态',className:'table-status-col',render:row=>row.tag},
    ...extraColumns.map((column,index)=>({...column,render:row=>escapeHTML(row.extra[index])}))
  ];
  const headers=actions?[...fields,{title:'操作',className:'table-actions-col'}]:fields;
  return `<div class="ds-table-frame${scrolling?' is-scrollable':''}" data-table="${scrolling?'scroll-table':columns?'custom':'table'}" data-row-count="${rowCount}" data-numbered="${numbered}"${node?` data-node-id="${escapeHTML(node)}"`:''}>
    <div class="ds-table-viewport" tabindex="0" role="region" aria-label="${escapeHTML(label)}"><table class="ds-table">
      <colgroup>${headers.map(({className})=>`<col class="${escapeHTML(className??'')}">`).join('')}</colgroup>
      <thead><tr>${headers.map(({title})=>`<th scope="col">${escapeHTML(title)}</th>`).join('')}</tr></thead>
      <tbody>${renderDataTableRows(rows,fields,{actions,emptyContent})}</tbody>
    </table></div></div>`;
}

function renderDataTableRows(rows,fields,{actions=true,emptyContent='暂无匹配数据'}={}) {
  if(!rows.length)return `<tr><td colspan="${fields.length+(actions?1:0)}" class="ds-table-empty">${emptyContent}</td></tr>`;
  return rows.map((row,index)=>{
    const cells=fields.map(field=>{
      if(field.render)return `<td>${field.render(row)}</td>`;
      const value=escapeHTML(row[field.key]);
      return `<td${field.truncate?` class="table-cell-truncate" title="${value}"`:''}>${value}</td>`;
    }).join('');
    const buttons=typeof actions==='function'?actions(row,index):`<button type="button" class="table-action" data-table-action="details" aria-label="查看第 ${index+1} 行详情">查看详情</button><button type="button" class="table-action danger" data-table-action="delete" aria-label="删除第 ${index+1} 行">删除</button>`;
    return `<tr data-row="${escapeHTML(row.id)}">${cells}${actions?`<td><div class="ds-table-actions">${buttons}</div></td>`:''}</tr>`;
  }).join('');
}

function renderDataTableSkeleton(rowCount,columnCount) {
  const cells='<td><span class="ds-skeleton-block ds-table-skeleton-bar"></span></td>'.repeat(columnCount);
  return `<tr class="ds-table-skeleton" aria-hidden="true">${cells}</tr>`.repeat(rowCount);
}

// One semantic table keeps frozen columns, header, and rows aligned while scrolling.
function catalogueTable(scrolling=false,{rowCount=scrolling?6:5,numbered=false,bulk=false}={}) {
  const defaultExample=!scrolling&&!bulk;
  const palette=scrolling?['green','brand','green','red','brand','yellow']:['green','brand','green','red','green','yellow'];
  const category=scrolling?'付费客户':'分类类型二';
  const descriptions=['内容描述内容描述内容描述','内容描述','内容描','内容描','内容描'];
  const extraColumns=scrolling?[
    {title:'负责人',className:'table-owner-col',values:['林晓','陈晨','王宁','李悦','赵明','周楠']},
    {title:'更新时间',className:'table-updated-col',values:['2026-11-03 09:20','2026-11-03 09:18','2026-11-03 09:15','2026-11-03 09:12','2026-11-03 09:08','2026-11-03 09:05']}
  ]:[];
  const rows=Array.from({length:rowCount},(_,i)=>{
    const name=bulk&&i===1?'这里是很长的名称四大':'这里是名称';
    const color=defaultExample?'yellow':palette[i%palette.length];
    return {
      id:i+1,
      name:numbered?name+' '+String(i+1).padStart(2,'0'):name,
      category,
      description:descriptions[i]??'内容描述',
      tag:catalogueTag(catalogueTagVariants.find(variant=>variant.color===color),true),
      extra:extraColumns.map(column=>column.values[i%column.values.length])
    };
  });
  return renderDataTable(rows,{scrolling,rowCount,numbered,extraColumns,label:scrolling?'滚动表格，名称和分类固定，左右方向键滚动其余列':'表格示例'});
}

function tableDetailMarkup(fields,{id='record-detail',title='查看详情'}={}) {
  const body=`<div class="ds-table-detail"><dl>${fields.map(([label,value,tag])=>`<div><dt>${escapeHTML(label)}</dt><dd>${tag??escapeHTML(value)}</dd></div>`).join('')}</dl></div>`;
  return modalMarkup({id,title,body,resizable:false,actions:'<button type="button" class="button" data-modal-close="cancel">关闭</button>'});
}

function showTableDetails(fields,{title}={}) {
  const dialog=document.createElement('dialog');
  dialog.className='ds-modal-dialog table-detail-dialog';
  dialog.setAttribute('aria-labelledby','record-detail-title');
  dialog.innerHTML=tableDetailMarkup(fields,{title});
  dialog.addEventListener('click',event=>{if(event.target.closest('[data-modal-close]'))dialog.close();});
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  document.body.append(dialog);dialog.showModal();
}

function downloadTableCsv(rows,filename) {
  const csv=rows.map(cells=>cells.map(value=>'"'+String(value).replaceAll('"','""')+'"').join(',')).join('\r\n');
  const url=URL.createObjectURL(new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download=filename;document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function wireCatalogueTables() {
  const dialog=document.createElement('dialog');
  dialog.className='ds-modal-dialog table-detail-dialog';
  document.body.append(dialog);
  let pendingRow=null,opener=null;
  dialog.addEventListener('click',event=>{
    const action=event.target.closest('[data-confirmation-action], [data-modal-close]');
    if(!action)return;
    if(action.dataset.confirmationAction==='confirm'&&pendingRow){
      const body=pendingRow.parentElement;
      opener=pendingRow.nextElementSibling?.querySelector('button')||pendingRow.previousElementSibling?.querySelector('button')||body.closest('.ds-table-viewport');
      pendingRow.remove();
      if(!body.rows.length)body.innerHTML=`<tr><td colspan="${body.closest('table').tHead.rows[0].cells.length}" class="ds-table-empty">暂无数据 <button type="button" class="table-action" data-table-action="reset">恢复示例</button></td></tr>`;
      body.closest('.ds-table-frame').dispatchEvent(new CustomEvent('tabledatachange',{bubbles:true}));
      toast('已删除该示例行');
    }
    dialog.close();
  });
  dialog.addEventListener('close',()=>{pendingRow=null;opener?.focus({preventScroll:true});});
  $('#components').addEventListener('click',event=>{
    const button=event.target.closest('[data-table-action]');
    if(!button)return;
    if(button.dataset.tableAction==='reset'){
      const frame=button.closest('.ds-table-frame');
      const scrolling=frame.classList.contains('is-scrollable');
      const parent=frame.parentElement;
      frame.outerHTML=catalogueTable(scrolling,{
        rowCount:Number(frame.dataset.rowCount)||undefined,
        numbered:frame.dataset.numbered==='true',
        bulk:frame.closest('[data-bulk]')!==null
      });
      parent.dispatchEvent(new CustomEvent('tablereset',{bubbles:true}));
      $('.ds-table-viewport',parent).focus({preventScroll:true});
      return;
    }
    const row=button.closest('tr');opener=button;
    if(button.dataset.tableAction==='delete'){
      pendingRow=row;
      dialog.classList.add('confirmation-dialog');
      dialog.setAttribute('aria-labelledby','table-confirmation-title');
      dialog.setAttribute('aria-describedby','table-confirmation-description');
      dialog.innerHTML=confirmationMarkup({id:'table-confirmation',title:'确认删除该内容？',description:'该记录将从当前表格移除。刷新页面可以恢复。'});
    }else{
      dialog.classList.remove('confirmation-dialog');
      dialog.setAttribute('aria-labelledby','table-detail-title');
      dialog.removeAttribute('aria-describedby');
      const cells=[...row.cells];
      const labels=[...row.closest('table').tHead.rows[0].cells].slice(0,-1).map(cell=>cell.textContent);
      dialog.innerHTML=tableDetailMarkup(labels.map((label,i)=>[label,cells[i].textContent,i===3?cells[i].innerHTML:undefined]),{id:'table-detail'});
    }
    dialog.showModal();
  });
}
