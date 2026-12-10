'use strict';

(() => {
  // The glass surface diffuses the fill, so sample its normalized field on a small grid.
  const width=64, height=32;
  const visible=new Set();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let request=0, lastDraw=null, elapsed=0;

  function paint(now) {
    if(lastDraw===null || now-lastDraw>=1000/30-1) {
      if(lastDraw!==null)elapsed+=now-lastDraw;
      lastDraw=now;
      for(const card of visible)card.draw(reduced.matches?0:elapsed);
    }
    request=reduced.matches?0:requestAnimationFrame(paint);
  }

  function schedule() {
    cancelAnimationFrame(request);
    lastDraw=null;
    if(visible.size && !document.hidden)request=requestAnimationFrame(paint);
  }

  const visibility=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries) {
      if(isIntersecting && target.isConnected) {
        target.readColors();
        visible.add(target);
      } else visible.delete(target);
    }
    schedule();
  });
  new MutationObserver(()=>{
    for(const card of visible)card.readColors();
    schedule();
  }).observe(document.documentElement,{subtree:true,attributeFilter:['data-chart-color-mode','data-theme']});
  reduced.addEventListener('change',schedule);
  document.addEventListener('visibilitychange',schedule);

  customElements.define('andora-card-flow',class extends HTMLElement {
    connectedCallback() {
      if(!this.context) {
        const canvas=document.createElement('canvas');
        canvas.width=width;
        canvas.height=height;
        this.context=canvas.getContext('2d');
        if(!this.context)return;
        this.pixels=this.context.createImageData(width,height);
        this.pixels.data.fill(255);
        this.append(canvas);
      }
      this.speed=Math.max(0,Math.min(2,Number(this.dataset.speed)));
      visibility.observe(this);
    }

    disconnectedCallback() {
      visibility.unobserve(this);
      visible.delete(this);
      schedule();
    }

    readColors() {
      const style=getComputedStyle(this);
      // All three paints are opaque chart-color-100 tokens, stored as six-digit hex.
      this.colors=[0,1,2].map(i=>{
        const hex=style.getPropertyValue('--flow-color-'+i).trim();
        const rgb=parseInt(hex.slice(1),16);
        return [rgb>>16,(rgb>>8)&255,rgb&255];
      });
    }

    draw(time) {
      // Same phase, domain warp, and two Gaussian fields as the Figma 三色流光 fill.
      const t=(time*0.00129*this.speed)%(2*Math.PI);
      const coolX=-0.43+0.34*Math.sin(t), coolY=0.29+0.27*Math.cos(t+0.24*Math.sin(t));
      const warmX=0.43+0.28*Math.cos(t), warmY=-0.47+0.27*Math.sin(t+0.38*Math.sin(t));
      const driftPhase=t+0.42*Math.sin(t);
      const [base,cool,warm]=this.colors;
      const pixels=this.pixels.data;
      for(let y=0;y<height;y++) {
        const py=1-2*(y+0.5)/height;
        const warpX=0.26*Math.sin(2.4*py+t);
        for(let x=0;x<width;x++) {
          const px=2*(x+0.5)/width-1;
          const qx=px+warpX, qy=py+0.26*Math.cos(2.2*px-t);
          const drift=qx-0.48*qy+0.28*Math.sin(2.8*qy-driftPhase);
          const s=Math.max(0,Math.min(1,(drift+0.65)/1.47));
          const bias=0.47*s*s*(3-2*s);
          const a=Math.exp(-(((qx-coolX)/0.76)**2+((qy-coolY)/0.69)**2));
          const b=Math.exp(-(((qx-warmX)/0.70)**2+((qy-warmY)/0.82)**2));
          const baseWeight=(1-b)*(1-a)*(1-bias), coolWeight=(1-b)*a;
          const warmWeight=1-baseWeight-coolWeight;
          const offset=4*(y*width+x);
          for(let k=0;k<3;k++)pixels[offset+k]=baseWeight*base[k]+coolWeight*cool[k]+warmWeight*warm[k];
        }
      }
      this.context.putImageData(this.pixels,0,0);
    }
  });
})();
