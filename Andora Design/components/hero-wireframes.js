'use strict';

// Decorative wireframes used by the landing hero and the login illustration.
const renderHeroWireframes = (()=>{
  const brandMix=p=>`color-mix(in srgb,var(--color-brand) ${p}%,transparent)`;

  /* 幽灵组件：线框 UI 逐件组装 → Figma 式选框 → 消散循环 */
  const P=(i,x,y,w,h,o={})=>`<div class="lp-ghost-piece ${o.cls||''}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;--i:${i};--dx:${o.dx||0}px;--dy:${o.dy||0}px;${o.style||''}">${o.inner||''}</div>`;
  const R=n=>`border-radius:${n}px`;const RF='border-radius:9999px';
  const WHITE='background:var(--g-white)';
  const check='<svg width="10" height="10" viewBox="0 0 10 10" fill="none" style="position:absolute;left:3px;top:3px"><path d="M2 5.2 4.1 7.2 8 3" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const inkMix=p=>`color-mix(in srgb,var(--text-primary) ${p}%,transparent)`;
  const designs = {
    select: {width:168, height:128, pieces:
      P(0,0,0,168,32,{dy:-14,cls:'lp-g-box',style:R(6)})+
      P(1,12,13,64,6,{dx:-12,cls:'lp-g-text'})+
      P(2,146,10,8,8,{dx:10,style:'rotate:45deg;border-bottom:1px solid var(--g-line);border-right:1px solid var(--g-line)'})+
      P(3,0,40,168,88,{dy:16,cls:'lp-g-shadow',style:`${R(8)};background:var(--g-fill)`})+
      P(4,4,44,160,26,{dx:-18,cls:'lp-g-accent-soft',style:R(4)})+
      P(5,14,54,72,6,{dx:14,cls:'lp-g-accent-text'})+
      P(6,14,82,96,6,{dx:14,cls:'lp-g-text'})+
      P(7,14,108,56,6,{dx:14,cls:'lp-g-text'})},
    buttons: {width:184, height:32, pieces:
      P(0,0,0,96,32,{dx:-30,cls:'lp-g-accent',style:R(6)})+
      P(1,28,13,40,6,{dy:10,style:`${RF};${WHITE}`})+
      P(2,104,0,80,32,{dx:30,cls:'lp-g-box',style:R(6)})+
      P(3,124,13,40,6,{dy:-10,cls:'lp-g-text'})+
      P(4,96,-16,8,10,{dy:-8,style:'border-left:1px solid var(--g-accent-line);border-right:1px solid var(--g-accent-line)',inner:`<span style="position:absolute;left:0;right:0;top:50%;height:1px;background:var(--g-accent-line)"></span><span style="position:absolute;top:-13px;left:50%;transform:translateX(-50%);font:9px ui-monospace,Menlo,monospace;color:var(--g-accent-line)">8</span>`})},
    input: {width:240, height:64, pieces:
      P(0,0,0,56,6,{dx:-16,cls:'lp-g-text'})+
      P(1,0,16,240,40,{dy:16,style:`${R(6)};background:var(--g-fill);box-shadow:inset 0 0 0 1px var(--color-brand-48),0 0 0 3px var(--color-brand-8)`})+
      P(2,14,33,92,6,{dx:18,cls:'lp-g-text'})+
      P(3,114,28,1.5,16,{dy:-10,cls:'lp-caret',style:'background:var(--g-accent-line)'})+
      P(4,212,29,14,14,{dx:18,style:`${RF};border:1px solid var(--g-line)`})},
    switches: {width:176, height:58, pieces:
      P(0,0,0,40,22,{dx:-22,cls:'lp-g-accent',style:RF})+
      P(1,20,2,18,18,{dx:14,style:`${RF};background:#fff;box-shadow:0 1px 3px var(--color-overlay-16)`})+
      P(2,52,8,92,6,{dx:20,cls:'lp-g-text'})+
      P(3,0,36,40,22,{dx:-22,cls:'lp-g-soft',style:`${RF};box-shadow:inset 0 0 0 1px var(--g-line)`})+
      P(4,2,38,18,18,{dx:-10,style:`${RF};background:#fff;box-shadow:inset 0 0 0 1px var(--g-line)`})+
      P(5,52,44,68,6,{dx:20,cls:'lp-g-text'})},
    swatches: {width:198, height:40, pieces:
      [8,14,22,32,42,54].map((a,k)=>P(k,k*34,0,28,28,{dy:k%2?-18:18,style:`${R(6)};background:${brandMix(a)}`})).join('')+
      [0,1,2,3,4,5].map(k=>P(k+6,k*34+5,36,18,4,{dy:8,cls:'lp-g-text'})).join('')},
    checkboxes: {width:168, height:76, pieces:
      [104,76,120].map((lw,k)=>
        P(k*2,0,k*30,16,16,{dx:-18,cls:k<2?'lp-g-accent':'lp-g-box',style:R(4),inner:k<2?check:''})+
        P(k*2+1,28,k*30+5,lw,6,{dx:18,cls:'lp-g-text'})).join('')},
    avatars: {width:132, height:32, pieces:
      [0,1,2,3].map(k=>P(k,k*22,0,32,32,{dx:-14-k*6,cls:k===1?'lp-g-accent':'lp-g-soft',style:`${RF};border:2px solid #fff;box-shadow:inset 0 0 0 1px var(--g-line)`})).join('')+
      P(4,96,4,36,24,{dx:16,cls:'lp-g-soft',style:RF,inner:`<span style="position:absolute;left:10px;top:9px;height:6px;width:16px;${RF};background:var(--g-text)"></span>`})},
    tooltip: {width:128, height:44, pieces:
      P(0,0,0,128,28,{dy:-12,style:`${R(6)};background:${inkMix(10)}`})+
      P(1,58,28,12,6,{dy:-6,style:`background:${inkMix(10)};clip-path:polygon(0 0,100% 0,50% 100%)`})+
      P(2,14,11,88,6,{dx:12,style:`${RF};${WHITE}`})+
      P(3,60,38,8,8,{dy:10,cls:'lp-g-accent',style:RF})},
    tabs: {width:216, height:32, pieces:
      P(0,0,0,216,32,{dy:14,cls:'lp-g-soft',style:`${R(8)};box-shadow:inset 0 0 0 1px var(--g-line)`})+
      P(1,3,3,70,26,{dx:46,cls:'lp-g-box',style:`${R(6)};box-shadow:0 1px 3px var(--color-overlay-8)`})+
      P(2,20,13,36,6,{dy:-8,cls:'lp-g-accent-text'})+
      P(3,90,13,36,6,{dy:-8,cls:'lp-g-text'})+
      P(4,160,13,36,6,{dy:-8,cls:'lp-g-text'})},
    card: {width:232, height:128, pieces:
      P(0,0,0,232,128,{dy:18,cls:'lp-g-shadow',style:`${R(10)};background:var(--g-fill)`})+
      P(1,16,16,32,32,{dx:-16,cls:'lp-g-accent',style:RF})+
      P(2,58,20,96,8,{dx:18,cls:'lp-g-text'})+
      P(3,58,36,64,6,{dx:18,cls:'lp-g-text',style:'opacity:.7'})+
      P(4,16,66,200,6,{dx:-14,cls:'lp-g-text'})+
      P(5,16,80,160,6,{dx:-14,cls:'lp-g-text'})+
      P(6,152,94,64,22,{dy:12,cls:'lp-g-accent',style:R(5),inner:`<span style="position:absolute;left:16px;top:8px;height:6px;width:32px;${RF};${WHITE}"></span>`})},
    slider: {width:200, height:40, pieces:
      P(0,0,0,48,6,{dx:-14,cls:'lp-g-text'})+
      P(1,172,0,28,6,{dx:14,cls:'lp-g-accent-text'})+
      P(2,0,28,200,4,{dy:10,cls:'lp-g-soft',style:`${RF};box-shadow:inset 0 0 0 1px var(--g-line)`})+
      P(3,0,28,120,4,{dx:-40,style:`${RF};background:var(--g-accent-line)`})+
      P(4,112,22,16,16,{dx:-40,style:`${RF};border:2px solid var(--g-accent-line);background:#fff`})},
    tags: {width:220, height:56, pieces:
      [{x:0,y:0,w:56},{x:64,y:0,w:76,a:1},{x:148,y:0,w:72},{x:0,y:32,w:84},{x:92,y:32,w:60}].map((c,k)=>
        P(k,c.x,c.y,c.w,24,{dx:k%2?18:-18,dy:k>2?10:-10,cls:c.a?'lp-g-accent-soft':'lp-g-box',style:RF,inner:`<span style="position:absolute;left:12px;top:9px;height:6px;width:${c.w-24}px;${RF};background:${c.a?'var(--color-brand-48)':'var(--g-text)'}"></span>`})).join('')},
    bars: {width:168, height:96, pieces:
      P(0,0,95,168,1,{dx:-20,style:'background:var(--g-line)'})+
      [28,44,36,60,50,78,40].map((h,k)=>P(k+1,4+k*24,95-h,16,h,{dy:22,style:`border-radius:3px 3px 0 0;background:${brandMix(k===5?50:10+k*2.5)}`})).join('')+
      P(8,112,-6,40,16,{dy:-10,cls:'lp-g-accent',style:R(4),inner:`<span style="position:absolute;left:10px;top:5px;height:6px;width:20px;${RF};${WHITE}"></span>`})},
    pagination: {width:204, height:24, pieces:
      [0,1,2,3,4,5,6].map(k=>P(k,k*30,0,24,24,{dy:k%2?12:-12,cls:k===2?'lp-g-accent':'lp-g-box',style:R(5),inner:
        k===0?`<span style="position:absolute;left:9px;top:8px;width:7px;height:7px;border-bottom:1px solid var(--g-line);border-left:1px solid var(--g-line);transform:rotate(45deg)"></span>`:
        k===6?`<span style="position:absolute;left:9px;top:8px;width:7px;height:7px;border-bottom:1px solid var(--g-line);border-right:1px solid var(--g-line);transform:rotate(-45deg)"></span>`:
        `<span style="position:absolute;left:9px;top:9px;width:6px;height:6px;${RF};background:${k===2?'rgba(255,255,255,.85)':'var(--g-text)'}"></span>`})).join('')}
  };

  return function renderWireframes(placements, showDimensions=true) {
    return placements.map(({name, left, right, top, delay, duration})=>{
      const {width, height, pieces}=designs[name];
      const side=left===undefined?'right':'left';
      const offset=left??right;
      const caption=showDimensions?`<b>${width} × ${height}</b>`:'';
      return `<div class="lp-ghost" data-wireframe="${name}" style="${side}:${offset};top:${top}px;width:${width}px;height:${height}px;transform-origin:top ${side};--gd:${delay}s;--gdur:${duration}s">
        ${pieces}
        <div class="lp-ghost-select"><i style="left:-3px;top:-3px"></i><i style="right:-3px;top:-3px"></i><i style="left:-3px;bottom:-3px"></i><i style="right:-3px;bottom:-3px"></i>${caption}</div>
      </div>`;
    }).join('');
  };
})();
