'use strict';
function bulkButton(action,label,icon,primary=false){
  const art=icon?'<span class="bulk-icon">'+specimenAsset('table-bulk/'+icon,primary?'color-ff':'icon-input')+'</span>':'';
  return '<button type="button" class="button specimen-button '+(icon?'left-icon ':'')+(primary?'primary':'')+'" data-bulk-action="'+action+'">'+art+label+'</button>';
}
function catalogueBulkTableActions(){
  return '<div class="catalogue-header-actions" data-bulk-toolbar>'+
    '<div class="bulk-count" role="status" hidden>已选 <strong>0</strong> 项</div>'+
    '<div class="bulk-normal-actions">'+bulkButton('download-all','下载所有数据','c4642')+bulkButton('enter','批量操作','83fd8')+'</div>'+
    '<div class="bulk-selected-actions" hidden>'+bulkButton('download','下载','c4642')+bulkButton('delete','删除','facf3')+bulkButton('cancel','取消')+'</div></div>';
}
function catalogueBulkTable(id,selected=false,toolbar=true){
  return '<div class="bulk-table" data-bulk="'+id+'" data-initial-bulk="'+selected+'" data-toolbar="'+toolbar+'">'+
    (toolbar?'<form class="bulk-filters">'+catalogueField('input',false,{label:'搜索表格内容'})+selectControl('bulk-status-'+id,'筛选状态')+bulkButton('reset','重置','ae0b3')+bulkButton('search','搜索','c383a',true)+'</form>':'')+
    catalogueTable(false,{rowCount:toolbar?18:6,numbered:toolbar,bulk:true})+(toolbar?'<div class="bulk-pagination"><nav class="ds-pagination" data-bulk-pagination data-size="regular" aria-label="表格分页"><button type="button" class="button right-icon pagination-size" aria-haspopup="menu" aria-expanded="false" aria-controls="bulk-pages-'+id+'" aria-label="选择每页条数"><span class="pagination-size-label"></span>'+paginationAsset('1053d','icon-input')+'</button><div class="pagination-pages"></div><span class="visually-hidden pagination-status" role="status" aria-live="polite"></span></nav></div>':'')+'</div>';
}
function wireBulkTables(){
  document.querySelectorAll('[data-bulk]').forEach(root=>{
    let bulk=root.dataset.initialBulk==='true',page=1,size=6,query='',status='',selected=new Set();
    const toolbar=root.dataset.toolbar==='true',filters=root.querySelector('.bulk-filters');
    const card=root.closest('.catalogue-content-card');
    const headerActions=toolbar?card.querySelector('[data-bulk-toolbar]'):null;
    let pager,statusSelect;
    const rows=()=>[...root.querySelectorAll('tbody tr[data-row]')];
    const matches=()=>rows().filter(row=>row.textContent.includes(query)&&(!status||row.querySelector('.tag').textContent.trim()===status));
    const current=()=>matches().slice((page-1)*size,page*size);
    function decorate(){
      const header=root.querySelector('thead th');
      if(!header.querySelector('input')){
        header.innerHTML=catalogueChoice('checkbox',{label:'名称'});
        header.querySelector('input').setAttribute('aria-label','全选当前页');
      }
      rows().forEach(row=>{
        const cell=row.cells[0];
        if(!cell.querySelector('input')){
          const name=cell.textContent;cell.innerHTML=catalogueChoice('checkbox',{label:name});
          cell.querySelector('input').setAttribute('aria-label','选择第 '+row.dataset.row+' 行');
        }
      });
    }
    function update(){
      root.classList.toggle('is-bulk',bulk);
      const all=rows(),ids=new Set(all.map(row=>row.dataset.row));
      selected=new Set([...selected].filter(id=>ids.has(id)));
      const filtered=matches();page=Math.min(page,Math.max(1,Math.ceil(filtered.length/size)));
      const visible=new Set(current());
      all.forEach(row=>{
        row.hidden=!visible.has(row);
        const checked=bulk&&selected.has(row.dataset.row);
        row.classList.toggle('is-selected',checked);
        row.querySelector('input').checked=checked;
      });
      const check=root.querySelector('thead input'),visibleRows=[...visible],count=visibleRows.filter(row=>selected.has(row.dataset.row)).length;
      check.checked=count>0&&count===visibleRows.length;check.indeterminate=count>0&&count<visibleRows.length;check.disabled=!visibleRows.length;
      let empty=root.querySelector('.bulk-empty');
      if(!filtered.length&&all.length&&!empty){empty=document.createElement('tr');empty.className='bulk-empty';empty.innerHTML='<td colspan="5" class="ds-table-empty">暂无匹配数据</td>';root.querySelector('tbody').append(empty);}
      if(filtered.length)empty?.remove();
      if(toolbar){
        filters.hidden=bulk;headerActions.querySelector('.bulk-normal-actions').hidden=bulk;
        headerActions.querySelector('.bulk-selected-actions').hidden=!bulk;headerActions.querySelector('.bulk-count').hidden=!bulk;
        headerActions.querySelector('.bulk-count strong').textContent=selected.size;
        ['download','delete'].forEach(action=>headerActions.querySelector('[data-bulk-action="'+action+'"]').disabled=!selected.size);
        pager?.setTotalItems(filtered.length);
      }
    }
    decorate();
    if(bulk)selected=new Set(['4','5']);
    if(toolbar){
      statusSelect=createSelect(filters.querySelector('.ds-select'),{label:'筛选状态',options:['修复中','MESH','DEBUG','代码容器']});
      pager=createPagination(root.querySelector('[data-bulk-pagination]'),{totalItems:rows().length,pageSize:size,pageSizes:[6,10]});
      root.addEventListener('paginationchange',e=>{page=e.detail.page;size=e.detail.pageSize;update();});
      filters.addEventListener('submit',e=>{e.preventDefault();search();});
    }
    function search(){query=filters.querySelector('input').value.trim();status=statusSelect.getValue();page=1;selected.clear();pager.setPage(1);update();}
    root.addEventListener('change',e=>{
      if(e.target.matches('thead input')){current().forEach(row=>e.target.checked?selected.add(row.dataset.row):selected.delete(row.dataset.row));update();}
      if(e.target.matches('tbody input')){const id=e.target.closest('tr').dataset.row;e.target.checked?selected.add(id):selected.delete(id);update();}
    });
    const dialog=document.createElement('dialog');dialog.className='ds-modal-dialog confirmation-dialog';document.body.append(dialog);
    let pendingIds=[];
    dialog.addEventListener('click',e=>{
      const button=e.target.closest('[data-confirmation-action]');if(!button)return;
      if(button.dataset.confirmationAction==='confirm'){
        rows().filter(row=>pendingIds.includes(row.dataset.row)).forEach(row=>row.remove());
        if(!rows().length)root.querySelector('tbody').innerHTML='<tr><td colspan="5" class="ds-table-empty">暂无数据 <button type="button" class="table-action" data-table-action="reset">恢复示例</button></td></tr>';
        selected.clear();update();toast('已删除所选记录');
      }
      dialog.close();
    });
    dialog.addEventListener('close',()=>{pendingIds=[];headerActions?.querySelector('[data-bulk-action="cancel"]').focus({preventScroll:true});});
    function download(items){
      downloadTableCsv([['名称','分类','内容','状态'],...items.map(row=>[...row.cells].slice(0,4).map(cell=>cell.textContent.trim()))],'表格数据.csv');
    }
    (toolbar?card:root).addEventListener('click',e=>{
      const button=e.target.closest('[data-bulk-action]');if(!button)return;
      switch(button.dataset.bulkAction){
        case 'enter':bulk=true;selected.clear();update();root.querySelector('thead input').focus();break;
        case 'cancel':bulk=false;selected.clear();update();headerActions.querySelector('[data-bulk-action="enter"]').focus();break;
        case 'search':search();break;
        case 'reset':filters.reset();statusSelect.reset();filters.querySelector('input').dispatchEvent(new Event('input',{bubbles:true}));search();break;
        case 'download-all':download(matches());break;
        case 'download':download(rows().filter(row=>selected.has(row.dataset.row)));break;
        case 'delete':
          pendingIds=[...selected];dialog.innerHTML=confirmationMarkup({id:'bulk-confirm-'+root.dataset.bulk,title:'确认删除所选 '+selected.size+' 项？',description:'所选记录将从当前表格移除。'});dialog.setAttribute('aria-labelledby','bulk-confirm-'+root.dataset.bulk+'-title');dialog.showModal();break;
      }
    });
    root.addEventListener('tabledatachange',update);
    root.addEventListener('tablereset',()=>{selected.clear();page=1;decorate();pager?.setPage(1);update();});
    update();
  });
}
