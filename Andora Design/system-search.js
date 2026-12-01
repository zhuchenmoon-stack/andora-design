'use strict';

function wireSystemSearch(dialog) {
  // Keep the component examples from the search design at the top of broad matches.
  const preferredIds=['text-button','primary-button','small-icon','large-icon','split-button'];
  const priorities=new Map(preferredIds.map((id,index)=>[id,index+1]));
  const pages=Object.entries(pageTitles).map(([id,title])=>{
    const nav=$(`#navigation [data-nav="${id}"]`);
    const section=nav?.closest('.subnavigation')?.previousElementSibling?.textContent.trim();
    const location=section||({
      foundations:'布局',spacing:'布局','log-search-results':'页面示例/日志搜索'
    }[id]??'设计系统');
    return {id,title:nav?.textContent.trim()||title,aliases:[title],location};
  });
  const components=sections.map(item=>{
    const page=componentCataloguePage(item.id);
    return {...item,page,location:`组件库/${pageTitles[page]}`};
  });
  const entries=[...components,...pages];
  const label='搜索组件、规范或页面';
  const closeButton=`<button type="button" class="system-search-close inline-icon-button" aria-label="关闭通用搜索">${specimenAsset(closeIconAssets.large,'icon-input')}</button>`;

  dialog.innerHTML=`
    ${catalogueField('search',false,{
      id:'component-search',label,placeholder:label,className:'system-search-field',
      clearable:false,searchIcon:'icons/98fe0',node:'711:2929',trailing:closeButton
    })}
    <div class="system-search-results" data-node-id="711:2945" hidden>
      <div class="system-search-viewport"><div class="system-search-content"></div></div>
      <div class="system-search-scrollbar" role="scrollbar" aria-label="搜索结果滚动条" aria-orientation="vertical" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0" hidden>
        <span class="system-search-scrollbar-thumb" aria-hidden="true"></span>
      </div>
    </div>
    <span class="visually-hidden system-search-status" role="status"></span>`;
  const input=$('#component-search',dialog),field=input.closest('.field');
  const panel=$('.system-search-results',dialog),status=$('.system-search-status',dialog);
  const viewport=$('.system-search-viewport',panel),content=$('.system-search-content',viewport);
  const syncScrollbar=wireVerticalScrollbar(viewport,$('.system-search-scrollbar',panel));
  input.setAttribute('role','combobox');
  input.setAttribute('aria-autocomplete','list');
  let matches=[],options=[],active=-1;

  function render() {
    const query=input.value.trim().toLowerCase();
    const rank=entry=>entry.title.toLowerCase()===query?0:priorities.get(entry.id)??preferredIds.length+1;
    matches=query?entries.filter(entry=>[entry.title,...(entry.aliases||[])].some(text=>text.toLowerCase().includes(query)))
      .sort((left,right)=>rank(left)-rank(right)):[];
    const rows=matches.map(({title,location})=>({text:title,trailingText:location}));
    panel.hidden=!query;
    content.innerHTML=rows.length?renderDataList([{rows}],{
      label:'搜索结果',className:'system-search-list',listboxId:'search-results'
    }):query?'<p class="system-search-empty">没有找到匹配项</p>':'';
    field.dataset.nodeId=query?'711:3533':'711:2929';
    options=$$('[role="option"]',content);
    active=-1;
    viewport.scrollTop=0;
    syncScrollbar();
    input.removeAttribute('aria-activedescendant');
    input.setAttribute('aria-expanded',String(Boolean(options.length)));
    if(options.length)input.setAttribute('aria-controls','search-results');
    else input.removeAttribute('aria-controls');
    status.textContent=!query?'':rows.length?`找到 ${rows.length} 项结果`:'没有找到匹配项';
  }

  function select(index) {
    options[active]?.setAttribute('aria-selected','false');
    active=index;
    const option=options[index];
    option.setAttribute('aria-selected','true');
    input.setAttribute('aria-activedescendant',option.id);
    option.scrollIntoView({block:'nearest'});
  }

  function openEntry(index) {
    const entry=matches[index];
    if(!entry)return;
    dialog.close();
    showContentView(entry.page??entry.id);
    if(entry.page)document.getElementById(entry.id).scrollIntoView({
      block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'
    });
  }

  input.addEventListener('input',render);
  input.addEventListener('keydown',event=>{
    if(event.isComposing||event.keyCode===229||!options.length)return;
    if(event.key==='ArrowDown'||event.key==='ArrowUp'){
      event.preventDefault();
      const next=event.key==='ArrowDown'?active+1:(active<0?options.length-1:active-1);
      select((next+options.length)%options.length);
    }else if(event.key==='Enter'){
      event.preventDefault();
      openEntry(Math.max(0,active));
    }
  });
  dialog.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&!event.isComposing&&event.keyCode!==229){
      event.preventDefault();
      event.stopPropagation();
      dialog.close();
    }
  },true);
  viewport.addEventListener('click',event=>openEntry(options.indexOf(event.target.closest('[role="option"]'))));
  $('.system-search-close',dialog).addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
  $('#search-open').addEventListener('click',()=>{
    stopPromptRotation();
    input.value='';
    render();
    dialog.showModal();
    input.focus();
  });
}
