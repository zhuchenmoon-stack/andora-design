'use strict';
function paginationAsset(file,ink,rotated=false) {
  return `<span class="pagination-asset${rotated?' is-rotated':''}"><img src="assets/pagination/${file}.svg" alt="" data-ink="${ink}"></span>`;
}
function renderPaginationArrow(direction,{disabled=false,label=direction==='previous'?'上一页':'下一页',asset,actionAttribute=''}={}) {
  const ink=disabled?'button-border':'icon-input';
  const icon=asset?`<span class="pagination-asset is-rotated">${specimenAsset(asset,ink)}</span>`:paginationAsset(direction==='previous'?(disabled?'4509f':'7bb68'):'b3b88',ink,true);
  return `<button type="button" class="pagination-item pagination-arrow" ${actionAttribute||`data-pagination-action="${direction}"`} aria-label="${escapeHTML(label)}"${disabled?' disabled':''}>${icon}</button>`;
}
function renderPagination(id,{size='regular',node=size==='small'?'201:485':'201:417',label='表格分页',example=false}={}) {
  return `<nav class="ds-pagination"${example?' data-pagination':''} data-size="${size}" data-node-id="${escapeHTML(node)}" aria-label="${escapeHTML(label)}"><button type="button" class="button right-icon pagination-size" aria-haspopup="menu" aria-expanded="false" aria-controls="${escapeHTML(id)}" aria-label="选择每页条数"><span class="pagination-size-label"></span>${paginationAsset('1053d','icon-input')}</button><div class="pagination-pages"></div><span class="visually-hidden pagination-status" role="status" aria-live="polite" aria-atomic="true"></span></nav>`;
}
function cataloguePagination() {
  return `<div class="pagination-scroll">${renderPagination('pagination-size-regular',{label:'翻页器示例',example:true})}</div>`;
}
function cataloguePaginationActions() {
  return `<div class="pagination-size-switch">${catalogueTabs({labels:['32px','28px'],label:'翻页器尺寸'})}</div>`;
}
function selectCataloguePaginationSize(tab) {
  const small=tab===tab.parentElement.lastElementChild;
  const pager=document.querySelector('#pagination [data-pagination]');
  pager.dataset.size=small?'small':'regular';
  pager.dataset.nodeId=small?'201:485':'201:417';
}
function createPagination(root,{totalItems=2093201200,pageSize=100,page=1,pageSizes=[20,50,100]}={}) {
  const pages=root.querySelector('.pagination-pages');
  const trigger=root.querySelector('.pagination-size');
  const label=root.querySelector('.pagination-size-label');
  const status=root.querySelector('.pagination-status');
  const popup=document.createElement('div');
  popup.className='ds-select-popup pagination-size-popup';
  popup.id=trigger.getAttribute('aria-controls');
  popup.hidden=true;
  document.body.append(popup);
  const totalPages=()=>Math.max(1,Math.ceil(totalItems/pageSize));
  const number=value=>Math.min(totalPages(),Math.max(1,Math.trunc(Number(value))||1));
  page=number(page);

  function visiblePages() {
    const last=totalPages();
    const visible=new Set([1,last,Math.max(1,page-1),page,Math.min(last,page+1)]);
    const sorted=[...visible].sort((a,b)=>a-b),result=[];
    sorted.forEach((item,index)=>{
      const previous=sorted[index-1];
      if(index&&item-previous===2)result.push(previous+1);
      else if(index&&item-previous>2)result.push(null);
      result.push(item);
    });
    return result;
  }
  function state() {
    return {page,pageSize,totalItems,totalPages:totalPages(),start:totalItems?(page-1)*pageSize+1:0,end:Math.min(page*pageSize,totalItems)};
  }
  function render() {
    label.textContent=`每页${pageSize}条`;
    // Preserve the explicit text-frame widths in the Figma variants.
    label.style.width=({20:'59px',50:'59px',100:'68px'})[pageSize]||'';
    const last=totalPages();
    const arrow=(direction,disabled)=>renderPaginationArrow(direction,{disabled});
    pages.innerHTML=arrow('previous',page===1)+visiblePages().map(item=>item===null?`<span class="pagination-gap" aria-hidden="true">${paginationAsset('28d33','text-secondary')}</span>`:`<button type="button" class="pagination-item" data-page="${item}" aria-label="第 ${item} 页"${item===page?' aria-current="page"':''}><span class="pagination-number"${String(item).length>1?` style="min-width:${Math.ceil(String(item).length*8.5)}px"`:''}>${item}</span></button>`).join('')+arrow('next',page===last);
    status.textContent=`第 ${page} 页，共 ${last} 页，每页 ${pageSize} 条`;
    root.dataset.page=page;
    root.dataset.pageSize=pageSize;
    root.dataset.totalPages=last;
  }
  function setPage(value,{focus=false}={}) {
    const next=number(value);
    if(next===page)return;
    page=next;render();
    if(focus)pages.querySelector('[aria-current]')?.focus({preventScroll:true});
    root.dispatchEvent(new CustomEvent('paginationchange',{bubbles:true,detail:state()}));
  }
  function setPageSize(value) {
    const next=Number(value);
    if(!pageSizes.includes(next)||next===pageSize)return;
    pageSize=next;page=1;render();
    root.dispatchEvent(new CustomEvent('paginationchange',{bubbles:true,detail:state()}));
  }
  function close(focus=false) {
    popup.hidden=true;trigger.setAttribute('aria-expanded','false');
    if(focus)trigger.focus({preventScroll:true});
  }
  function position() {
    if(popup.hidden)return;
    const rect=trigger.getBoundingClientRect();
    popup.style.setProperty('--select-menu-width',`${rect.width}px`);
    const top=rect.bottom+2;
    popup.style.left=`${Math.max(4,Math.min(rect.left-2,innerWidth-popup.offsetWidth-4))}px`;
    popup.style.top=`${top+popup.offsetHeight<=innerHeight-4?top:Math.max(4,rect.top-popup.offsetHeight-2)}px`;
  }
  function open(focus=false) {
    popup.innerHTML=`<div class="select-menu"><div role="menu" aria-label="每页条数">${pageSizes.map(size=>`<div class="select-option-row"><button type="button" class="select-option" role="menuitemradio" data-page-size="${size}" aria-checked="${size===pageSize}"><span>每页${size}条</span></button></div>`).join('')}</div></div>`;
    popup.hidden=false;trigger.setAttribute('aria-expanded','true');position();
    if(focus)popup.querySelector('[aria-checked="true"]')?.focus();
  }
  trigger.addEventListener('click',()=>popup.hidden?open():close());
  trigger.addEventListener('keydown',event=>{
    if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();open(true);}
    if(event.key==='Escape')close();
  });
  popup.addEventListener('click',event=>{
    const option=event.target.closest('[data-page-size]');
    if(option){setPageSize(option.dataset.pageSize);close(true);}
  });
  popup.addEventListener('keydown',event=>{
    const options=[...popup.querySelectorAll('[data-page-size]')],index=options.indexOf(document.activeElement);
    const next={ArrowDown:(index+1)%options.length,ArrowUp:(index+options.length-1)%options.length,Home:0,End:options.length-1}[event.key];
    if(next!==undefined){event.preventDefault();options[next].focus();}
    if(event.key==='Escape'){event.preventDefault();close(true);}
    if(event.key==='Tab')close(true);
  });
  pages.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button||button.disabled)return;
    setPage(button.dataset.page||page+(button.dataset.paginationAction==='next'?1:-1),{focus:true});
  });
  pages.addEventListener('keydown',event=>{
    const next={ArrowLeft:page-1,ArrowRight:page+1,Home:1,End:totalPages()}[event.key];
    if(next!==undefined){event.preventDefault();setPage(next,{focus:true});}
  });
  const lifecycle=new AbortController();
  const {signal}=lifecycle;
  document.addEventListener('pointerdown',event=>{if(!root.contains(event.target)&&!popup.contains(event.target))close();},{signal});
  document.querySelector('.workspace').addEventListener('scroll',()=>close(),{passive:true,signal});
  window.addEventListener('resize',position,{signal});
  render();
  return {setPage,setPageSize,setTotalItems(value){ const next=Math.max(0,Number(value)||0);if(next===totalItems)return;totalItems=next;page=number(page);render(); },getState:state,
    destroy(){ lifecycle.abort(); popup.remove(); }};
}
function wirePaginationExamples() {
  document.querySelectorAll('[data-pagination]').forEach(root=>{root.pagination=createPagination(root);});
}
