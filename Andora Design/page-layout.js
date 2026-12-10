'use strict';
(() => {
  const workspace=document.querySelector('.workspace');
  const shell=workspace.closest('.app-shell');
  const scrollbar=shell.querySelector('.workspace-scrollbar');
  const header=document.getElementById('page-header');
  const leading=document.getElementById('page-header-leading');
  const secondaryActions=document.getElementById('page-header-actions');
  const primaryActions=document.getElementById('topbar-page-actions');
  const heading=document.getElementById('topbar-heading');
  const title=document.getElementById('page-title');
  const aiEntry=shell.querySelector('.ai-entry');
  const views=new Map();
  let previousY=0, offset=0, scrollHeaderWithContent=false;
  const height=()=>header.offsetHeight;
  const syncScrollbar=wireVerticalScrollbar(workspace,scrollbar,{content:document.getElementById('main'),onScroll:updateScroll});

  function syncScrollIndicators() {
    workspace.toggleAttribute('data-scrolled',workspace.scrollTop>0);
    syncScrollbar();
  }

  function applyOffset() {
    const visibleOffset=header.hasAttribute('data-pinned')?0:offset;
    const headerHeight=height();
    shell.style.setProperty('--page-header-offset',`${visibleOffset}px`);
    header.inert=visibleOffset>=headerHeight;
    header.dataset.scrollState=previousY<=headerHeight&&visibleOffset===previousY?'natural':visibleOffset>=headerHeight?'hidden':visibleOffset===0?'revealed':'sliding';
  }
  function setHeaderPinned(pinned) {
    header.toggleAttribute('data-pinned',pinned);
    updateScroll();
  }
  function resetScroll() {
    previousY=Math.max(0,workspace.scrollTop);
    offset=scrollHeaderWithContent?Math.min(previousY,height()):0;
    applyOffset();
    syncScrollIndicators();
  }
  function updateScroll() {
    // Keep the track stable under the pointer until the thumb is released.
    if(scrollbar.hasAttribute('data-dragging')){
      syncScrollIndicators();
      return;
    }
    // Clamp elastic overscroll at either end so bouncing never reverses the header.
    const y=Math.max(0,Math.min(workspace.scrollTop,workspace.scrollHeight-workspace.clientHeight));
    const h=height();
    // From the top, the first 48px follow the page one-for-one. After that,
    // scroll deltas reveal/hide the same header without moving the content.
    // Limit hiding to the distance from the origin: a revealed header merges
    // back into its natural position without jumping at the 48px boundary.
    offset=scrollHeaderWithContent?Math.min(y,h):Math.min(y,Math.max(0,Math.min(h,offset+y-previousY)));
    previousY=y;
    applyOffset();
    syncScrollIndicators();
  }

  function showView(view,{breadcrumbs}={}) {
    const config=views.get(view)??{};
    scrollHeaderWithContent=config.scrollHeaderWithContent??false;
    header.removeAttribute('data-pinned');
    header.toggleAttribute('data-scroll-with-content',scrollHeaderWithContent);
    const items=breadcrumbs??config.items??[];
    const hasBreadcrumbs=items.length>0;
    header.hidden=!config.leading;
    header.dataset.variant=config.leading?'custom':'none';
    aiEntry.hidden=config.showAiEntry===false;
    leading.replaceChildren();
    secondaryActions.replaceChildren();
    primaryActions.replaceChildren();
    if(config.leading)leading.append(config.leading);
    if(config.actions)(config.leading?secondaryActions:primaryActions).append(config.actions);
    heading.replaceChildren(title);
    title.classList.toggle('visually-hidden',hasBreadcrumbs);
    if(hasBreadcrumbs){
      const trail=createBreadcrumbs(items);
      heading.append(trail);
      trail.scrollLeft=trail.scrollWidth;
    }
    resetScroll();
  }
  function registerView(view,{actions,items=[],leading,showAiEntry,scrollHeaderWithContent}={}) {
    views.set(view,{actions,items,leading,showAiEntry,scrollHeaderWithContent});
  }
  registerView('form',{items:['数据库配置','数据库输出','新建输出'].map(label=>({label}))});
  window.pageLayout={showView,registerView,setHeaderPinned,getBreadcrumbs:view=>views.get(view)?.items??[]};
  showView(document.querySelector('.content-view:not([hidden])')?.dataset.view||'home');
})();
