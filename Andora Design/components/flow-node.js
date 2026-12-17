'use strict';

const flowNodeDragType = 'application/x-andora-flow-node';
const flowStageTones = {接入:'orange',解析:'cyan',清洗:'purple',加工:'yellow',分析:'blue',输出:'brown'};
const flowNodeGroups = {
  接入:[
    {id:'ingest',icon:'icons/9f8d3',title:'日志接入',description:'接入应用或系统日志',output:true}
  ],
  解析:[
    {id:'parse',icon:'icons/7981e',title:'格式解析',description:'识别日志结构并提取字段',input:true,output:true},
    {id:'merge',icon:'icons/e5252',title:'多行合并',description:'将同一条记录的多行文本合并',input:true,output:true}
  ],
  清洗:[
    {id:'filter',icon:'icons/4e4b5',title:'过滤',description:'按条件保留日志',input:true,output:true},
    {id:'redact',icon:'icons/fa130',title:'脱敏',description:'隐藏日志中的敏感字段',input:true,output:true},
    {id:'sample',icon:'icons/ad568',title:'去重采样',description:'去除重复记录并抽样',input:true,output:true}
  ],
  加工:[
    {id:'transform',icon:'icons/a2f02',title:'字段加工',description:'重命名、转换或计算字段',input:true,output:true},
    {id:'enrich',icon:'icons/25067',title:'关联补充',description:'按关键字段补充上下文',input:true,output:true}
  ],
  分析:[
    {id:'aggregate',icon:'icons/4d7fb',title:'聚合统计',description:'按时间或字段聚合日志',input:true,output:true},
    {id:'cluster',icon:'icons/13017',title:'模式聚类',description:'从相似日志中提取典型模式',input:true,output:true},
    {id:'detect',icon:'icons/0f0cc',title:'异常检测',description:'检测指标中的异常变化',input:true,output:true},
    {id:'trace',icon:'icons/78ae9',title:'链路追踪',description:'按 trace_id 关联上下游日志',input:true,output:true},
    {id:'root-cause',icon:'icons/9ae46',title:'AI 根因分析',description:'根据事件归纳原因和建议',input:true,output:true}
  ],
  输出:[
    {id:'visualize',icon:'icons/84974',title:'可视化',description:'将指标呈现在图表中',input:true},
    {id:'notify',icon:'icons/aebbe',title:'告警通知',description:'将事件发送到通知渠道',input:true},
    {id:'report',icon:'icons/9d62f',title:'报告与归档',description:'将结论整理为报告并归档',input:true}
  ]
};
const flowNodesById = new Map(Object.entries(flowNodeGroups).flatMap(([category,nodes]) =>
  nodes.map(node => [node.id,{...node,category}])
));
const flowCardStatuses = {
  ready:{label:'就绪',tone:''},
  running:{label:'运行中',tone:'brand'},
  complete:{label:'已完成',tone:'green'},
  unconfigured:{label:'未配置',tone:'yellow'},
  failed:{label:'运行失败',tone:'red'}
};

// Detailed configuration schemas per node type (reuses Andora shared inputs, selects, switches, and SPL).
const flowNodeConfigSchemas = {
  ingest:{
    fields:[
      {key:'source',label:'数据源索引',type:'select',options:['prod_app · 应用日志','net_gw · 网关日志','db_metrics · 数据库指标','deploy · 发布变更'],defaultValue:'prod_app · 应用日志'},
      {key:'window',label:'采集时间窗',type:'select',options:['最近 15 分钟','最近 30 分钟','最近 1 小时','最近 24 小时'],defaultValue:'最近 30 分钟'},
      {key:'service',label:'目标服务',type:'input',placeholder:'请输入服务名',defaultValue:'payment-service'},
      {key:'streaming',label:'实时增量拉取',type:'switch',hint:'持续监听新写入日志并向下游推送',defaultValue:true}
    ],
    spl:cfg=>`index=${(cfg.source||'prod_app').split(' ')[0]} service="${cfg.service||'payment-service'}" earliest=-30m`
  },
  parse:{
    fields:[
      {key:'format',label:'解析格式',type:'select',options:['JSON 自动识别','Regex 正则提取','Syslog RFC5424','Key-Value 键值对'],defaultValue:'JSON 自动识别'},
      {key:'targetField',label:'源消息字段',type:'input',placeholder:'请输入字段名',defaultValue:'_raw'},
      {key:'keepRaw',label:'保留原始日志',type:'switch',hint:'解析后仍保留 _raw 便于人工核验',defaultValue:true},
      {key:'inferTypes',label:'自动推断字段类型',type:'switch',hint:'将耗时、状态码等自动转为数值类型',defaultValue:true}
    ],
    spl:cfg=>`| spath input=${cfg.targetField||'_raw'}\n| rex field=error.message "active=(?<pool_active>\\d+), max=(?<pool_max>\\d+)"`
  },
  merge:{
    fields:[
      {key:'strategy',label:'合并策略',type:'select',options:['按时间戳前缀','按异常堆栈首行','自定义正则'],defaultValue:'按异常堆栈首行'},
      {key:'pattern',label:'首行正则',type:'input',placeholder:'请输入正则表达式',defaultValue:'^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}'},
      {key:'maxLines',label:'最大合并行数',type:'input',placeholder:'例如 200',defaultValue:'200'}
    ],
    spl:cfg=>`| transaction maxlines=${cfg.maxLines||'200'} startswith="${cfg.pattern||'^2026-'}"`
  },
  filter:{
    fields:[
      {key:'mode',label:'过滤动作',type:'select',options:['保留匹配日志','排除匹配日志'],defaultValue:'保留匹配日志'},
      {key:'expression',label:'过滤表达式',type:'textarea',placeholder:'请输入过滤条件',defaultValue:'level >= "ERROR" AND service == "payment-service"'},
      {key:'ignoreCase',label:'忽略大小写',type:'switch',hint:'字符串匹配时不区分字母大小写',defaultValue:false}
    ],
    spl:cfg=>`| search ${cfg.mode==='排除匹配日志'?'NOT ':''}(${cfg.expression||'level=ERROR'})`
  },
  redact:{
    fields:[
      {key:'fields',label:'脱敏字段列表',type:'input',placeholder:'逗号分隔字段名',defaultValue:'phone, id_card, token, authorization'},
      {key:'method',label:'脱敏方式',type:'select',options:['星号掩码 (***)','SHA-256 哈希','直接移除字段'],defaultValue:'星号掩码 (***)'},
      {key:'keepEnds',label:'保留首尾特征位',type:'switch',hint:'仅对中间敏感段打码，保留排查线索',defaultValue:true}
    ],
    spl:cfg=>`| eval masked_fields="${cfg.fields||'phone, token'}" | redact mode="${cfg.method||'mask'}"`
  },
  sample:{
    fields:[
      {key:'strategy',label:'采样策略',type:'select',options:['按 trace_id 去重','均匀随机采样','错误全量 + 正常抽样'],defaultValue:'按 trace_id 去重'},
      {key:'rate',label:'保留比例',type:'input',placeholder:'例如 20%',defaultValue:'20%'},
      {key:'window',label:'去重时间窗',type:'select',options:['1 分钟','5 分钟','15 分钟'],defaultValue:'5 分钟'}
    ],
    spl:cfg=>`| dedup trace_id consecutive=true\n| sample ratio=${cfg.rate||'20%'}`
  },
  transform:{
    fields:[
      {key:'op',label:'加工类型',type:'select',options:['计算派生字段','重命名字段','字段类型转换'],defaultValue:'计算派生字段'},
      {key:'formula',label:'加工表达式',type:'textarea',placeholder:'请输入 eval 表达式',defaultValue:'eval is_slow = if(latency_ms > 500, "true", "false")'},
      {key:'fallback',label:'异常时保留原值',type:'switch',hint:'转换失败不丢弃日志行',defaultValue:true}
    ],
    spl:cfg=>`| ${cfg.formula||'eval is_slow=if(latency_ms>500,1,0)'}`
  },
  enrich:{
    fields:[
      {key:'lookup',label:'关联维表',type:'select',options:['CMDB 服务目录','发布版本元数据','GeoIP 地址库'],defaultValue:'CMDB 服务目录'},
      {key:'joinKey',label:'关联主键',type:'input',placeholder:'请输入主键字段',defaultValue:'service'},
      {key:'cache',label:'启用本地缓存',type:'switch',hint:'缓存高频维表记录以降低查询延迟',defaultValue:true}
    ],
    spl:cfg=>`| lookup cmdb_services ${cfg.joinKey||'service'} OUTPUT owner, tier, region`
  },
  aggregate:{
    fields:[
      {key:'metric',label:'统计指标',type:'select',options:['按分钟统计错误数','接口 P99 耗时','按状态码分组计数'],defaultValue:'按分钟统计错误数'},
      {key:'span',label:'时间粒度',type:'select',options:['1 分钟','5 分钟','15 分钟','1 小时'],defaultValue:'1 分钟'},
      {key:'groupBy',label:'分组字段',type:'input',placeholder:'逗号分隔字段名',defaultValue:'endpoint, http.status'}
    ],
    spl:cfg=>`| timechart span=${(cfg.span||'1 分钟').startsWith('5')?'5m':(cfg.span||'').startsWith('15')?'15m':(cfg.span||'').startsWith('1 小')?'1h':'1m'} count by ${(cfg.groupBy||'http.status').split(',')[0].trim()}`
  },
  cluster:{
    fields:[
      {key:'field',label:'聚类字段',type:'input',placeholder:'请输入日志文本字段',defaultValue:'error.message'},
      {key:'threshold',label:'相似度阈值',type:'select',options:['0.80（推荐）','0.70（宽松）','0.90（严格）'],defaultValue:'0.80（推荐）'},
      {key:'stripVars',label:'自动剔除动态变量',type:'switch',hint:'将订单号、耗时、排队数归一化为 <*>',defaultValue:true}
    ],
    spl:cfg=>`| cluster field=${cfg.field||'error.message'} t=${(cfg.threshold||'0.80').slice(0,4)} showcount=true\n| sort - cluster_count`
  },
  detect:{
    fields:[
      {key:'algo',label:'检测算法',type:'select',options:['基线 3σ 偏移','环比突刺检测','固定阈值触发'],defaultValue:'基线 3σ 偏移'},
      {key:'sensitivity',label:'检测灵敏度',type:'select',options:['高（低漏报）','中（均衡）','低（少噪点）'],defaultValue:'中（均衡）'},
      {key:'baseline',label:'对比基线窗口',type:'select',options:['昨日同期','过去 7 天均值','发布前 30 分钟'],defaultValue:'昨日同期'}
    ],
    spl:cfg=>`| anomalydetection method=3sigma baseline="${cfg.baseline||'昨日同期'}"`
  },
  trace:{
    fields:[
      {key:'traceKey',label:'链路关联字段',type:'input',placeholder:'请输入追踪 ID 字段',defaultValue:'trace_id'},
      {key:'depth',label:'最大追踪深度',type:'select',options:['6 跳','10 跳','无限制'],defaultValue:'6 跳'},
      {key:'linkTimeout',label:'关联下游超时事件',type:'switch',hint:'自动串联上下游 span 与超时报错',defaultValue:true}
    ],
    spl:cfg=>`| transaction ${cfg.traceKey||'trace_id'} maxspan=30s\n| stats count, max(latency_ms) by service, downstream`
  },
  'root-cause':{
    fields:[
      {key:'model',label:'分析模型',type:'select',options:['GPT 6 Astra','GPT 6.1 Sol','Claude opus 5.5'],defaultValue:'GPT 6 Astra'},
      {key:'verifyEvidence',label:'开启证据链核验',type:'switch',hint:'要求每条结论均关联可回溯原始日志',defaultValue:true},
      {key:'suggestAction',label:'自动生成处置建议',type:'switch',hint:'输出只读回滚与验证方案待人工确认',defaultValue:true}
    ],
    spl:cfg=>`| ai_analyze model="${cfg.model||'GPT 6 Astra'}" evidence_check=${cfg.verifyEvidence!==false}`
  },
  visualize:{
    fields:[
      {key:'chartType',label:'图表类型',type:'select',options:['多系列趋势图','堆叠条形图','异常热力图','统计数据表'],defaultValue:'多系列趋势图'},
      {key:'xAxis',label:'横轴字段',type:'input',placeholder:'请输入时间或维度字段',defaultValue:'_time'},
      {key:'showBaseline',label:'展示基线参考线',type:'switch',hint:'在图表中叠加基线阈值与发布时间线',defaultValue:true}
    ],
    spl:cfg=>`| render chart="${cfg.chartType||'多系列趋势图'}" x="${cfg.xAxis||'_time'}" baseline=${cfg.showBaseline!==false}`
  },
  notify:{
    fields:[
      {key:'channel',label:'通知渠道',type:'select',options:['飞书值班群','钉钉机器人','PagerDuty','邮件通知'],defaultValue:'飞书值班群'},
      {key:'severity',label:'告警级别',type:'select',options:['高危 (P1)','中危 (P2)','提示 (P3)'],defaultValue:'高危 (P1)'},
      {key:'dedupe',label:'开启告警静默聚合',type:'switch',hint:'5 分钟内同类告警合并发送，避免刷屏',defaultValue:true}
    ],
    spl:cfg=>`| alert channel="${cfg.channel||'飞书值班群'}" severity="${cfg.severity||'高危 (P1)'}"`
  },
  report:{
    fields:[
      {key:'format',label:'报告格式',type:'select',options:['Markdown 复盘报告','PDF 归档文档','JSON 结构化快照'],defaultValue:'Markdown 复盘报告'},
      {key:'retention',label:'归档保留周期',type:'select',options:['保留 30 天','保留 90 天','永久归档'],defaultValue:'保留 90 天'},
      {key:'includeEvidence',label:'附带证据链快照',type:'switch',hint:'打包关键日志样本与配置变更差异',defaultValue:true}
    ],
    spl:cfg=>`| archive format="${cfg.format||'Markdown 复盘报告'}" retention="${cfg.retention||'保留 90 天'}"`
  }
};

function defaultFlowNodeConfig(id) {
  const schema = flowNodeConfigSchemas[id];
  if (!schema) return {};
  return Object.fromEntries(schema.fields.map(field => [field.key, field.defaultValue]));
}

function renderFlowCardPort(title,side) {
  const label = side === 'input' ? '输入连接点' : '输出连接点';
  return `<button type="button" class="ds-flow-card-port" data-port="${side}"
    aria-label="${escapeHTML(title)} · ${label}"${side === 'output' ? ' aria-pressed="false"' : ''}></button>`;
}

function renderFlowCard({category,title,description,message,status='ready',input,output}) {
  const tone = flowStageTones[category];
  const state = flowCardStatuses[status] ?? flowCardStatuses.ready;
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
      ${input ? renderFlowCardPort(title,'input') : ''}
      ${output ? renderFlowCardPort(title,'output') : ''}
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
      <button type="button" class="icon-button flow-library-close" aria-label="收起节点库" title="收起节点库">${specimenAsset(closeIconAssets.large)}</button>
    </header>
    <div class="flow-library-scroll">
      <div class="flow-library-groups" role="group" aria-label="节点分类">
        ${Object.entries(flowNodeGroups).map(([category,nodes]) => `<section class="flow-library-group"
          style="--flow-category-accent:var(--chart-color-${flowStageTones[category]}-100);--flow-category-tint:var(--chart-color-${flowStageTones[category]}-10)">
          <h4>${category}</h4><div class="flow-library-actions">${nodes.map(nodeButton).join('')}</div>
        </section>`).join('')}
      </div>
    </div>
    <footer class="flow-library-hint"><span class="flow-library-grip" aria-hidden="true"></span>拖入画布，或点击节点添加</footer>
  </aside>`;

  const panel = root.querySelector('.flow-library');
  const launcher = root.querySelector('.flow-library-launch');
  const closeButton = root.querySelector('.flow-library-close');
  function setOpen(open,focus=false) {
    panel.hidden = !open;
    launcher.hidden = open;
    launcher.setAttribute('aria-expanded',String(open));
    updateLayout();
    if (focus) (open ? closeButton : launcher).focus({preventScroll:true});
  }
  launcher.addEventListener('click',() => setOpen(true,true));
  closeButton.addEventListener('click',() => setOpen(false,true));
  let wasWide;
  new ResizeObserver(([entry]) => {
    const width = entry.contentRect.width;
    if (!width) return;
    const wide = width >= 760;
    if (wide !== wasWide) setOpen(wide);
    wasWide = wide;
  }).observe(root.parentElement);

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
