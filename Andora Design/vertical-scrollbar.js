'use strict';

let scrollViewportCount=0;

function scrollViewportByWheel(viewport,event) {
  if(event.ctrlKey)return;
  const unit=event.deltaMode===1?16:event.deltaMode===2?viewport.clientHeight:1;
  const distance=event.deltaY*unit;
  if(!distance)return;
  viewport.scrollTop+=distance;
  event.preventDefault();
}

function wireVerticalScrollbar(viewport,scrollbar,{content=viewport.firstElementChild,onScroll,fixedHeader}={}) {
  const thumb=scrollbar.firstElementChild;
  let drag=null;
  viewport.id||=`scroll-viewport-${++scrollViewportCount}`;
  scrollbar.setAttribute('aria-controls',viewport.id);

  const scrollRange=()=>Math.max(0,viewport.scrollHeight-viewport.clientHeight);
  function sync() {
    const range=scrollRange();
    scrollbar.hidden=range===0;
    if(!range)return;
    const headerHeight=fixedHeader?.offsetHeight??0;
    if(fixedHeader)scrollbar.style.insetBlockStart=`${headerHeight}px`;
    const trackHeight=scrollbar.clientHeight;
    const bodyHeight=Math.max(0,viewport.clientHeight-headerHeight);
    const thumbHeight=Math.min(trackHeight,Math.max(24,trackHeight*bodyHeight/(bodyHeight+range)));
    const progress=Math.max(0,Math.min(1,viewport.scrollTop/range));
    thumb.style.height=`${thumbHeight}px`;
    thumb.style.transform=`translateY(${(trackHeight-thumbHeight)*progress}px)`;
    scrollbar.setAttribute('aria-valuenow',String(Math.round(progress*100)));
  }

  function dragTo(clientY) {
    const track=scrollbar.getBoundingClientRect();
    const travel=track.height-thumb.getBoundingClientRect().height;
    if(travel>0)viewport.scrollTop=(clientY-track.top-drag.grabOffset)/travel*scrollRange();
  }

  scrollbar.addEventListener('pointerdown',event=>{
    if(event.button!==0||drag)return;
    event.preventDefault();
    scrollbar.focus({preventScroll:true});
    const bounds=thumb.getBoundingClientRect();
    const onThumb=event.target===thumb;
    drag={pointerId:event.pointerId,grabOffset:onThumb?event.clientY-bounds.top:bounds.height/2};
    scrollbar.setPointerCapture(event.pointerId);
    scrollbar.setAttribute('data-dragging','');
    if(!onThumb)dragTo(event.clientY);
  });
  scrollbar.addEventListener('pointermove',event=>{
    if(event.pointerId===drag?.pointerId)dragTo(event.clientY);
  });
  const update=onScroll??sync;
  scrollbar.addEventListener('lostpointercapture',event=>{
    if(event.pointerId!==drag?.pointerId)return;
    drag=null;
    scrollbar.removeAttribute('data-dragging');
    update();
  });
  scrollbar.addEventListener('keydown',event=>{
    const step={ArrowUp:-40,ArrowDown:40,PageUp:-viewport.clientHeight,PageDown:viewport.clientHeight}[event.key];
    if(event.key==='Home')viewport.scrollTop=0;
    else if(event.key==='End')viewport.scrollTop=scrollRange();
    else if(step!==undefined)viewport.scrollTop+=step;
    else return;
    event.preventDefault();
  });
  scrollbar.addEventListener('wheel',event=>scrollViewportByWheel(viewport,event),{passive:false});
  viewport.addEventListener('scroll',update,{passive:true});
  const observer=new ResizeObserver(sync);
  observer.observe(viewport);
  if(content)observer.observe(content);
  if(fixedHeader)observer.observe(fixedHeader);
  sync();
  return sync;
}
