'use strict';

function mountFlowCanvas(root) {
  const nodes = [
    {...flowNodesById.get('ingest'),x:40,y:126,description:'支付服务 · 最近 30 分钟',message:'已接入应用日志',status:'complete'},
    {...flowNodesById.get('parse'),x:348,y:126,description:'JSON · 自动识别字段',message:'已提取 11 个字段',status:'complete'},
    {...flowNodesById.get('filter'),x:656,y:34,description:'level ≥ ERROR',message:'已保留 7,563 条日志',status:'complete'},
    {...flowNodesById.get('trace'),x:964,y:34,message:'正在关联上下游请求',status:'running'},
    {...flowNodesById.get('aggregate'),x:656,y:218,message:'已按分钟统计错误数',status:'complete'},
    {...flowNodesById.get('visualize'),x:964,y:218,message:'等待渲染趋势图'}
  ].map(node => ({...node,config:defaultFlowNodeConfig(node.id)}));
  const edges = [[0,1],[1,2],[2,3],[1,4],[4,5]];
  const starterCount = nodes.length;
  const initialPositions = nodes.map(({x,y}) => ({x,y}));
  const connectionHint = '点击输出点再点击输入点连线，按住已连接的左侧输入点拖出可断开。';
  const action = (name,label,title=label) => catalogueButton(
    {title,label,type:`text-button flow-canvas-${name}`},false,true,{demo:false}
  );

  root.innerHTML = `<p class="flow-canvas-live visually-hidden" role="status" aria-live="polite">${connectionHint}</p>
  <div class="flow-canvas-frame">
    <p id="flow-canvas-description" class="visually-hidden">
      从节点库拖入节点，或点击添加。选中节点可在右侧展开详细配置侧栏。
      可拖动画布或节点，也可滚动平移画布。聚焦画布时按方向键平移，聚焦节点时按方向键移动节点。按 Escape 取消连线或关闭侧栏。
    </p>
    <div class="flow-canvas-viewport" role="region" aria-label="日志处理流程" aria-describedby="flow-canvas-description" tabindex="0">
      <canvas class="flow-canvas-wires" aria-hidden="true"></canvas>
      <svg class="flow-canvas-draft" aria-hidden="true"><path pathLength="1" hidden /></svg>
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
  </div>
  <aside class="flow-inspector" id="flow-inspector-drawer" aria-label="节点配置" inert></aside>`;

  const viewport = root.querySelector('.flow-canvas-viewport');
  const plane = root.querySelector('.flow-canvas-plane');
  const dropTarget = root.querySelector('.flow-canvas-drop-target');
  const cards = [...plane.querySelectorAll('.ds-flow-card')];
  const canvas = root.querySelector('.flow-canvas-wires');
  const context = canvas.getContext('2d');
  const draft = root.querySelector('.flow-canvas-draft');
  const draftPath = draft.querySelector('path');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const pulses = new Map();
  const zoomOut = root.querySelector('.flow-canvas-zoom-out');
  const zoomIn = root.querySelector('.flow-canvas-zoom-in');
  const level = root.querySelector('.flow-canvas-level');
  const liveStatus = root.querySelector('.flow-canvas-live');
  const inspector = root.querySelector('.flow-inspector');
  const clamp = (value,min,max) => Math.max(min,Math.min(max,value));
  let zoom = 1;
  let offsetX=0, offsetY=0;
  let adjusted = false;
  let selectedCard;
  let selectedOutput;
  let wirePointer;
  let draftFrame;
  let snap;
  let inspectorCleanups = [];
  let inspectorTab = 'config';

  function showFeedback(message=connectionHint) {
    liveStatus.textContent = message;
  }

  function cleanupInspector() {
    closeActiveSelect?.();
    for (const dispose of inspectorCleanups) dispose();
    inspectorCleanups = [];
  }

  function statusTagMarkup(status) {
    const state = flowCardStatuses[status] ?? flowCardStatuses.ready;
    const tag = catalogueTagVariants.find(variant => variant.color === state.tone);
    return catalogueTag(tag,false,{label:state.label});
  }

  function syncCardDom(index) {
    const node = nodes[index];
    const card = cards[index];
    if (!node || !card) return;
    const status = node.status ?? 'ready';
    card.dataset.status = status;
    card.querySelector('.ds-flow-card-select')?.setAttribute('aria-label',`选择${node.title}`);
    const heading = card.querySelector('.ds-flow-card-heading');
    if (heading) {
      heading.innerHTML = `<strong>${escapeHTML(node.title)}</strong>${statusTagMarkup(status)}`;
    }
    const desc = card.querySelector('.ds-flow-card-body > p');
    if (desc) desc.textContent = node.description;
    const footer = card.querySelector('.ds-flow-card-footer');
    if (footer) {
      footer.querySelector('.ds-loading-icon')?.remove();
      if (status === 'running') {
        footer.insertAdjacentHTML('afterbegin',specimenAsset('flow-card/8f228','icon-canvas','ds-loading-icon'));
      }
      const msg = footer.querySelector('span');
      if (msg) msg.textContent = node.message ?? (node.input ? '等待上游数据' : '等待接入日志');
      const inPort = footer.querySelector('[data-port="input"]');
      const outPort = footer.querySelector('[data-port="output"]');
      if (inPort) inPort.setAttribute('aria-label',`${node.title} · 输入连接点`);
      if (outPort) outPort.setAttribute('aria-label',`${node.title} · 输出连接点`);
    }
  }

  function renderConnectionsBlock(index) {
    const upstream = edges
      .map((edge,edgeIndex) => ({edge,edgeIndex}))
      .filter(({edge}) => edge[1] === index);
    const downstream = edges
      .map((edge,edgeIndex) => ({edge,edgeIndex}))
      .filter(({edge}) => edge[0] === index);
    if (!upstream.length && !downstream.length) {
      return renderInfoBar('尚未连接上下游节点，可在画布点击输出点与输入点建立连线。',{tone:'neutral'});
    }
    const renderRows = (list,peerSlot,prefix) => list.map(({edge,edgeIndex}) => {
      const peerIndex = edge[peerSlot];
      const peer = nodes[peerIndex];
      const tone = flowStageTones[peer.category];
      const disconnectBtn = catalogueButton(
        {title:`断开与${peer.title}的连线`,label:'断开',type:'text-button'},false,true,{demo:false}
      ).replace('<button ',`<button data-inspector-disconnect="${edgeIndex}" `);
      return `<li class="flow-inspector-link-item">
        <button type="button" class="flow-inspector-link-peer" data-inspector-jump="${peerIndex}"
          style="--flow-link-accent:var(--chart-color-${tone}-100);--flow-link-tint:var(--chart-color-${tone}-10)">
          <span class="flow-inspector-link-dir">${prefix}</span>
          <span class="flow-inspector-link-icon">${specimenAsset(peer.icon,'text-secondary')}</span>
          <span class="flow-inspector-link-title">${escapeHTML(peer.title)}</span>
        </button>
        ${disconnectBtn}
      </li>`;
    }).join('');
    return `<ul class="flow-inspector-links" aria-label="上下游连线列表">
      ${renderRows(upstream,0,'上游')}
      ${renderRows(downstream,1,'下游')}
    </ul>`;
  }

  function renderInspector(index,{preserveTab=false}={}) {
    cleanupInspector();
    if (index < 0 || !nodes[index]) {
      inspector.classList.remove('is-open');
      inspector.inert = true;
      root.classList.remove('has-inspector');
      return;
    }
    if (!preserveTab) inspectorTab = 'config';
    const node = nodes[index];
    const tone = flowStageTones[node.category];
    const status = node.status ?? 'ready';
    const state = flowCardStatuses[status] ?? flowCardStatuses.ready;
    const schema = flowNodeConfigSchemas[node.id] ?? {fields:[],spl:()=>`# ${node.id}`};
    const cfg = node.config ?? (node.config = defaultFlowNodeConfig(node.id));
    const statusOptions = Object.entries(flowCardStatuses).map(([value,item]) => ({value,label:item.label}));
    const upstreamCount = edges.filter(([,to]) => to === index).length;
    const downstreamCount = edges.filter(([from]) => from === index).length;

    const formId = 'flow-inspector-form';
    const titleId = 'flow-inspector-name';
    const descId = 'flow-inspector-desc';
    const statusSelectId = 'flow-inspector-status';

    const basicFields = [
      formExampleRow(titleId,'节点名称',catalogueField('input',false,{
        id:titleId,label:'节点名称',placeholder:'请输入节点名称',value:node.title,required:true
      }),{required:true}),
      formExampleRow(descId,'节点说明',catalogueField('input',false,{
        id:descId,label:'节点说明',placeholder:'请输入节点说明',value:node.description
      })),
      formExampleRow(statusSelectId,'运行状态',selectControl(statusSelectId,'运行状态'))
    ].join('');

    const schemaFields = schema.fields.map(field => {
      const fieldId = `flow-inspector-cfg-${field.key}`;
      const val = cfg[field.key] ?? field.defaultValue;
      if (field.type === 'select') {
        return formExampleRow(fieldId,field.label,selectControl(fieldId,field.label));
      }
      if (field.type === 'textarea') {
        return formExampleRow(fieldId,field.label,catalogueField('textarea',false,{
          id:fieldId,label:field.label,placeholder:field.placeholder||`请输入${field.label}`,value:String(val??''),clearable:false,autoGrow:true
        }));
      }
      if (field.type === 'switch') {
        return `<div class="flow-inspector-switch-row">
          <div class="flow-inspector-switch-copy">
            <label for="${fieldId}">${escapeHTML(field.label)}</label>
            ${field.hint?`<p>${escapeHTML(field.hint)}</p>`:''}
          </div>
          ${catalogueSwitch(Boolean(val),false,{id:fieldId,label:field.label})}
        </div>`;
      }
      return formExampleRow(fieldId,field.label,catalogueField('input',false,{
        id:fieldId,label:field.label,placeholder:field.placeholder||`请输入${field.label}`,value:String(val??'')
      }));
    }).join('');

    const statusToneMap = {complete:'green',running:'blue',unconfigured:'yellow',failed:'red',ready:'neutral'};
    const runtimeMessage = node.message ?? (node.input ? '等待上游数据' : '等待接入日志');
    const splText = schema.spl(cfg);

    const tabsMarkup = catalogueTabs({
      labels:['基础配置','运行信息'],
      label:'节点详情分类',
      underline:true,
      selectedIndex:inspectorTab === 'runtime' ? 1 : 0,
      panels:['flow-inspector-panel-config','flow-inspector-panel-runtime']
    });

    const runtimeBanner = status === 'complete'
      ? renderImportantInfoBar(`当前状态：${state.label} · ${runtimeMessage}`,{
          tone:'green',leading:specimenAsset('threat-ai/verification-success','green-text')
        })
      : renderInfoBar(`当前状态：${state.label} · ${runtimeMessage}`,{tone:statusToneMap[status]||'neutral'});

    const bodyMarkup = `
      <div class="flow-inspector-tabs">${tabsMarkup}</div>
      <div id="flow-inspector-panel-config" class="flow-inspector-tab-panel" role="tabpanel"
        aria-labelledby="flow-inspector-panel-config-tab"${inspectorTab==='config'?'':' hidden'}>
        <form id="${formId}" class="ds-drawer-form flow-inspector-form" aria-label="节点配置表单" novalidate>
          <section class="flow-inspector-section" aria-label="基本信息">
            <h4 class="flow-inspector-section-title">基本信息</h4>
            <div class="flow-inspector-fields">${basicFields}</div>
          </section>
          ${schemaFields?`<section class="flow-inspector-section" aria-label="参数配置">
            <h4 class="flow-inspector-section-title">参数配置</h4>
            <div class="flow-inspector-fields">${schemaFields}</div>
          </section>`:''}
          <section class="flow-inspector-section" aria-label="上下游连线">
            <h4 class="flow-inspector-section-title">上下游连线</h4>
            <div class="flow-inspector-links-slot">${renderConnectionsBlock(index)}</div>
          </section>
        </form>
      </div>
      <div id="flow-inspector-panel-runtime" class="flow-inspector-tab-panel" role="tabpanel"
        aria-labelledby="flow-inspector-panel-runtime-tab"${inspectorTab==='runtime'?'':' hidden'}>
        <div class="flow-inspector-runtime">
          ${runtimeBanner}
          ${renderDescriptionList([
            [['节点分类',node.category,4]],
            [['节点标识',node.id,4]],
            [['上游输入',`${upstreamCount} 条连线`,4]],
            [['下游输出',`${downstreamCount} 条连线`,4]],
            [['最近输出',runtimeMessage,4]]
          ],{bordered:true,label:'节点运行元数据'})}
          <section class="flow-inspector-section" aria-label="处理语句预览">
            <h4 class="flow-inspector-section-title">处理语句预览</h4>
            ${renderSplContainer(splText,{label:`${node.title}处理语句`})}
          </section>
        </div>
      </div>`;

    const headingIcon = `<span class="flow-inspector-emblem" style="--flow-category-accent:var(--chart-color-${tone}-100);--flow-category-tint:var(--chart-color-${tone}-10)" aria-hidden="true">${specimenAsset(node.icon,'text-primary')}</span>`;
    const actions = `<button type="button" class="button" data-modal-close="cancel">取消</button>
      <button type="submit" class="button primary" form="${formId}">保存配置</button>`;

    inspector.innerHTML = modalMarkup({
      id:'flow-inspector',
      title:node.title,
      description:`${node.category} · ${node.id}`,
      drawer:true,
      resizable:false,
      headingIcon,
      body:bodyMarkup,
      actions
    });

    // Inject status tag into header next to title for clear visual hierarchy.
    const headingTitle = inspector.querySelector('#flow-inspector-title');
    if (headingTitle) {
      headingTitle.insertAdjacentHTML('afterend',statusTagMarkup(status));
      headingTitle.parentElement.classList.add('flow-inspector-titles');
      const row = document.createElement('div');
      row.className = 'flow-inspector-title-row';
      row.append(headingTitle,headingTitle.nextElementSibling);
      inspector.querySelector('.ds-modal-titles').prepend(row);
    }

    // Wire underline tabs
    const tabs = [...inspector.querySelectorAll('.flow-inspector-tabs .tab')];
    const tabPanels = tabs.map(tab => inspector.querySelector(`#${tab.getAttribute('aria-controls')}`));
    for (const tab of tabs) {
      wireTab(tab,active => {
        closeActiveSelect?.();
        const targetId = active.getAttribute('aria-controls');
        inspectorTab = targetId === 'flow-inspector-panel-runtime' ? 'runtime' : 'config';
        tabPanels.forEach(panel => { panel.hidden = panel.id !== targetId; });
      },{preventPageScroll:true});
    }

    // Wire clearable inputs & switches
    inspector.querySelectorAll('.catalogue-field').forEach(field => {
      if (field.querySelector('input')) inspectorCleanups.push(wireCatalogueField(field));
    });
    inspector.querySelectorAll('.ds-switch').forEach(control => wireCatalogueSwitch(control));

    // Wire shared Select controls (and track for clean destroy)
    const selectMap = new Map();
    const statusHost = inspector.querySelector(`[data-select="${statusSelectId}"]`);
    if (statusHost) {
      const statusCtrl = createSelect(statusHost,{label:'运行状态',options:statusOptions,preventPageScroll:true});
      statusCtrl.setValue(status);
      selectMap.set('__status',statusCtrl);
      inspectorCleanups.push(() => statusCtrl.destroy());
    }
    for (const field of schema.fields) {
      if (field.type !== 'select') continue;
      const fieldId = `flow-inspector-cfg-${field.key}`;
      const host = inspector.querySelector(`[data-select="${fieldId}"]`);
      if (!host) continue;
      const ctrl = createSelect(host,{label:field.label,options:field.options,preventPageScroll:true});
      ctrl.setValue(cfg[field.key] ?? field.defaultValue);
      selectMap.set(field.key,ctrl);
      inspectorCleanups.push(() => ctrl.destroy());
    }

    // Wire SPL copy button
    wireSplContainers?.(inspector);

    // Wire close / cancel / disconnect / jump / save
    const form = inspector.querySelector(`#${formId}`);
    const titleInput = inspector.querySelector(`#${titleId}`);
    titleInput?.addEventListener('focusout',() => {
      titleInput.removeAttribute('data-validation-focus');
      generalTooltip?.dismissPrompt(titleInput);
    });

    form?.addEventListener('submit',event => {
      event.preventDefault();
      const nextTitle = titleInput.value.trim();
      if (!nextTitle) {
        titleInput.setAttribute('data-validation-focus','');
        titleInput.focus();
        generalTooltip?.showPrompt(titleInput,'请填写节点名称');
        return;
      }
      node.title = nextTitle;
      node.description = inspector.querySelector(`#${descId}`)?.value.trim() || node.description;
      node.status = selectMap.get('__status')?.getValue() || node.status || 'ready';
      for (const field of schema.fields) {
        const fieldId = `flow-inspector-cfg-${field.key}`;
        if (field.type === 'select') {
          cfg[field.key] = selectMap.get(field.key)?.getValue() ?? cfg[field.key];
        } else if (field.type === 'switch') {
          cfg[field.key] = inspector.querySelector(`#${fieldId}`)?.getAttribute('aria-checked') === 'true';
        } else {
          cfg[field.key] = inspector.querySelector(`#${fieldId}`)?.value ?? '';
        }
      }
      syncCardDom(index);
      setConnection(selectedOutput,wirePointer);
      drawWires();
      renderInspector(index,{preserveTab:true});
      toast?.(`已保存「${node.title}」配置`);
    });

    inspector.querySelectorAll('[data-modal-close]').forEach(btn => {
      btn.addEventListener('click',() => {
        selectCard(undefined);
        drawWires();
      });
    });

    inspector.querySelectorAll('[data-inspector-disconnect]').forEach(btn => {
      btn.addEventListener('click',() => {
        const edgeIdx = Number(btn.dataset.inspectorDisconnect);
        if (!Number.isInteger(edgeIdx) || edgeIdx < 0 || edgeIdx >= edges.length) return;
        const [from,to] = edges[edgeIdx];
        edges.splice(edgeIdx,1);
        setConnection();
        drawWires();
        showFeedback(`已断开「${nodes[from].title}」与「${nodes[to].title}」的连线。`);
        renderInspector(index,{preserveTab:true});
      });
    });

    inspector.querySelectorAll('[data-inspector-jump]').forEach(btn => {
      btn.addEventListener('click',() => {
        const peerIndex = Number(btn.dataset.inspectorJump);
        if (cards[peerIndex]) {
          selectCard(cards[peerIndex]);
          drawWires();
        }
      });
    });

    inspector.inert = false;
    inspector.classList.add('is-open');
    root.classList.add('has-inspector');
  }

  function refreshInspectorIfOpen() {
    if (!selectedCard) return;
    const index = cards.indexOf(selectedCard);
    if (index >= 0) renderInspector(index,{preserveTab:true});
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
        port.toggleAttribute('data-connectable',target && index !== from && !linkedTargets.has(index));
        if (!input) port.setAttribute('aria-pressed',String(port === source));

        let description = connected ? '已有连线。' : '尚未连接。';
        if (target) {
          if (index === from) description += '请选择另一张卡片。';
          else if (linkedTargets.has(index)) description += '已与当前输出连接。';
          else description += '可连接当前输出。';
        } else if (port === source) {
          description += '再次选择可取消连线。';
        } else if (input && connected) {
          description += '按住拖出可断开连线。';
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

  function wirePath(start,end,free=false) {
    const dx=end.x-start.x, dy=end.y-start.y;
    let bend=Math.max(28*zoom,Math.abs(dx)*0.55);
    if (free) bend=Math.min(bend,Math.hypot(dx,dy)*0.55);
    return `M ${start.x} ${start.y} C ${start.x+bend} ${start.y} ${end.x-bend} ${end.y} ${end.x} ${end.y}`;
  }

  function draftEndpoint(bounds,now) {
    const {clientX,clientY}=wirePointer;
    const pointer={x:clientX-bounds.left,y:clientY-bounds.top};
    const hit=document.elementFromPoint(clientX,clientY);
    const target=hit?.matches('[data-connectable]') && plane.contains(hit) ? hit : undefined;
    const end=target ? portCenter(target,bounds) : pointer;

    // Ease only the offset at the edge of a port. Fast exits catch up immediately.
    if (target !== snap?.target) {
      const from=target ? pointer : snap.end;
      const dx=from.x-end.x, dy=from.y-end.y;
      snap=target || Math.hypot(dx,dy)<24 ? {target,time:now,dx,dy} : undefined;
    }
    if (snap) {
      const progress=reducedMotion.matches ? 1 : clamp((now-snap.time)/100,0,1);
      const remaining=(1-progress)**3;
      end.x+=snap.dx*remaining;
      end.y+=snap.dy*remaining;
      snap.end=end;
      if (progress<1) draftFrame=requestAnimationFrame(drawDraft);
      else if (!target) snap=undefined;
    }
    return end;
  }

  function drawDraft(now=performance.now()) {
    if (draftFrame !== undefined) cancelAnimationFrame(draftFrame);
    draftFrame=undefined;
    const visible = Boolean(selectedOutput && wirePointer);
    draftPath.toggleAttribute('hidden',!visible);
    if (!visible) {
      draftPath.removeAttribute('data-disconnect-ready');
      snap=undefined;
      return;
    }
    const bounds = viewport.getBoundingClientRect();
    const start = portCenter(selectedOutput,bounds);
    const end = draftEndpoint(bounds,now);
    draftPath.setAttribute('d',wirePath(start,end,!snap?.target));
    draftPath.setAttribute('stroke-width',String(1.5*zoom));
  }

  function animateWire(edge,port) {
    if (reducedMotion.matches || (!edge && draftPath.hasAttribute('hidden'))) return;
    const path=draftPath.cloneNode(false);
    path.removeAttribute('hidden');
    path.dataset.motion=edge ? 'connect' : 'retract';
    if (edge) pulses.set(edge,path);
    port?.setAttribute('data-receiving','');
    const clear=() => {
      if (edge) pulses.delete(edge);
      port?.removeAttribute('data-receiving');
      path.remove();
    };
    path.addEventListener('animationend',clear);
    path.addEventListener('animationcancel',clear);
    draft.append(path);
  }

  function cancelConnection() {
    if (selectedOutput) animateWire();
    setConnection();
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
    for (const edge of edges) {
      const [from,to] = edge;
      const start = portCenter(cards[from].querySelector('[data-port="output"]'),bounds);
      const end = portCenter(cards[to].querySelector('[data-port="input"]'),bounds);
      const active = selectedCard === cards[from] || selectedCard === cards[to];
      const d = wirePath(start,end);
      context.strokeStyle = active ? selectedWireColor : wireColor;
      context.lineWidth = (active ? 2 : 1.5)*zoom;
      context.setLineDash(nodes[from].status === 'running' ? [5*zoom,5*zoom] : []);
      context.stroke(new Path2D(d));
      const pulse=pulses.get(edge);
      if (pulse) {
        pulse.setAttribute('d',d);
        pulse.setAttribute('stroke-width',String(2.5*zoom));
      }
    }
  }

  function usableArea() {
    const bounds=viewport.getBoundingClientRect();
    const panel=root.parentElement.querySelector('.flow-library:not([hidden])');
    const left=panel ? panel.getBoundingClientRect().right-bounds.left+20 : 24;
    const inspectorOpen = inspector.classList.contains('is-open');
    const rightInset = inspectorOpen ? inspector.offsetWidth + 20 : 24;
    const right=Math.max(left+60,bounds.width-rightInset);
    const top=24;
    const bottom=Math.max(top+1,bounds.height-58);
    return {left:Math.min(left,Math.max(24,bounds.width-84)),right,top,bottom};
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

  function ensureCardVisible(card) {
    if (!card || !viewport.clientWidth) return;
    const bounds = viewport.getBoundingClientRect();
    const rect = card.getBoundingClientRect();
    const {left,right,top,bottom} = usableArea();
    let dx = 0, dy = 0;
    if (rect.right > bounds.left + right) dx = bounds.left + right - rect.right;
    if (rect.left + dx < bounds.left + left) dx = bounds.left + left - rect.left;
    if (rect.bottom > bounds.top + bottom) dy = bounds.top + bottom - rect.bottom;
    if (rect.top + dy < bounds.top + top) dy = bounds.top + top - rect.top;
    if (Math.abs(dx) >= 1 || Math.abs(dy) >= 1) setCamera(offsetX + dx, offsetY + dy);
  }

  function selectCard(card) {
    selectedCard?.querySelector('.ds-flow-card-select').setAttribute('aria-pressed','false');
    selectedCard=card;
    selectedCard?.querySelector('.ds-flow-card-select').setAttribute('aria-pressed','true');
    renderInspector(cards.indexOf(card));
    if (card) ensureCardVisible(card);
  }

  function connectPort(port,pointer) {
    if (port.dataset.port === 'output') {
      const wasSelected = selectedOutput === port;
      if (wasSelected) cancelConnection();
      else setConnection(port,pointer);
      showFeedback(wasSelected ? connectionHint : '点击另一张卡片的输入连接点完成连线。');
      return;
    }
    if (!selectedOutput) {
      showFeedback(port.hasAttribute('data-connected')
        ? '按住此输入连接点向外拖动并松开，即可断开连线。'
        : connectionHint);
      return;
    }
    const from = cards.indexOf(selectedOutput.closest('.ds-flow-card'));
    const to = cards.indexOf(port.closest('.ds-flow-card'));
    if (from === to) {
      showFeedback('请选择另一张卡片的输入连接点。');
    } else if (edges.some(([source,target]) => source === from && target === to)) {
      showFeedback('这两个连接点已连接。');
    } else {
      const edge=[from,to];
      edges.push(edge);
      animateWire(edge,port);
      setConnection();
      showFeedback(`已连接「${nodes[from].title}」与「${nodes[to].title}」。`);
      refreshInspectorIfOpen();
    }
  }

  viewport.addEventListener('click',event => {
    const port = event.target.closest('.ds-flow-card-port');
    if (port) {
      connectPort(port,event.detail ? {clientX:event.clientX,clientY:event.clientY} : undefined);
    } else {
      const card = event.target.closest('.ds-flow-card');
      if (selectedOutput) cancelConnection();
      showFeedback();
      selectCard(card === selectedCard ? undefined : card);
    }
    drawWires();
  });
  zoomOut.addEventListener('click',() => { adjusted=true; updateZoom(zoom-0.1); });
  zoomIn.addEventListener('click',() => { adjusted=true; updateZoom(zoom+0.1); });
  root.querySelector('.flow-canvas-fit').addEventListener('click',() => { adjusted=true; fit(); });

  inspector.addEventListener('keydown',event => {
    if (event.key === 'Escape' && !event.defaultPrevented) {
      event.preventDefault();
      selectCard(undefined);
      drawWires();
      viewport.focus({preventScroll:true});
    }
  });

  viewport.addEventListener('keydown',event => {
    if (event.key === 'Escape') {
      if (detach?.active) finishDetach(event,false);
      else cancelConnection();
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
  let detach;
  let suppressClick = false;
  function connectableTarget(clientX,clientY) {
    const hit=document.elementFromPoint(clientX,clientY);
    return hit?.matches('[data-connectable]') && plane.contains(hit) ? hit : undefined;
  }
  function finishDetach(event,commit) {
    if (!detach) return;
    const current=detach;
    detach=undefined;
    viewport.removeAttribute('data-disconnecting');
    if (!current.active) return;
    let mutated = false;
    if (commit) {
      const target=connectableTarget(event.clientX,event.clientY);
      const [from,originalTo]=current.edge;
      if (target === current.toPort) {
        draftPath.removeAttribute('data-disconnect-ready');
        edges.splice(current.edgeIndex,0,current.edge);
        setConnection();
        showFeedback('已保留原连线。');
      } else if (target) {
        draftPath.removeAttribute('data-disconnect-ready');
        const nextTo=cards.indexOf(target.closest('.ds-flow-card'));
        const nextEdge=[from,nextTo];
        edges.push(nextEdge);
        animateWire(nextEdge,target);
        setConnection();
        showFeedback(`已重新连接「${nodes[from].title}」与「${nodes[nextTo].title}」。`);
        mutated = true;
      } else {
        wirePointer={clientX:event.clientX,clientY:event.clientY};
        drawDraft();
        draftPath.setAttribute('data-disconnect-ready','');
        animateWire();
        draftPath.removeAttribute('data-disconnect-ready');
        setConnection();
        showFeedback(`已断开「${nodes[from].title}」与「${nodes[originalTo].title}」的连线。`);
        mutated = true;
      }
    } else {
      draftPath.removeAttribute('data-disconnect-ready');
      edges.splice(current.edgeIndex,0,current.edge);
      setConnection();
      showFeedback();
    }
    drawWires();
    if (mutated) refreshInspectorIfOpen();
  }
  viewport.addEventListener('pointerdown',event => {
    if (!event.isPrimary || event.button!==0) return;
    suppressClick=false;
    const port=event.target.closest('.ds-flow-card-port');
    if (port) {
      if (!selectedOutput && port.dataset.port==='input') {
        const toIndex=cards.indexOf(port.closest('.ds-flow-card'));
        if (edges.some(([,target]) => target === toIndex)) {
          detach={id:event.pointerId,x:event.clientX,y:event.clientY,toIndex,toPort:port,active:false};
        }
      }
      return;
    }
    const index=cards.indexOf(event.target.closest('.ds-flow-card'));
    gesture={id:event.pointerId,index,x:event.clientX,y:event.clientY,
      originX:nodes[index]?.x ?? offsetX,originY:nodes[index]?.y ?? offsetY};
  });
  viewport.addEventListener('pointermove',event => {
    if (detach?.id===event.pointerId) {
      if (!detach.active) {
        if (Math.hypot(event.clientX-detach.x,event.clientY-detach.y)<4) return;
        const edgeIndex=edges.findLastIndex(([,target]) => target === detach.toIndex);
        if (edgeIndex<0) { detach=undefined; return; }
        const [edge]=edges.splice(edgeIndex,1);
        const fromPort=cards[edge[0]].querySelector('[data-port="output"]');
        Object.assign(detach,{active:true,edge,edgeIndex,fromPort});
        viewport.setPointerCapture(event.pointerId);
        viewport.setAttribute('data-disconnecting','');
        suppressClick=true;
        setConnection(fromPort,{clientX:event.clientX,clientY:event.clientY});
        drawWires();
      }
      wirePointer={clientX:event.clientX,clientY:event.clientY};
      const target=connectableTarget(event.clientX,event.clientY);
      const [from,originalTo]=detach.edge;
      draftPath.toggleAttribute('data-disconnect-ready',!target);
      if (!target) {
        showFeedback(`松开以断开「${nodes[from].title}」与「${nodes[originalTo].title}」的连线。`);
      } else if (target === detach.toPort) {
        showFeedback('拖到连接点外松开即可断开连线。');
      } else {
        const nextTo=cards.indexOf(target.closest('.ds-flow-card'));
        showFeedback(`松开以改连到「${nodes[nextTo].title}」。`);
      }
      draftFrame ??= requestAnimationFrame(drawDraft);
      return;
    }
    if (selectedOutput && event.isPrimary) {
      wirePointer={clientX:event.clientX,clientY:event.clientY};
      draftFrame ??= requestAnimationFrame(drawDraft);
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
    if (!wirePointer || detach?.active) return;
    wirePointer=undefined;
    drawDraft();
  });
  for (const type of ['pointerup','pointercancel','lostpointercapture','pointerleave']) {
    viewport.addEventListener(type,event => {
      if (detach?.id===event.pointerId && type!=='pointerleave') {
        finishDetach(event,type==='pointerup');
      }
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
    const node = {...flowNodesById.get(id),config:defaultFlowNodeConfig(id)};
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
