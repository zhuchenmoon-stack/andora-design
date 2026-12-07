'use strict';

const flowNodeDragType = 'application/x-andora-flow-node';
const flowPortTypes = {
  log:{label:'日志流',description:'一条条日志',outline:'<circle cx="8" cy="8" r="5.4"/>'},
  metric:{label:'指标',description:'统计后的数字',outline:'<rect x="2.8" y="2.8" width="10.4" height="10.4" rx="1.8"/>'},
  event:{label:'事件',description:'值得关注的一件事',outline:'<path d="M8 1.7 14.3 8 8 14.3 1.7 8Z"/>'},
  conclusion:{label:'结论',description:'面向人的总结',outline:'<path d="M5 2.8h6l3 5.2-3 5.2H5L2 8Z"/>'}
};
const flowStageTones = {接入:'orange',解析:'cyan',清洗:'purple',加工:'yellow',分析:'blue',输出:'brown'};
const flowNodeGroups = {
  接入:[
    {id:'ingest',icon:'icons/9f8d3',title:'日志接入',description:'接入应用或系统日志',output:'log'}
  ],
  解析:[
    {id:'parse',icon:'icons/7981e',title:'格式解析',description:'识别日志结构并提取字段',input:'log',output:'log'},
    {id:'merge',icon:'icons/e5252',title:'多行合并',description:'将同一条记录的多行文本合并',input:'log',output:'log'}
  ],
  清洗:[
    {id:'filter',icon:'icons/4e4b5',title:'过滤',description:'按条件保留日志',input:'log',output:'log'},
    {id:'redact',icon:'icons/fa130',title:'脱敏',description:'隐藏日志中的敏感字段',input:'log',output:'log'},
    {id:'sample',icon:'icons/ad568',title:'去重采样',description:'去除重复记录并抽样',input:'log',output:'log'}
  ],
  加工:[
    {id:'transform',icon:'icons/a2f02',title:'字段加工',description:'重命名、转换或计算字段',input:'log',output:'log'},
    {id:'enrich',icon:'icons/25067',title:'关联补充',description:'按关键字段补充上下文',input:'log',output:'log'}
  ],
  分析:[
    {id:'aggregate',icon:'icons/4d7fb',title:'聚合统计',description:'按时间或字段聚合日志',input:'log',output:'metric'},
    {id:'cluster',icon:'icons/13017',title:'模式聚类',description:'从相似日志中提取典型模式',input:'log',output:'event'},
    {id:'detect',icon:'icons/0f0cc',title:'异常检测',description:'检测指标中的异常变化',input:'metric',output:'event'},
    {id:'trace',icon:'icons/78ae9',title:'链路追踪',description:'按 trace_id 关联上下游日志',input:'log',output:'event'},
    {id:'root-cause',icon:'icons/9ae46',title:'AI 根因分析',description:'根据事件归纳原因和建议',input:'event',output:'conclusion'}
  ],
  输出:[
    {id:'visualize',icon:'icons/84974',title:'可视化',description:'将指标呈现在图表中',input:'metric'},
    {id:'notify',icon:'icons/aebbe',title:'告警通知',description:'将事件发送到通知渠道',input:'event'},
    {id:'report',icon:'icons/9d62f',title:'报告与归档',description:'将结论整理为报告并归档',input:'conclusion'}
  ]
};
const flowNodesById = new Map(Object.entries(flowNodeGroups).flatMap(([category,nodes]) =>
  nodes.map(node => [node.id,{...node,category}])
));
const flowCardStatuses = {
  ready:{label:'就绪',tone:''},
  running:{label:'运行中',tone:'brand'},
  complete:{label:'已完成',tone:'green'}
};

function renderFlowPortMark(type) {
  return `<svg class="flow-port-mark" data-flow-type="${type}" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
    <g class="flow-port-outline">${flowPortTypes[type].outline}</g>
    <circle class="flow-port-contact" cx="8" cy="8" r="1.65"/>
  </svg>`;
}

function renderFlowCardPort(title,side,type) {
  const label = `${side === 'input' ? '输入' : '输出'} · ${flowPortTypes[type].label}`;
  return `<button type="button" class="ds-flow-card-port" data-port="${side}" data-flow-type="${type}"
    aria-label="${escapeHTML(title)} · ${label}" data-tooltip="${label}" data-tooltip-placement="top"${side === 'output' ? ' aria-pressed="false"' : ''}>${renderFlowPortMark(type)}</button>`;
}

function renderFlowCard({category,title,description,message,status='ready',input,output}) {
  const tone = flowStageTones[category];
  const state = flowCardStatuses[status];
  const tag = catalogueTagVariants.find(variant => variant.color === state.tone);
  const ellipsis = specimenAsset('flow-card/bb084','icon-canvas');
  const spinner = status === 'running' ? specimenAsset('flow-card/8f228','icon-canvas','ds-loading-icon') : '';

  return `<article class="ds-flow-card" data-status="${status}" data-chart-color-fallback="141:10"
    style="--flow-card-tint:var(--chart-color-${tone}-10);--flow-card-accent:var(--chart-color-${tone}-100)">
    <button type="button" class="ds-flow-card-select" aria-label="选择${escapeHTML(title)}" aria-pressed="false"></button>
    <header class="ds-flow-card-category">
      <span>${escapeHTML(category)}</span>
      <span class="ds-flow-card-more" aria-hidden="true">${ellipsis.repeat(3)}</span>
    </header>
    <div class="ds-flow-card-body">
      <div class="ds-flow-card-heading">
        <strong>${escapeHTML(title)}</strong>
        ${catalogueTag(tag,false,{label:state.label})}
      </div>
      <p>${escapeHTML(description)}</p>
    </div>
    <footer class="ds-flow-card-footer">
      ${spinner}<span>${escapeHTML(message ?? (input ? '等待上游数据' : '等待接入日志'))}</span>
      ${input ? renderFlowCardPort(title,'input',input) : ''}
      ${output ? renderFlowCardPort(title,'output',output) : ''}
    </footer>
  </article>`;
}

function mountFlowNodeLibrary(root,{addNode,updateLayout}) {
  function nodeButton(node) {
    return catalogueButton(
      {type:'regular left-icon flow-library-node',title:`添加${node.title}到画布`,label:node.title,icon:node.icon,ink:'text-secondary'},
      false,true,{demo:false,labelSlot:true}
    ).replace('<button ',`<button draggable="true" data-flow-node="${node.id}" title="${escapeHTML(node.description)}" `);
  }

  const launch = catalogueButton(
    {title:'打开节点库',label:'节点库',icon:'icons/78ae9',type:'regular left-icon flow-library-launch'},false,true,{demo:false}
  ).replace('<button ','<button aria-expanded="false" aria-controls="flow-library" ');
  root.innerHTML = `${launch}
  <aside class="flow-library" id="flow-library" aria-labelledby="flow-library-title" hidden>
    <header class="flow-library-heading">
      <span class="flow-library-emblem">${specimenAsset('icons/78ae9','color-ff')}</span>
      <h2 id="flow-library-title">节点库</h2>
      <button type="button" class="icon-button flow-library-close" aria-label="收起节点库" title="收起节点库">${specimenAsset('icons/562e7')}</button>
    </header>
    ${catalogueField('search',false,{label:'搜索节点',placeholder:'搜索节点',className:'flow-library-search'})}
    <div class="flow-library-scroll">
      <section class="flow-library-legend" aria-labelledby="flow-port-types-title">
        <h3 id="flow-port-types-title">端口类型</h3>
        <ul class="flow-port-types">
          ${Object.entries(flowPortTypes).map(([type,{label,description}]) => `<li title="${description}">
            ${renderFlowPortMark(type)}<span>${label}</span>
          </li>`).join('')}
        </ul>
      </section>
      <section aria-labelledby="flow-node-types-title">
        <div class="flow-library-section-heading">
          <h3 id="flow-node-types-title">节点类型</h3>
          <span class="flow-library-count" aria-live="polite">${flowNodesById.size} 个节点</span>
        </div>
        <div class="flow-library-groups">
          ${Object.entries(flowNodeGroups).map(([category,nodes]) => `<section class="flow-library-group"
            style="--flow-category-accent:var(--chart-color-${flowStageTones[category]}-100);--flow-category-tint:var(--chart-color-${flowStageTones[category]}-10)">
            <h4>${category}</h4><div class="flow-library-actions">${nodes.map(nodeButton).join('')}</div>
          </section>`).join('')}
        </div>
        <p class="flow-library-empty" role="status" hidden>没有匹配的节点</p>
      </section>
    </div>
    <footer class="flow-library-hint"><span class="flow-library-grip" aria-hidden="true"></span>拖入画布，或点击节点添加</footer>
  </aside>`;

  const panel = root.querySelector('.flow-library');
  const launcher = root.querySelector('.flow-library-launch');
  const search = root.querySelector('.flow-library-search');
  wireCatalogueField(search);
  const field = search.querySelector('input');
  const groups = [...root.querySelectorAll('.flow-library-group')];
  const empty = root.querySelector('.flow-library-empty');
  const count = root.querySelector('.flow-library-count');
  const scroll = root.querySelector('.flow-library-scroll');
  function setOpen(open,focus=false) {
    panel.hidden = !open;
    launcher.hidden = open;
    launcher.setAttribute('aria-expanded',String(open));
    updateLayout();
    if (focus) (open ? field : launcher).focus({preventScroll:true});
  }
  launcher.addEventListener('click',() => setOpen(true,true));
  root.querySelector('.flow-library-close').addEventListener('click',() => setOpen(false,true));
  let wasWide;
  new ResizeObserver(([entry]) => {
    const width = entry.contentRect.width;
    if (!width) return;
    const wide = width >= 760;
    if (wide !== wasWide) setOpen(wide);
    wasWide = wide;
  }).observe(root.parentElement);

  field.addEventListener('input',() => {
    const query = field.value.trim().toLowerCase();
    let matches = 0;
    for (const group of groups) {
      for (const button of group.querySelectorAll('[data-flow-node]')) {
        const {title,category,description} = flowNodesById.get(button.dataset.flowNode);
        button.hidden = !`${title} ${category} ${description}`.toLowerCase().includes(query);
        if (!button.hidden) matches++;
      }
      group.hidden = !group.querySelector('[data-flow-node]:not([hidden])');
    }
    empty.hidden = matches > 0;
    count.textContent = `${matches} 个节点`;
    scroll.scrollTop = 0;
  });
  root.addEventListener('click',event => {
    const button = event.target.closest('[data-flow-node]');
    if (!button) return;
    if (!wasWide) setOpen(false);
    addNode(button.dataset.flowNode);
  });
  root.addEventListener('dragstart',event => {
    const button = event.target.closest('[data-flow-node]');
    if (!button || !event.dataTransfer) return;
    event.dataTransfer.effectAllowed = 'copy';
    event.dataTransfer.setData(flowNodeDragType,button.dataset.flowNode);
  });
}
