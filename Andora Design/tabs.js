'use strict';

function catalogueTabs({labels=['选项一','选项二','选项三'], label='选项卡', small=false, disabledLast=false, underline=false, selectedIndex=0, node, panels=[]}={}) {
  const indicator=underline?'':'<span class="tab-indicator" aria-hidden="true"></span>';
  return `<div class="tabs${small?' tabs-small':''}${underline?' tabs-underline':''}" role="tablist" aria-label="${escapeHTML(label)}"${node?` data-node-id="${node}"`:''}>${indicator}${labels.map((text,index)=>{
    const panel=escapeHTML(panels[index]??'');
    const controls=panel?` id="${panel}-tab" aria-controls="${panel}"`:'';
    return `<button type="button" class="tab" role="tab"${controls} aria-selected="${index===selectedIndex}" tabindex="${index===selectedIndex?0:-1}"${disabledLast&&index===labels.length-1?' disabled':''}>${escapeHTML(text)}</button>`;
  }).join('')}</div>`;
}

function selectTab(tab) { $$('.tab',tab.parentElement).forEach(t=>{const selected=t===tab;t.setAttribute('aria-selected',String(selected));t.tabIndex=selected?0:-1;});  }
function syncTabIndicator(tabList,{animate=true}={}) {
  if(!tabList?.classList.contains('tabs')||tabList.classList.contains('tabs-underline'))return;
  let indicator=tabList.querySelector(':scope > .tab-indicator');
  if(!indicator){
    indicator=document.createElement('span');
    indicator.className='tab-indicator';
    indicator.setAttribute('aria-hidden','true');
    tabList.prepend(indicator);
  }
  const selected=$('.tab[aria-selected="true"], .tab[aria-pressed="true"]',tabList);
  if(!selected?.offsetWidth)return;
  const place=()=>{
    indicator.style.top=`${selected.offsetTop}px`;
    indicator.style.height=`${selected.offsetHeight}px`;
    indicator.style.width=`${selected.offsetWidth}px`;
    indicator.style.transform=`translateX(${selected.offsetLeft}px)`;
  };
  if(!animate||indicator.dataset.ready!=='true'){
    indicator.style.transition='none';
    place();
    indicator.getBoundingClientRect();
    indicator.style.transition='';
    indicator.dataset.ready='true';
    tabList.classList.add('has-tab-indicator');
    return;
  }
  place();
}
function watchTabIndicators(root=document.body) {
  const seen=new WeakSet();
  const resizeObserver=new ResizeObserver(entries=>{
    for(const entry of entries)syncTabIndicator(entry.target,{animate:false});
  });
  const track=list=>{
    if(seen.has(list)||!list.classList.contains('tabs')||list.classList.contains('tabs-underline'))return;
    seen.add(list);
    resizeObserver.observe(list);
    syncTabIndicator(list,{animate:false});
  };
  const scan=root=>{
    if(root.nodeType!==1)return;
    if(root.matches?.('.tabs'))track(root);
    root.querySelectorAll?.('.tabs').forEach(track);
  };
  scan(root);
  new MutationObserver(records=>{
    const lists=new Set();
    for(const record of records){
      if(record.type==='attributes'){
        const list=record.target.closest?.('.tabs');
        if(list)lists.add(list);
        continue;
      }
      for(const node of record.addedNodes)scan(node);
    }
    lists.forEach(list=>syncTabIndicator(list));
  }).observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-selected','aria-pressed']});
}
function wireTab(tab,onSelect,{preventPageScroll=false}={}) {
  function activate(button) {
    selectTab(button);
    onSelect?.(button);
  }
  tab.addEventListener('click',()=>activate(tab));
  tab.addEventListener('keydown',event=>{
    const tabList=tab.parentElement;
    const tabs=$$('.tab:not(:disabled):not([hidden])',tabList);
    let next;
    if(event.key==='ArrowRight')next=(tabs.indexOf(tab)+1)%tabs.length;
    if(event.key==='ArrowLeft')next=(tabs.indexOf(tab)+tabs.length-1)%tabs.length;
    if(event.key==='Home')next=0;
    if(event.key==='End')next=tabs.length-1;
    if(next===undefined)return;
    event.preventDefault();
    const selected=tabs[next];
    activate(selected);
    selected.focus({preventScroll:preventPageScroll});
    if(preventPageScroll&&tabList.scrollWidth>tabList.clientWidth){
      const {left,right}=selected.getBoundingClientRect();
      const bounds=tabList.getBoundingClientRect();
      tabList.scrollLeft+=left<bounds.left?left-bounds.left:Math.max(0,right-bounds.right);
    }
  });
}
