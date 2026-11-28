'use strict';

let actionMenuCount=0;
let closeActiveActionMenu;

function actionMenuRows(items,divider,{allowSubmenu=true,showIcons=true}={}) {
  const groups=[[]];
  items.forEach((item,index)=>{
    if(item.separatorBefore)groups.push([]);
    const icon=showIcons&&item.icon?`<span class="ds-action-menu-icon" aria-hidden="true">${specimenAsset(item.icon,item.danger?'red':'text-primary')}</span>`:'';
    const branch=allowSubmenu&&item.children?.length?`<span class="ds-action-menu-arrow" aria-hidden="true">${specimenAsset('icons/52aa9','icon-canvas')}</span>`:'';
    groups.at(-1).push(`<button type="button" class="ds-action-menu-item${item.danger?' is-danger':''}" role="menuitem" tabindex="-1" data-action-menu-index="${index}"${branch?' aria-haspopup="menu" aria-expanded="false"':''}>${icon}<span class="ds-action-menu-label">${escapeHTML(item.label)}</span>${branch}</button>`);
  });
  const separator=`<span class="ds-action-menu-divider" role="separator"><span class="ds-action-menu-divider-art">${specimenAsset(divider,'menu-divider')}</span></span>`;
  return groups.map(group=>group.length?`<div class="ds-action-menu-group" role="group">${group.join('')}</div>`:'').join(separator);
}

function createActionMenu(trigger,{items=[],compact=false,onAction}={}) {
  const menuId=trigger.getAttribute('aria-controls')||`action-menu-${++actionMenuCount}`;
  const label=trigger.getAttribute('aria-label')||trigger.textContent.trim();
  const divider=compact?'action-menu/f2099':'action-menu/2c00c';
  const popups=document.createElement('div');
  popups.className='ds-action-menu-popups';
  popups.hidden=true;
  popups.innerHTML=`<div class="ds-action-menu${compact?' is-compact':''}" role="menu" id="${escapeHTML(menuId)}" aria-label="${escapeHTML(label)}">${actionMenuRows(items,divider,{showIcons:!compact})}</div>
    <div class="ds-action-menu ds-action-submenu" role="menu" data-node-id="341:1189" id="${escapeHTML(menuId)}-submenu" hidden></div>`;
  (trigger.closest('dialog')||document.body).append(popups);
  const [menu,submenu]=popups.children;
  const rows=Array.from(menu.querySelectorAll('[role="menuitem"]'));
  const focusRow=row=>row?.focus({preventScroll:row===trigger});
  const rowAt=(event)=>event.target.closest('[data-action-menu-index]');
  let listeners,anchorResize,branch=null,pointerTimer;

  trigger.dataset.actionMenuTrigger='';
  trigger.setAttribute('aria-haspopup','menu');
  trigger.setAttribute('aria-controls',menuId);
  trigger.setAttribute('aria-expanded','false');
  menu.dataset.nodeId=compact?'341:1230':'341:1104';
  rows.filter(row=>row.hasAttribute('aria-haspopup')).forEach(row=>row.setAttribute('aria-controls',submenu.id));

  function position() {
    if(popups.hidden)return;
    const anchor=trigger.getBoundingClientRect(),edge=8,gap=4;
    if(!anchor.width||anchor.bottom<=0||anchor.top>=innerHeight){close();return;}
    const below=innerHeight-edge-anchor.bottom-8,above=anchor.top-edge-8;
    const down=menu.scrollHeight<=below||below>=above;
    menu.style.maxHeight=`${Math.max(8,down?below:above)}px`;
    const top=down?anchor.bottom+8:anchor.top-menu.offsetHeight-8;
    let left=Math.max(edge,Math.min(anchor.left,innerWidth-edge-menu.offsetWidth));
    if(branch&&!submenu.hidden) {
      const leftFits=left-gap-submenu.offsetWidth>=edge;
      const rightLimit=innerWidth-edge-menu.offsetWidth-gap-submenu.offsetWidth;
      if(!leftFits)left=Math.max(edge,Math.min(left,rightLimit));
      const childLeft=left<=rightLimit?left+menu.offsetWidth+gap:left-gap-submenu.offsetWidth;
      submenu.style.left=`${childLeft}px`;
    }
    menu.style.left=`${left}px`;
    menu.style.top=`${top}px`;
    if(branch&&!submenu.hidden) {
      const rowTop=branch.getBoundingClientRect().top;
      submenu.style.top=`${Math.max(edge,Math.min(rowTop-gap,innerHeight-edge-submenu.offsetHeight))}px`;
    }
  }

  function setBranch(row,focus=false) {
    clearTimeout(pointerTimer);
    if(row!==branch) {
      if(submenu.contains(document.activeElement))focusRow(branch);
      branch?.setAttribute('aria-expanded','false');
      branch=row;
      submenu.hidden=!branch;
      if(branch) {
        const item=items[Number(branch.dataset.actionMenuIndex)];
        branch.setAttribute('aria-expanded','true');
        submenu.setAttribute('aria-label',item.label);
        submenu.innerHTML=actionMenuRows(item.children,'action-menu/2c00c',{allowSubmenu:false});
      }
      menu.dataset.nodeId=compact?'341:1230':branch?'344:1361':'341:1104';
      position();
    }
    if(focus)focusRow(submenu.querySelector('[role="menuitem"]'));
  }

  function close(focus=false) {
    if(popups.hidden)return;
    clearTimeout(pointerTimer);
    listeners.abort();
    anchorResize.disconnect();
    popups.hidden=true;
    trigger.setAttribute('aria-expanded','false');
    setBranch(null);
    if(closeActiveActionMenu===close)closeActiveActionMenu=undefined;
    if(focus)focusRow(trigger);
  }

  function open(last=false) {
    if(trigger.disabled||!rows.length)return;
    closeActiveActionMenu?.();
    closeActiveActionMenu=close;
    popups.hidden=false;
    trigger.setAttribute('aria-expanded','true');
    listeners=new AbortController();
    const {signal}=listeners;
    const closeOutside=event=>{
      if(!trigger.contains(event.target)&&!popups.contains(event.target))close();
    };
    document.addEventListener('pointerdown',closeOutside,{signal});
    document.addEventListener('focusin',closeOutside,{signal});
    document.addEventListener('scroll',position,{capture:true,signal});
    window.addEventListener('resize',position,{signal});
    anchorResize=new ResizeObserver(position);
    anchorResize.observe(trigger);
    const splitButton=trigger.closest('.ds-split-button');
    if(splitButton)anchorResize.observe(splitButton);
    position();
    if(!popups.hidden)focusRow(last?rows.at(-1):rows[0]);
  }

  trigger.addEventListener('click',()=>popups.hidden?open():close());
  trigger.addEventListener('keydown',event=>{
    if(event.key==='ArrowDown'||event.key==='ArrowUp') {
      event.preventDefault();
      open(event.key==='ArrowUp');
    }
    if(event.key==='Escape'&&!popups.hidden){event.preventDefault();close(true);}
  });
  menu.addEventListener('pointerover',event=>{
    const row=rowAt(event);
    if(event.pointerType!=='mouse'||!row||row.contains(event.relatedTarget))return;
    clearTimeout(pointerTimer);
    const next=row.hasAttribute('aria-haspopup')?row:null;
    if(branch&&next!==branch)pointerTimer=setTimeout(()=>setBranch(next),120);
    else setBranch(next);
  });
  submenu.addEventListener('pointerenter',()=>clearTimeout(pointerTimer));
  popups.addEventListener('click',event=>{
    const row=rowAt(event);
    if(!row)return;
    const index=Number(row.dataset.actionMenuIndex);
    const item=submenu.contains(row)?items[Number(branch.dataset.actionMenuIndex)].children[index]:items[index];
    if(row.hasAttribute('aria-haspopup')){setBranch(row,true);return;}
    close(true);
    onAction?.(item,trigger);
  });
  popups.addEventListener('keydown',event=>{
    clearTimeout(pointerTimer);
    const row=rowAt(event),inSubmenu=submenu.contains(row);
    if(event.key==='Tab'){close(true);return;}
    if(event.key==='Escape'||(inSubmenu&&event.key==='ArrowLeft')) {
      event.preventDefault();
      if(inSubmenu){focusRow(branch);setBranch(null);}
      else close(true);
      return;
    }
    if(event.key==='ArrowRight'&&row?.hasAttribute('aria-haspopup')) {
      event.preventDefault();
      setBranch(row,true);
      return;
    }
    if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return;
    event.preventDefault();
    const entries=inSubmenu?Array.from(submenu.querySelectorAll('[role="menuitem"]')):rows;
    const index=entries.indexOf(row),offset=event.key==='ArrowDown'?1:-1;
    const next=event.key==='Home'?0:event.key==='End'?entries.length-1:(index+offset+entries.length)%entries.length;
    if(!inSubmenu&&entries[next]!==branch)setBranch(null);
    focusRow(entries[next]);
  });
  return {close};
}
