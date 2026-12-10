'use strict';

function mountFlowCanvas(root) {
  const nodes = [
    {...flowNodesById.get('ingest'),x:40,y:126,description:'支付服务 · 最近 30 分钟',message:'已接入应用日志',status:'complete'},
    {...flowNodesById.get('parse'),x:348,y:126,description:'JSON · 自动识别字段',message:'已提取 11 个字段',status:'complete'},
    {...flowNodesById.get('filter'),x:656,y:34,description:'level ≥ ERROR',message:'已保留 7,563 条日志',status:'complete'},
    {...flowNodesById.get('trace'),x:964,y:34,message:'正在关联上下游请求',status:'running'},
    {...flowNodesById.get('aggregate'),x:656,y:218,message:'已按分钟统计错误数',status:'complete'},
    {...flowNodesById.get('visualize'),x:964,y:218,message:'等待渲染趋势图'}
  ];
  const edges = [[0,1],[1,2],[2,3],[1,4],[4,5]];
  const starterCount = nodes.length;
  const initialPositions = nodes.map(({x,y}) => ({x,y}));
  const connectionHint = '点击输出连接点，再点击另一张卡片的输入连接点。';
  const action = (name,label,title=label) => catalogueButton(
    {title,label,type:`text-button flow-canvas-${name}`},false,true,{demo:false}
  );

  root.innerHTML = `<div class="flow-canvas-header">
    <h3 id="flow-canvas-title">日志处理流程</h3>
    ${action('reset','重置布局')}
  </div>
  <div class="flow-canvas-feedback" role="status">
    <strong hidden>连线被拒绝</strong><span>${connectionHint}</span>
  </div>
  <div class="flow-canvas-frame">
    <p id="flow-canvas-description" class="visually-hidden">
      从节点库拖入节点，或点击添加。可拖动画布或节点，也可滚动平移画布。
      聚焦画布时按方向键平移，聚焦节点时按方向键移动节点。按 Escape 取消连线。
    </p>
    <div class="flow-canvas-viewport" role="region" aria-labelledby="flow-canvas-title" aria-describedby="flow-canvas-description" tabindex="0">
      <canvas class="flow-canvas-wires" aria-hidden="true"></canvas>
      <svg class="flow-canvas-draft" aria-hidden="true" hidden><path /></svg>
      <div class="flow-canvas-drop-target" aria-hidden="true" hidden></div>
      <div class="flow-canvas-plane">
        ${nodes.map(renderFlowCard).join('')}
      </div>
    </div>
    <div class="flow-canvas-controls" role="group" aria-label="画布缩放">
      ${action('zoom-out','−','缩小画布')}
      <output class="flow-canvas-level" aria-label="缩放比例"></output>
      ${action('zoom-in','+','放大画布')}
      ${action('fit','适应画布')}
    </div>
  </div>`;

  const viewport = root.querySelector('.flow-canvas-viewport');
  const plane = root.querySelector('.flow-canvas-plane');
  const dropTarget = root.querySelector('.flow-canvas-drop-target');
  const cards = [...plane.querySelectorAll('.ds-flow-card')];
  const canvas = root.querySelector('.flow-canvas-wires');
  const context = canvas.getContext('2d');
  const draft = root.querySelector('.flow-canvas-draft');
  const draftPath = draft.querySelector('path');
  const zoomOut = root.querySelector('.flow-canvas-zoom-out');
  const zoomIn = root.querySelector('.flow-canvas-zoom-in');
  const level = root.querySelector('.flow-canvas-level');
  const feedback = root.querySelector('.flow-canvas-feedback');
  const clamp = (value,min,max) => Math.max(min,Math.min(max,value));
  let zoom = 1;
  let offsetX=0, offsetY=0;
  let adjusted = false;
  let selectedCard;
  let selectedOutput;
  let wirePointer;

  function showFeedback(message=connectionHint,error=false) {
    feedback.toggleAttribute('data-error',error);
    feedback.querySelector('strong').hidden = !error;
    feedback.querySelector('span').textContent = message;
  }

  function setConnection(source,pointer) {
    selectedOutput=source;
    wirePointer=pointer;
    viewport.toggleAttribute('data-connecting',Boolean(source));
    const from = cards.indexOf(source?.closest('.ds-flow-card'));
    const connectedInputs = new Set();
    const connectedOutputs = new Set();
    const linkedTargets = new Set();
    for (const [start,end] of edges) {
      connectedOutputs.add(start);
      connectedInputs.add(end);
      if (start === from) linkedTargets.add(end);
    }
    cards.forEach((card,index) => {
      for (const port of card.querySelectorAll('[data-port]')) {
        const input = port.dataset.port === 'input';
        const connected = (input ? connectedInputs : connectedOutputs).has(index);
        const target = input && Boolean(source);
        port.toggleAttribute('data-connected',connected);
        if (!input) port.setAttribute('aria-pressed',String(port === source));

        let description = connected ? '已有连线。' : '尚未连接。';
        if (target) {
          if (index === from) description += '请选择另一张卡片。';
          else if (linkedTargets.has(index)) description += '已与当前输出连接。';
          else description += '可连接当前输出。';
        } else if (port === source) {
          description += '再次选择可取消连线。';
        }
        port.setAttribute('aria-description',description);
      }
    });
  }

  function moveNode(index,x,y) {
    const card = cards[index];
    Object.assign(nodes[index],{x,y});
    card.style.left = `${x}px`;
    card.style.top = `${y}px`;
  }

  function portCenter(port,bounds) {
    const rect = port.getBoundingClientRect();
    return {x:rect.left+rect.width/2-bounds.left,y:rect.top+rect.height/2-bounds.top};
  }

  function wireBend(start,end) {
    return Math.max(28*zoom,Math.abs(end.x-start.x)*0.55);
  }

  function drawDraft() {
    const visible = Boolean(selectedOutput && wirePointer);
    draft.toggleAttribute('hidden',!visible);
    if (!visible) return;
    const bounds = viewport.getBoundingClientRect();
    const start = portCenter(selectedOutput,bounds);
    const end = {x:wirePointer.clientX-bounds.left,y:wirePointer.clientY-bounds.top};
    const bend = Math.min(wireBend(start,end),Math.hypot(end.x-start.x,end.y-start.y)*0.55);
    draftPath.setAttribute('d',`M ${start.x} ${start.y} C ${start.x+bend} ${start.y} ${end.x-bend} ${end.y} ${end.x} ${end.y}`);
    draftPath.setAttribute('stroke-width',String(1.5*zoom));
  }

  function drawWires() {
    drawDraft();
    const width=viewport.clientWidth, height=viewport.clientHeight;
    if (!context || !width || !height) return;
    const density = Math.min(window.devicePixelRatio || 1,4096/Math.max(width,height));
    const pixelWidth = Math.round(width*density);
    const pixelHeight = Math.round(height*density);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    context.setTransform(pixelWidth/width,0,0,pixelHeight/height,0,0);
    context.clearRect(0,0,width,height);
    const bounds = viewport.getBoundingClientRect();
    const theme = getComputedStyle(viewport);
    const wireColor = theme.getPropertyValue('--color-brand-32').trim();
    const selectedWireColor = theme.getPropertyValue('--flow-wire-selected-color').trim();
    context.lineCap = 'round';
    for (const [from,to] of edges) {
      const start = portCenter(cards[from].querySelector('[data-port="output"]'),bounds);
      const end = portCenter(cards[to].querySelector('[data-port="input"]'),bounds);
      const active = selectedCard === cards[from] || selectedCard === cards[to];
      const bend = wireBend(start,end);
      context.strokeStyle = active ? selectedWireColor : wireColor;
      context.lineWidth = (active ? 2 : 1.5)*zoom;
      context.setLineDash(nodes[from].status === 'running' ? [5*zoom,5*zoom] : []);
      context.beginPath();
      context.moveTo(start.x,start.y);
      context.bezierCurveTo(start.x+bend,start.y,end.x-bend,end.y,end.x,end.y);
      context.stroke();
    }
  }

  function usableArea() {
    const bounds=viewport.getBoundingClientRect();
    const panel=root.parentElement.querySelector('.flow-library:not([hidden])');
    const left=panel ? panel.getBoundingClientRect().right-bounds.left+20 : 24;
    const right=bounds.width-24;
    const top=Math.min(92,bounds.height*0.22);
    const bottom=Math.max(top+1,bounds.height-58);
    return {left:Math.min(left,Math.max(24,right-60)),right,top,bottom};
  }

  function setCamera(x,y,next=zoom) {
    offsetX=x;
    offsetY=y;
    if (next !== zoom) plane.style.setProperty('--flow-port-target',`${clamp(28/next,28,40)}px`);
    zoom=next;
    plane.style.transform=`translate(${x}px,${y}px) scale(${zoom})`;
    const label=`${Math.round(zoom*100)}%`;
    if (level.value!==label) level.value=label;
    zoomOut.disabled = zoom <= 0.1;
    zoomIn.disabled = zoom >= 1.6;
    drawWires();
  }

  function updateZoom(next,point) {
    const {left,right,top,bottom}=usableArea();
    const {x,y}=point ?? {x:(left+right)/2,y:(top+bottom)/2};
    const target=clamp(next,0.1,1.6);
    const ratio=target/zoom;
    setCamera(x+(offsetX-x)*ratio,y+(offsetY-y)*ratio,target);
  }

  function fit(minimum=0.1) {
    if (!viewport.clientWidth || !viewport.clientHeight) return;
    const {left,right,top,bottom}=usableArea();
    const minX=Math.min(...nodes.map(node=>node.x));
    const minY=Math.min(...nodes.map(node=>node.y));
    const width=Math.max(...nodes.map((node,index)=>node.x+cards[index].offsetWidth))-minX;
    const height=Math.max(...nodes.map((node,index)=>node.y+cards[index].offsetHeight))-minY;
    const next=Math.max(minimum,Math.min((right-left)/width,(bottom-top)/height,1));
    const x=left+Math.max(0,(right-left-width*next)/2)-minX*next;
    const y=top+Math.max(0,(bottom-top-height*next)/2)-minY*next;
    setCamera(x,y,next);
  }

  function pointerPosition(event) {
    const bounds=viewport.getBoundingClientRect();
    return {x:event.clientX-bounds.left,y:event.clientY-bounds.top};
  }

  function updateLayout() {
    if (adjusted) drawWires();
    else fit(0.65);
  }

  function resetPositions() {
    initialPositions.forEach(({x,y},index) => moveNode(index,x,y));
  }

  function selectCard(card) {
    selectedCard?.querySelector('.ds-flow-card-select').setAttribute('aria-pressed','false');
    selectedCard=card;
    selectedCard?.querySelector('.ds-flow-card-select').setAttribute('aria-pressed','true');
  }

  function connectPort(port,pointer) {
    if (port.dataset.port === 'output') {
      const wasSelected = selectedOutput === port;
      if (wasSelected) setConnection();
      else setConnection(port,pointer);
      showFeedback(wasSelected ? connectionHint : '点击另一张卡片的输入连接点完成连线。');
      return;
    }
    if (!selectedOutput) {
      showFeedback(connectionHint);
      return;
    }
    const from = cards.indexOf(selectedOutput.closest('.ds-flow-card'));
    const to = cards.indexOf(port.closest('.ds-flow-card'));
    if (from === to) {
      showFeedback('请选择另一张卡片的输入连接点。',true);
    } else if (edges.some(([source,target]) => source === from && target === to)) {
      showFeedback('这两个连接点已连接。');
    } else {
      edges.push([from,to]);
      setConnection();
      showFeedback(`已连接「${nodes[from].title}」与「${nodes[to].title}」。`);
    }
  }

  viewport.addEventListener('click',event => {
    const port = event.target.closest('.ds-flow-card-port');
    if (port) {
      connectPort(port,event.detail ? {clientX:event.clientX,clientY:event.clientY} : undefined);
    } else {
      const card = event.target.closest('.ds-flow-card');
      if (selectedOutput) setConnection();
      showFeedback();
      selectCard(card === selectedCard ? undefined : card);
    }
    drawWires();
  });
  zoomOut.addEventListener('click',() => { adjusted=true; updateZoom(zoom-0.1); });
  zoomIn.addEventListener('click',() => { adjusted=true; updateZoom(zoom+0.1); });
  root.querySelector('.flow-canvas-fit').addEventListener('click',() => { adjusted=true; fit(); });
  root.querySelector('.flow-canvas-reset').addEventListener('click',() => {
    adjusted=false;
    setConnection();
    selectCard(undefined);
    showFeedback();
    resetPositions();
    fit(0.65);
  });

  viewport.addEventListener('keydown',event => {
    if (event.key === 'Escape') {
      setConnection();
      selectCard(undefined);
      showFeedback();
      drawWires();
      return;
    }
    const direction = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];
    if (!direction || event.target.matches('.ds-flow-card-port')) return;
    const [x,y] = direction;
    const index = cards.indexOf(event.target.closest('.ds-flow-card'));
    event.preventDefault();
    adjusted=true;
    if (index<0) {
      setCamera(offsetX-x*48,offsetY-y*48);
    } else {
      const node = nodes[index];
      moveNode(index,node.x+x*16,node.y+y*16);
      drawWires();
    }
  });

  viewport.addEventListener('wheel',event => {
    event.preventDefault();
    adjusted=true;
    const unit=event.deltaMode===1 ? 16 : event.deltaMode===2 ? viewport.clientHeight : 1;
    const x=event.deltaX*unit, y=event.deltaY*unit;
    if (event.ctrlKey) updateZoom(zoom*Math.exp(-y/400),pointerPosition(event));
    else setCamera(offsetX-x,offsetY-y);
  },{passive:false});

  viewport.addEventListener('focusin',event => {
    const card=event.target.closest('.ds-flow-card');
    if (!card || !event.target.matches(':focus-visible')) return;
    const bounds=viewport.getBoundingClientRect(), rect=event.target.getBoundingClientRect();
    const {left,right,top,bottom}=usableArea();
    const x=rect.left<bounds.left+left ? bounds.left+left-rect.left : Math.min(0,bounds.left+right-rect.right);
    const y=rect.top<bounds.top+top ? bounds.top+top-rect.top : Math.min(0,bounds.top+bottom-rect.bottom);
    if (x || y) setCamera(offsetX+x,offsetY+y);
  });

  let gesture;
  let suppressClick = false;
  viewport.addEventListener('pointerdown',event => {
    if (!event.isPrimary || event.button!==0) return;
    suppressClick=false;
    if (event.target.closest('.ds-flow-card-port')) return;
    const index=cards.indexOf(event.target.closest('.ds-flow-card'));
    gesture={id:event.pointerId,index,x:event.clientX,y:event.clientY,
      originX:nodes[index]?.x ?? offsetX,originY:nodes[index]?.y ?? offsetY};
  });
  viewport.addEventListener('pointermove',event => {
    if (selectedOutput && event.isPrimary) {
      wirePointer={clientX:event.clientX,clientY:event.clientY};
      drawDraft();
    }
    if (gesture?.id!==event.pointerId) return;
    const x=event.clientX-gesture.x, y=event.clientY-gesture.y;
    if (!suppressClick) {
      if (Math.hypot(x,y)<4) return;
      viewport.setPointerCapture(event.pointerId);
      viewport.setAttribute('data-dragging','');
      suppressClick=true;
      adjusted=true;
    }
    if (gesture.index<0) {
      setCamera(gesture.originX+x,gesture.originY+y);
    } else {
      moveNode(gesture.index,gesture.originX+x/zoom,gesture.originY+y/zoom);
      drawWires();
    }
  });
  viewport.addEventListener('pointerleave',() => {
    if (!wirePointer) return;
    wirePointer=undefined;
    drawDraft();
  });
  for (const type of ['pointerup','pointercancel','lostpointercapture','pointerleave']) {
    viewport.addEventListener(type,event => {
      if (gesture?.id!==event.pointerId || (type==='pointerleave' && suppressClick)) return;
      gesture=undefined;
      viewport.removeAttribute('data-dragging');
    });
  }
  viewport.addEventListener('click',event => {
    if (suppressClick && event.detail) {
      event.stopImmediatePropagation();
      suppressClick=false;
    }
  },true);

  viewport.addEventListener('dragover',event => {
    if (!event.dataTransfer?.types.includes(flowNodeDragType)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect='copy';
    const {x,y}=pointerPosition(event);
    dropTarget.hidden=false;
    Object.assign(dropTarget.style,{left:`${x}px`,top:`${y}px`,width:`${251*zoom}px`,height:`${126*zoom}px`});
  });
  viewport.addEventListener('dragleave',event => {
    if (!viewport.contains(event.relatedTarget)) dropTarget.hidden=true;
  });
  document.addEventListener('dragend',() => { dropTarget.hidden=true; });
  viewport.addEventListener('drop',event => {
    dropTarget.hidden=true;
    if (!event.dataTransfer?.types.includes(flowNodeDragType)) return;
    event.preventDefault();
    addNode(event.dataTransfer.getData(flowNodeDragType),pointerPosition(event));
  });

  setConnection();
  resetPositions();
  new ResizeObserver(updateLayout).observe(viewport);
  new MutationObserver(drawWires).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});

  function addNode(id,point) {
    if (!flowNodesById.has(id)) return;
    const slot = nodes.length-starterCount;
    const node = {...flowNodesById.get(id)};
    const index = nodes.length;
    plane.insertAdjacentHTML('beforeend',renderFlowCard(node));
    const card = plane.lastElementChild;
    const x=point ? (point.x-offsetX)/zoom-card.offsetWidth/2 : 40+slot%4*308;
    const y=point ? (point.y-offsetY)/zoom-card.offsetHeight/2 : 378+Math.floor(slot/4)*160;
    nodes.push(node);
    cards.push(card);
    initialPositions.push({x,y});
    moveNode(index,x,y);
    adjusted=true;
    setConnection();
    selectCard(card);
    showFeedback(`已添加「${node.title}」。${connectionHint}`);
    if (point) {
      drawWires();
    } else {
      const next=Math.max(zoom,0.65);
      const {left,right,top,bottom}=usableArea();
      setCamera((left+right)/2-(x+card.offsetWidth/2)*next,(top+bottom)/2-(y+card.offsetHeight/2)*next,next);
      card.querySelector('.ds-flow-card-select').focus({preventScroll:true});
    }
  }

  return {addNode,updateLayout};
}
