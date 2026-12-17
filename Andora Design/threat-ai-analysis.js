'use strict';

const threatAiAnalysisSteps=[
  ['理解问题，确定分析范围','数据目录'],
  ['检索错误日志','search'],
  ['抽取字段，把日志结构化','spath·rex'],
  ['聚类日志模式','cluster'],
  ['对比基线，确认新问题','stats'],
  ['关联变更记录','search·deploy'],
  ['验证替代原因','appendcols*3'],
  ['形成结论与处置建议','证据校验'],
  ['执行后验证，输出复盘','search·重跑']
];
const threatAiSources=[
  ['prod_app','应用日志','31.2M',5124],
  ['deploy','发布与配置变更','382K',240],
  ['db_metrics','数据库指标','1.7M',619],
  ['net_gw','网关与网络日志','6.8M',1580],
  ['db_audit','数据库审计','214K',0,true],
  ['security','安全审计','763K',0,true],
  ['frontend','前端监控','8.4M'],
  ['storage','存储访问','1.5M'],
  ['jobs','定时任务','627K'],
  ['platform','平台事件','2.8M'],
  ['billing','账单处理','978K'],
  ['archive','归档事件','180K']
].map(([id,label,volume,events=0,restricted=false])=>({id,label,volume,events,restricted}));
const threatAiFields=['host','source','sourcetype','level','service','linecount'];
const threatAiStructuredFields=[
  'app.version','endpoint','error.type','error.message','http.status','latency_ms',
  'order_id','region','retry_count','tenant','trace_id'
];
const threatAiPoolPattern=/active=(?<pool_active>\d+), max=(?<pool_max>\d+), pending=(?<pool_pending>\d+)/;
const threatAiRexFields=['pool_active','pool_max','pool_pending'];
const threatAiExtractedFields=[...threatAiStructuredFields,...threatAiRexFields];
const threatAiHistogramWeights=[23,28,31,15,31,14,26,29,20,28,43,74,58,64,72,80,52,25,39,17,14,13,11,8,11,5,24,11,5,30,12,20,8];
const threatAiSpikeStart=10;
const threatAiSpikeEnd=16;
const threatAiNumber=new Intl.NumberFormat('en-US');
const threatAiPercent=new Intl.NumberFormat('zh-CN',{style:'percent',maximumFractionDigits:1});
const threatAiClock=new Intl.DateTimeFormat('zh-CN',{hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
const threatAiMinute=new Intl.DateTimeFormat('zh-CN',{hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const threatAiScopeDuration=2300;
const threatAiResultsHold=2000;
const threatAiSplWritingDuration=1250;
const threatAiSplProcessingDuration=5000;
const threatAiSplStageDuration=threatAiSplWritingDuration+threatAiSplProcessingDuration;
const threatAiConfigurationApplyDuration=6000;
const threatAiVerificationWait=5000;
const threatAiStepOrdinals=['一','二','三','四','五','六','七','八','九'];
const threatAiAlternativeSplOptions={commandTones:{timechart:'purple',appendcols:'pink'},chartMode:'141:8'};

function threatAiBucketTime(bucket,day=new Date()) {
  const time=new Date(day);
  time.setHours(13,50+Math.round(bucket*40/(threatAiHistogramWeights.length-1)),0,0);
  return time;
}

function threatAiButton(label,{primary=false,icon,size='small',submit=false,action=''}={}) {
  const type=[primary?'primary':'regular',icon?'left-icon':''].filter(Boolean).join(' ');
  const html=catalogueButton({title:label,label,type,icon,ink:primary?'color-ff':'icon-input'},false,false,{demo:false,size,submit});
  return action?html.replace('<button ',`<button data-threat-ai-action="${action}" `):html;
}

function openThreatAiAnalysis(record,sourceView) {
  const dialog=document.createElement('dialog');
  dialog.className='ds-modal-dialog threat-ai-confirmation';
  dialog.setAttribute('aria-label','使用小易分析告警');
  dialog.setAttribute('aria-describedby','threat-ai-confirmation-copy');
  dialog.dataset.nodeId='9:5934';
  dialog.innerHTML=`
    <search-owl class="threat-ai-confirmation-avatar" entrance follow-pointer aria-hidden="true" data-node-id="236:3830"></search-owl>
    <div id="threat-ai-confirmation-copy" class="threat-ai-confirmation-copy" data-node-id="106:4581">
      <span class="ds-data-card-background" data-chart-color-mode="141:8" aria-hidden="true"></span>
      <p>我可以从这条告警开始，检索和分析相关日志，找出原因并给出有证据的建议</p>
      <p>分析过程只读，任何变更都会先请你确认。</p>
    </div>
    ${threatAiButton('开始调查',{primary:true,size:'regular',action:'start'})}
    ${catalogueButton({type:'icon-button large threat-ai-close',title:'关闭告警分析',icon:'threat-ai/close-large',ink:'color-ff'},false,false,{demo:false})}`;
  dialog.addEventListener('click',event=>{
    if(event.target.closest('.threat-ai-close')){
      dialog.close();
      return;
    }
    if(!event.target.closest('[data-threat-ai-action="start"]'))return;
    dialog.close();
    runThreatAiAnalysis(record,sourceView);
  });
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  document.body.append(dialog);
  dialog.showModal();
  dialog.querySelector('[data-threat-ai-action="start"]').focus({preventScroll:true});
}

function threatAiScopeTable(service,selected) {
  const rows=threatAiSources.map(source=>{
    const checked=selected.has(source.id);
    const label=source.restricted?'无权限':checked?'已选择':'选择';
    return {
      ...source,reason:source.events?`包含 service="${service}"`:source.restricted?'当前帐号无读权限':'与本次告警无直接关联',
      status:catalogueChoice('checkbox',{name:'source',value:source.id,checked,disabled:source.restricted,label,
        suffix:`<span class="visually-hidden">（${escapeHTML(source.id)} ${escapeHTML(source.label)}）</span>`
      })
    };
  });
  return renderDataTable(rows,{actions:false,label:'分析范围的索引与读权限',node:'12:8459',columns:[
    {title:'索引',key:'id',className:'threat-ai-scope-index'},
    {title:'说明',key:'label',className:'threat-ai-scope-description'},
    {title:'24小时事件',key:'volume',className:'threat-ai-scope-volume'},
    {title:'智能体判断',key:'reason',truncate:true},
    {title:'结果',className:'threat-ai-scope-status',render:row=>row.status}
  ]});
}

function threatAiSampleLogs(sources,service,day) {
  const total=sources.reduce((sum,source)=>sum+source.events,0);
  const weightSum=threatAiHistogramWeights.reduce((sum,value)=>sum+value,0);
  let limit=0;
  const buckets=threatAiHistogramWeights.map((weight,index)=>{
    const from=Math.round(limit*total/weightSum);
    limit+=weight;
    return {time:threatAiBucketTime(index,day),count:Math.round(limit*total/weightSum)-from};
  });
  let nextId=0;
  let bucket=0, offset=0;
  return sources.flatMap(source=>Array.from({length:source.events},()=>{
    while(offset>=buckets[bucket].count){bucket++;offset=0;}
    const id=++nextId;
    const time=new Date(buckets[bucket].time.getTime()+Math.floor(60_000*offset++/buckets[bucket].count));
    const fields={
      host:`${service}-${1+(id-1)%6}`,source:`/${source.id}/events.log`,
      sourcetype:`${source.id}:json`,level:'ERROR',service,linecount:1+(id-1)%3
    };
    const status=[503,502,504][(id-1)%3];
    const {error,order,version}=threatAiDemoError(id,bucket,service);
    const data={
      timestamp:time.toISOString(),...fields,status_code:status,event_id:`DEMO-${id}`,
      app:{version},endpoint:`/api/${service}`,error,
      http:{status},latency_ms:[850,1250,2000][(id-1)%3],order_id:order,
      region:'cn-east-1',retry_count:(id-1)%4,tenant:id%2?'default':'enterprise',trace_id:`trace-${id}`
    };
    return {id,time,bucket,fields,inline:JSON.stringify(data)};
  }));
}

function extractThreatAiFields(events) {
  return events.map(event=>{
    const record=JSON.parse(event.inline);
    const structured=Object.fromEntries(threatAiStructuredFields.map(field=>[
      field,field.split('.').reduce((value,key)=>value?.[key],record)
    ]));
    const pool=record.error?.message?.match(threatAiPoolPattern)?.groups;
    return {...event,fields:{...event.fields,...structured,...pool}};
  });
}

function threatAiResultFields(fields,visible) {
  return `<div class="log-results-field-list"><div class="log-results-field-row">${visible.filter(key=>fields[key]!=null).map(key=>
    `<div class="log-results-field">${catalogueTag(catalogueTagVariants[0],false,{label:key})}<span class="log-results-field-value">${escapeHTML(fields[key])}</span></div>`
  ).join('')}</div></div>`;
}

function summarizeThreatAiFields(events,fields) {
  const total=Math.max(1,events.length);
  return new Map(fields.map(key=>{
    const counts=new Map();
    let present=0;
    for(const {fields} of events){
      const value=fields[key];
      if(value==null)continue;
      counts.set(value,(counts.get(value)??0)+1);
      present++;
    }
    const values=[...counts].sort((a,b)=>b[1]-a[1]).map(([value,count])=>({value,count,share:count/total}));
    return [key,{coverage:present/total,values}];
  }));
}

function renderThreatAiFieldCard(field,{coverage,values},titleId,method) {
  const report=catalogueButton({title:'查看报表',label:'查看报表',type:'background-button'},false,true,{demo:false})
    .replace('<button ','<button data-threat-ai-action="field-report" ');
  const remove=catalogueButton({title:'删除字段',label:'删除字段',type:'caution'},false,true,{demo:false})
    .replace('<button ','<button data-threat-ai-action="remove-field" ');
  return `<header>
    <h4 id="${titleId}">${escapeHTML(field)}</h4>
    ${method?catalogueTag(catalogueTagVariants[0],false,{label:method}):''}
    <p>${threatAiPercent.format(coverage)}的事件包含此字段</p>
  </header>
  <ul class="threat-ai-field-values" aria-label="占比最高的字段值">${values.slice(0,3).map(({value,share})=>`
    <li>
      <div><span>${escapeHTML(value)}</span><strong>${threatAiPercent.format(share)}</strong></div>
      <span class="threat-ai-field-track" aria-hidden="true"><span style="width:${share*100}%"></span></span>
    </li>`).join('')}</ul>
  <footer>${report}${remove}</footer>`;
}

function threatAiHistogram(events,{deployment=false,verification}={}) {
  const counts=Array(threatAiHistogramWeights.length).fill(0);
  events.forEach(event=>counts[event.bucket]++);
  const samples=counts.map((count,index)=>{
    const minute=13*60+50+Math.round(index*40/(counts.length-1));
    const time=`${Math.floor(minute/60)}:${String(minute%60).padStart(2,'0')}`;
    const label=index===0||index===16||index===counts.length-1?time:'';
    const highlightEnd=verification?.rollbackBucket??threatAiSpikeEnd;
    return {height:count,value:count,label,time,highlight:deployment?count>0:index>=threatAiSpikeStart&&index<=highlightEnd,tone:deployment?'orange':'red'};
  });
  const marker=(time,index,label,kind)=>`<span class="threat-ai-histogram-note" data-marker="${kind}" style="--marker-position:${(index+.5)/counts.length*100}%">${threatAiMinute.format(time)} ${label}</span>`;
  const notes=verification?marker(verification.alert,verification.alertBucket,'告警','alert')+
    marker(verification.rollback,verification.rollbackBucket,'回滚','rollback'):
    `<span class="threat-ai-histogram-note">${deployment?`发布 v${threatAiReleaseVersion}`:`${samples[threatAiSpikeStart].time} 开始突变`}</span>`;
  const chart=renderColumnChart({samples,height:80,layout:'fixed-gap',tone:deployment?'orange':'red',background:true,label:deployment?'示例变更事件的时间分布':'示例错误事件的时间分布'});
  return `<div class="threat-ai-histogram"${deployment?' data-deployment':''}${verification?` data-node-id="90:13243" style="--anomaly-end:${(verification.rollbackBucket+1)/counts.length*100}%"`:''}>
    ${notes}
    ${verification?chart.replace('data-chart-color-fallback="141:10"','data-chart-color-mode="141:8"'):chart}
  </div>`;
}

function renderThreatAiLoading(artwork,caption,{hidden=false}={}) {
  return `<div class="threat-ai-loading-state ds-loading-caption-layout${artwork==='searching'?' ds-search-state':''}"${hidden?' hidden':''}>
    <div class="ds-loading-animation" aria-hidden="true">${renderLoadingArtwork(artwork)}</div>
    <p class="ds-loading-caption ds-loading-text-sweep">${escapeHTML(caption)}</p>
  </div>`;
}

function formatThreatAiScopeWindow({start,end}) {
  if(!start||!end)return '所有时间';
  return timeDateKey(start)===timeDateKey(end)
    ?`${threatAiMinute.format(start)}–${threatAiMinute.format(end)}`
    :timeFormatRange({start,end});
}

function formatThreatAiSearchFeedback(events,{start,end}) {
  const total=`${threatAiNumber.format(events.length)} 个事件`;
  const from=start??events[0]?.time;
  const to=end??events.at(-1)?.time;
  if(!from||!to)return total;
  const date=value=>timeDateKey(value).replaceAll('-','/');
  const clock=value=>`${threatAiClock.format(value)}.${String(value.getMilliseconds()).padStart(3,'0')}`;
  const fromDate=date(from),toDate=date(to);
  const endDate=fromDate===toDate?'':`${toDate} `;
  return `${total}（${fromDate} ${clock(from)} 至 ${endDate}${clock(to)}）`;
}

function runThreatAiAnalysis(record,sourceView='threat-alerts') {
  const view='threat-ai-analysis';
  const root=document.getElementById(`${view}-view`);
  const workspace=root.closest('.workspace');
  const service=record.service??(record.techniqueId==='T1003'?'endpoint-service':'auth-service');
  const started=new Date();
  const sampleDay=new Date(started);
  const lastBucket=threatAiHistogramWeights.length-1;
  if(threatAiBucketTime(lastBucket,sampleDay)>started)sampleDay.setDate(sampleDay.getDate()-1);
  let scopeRange={preset:null,start:threatAiBucketTime(0,sampleDay),end:threatAiBucketTime(lastBucket,sampleDay)};
  const selected=new Set(threatAiSources.filter(source=>source.events&&!source.restricted).map(source=>source.id));
  const selectedSources=()=>threatAiSources.filter(source=>!source.restricted&&selected.has(source.id));
  const searchIndex=sources=>sources.length===1?`index=${sources[0].id}`:`index IN (${sources.map(source=>source.id).join(', ')})`;
  const scopeChecks=[
    `读取告警 ${record.id} 的上下文`,
    `匹配服务目录：${service}`,
    `检查 ${threatAiSources.length} 个索引的字段与读权限`,
    `选出 ${selected.size} 个相关的只读数据源`
  ];
  const searchChecks=['把分析范围转换为 SPL 并校验语法','提交搜索任务，扫描所选数据源','按分钟统计错误数量，寻找突变点'];
  const extractChecks=[
    '识别日志格式：JSON（覆盖 100% 事件）',
    `展开嵌套字段 ${threatAiStructuredFields.length} 个`,
    `用正则从 error.message 抽取 ${threatAiRexFields.join('、')}`
  ];
  const stages=[
    {key:'scope',label:'查看分析范围',node:'12:8454',duration:threatAiScopeDuration,checks:scopeChecks},
    {key:'results',label:'查看检索结果',node:'22:669',duration:threatAiSplStageDuration,checks:searchChecks},
    {key:'extract',label:'查看抽取结果',node:'39:4306',duration:threatAiSplStageDuration,checks:extractChecks},
    {key:'cluster',label:'查看聚类结果',node:'40:5470',duration:threatAiSplStageDuration,checks:[
      '去掉消息中的变量（耗时、订单号、排队数）',
      `按相似度 ${threatAiClusterThreshold} 聚类`,
      `合并成 ${threatAiPatterns.length} 个模式，按数量排序`
    ]},
    {key:'baseline',label:'查看基线对比结果',node:'45:9198',duration:threatAiSplStageDuration,checks:[
      '按突变时间划分基线期与异常期','统计各模式的事件数与每分钟频次','对比两个发布版本，定位新出现的模式'
    ]},
    {key:'changes',label:'查看变更记录',node:'51:10419',duration:threatAiSplStageDuration,checks:[
      '检索同一服务最近 2 小时的发布和配置变更','对齐变更与错误突变时间','将配置差异与 P1 日志中的连接池参数核对'
    ]},
    {key:'alternatives',label:'查看替代原因验证',node:'69:2444',duration:threatAiSplStageDuration,checks:[
      '查询数据库 CPU 与慢查询的分钟数据','合并网络与下游超时的时间序列','对照发布时间，核查 4 项指标'
    ]},
    {key:'conclusion',label:'查看结论',node:'75:5301',duration:2300,checks:[
      '核对引用的证据都存在且在分析范围内','标注结论的证据强度','生成处置建议和验证条件'
    ]},
    {key:'verification',label:'查看验证结果',node:'90:10987',
      duration:threatAiConfigurationApplyDuration+threatAiVerificationWait+threatAiSplProcessingDuration,
      runningMessage:'正在下发配置',checks:[
      `配置已下发：db.pool.max = ${threatAiPreviousPoolMax}（模拟执行）`,'重跑检索','比对验证条件'
    ]}
  ];
  const reports={};
  const reviews={};
  const lifecycle=new AbortController();
  const timerObserver=new MutationObserver(()=>{
    if(!root.hidden)return;
    clearTimeout(timer);
    timerObserver.disconnect();
    lifecycle.abort();
    closeFieldCard();
    adviceDialog?.close();
    Object.values(reports).forEach(({pager,display})=>{
      pager?.destroy();
      display.destroy();
    });
    dismissChartTooltipWithin(root);
    root.replaceChildren();
  });
  let phase='scope',panel='scope',activeStage=0,timer,fieldCard,fieldTrigger,scopePicker;
  let conclusionReport,adviceDialog;
  const timestamps={scope:started};

  const navArrow=(direction,stage)=>renderPaginationArrow(direction,{
    disabled:!stage,label:stage?.label,
    actionAttribute:stage?`data-threat-ai-panel="${stage.key}"`:''
  });
  const resultNav=index=>`<nav class="threat-ai-result-nav" aria-label="切换分析结果">
    ${navArrow('previous',stages[index-1])}
    ${navArrow('next',stages[index+1])}
  </nav>`;
  const initialResultCard=({key,node},index)=>{
    const [title,tag]=threatAiAnalysisSteps[index];
    return catalogueContentCard({
      title,titleId:`threat-ai-${key}-title`,titleSuffix:threatAiAnalysisTag(tag),
      node,className:`threat-ai-result-panel threat-ai-${key}-panel`,
      actions:resultNav(index),
      body:`<div class="threat-ai-progress" role="status" hidden></div><div class="threat-ai-${key}-body"></div>`
    });
  };
  root.innerHTML=`<div class="threat-ai-layout">
    <aside class="ds-ai-conversation threat-ai-timeline" aria-label="告警分析进度" data-node-id="9:5822" data-chart-color-fallback="141:9">
      <span class="ds-data-card-background" aria-hidden="true"></span>
      <header class="ds-ai-header ds-ai-header--owl threat-ai-timeline-header" data-node-id="120:3105">
        <search-owl state="working" follow-pointer aria-hidden="true" data-node-id="240:4198"></search-owl>
        <span class="visually-hidden" role="status">正在进行第一步</span>
        <div class="threat-ai-step-indicators" role="progressbar" aria-label="告警分析进度" aria-valuemin="0" aria-valuemax="${stages.length}" data-node-id="120:3106">
          ${stages.map(()=>'<span data-state="pending"></span>').join('')}
        </div>
      </header>
      <div class="threat-ai-timeline-body ds-ai-scroll" tabindex="0" role="region" aria-label="分析步骤">
        <div class="threat-ai-steps"></div>
      </div>
    </aside>
    <div class="threat-ai-content">${stages.map(initialResultCard).join('')}</div>
  </div>`;
  const timeline=root.querySelector('.threat-ai-timeline');
  const timelineHeader=timeline.querySelector('.threat-ai-timeline-header');
  const avatar=timelineHeader.querySelector('search-owl');
  const timelineStatus=timelineHeader.querySelector('[role="status"]');
  const timelineIndicators=timelineHeader.querySelector('.threat-ai-step-indicators');
  const timelineSteps=Array.from(timelineIndicators.children);
  const steps=root.querySelector('.threat-ai-steps');
  const panels=Object.fromEntries(stages.map(({key})=>[key,root.querySelector(`.threat-ai-${key}-panel`)]));
  const scopePanel=panels.scope;
  const scopeBody=scopePanel.querySelector('.threat-ai-scope-body');
  const resultsPanel=panels.results;
  const resultsBody=resultsPanel.querySelector('.threat-ai-results-body');
  const feedbackNodes=new Map([[resultsPanel,'100:3288'],[panels.extract,'100:3280']]);
  const loadingIcon=()=>specimenAsset('log-search-results/search-progress','icon-canvas','ds-loading-icon');
  const progress=(container,message,state='idle')=>{
    const status=container.querySelector('.threat-ai-progress');
    const busy=state==='loading';
    let icon=busy?loadingIcon():state==='success'?investigationCheckIcon():'';
    const feedbackNode=state==='success'?feedbackNodes.get(container):undefined;
    if(feedbackNode){
      status.dataset.nodeId=feedbackNode;
      icon=`<span class="threat-ai-search-feedback-icon">${specimenAsset('threat-ai/search-feedback-success','none')}</span>`;
    }else{
      delete status.dataset.nodeId;
    }
    status.hidden=false;
    status.dataset.state=state;
    status.innerHTML=`${icon}<span${busy?' class="ds-loading-text-sweep"':''}>${escapeHTML(message)}</span>`;
  };
  const reviewCard=(index,detail)=>{
    const stage=stages[index];
    return renderAiAnalysisCard({title:stage.label,detail},
      {index,selected:panel===stage.key,showIcon:false});
  };
  const checkRow=(message,loading=false)=>`<li${loading?' class="threat-ai-new-check"':''}>
    ${loading?loadingIcon():investigationCheckIcon()}<span class="visually-hidden">${loading?'进行中':'已完成'}：</span><span class="threat-ai-check-message">${escapeHTML(message)}</span>
  </li>`;
  const checksMarkup=(checks,running,runningMessage=checks[0])=>`<section class="threat-ai-checks threat-ai-box" aria-label="执行的操作">
    <strong>执行的操作</strong><ul class="investigation-checks">${running?checkRow(runningMessage,true):checks.map(message=>checkRow(message)).join('')}</ul>
  </section>`;
  const canEditScope=()=>phase==='scope-ready'||phase==='results-empty';
  const scopeSummary=()=>`<section class="threat-ai-scope-summary threat-ai-box" aria-label="分析范围摘要" data-node-id="12:7023">
    <strong>需要你确认分析范围</strong>
    <dl>
      <div><dt>服务</dt><dd>${escapeHTML(service)}-prod.cn-east-1</dd></div>
      <div><dt>时间窗</dt><dd>${escapeHTML(formatThreatAiScopeWindow(scopeRange))}</dd></div>
      <div><dt>数据源</dt><dd>${selectedSources().map(({id,label})=>`<span>${escapeHTML(id+' '+label)}</span>`).join('')||'未选择数据源'}</dd></div>
    </dl>
  </section>`;

  function syncScopeSelection() {
    const summaryCard=steps.querySelector('.threat-ai-scope-summary');
    if(summaryCard)summaryCard.outerHTML=scopeSummary();
    const editable=canEditScope();
    const trigger=scopeBody.querySelector('[data-time-picker]');
    trigger.disabled=!editable;
    scopeBody.querySelector('[type="submit"]').disabled=!editable||!selected.size;
    if(!editable)scopePicker.close();
    const count=selected.size;
    progress(scopePanel,count?`已从 ${threatAiSources.length} 个索引中选出 ${count} 个数据源（只读）`:'请选择至少一个可读数据源',count?'success':'idle');
  }

  function renderScope() {
    if(phase==='scope'){
      progress(scopePanel,`正在检查 ${threatAiSources.length} 个索引的字段和读权限…`,'loading');
      scopeBody.innerHTML=renderThreatAiLoading('analyzing',threatAiAnalysisSteps[0][0]);
      return;
    }
    scopeBody.innerHTML=`<form class="threat-ai-scope-form" aria-label="选择分析范围">
      ${threatAiScopeTable(service,selected)}
      <footer class="threat-ai-scope-footer" data-node-id="90:10365">
        ${renderTimeTrigger('threat-ai-scope-time',{long:true,chevron:'time-notifications/73ae5'})}
        ${threatAiButton('开始分析',{primary:true,icon:'threat-ai/start-analysis',size:'regular',submit:true})}
      </footer>
    </form>`;
    const trigger=scopeBody.querySelector('[data-time-picker]');
    scopePicker=window.dsTimePicker.attach(trigger,{signal:lifecycle.signal});
    scopePicker.setValue(scopeRange);
    trigger.addEventListener('timechange',({detail})=>{
      if(!canEditScope())return;
      scopeRange=detail;
      syncScopeSelection();
    },{signal:lifecycle.signal});
    syncScopeSelection();
  }

  function updateTimelineHeader() {
    const running=stages.findIndex(stage=>stage.key===phase);
    if(running>=0)activeStage=running;
    const activeKey=stages[activeStage].key;
    const finished=Object.hasOwn(reviews,'verification');
    const conclusionReady=activeKey==='conclusion'&&Object.hasOwn(reviews,'conclusion');
    const working=running>=0||(phase==='review'&&!conclusionReady&&!finished);
    const analysisComplete=finished||(conclusionReady&&!conclusionReport?.actionable);
    const needsAction=canEditScope()||(conclusionReady&&conclusionReport?.actionable);
    const avatarState=working?'working':analysisComplete?'complete':needsAction?'found':'idle';
    if(avatar.state!==avatarState)avatar.state=avatarState;
    const ordinal=threatAiStepOrdinals[activeStage];
    const conclusionStatus=conclusionReport?.actionable?'请查看处置建议并执行':'已形成分析结论';
    const status=finished?'已分析完毕':
      conclusionReady?conclusionStatus:
      phase==='scope-ready'?'请选择分析范围':
      phase==='results-empty'?'第二步未找到匹配日志':
      phase==='verification-empty'?'重跑检索暂无数据':running>=0?`正在进行第${ordinal}步`:`第${ordinal}步已完成`;
    if(timelineStatus.textContent!==status)timelineStatus.textContent=status;
    const awaitingInput=phase==='scope-ready'||phase==='results-empty'||phase==='verification-empty';
    let completed=0;
    timelineSteps.forEach((step,index)=>{
      const current=index===running||(index===activeStage&&awaitingInput);
      const state=current?'current':Object.hasOwn(reviews,stages[index].key)?'complete':'pending';
      if(state==='complete')completed++;
      if(step.dataset.state!==state)step.dataset.state=state;
    });
    timelineIndicators.setAttribute('aria-valuenow',String(completed));
    timelineIndicators.setAttribute('aria-valuetext',status);
    timelineIndicators.title=status;
  }

  function drawSteps() {
    updateTimelineHeader();
    const items=threatAiAnalysisSteps.map(([title,tag],index)=>{
      const item={title,titleSuffix:threatAiAnalysisTag(tag),state:'pending'};
      const stage=stages[index];
      if(!stage||!timestamps[stage.key])return item;
      const {key,duration,checks,runningMessage}=stage;
      const running=phase===key;
      const done=Object.hasOwn(reviews,key);
      const time=timestamps[key];
      const clock=`<p class="threat-ai-step-clock"><time datetime="${time.toISOString()}">${threatAiClock.format(time)}</time>${running?'':`<span>${duration/1000}s</span>`}</p>`;
      item.state=done?'complete':'current';
      if(done&&key==='conclusion'&&conclusionReport?.actionable&&!timestamps.verification){
        item.marker={asset:'threat-ai/advice-pending',label:'已完成，待处置'};
      }
      item.actions=clock+checksMarkup(checks,running,runningMessage);
      if(key==='scope'&&canEditScope())item.actions+=scopeSummary();
      if(done)item.actions+=reviewCard(index,reviews[key]);
      return item;
    });
    steps.innerHTML=renderVerticalSteps(items,{label:'告警分析步骤',node:'12:6803'});
  }

  function revealTimelineStage(key) {
    const timelineBody=steps.parentElement;
    const {clientHeight,clientTop,scrollHeight,scrollTop}=timelineBody;
    const scrollLimit=scrollHeight-clientHeight;
    if(scrollLimit<=0)return;

    const index=stages.findIndex(stage=>stage.key===key);
    const current=steps.firstElementChild.children[index];
    const actions=current.querySelector('.ds-vertical-step-actions');
    const {top}=current.getBoundingClientRect();
    const {bottom}=actions.getBoundingClientRect();
    let center=(top+bottom)/2;
    if(bottom-top>clientHeight){
      const operation=actions.querySelector('.threat-ai-new-check')??actions.lastElementChild;
      const bounds=operation.getBoundingClientRect();
      center=(bounds.top+bounds.bottom)/2;
    }
    const viewportCenter=timelineBody.getBoundingClientRect().top+clientTop+clientHeight/2;
    const target=Math.max(0,Math.min(scrollLimit,scrollTop+center-viewportCenter));
    if(Math.abs(target-scrollTop)<1)return;
    timelineBody.scrollTo({top:target,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }

  function selectPanel(next,{focus=false}={}) {
    if(!timestamps[next])return;
    const panelChanged=next!==panel;
    if(panelChanged){
      scopePicker?.close();
      closeFieldCard();
      dismissChartTooltipWithin(panels[panel]);
    }
    panel=next;
    for(const [key,result] of Object.entries(panels))result.hidden=key!==panel;
    root.querySelectorAll('[data-threat-ai-panel]').forEach(button=>{
      button.disabled=!timestamps[button.dataset.threatAiPanel];
    });
    steps.querySelectorAll('[data-conversation-action]').forEach(button=>{
      button.setAttribute('aria-pressed',String(button.dataset.conversationAction===`result-${stages.findIndex(stage=>stage.key===panel)}`));
    });
    if(focus){
      const heading=document.getElementById(`threat-ai-${panel}-title`);
      heading.tabIndex=-1;
      heading.focus({preventScroll:true});
    }
    if(panelChanged){
      if(getComputedStyle(timeline).position==='sticky'){
        workspace.scrollTo({top:0,behavior:'instant'});
      }else{
        panels[panel].scrollIntoView({block:'start',behavior:'instant'});
      }
    }
    if(panel===phase)revealTimelineStage(panel);
  }

  function runChecks(checks,duration,done,{firstDuration=duration/checks.length,onFirstCheck}={}) {
    let completedChecks=0;
    const tick=()=>{
      completedChecks++;
      if(completedChecks===1)onFirstCheck?.();
      // Preserve the active title and its sweep while the operation rows update.
      const operations=steps.querySelector('[aria-current="step"] .investigation-checks');
      operations.lastElementChild.outerHTML=checkRow(checks[completedChecks-1]);
      if(completedChecks===checks.length){done();return;}
      operations.insertAdjacentHTML('beforeend',checkRow(checks[completedChecks],true));
      if(panel===phase)revealTimelineStage(phase);
      timer=setTimeout(tick,(duration-firstDuration)/(checks.length-1));
    };
    timer=setTimeout(tick,firstDuration);
  }

  function closeFieldCard(focus=false) {
    if(!fieldTrigger)return;
    const previous=fieldTrigger;
    fieldTrigger=undefined;
    previous.setAttribute('aria-expanded','false');
    fieldCard.hidePopover();
    if(focus)previous.focus({preventScroll:true});
  }

  function positionFieldCard() {
    if(!fieldTrigger)return;
    const anchor=fieldTrigger.getBoundingClientRect();
    const viewport=workspace.getBoundingClientRect();
    if(anchor.bottom<=viewport.top||anchor.top>=viewport.bottom){closeFieldCard();return;}
    const {clientWidth,clientHeight}=document.documentElement;
    const {offsetWidth:width,offsetHeight:height}=fieldCard;
    const edge=8,gap=4;
    const below=anchor.bottom+gap,above=anchor.top-height-gap;
    const top=below+height>clientHeight-edge&&above>=edge?above:below;
    fieldCard.style.left=`${Math.max(edge,Math.min(anchor.left,clientWidth-width-edge))}px`;
    fieldCard.style.top=`${Math.max(edge,Math.min(top,clientHeight-height-edge))}px`;
  }

  function openFieldCard(trigger) {
    fieldTrigger?.setAttribute('aria-expanded','false');
    fieldTrigger=trigger;
    const report=reports[panel];
    fieldCard=report.card;
    const field=trigger.dataset.threatAiField;
    const extracted=report.extracted&&threatAiExtractedFields.includes(field);
    fieldCard.toggleAttribute('data-extracted',extracted);
    const method=extracted?(threatAiRexFields.includes(field)?'rex':'spath'):undefined;
    fieldCard.innerHTML=renderThreatAiFieldCard(field,report.stats.get(field),fieldCard.getAttribute('aria-labelledby'),method);
    trigger.setAttribute('aria-expanded','true');
    if(!fieldCard.matches(':popover-open'))fieldCard.showPopover();
    positionFieldCard();
  }

  function drawFieldButtons(report) {
    for(const group of report.body.querySelectorAll('.threat-ai-field-buttons')){
      const extracted=group.hasAttribute('data-extracted');
      const fields=extracted?threatAiExtractedFields:threatAiFields;
      const visible=fields.filter(field=>report.visibleFields.has(field));
      if(extracted)group.previousElementSibling.textContent=`智能体抽取字段 ${visible.length}`;
      group.innerHTML=visible.map(key=>{
        const count=report.stats.get(key).values.length;
        return renderDataButton(key,count>100?'100+':count,{controls:report.card.id})
          .replace('<button ',`<button data-threat-ai-field="${escapeHTML(key)}" `);
      }).join('');
    }
  }

  function setFieldVisible(report,key,visible) {
    closeFieldCard();
    if(visible)report.visibleFields.add(key);else report.visibleFields.delete(key);
    drawFieldButtons(report);
    drawEvents(report);
  }

  function completeStage(key,detail,next) {
    phase='review';
    reviews[key]=detail;
    drawSteps();
    if(panel===key)revealTimelineStage(key);
    if(next)timer=setTimeout(next,threatAiResultsHold);
  }

  function startFollowUp(key,{query,label,running,artwork,splOptions,present,next}) {
    const index=stages.findIndex(stage=>stage.key===key);
    const {checks,duration}=stages[index];
    const target=panels[key];
    phase=key;
    timestamps[key]=new Date();
    const body=target.querySelector(`.threat-ai-${key}-body`);
    const caption=artwork==='searching'?'正在搜索中':running;
    body.innerHTML=`<div class="threat-ai-result-content">${renderSplContainer(query,{label,...splOptions})}
      ${renderThreatAiLoading(artwork,caption,{hidden:true})}
    </div>`;
    const loader=body.querySelector('.threat-ai-loading-state');
    progress(target,'正在编写搜索语句','loading');
    const finishTyping=animateSplTyping(body.querySelector('.ds-spl-container'),{
      duration:threatAiSplWritingDuration,signal:lifecycle.signal
    });
    runChecks(checks,duration,()=>{
      loader.remove();
      const {status,detail}=present();
      progress(target,status,'success');
      completeStage(key,detail,next);
    },{
      firstDuration:threatAiSplWritingDuration,
      onFirstCheck:()=>{
        finishTyping?.();
        progress(target,running,'loading');
        loader.hidden=false;
      }
    });
    drawSteps();
    const advance=panel===stages[index-1].key;
    selectPanel(advance?key:panel,{focus:advance});
  }

  function startExtraction(query,events,feedback) {
    startFollowUp('extract',{
      query:`${query}\n| spath\n| rex field=error.message "${threatAiPoolPattern.source}"`,
      label:'字段抽取语句',running:'正在抽取日志字段',artwork:'analyzing',
      present:()=>{
        showResults('extract',extractThreatAiFields(events));
        return {status:feedback,detail:`命中 ${threatAiNumber.format(events.length)} 条 ERROR 事件`};
      },
      next:()=>startClustering(query,reports.extract.events)
    });
  }

  function startClustering(query,events) {
    const patterns=summarizeThreatAiPatterns(events,service);
    const command=`| cluster field=error.message t=${threatAiClusterThreshold}`;
    const count=threatAiNumber.format(events.length);
    startFollowUp('cluster',{
      query:`${query}\n${command} showcount=true\n| sort - cluster_count`,
      label:'日志聚类语句',running:'正在聚类日志模式',artwork:'connecting',
      present:()=>{
        showResults('cluster',events,{views:[{id:'patterns',label:`模式 ${patterns.length}`,content:renderThreatAiPatternTable(patterns,events.length)}]});
        return {status:`${count} 个事件（${threatAiClock.format(events[0].time)} 至 ${threatAiClock.format(events.at(-1).time)}）`,
          detail:`共聚类 ${patterns.length} 个模式`};
      },
      next:()=>startBaseline(query,command,events,patterns)
    });
  }

  function startBaseline(query,command,events,patterns) {
    const spike=threatAiBucketTime(threatAiSpikeStart,sampleDay);
    const localTime=new Date(spike.getTime()-spike.getTimezoneOffset()*60000).toISOString().slice(0,16).replace('T',' ');
    startFollowUp('baseline',{
      query:`${query}\n${command} labelonly=true\n| eval period=if(_time < strptime("${localTime}", "%Y-%m-%d %H:%M"), "基线", "异常")\n| stats count by cluster_label, period, app.version`,
      label:'基线对比语句',running:'正在对比基线与异常期',artwork:'dashboard',
      present:()=>{
        showResults('baseline',events,{views:[
          {id:'patterns',label:`模式 ${patterns.length}`,content:renderThreatAiPatternTable(patterns,events.length)},
          {id:'statistics',label:`统计 ${patterns.length}`,content:renderThreatAiBaselineTable(patterns)}
        ]});
        const newPatterns=patterns.filter(row=>row.change==='new');
        const detail=newPatterns.length?`${newPatterns.map(row=>row.id).join('、')} 在基线期为 0`:`${patterns.length} 个模式已完成基线对比`;
        return {status:`${patterns.length} 行统计结果 · 基于 ${threatAiNumber.format(events.length)} 个事件`,detail};
      },
      next:()=>startDeploymentSearch(patterns)
    });
  }

  function startDeploymentSearch(patterns) {
    const changes=threatAiDeploymentEvents(service,sampleDay);
    startFollowUp('changes',{
      query:`index=deploy service="${service}"\n| table _time, action, version, rollout, pipeline, operator, config_diff`,
      label:'变更检索语句',running:'正在检索发布与配置变更',artwork:'searching',
      present:()=>{
        showResults('changes',changes,{deployment:true,footer:renderThreatAiDeploymentDiff(changes,patterns)});
        return {status:`${changes.length} 个事件（最近 2 小时）`,
          detail:`${threatAiClock.format(changes[0].time)} 发布 v${threatAiReleaseVersion}`};
      },
      next:()=>startAlternativeChecks(changes[0].time,patterns)
    });
  }

  function startAlternativeChecks(release,patterns) {
    const database=`${service}-db`;
    const query=`index=db_metrics db="${database}"
| timechart span=1m avg(cpu_pct) as db_cpu, sum(slow_queries) as slow_q
| appendcols [search index=net_gw dest="${database}" | timechart span=1m avg(tcp_timeout_pct) as net_timeout]
| appendcols [search index=prod_app service="${service}" error.type="UpstreamTimeout" | timechart span=1m count as risk_timeout]`;
    const samples=threatAiAlternativeSamples(release);
    const status=`${samples.length} 行结果 · 1 个主搜索 + 2 个子搜索`;
    startFollowUp('alternatives',{
      query,label:'替代原因验证语句',running:'正在对照观测指标与发布时间',artwork:'reading-database',
      splOptions:threatAiAlternativeSplOptions,
      present:()=>{
        showAlternativeResults('alternatives',samples,release);
        return {status,detail:'已对照 4 项指标与发布时间'};
      },
      next:()=>startConclusion({query,samples,release,status,patterns})
    });
  }

  function showAlternativeResults(key,samples,release,conclusion) {
    const body=panels[key].querySelector('.threat-ai-result-content');
    const views=[
      {id:'charts',label:'可视化',content:renderThreatAiAlternativeCharts(samples,release)},
      {id:'statistics',label:`统计 ${samples.length}`,content:renderThreatAiAlternativeStatistics(samples)}
    ];
    if(conclusion)views.push({id:'statement',label:'智能体结论',content:conclusion});
    const selectedIndex=conclusion?views.length-1:0;
    const tabPanels=views.map(({id})=>`threat-ai-${key}-${id}`);
    body.insertAdjacentHTML('beforeend',`
      ${catalogueTabs({labels:views.map(({label})=>label),label:conclusion?'结论依据':'替代原因验证结果',
        underline:true,selectedIndex,panels:tabPanels,node:conclusion?'75:5327':'69:2574'})}
      ${views.map(({id,content},index)=>`<div id="${tabPanels[index]}" class="threat-ai-analytics-panel threat-ai-alternative-${id}"
        role="tabpanel" aria-labelledby="${tabPanels[index]}-tab" data-chart-color-mode="141:8"${index===selectedIndex?'':' hidden'}>
        ${content}
      </div>`).join('')}`);
    wireResultTabs(body);
  }

  function startConclusion({query,samples,release,status,patterns}) {
    const key='conclusion';
    const {duration,checks}=stages.find(stage=>stage.key===key);
    const target=panels[key];
    phase=key;
    timestamps[key]=new Date();
    const body=target.querySelector('.threat-ai-conclusion-body');
    body.innerHTML=`<div class="threat-ai-result-content">
      ${renderSplContainer(query,{label:'结论验证语句',...threatAiAlternativeSplOptions})}
      ${renderThreatAiLoading('pipeline-report','正在形成结论与处置建议')}
    </div>`;
    progress(target,'正在核对证据','loading');
    runChecks(checks,duration,()=>{
      body.querySelector('.threat-ai-loading-state').remove();
      conclusionReport=threatAiConclusionReport(service,release,patterns);
      showAlternativeResults(key,samples,release,renderThreatAiConclusion(conclusionReport));
      progress(target,status,'success');
      completeStage(key,`${conclusionReport.support.length} 个支持的证据`);
    });
    drawSteps();
    const advance=panel==='alternatives';
    selectPanel(advance?key:panel,{focus:advance});
  }

  function wireResultTabs(body) {
    const tabs=[...body.querySelectorAll('.tabs-underline .tab')];
    const tabPanels=tabs.map(tab=>document.getElementById(tab.getAttribute('aria-controls')));
    for(const tab of tabs){
      wireTab(tab,active=>{
        closeFieldCard();
        dismissChartTooltipWithin(body);
        const target=active.getAttribute('aria-controls');
        tabPanels.forEach(content=>{content.hidden=content.id!==target;});
      },{preventPageScroll:true});
    }
  }

  function showAdvice(trigger) {
    if(!conclusionReport?.actionable||adviceDialog?.open)return;
    adviceDialog=openThreatAiAdvice({
      service,supportCount:conclusionReport.support.length,trigger,started:Boolean(timestamps.verification),
      onStart:startVerification
    });
  }

  function startVerification() {
    const {key,checks,runningMessage}=stages.at(-1);
    const target=panels[key];
    const body=target.querySelector('.threat-ai-verification-body');
    phase=key;
    timestamps[key]=new Date();
    progress(target,`${runningMessage}（模拟执行）`,'loading');
    body.innerHTML=renderThreatAiLoading('generating-tool',runningMessage);
    drawSteps();
    selectPanel(key,{focus:true});
    const operations=steps.querySelector('[aria-current="step"] .investigation-checks');

    function rerunVerification() {
      const sources=selectedSources();
      const query=`${searchIndex(sources)} service="${service}" level=ERROR\n| timechart span=1m count by error.type`;
      progress(target,'正在重跑检索','loading');
      operations.lastElementChild.outerHTML=checkRow('正在重跑检索',true);
      body.innerHTML=`<div class="threat-ai-result-content">
        ${renderSplContainer(query,{label:'执行后验证搜索语句'})}
        ${renderThreatAiLoading('searching','正在重跑检索')}
      </div>`;
      if(panel===key)revealTimelineStage(key);

      timer=setTimeout(()=>{
        const events=threatAiSampleLogs(sources,service,sampleDay);
        const loader=body.querySelector('.threat-ai-loading-state');
        if(!events.length){
          phase='verification-empty';
          operations.lastElementChild.outerHTML=checkRow(checks[1]);
          loader.outerHTML=`<div class="threat-ai-empty-results">${renderEmptyArtwork('search')}<p>暂无可比对的检索数据</p></div>`;
          progress(target,'暂无可比对的检索数据');
          updateTimelineHeader();
          return;
        }
        const verification=threatAiVerificationReport(events,reports.changes.events[0].time);
        const date=sampleDay.toLocaleDateString('sv-SE').replaceAll('-','/');
        const range=`${date} ${threatAiClock.format(threatAiBucketTime(0,sampleDay))} 至 ${threatAiClock.format(threatAiBucketTime(lastBucket,sampleDay))}`;
        loader.remove();
        target.dataset.nodeId='90:12826';
        progress(target,`${threatAiNumber.format(verification.events.length)} 个事件（${range}） · 模拟验证`,'success');
        showResults(key,verification.events,{
          verification,footer:renderThreatAiVerificationRecap(verification,service,conclusionReport.support.length)
        });
        completeStage(key,'已比对验证条件');
      },threatAiSplProcessingDuration);
    }

    function waitToRerun() {
      progress(target,'配置已下发，等待重跑检索','loading');
      operations.innerHTML=checkRow(checks[0])+checkRow('等待重跑检索',true);
      const waiting=operations.lastElementChild.querySelector('.threat-ai-check-message');
      body.innerHTML=`<div class="threat-ai-verification-wait" data-node-id="90:11684">
        <div class="threat-ai-countdown" role="timer" data-node-id="90:11612"></div>
        <p>模拟等待 5 分钟，倒计时结束后重跑检索</p>
      </div>`;
      const countdown=body.querySelector('[role="timer"]');
      const deadline=performance.now()+threatAiVerificationWait;
      if(panel===key)revealTimelineStage(key);

      function tick() {
        const remaining=deadline-performance.now();
        if(remaining<=0){rerunVerification();return;}
        const seconds=Math.ceil(remaining/1000);
        const formatted=`00:${String(seconds).padStart(2,'0')}`;
        countdown.innerHTML=Array.from(formatted,digit=>`<span aria-hidden="true">${digit}</span>`).join('');
        countdown.setAttribute('aria-label',`剩余 ${seconds} 秒`);
        waiting.textContent=`${formatted} 后重跑检索`;
        timer=setTimeout(tick,remaining-(seconds-1)*1000);
      }
      tick();
    }

    timer=setTimeout(waitToRerun,threatAiConfigurationApplyDuration);
  }

  function drawEvents(report,{reveal=false}={}) {
    const list=report.body.querySelector('.log-results-list');
    const {start,end}=report.pager?.getState()??{start:1,end:report.events.length};
    const events=report.verification?.preview??report.events.slice(start-1,end);
    list.innerHTML=events.map(event=>renderLogResultRow(event,{
      fields:threatAiResultFields(event.fields,[...report.visibleFields]),
      idPrefix:`${report.id}-log`,timeLabel:threatAiClock.format(event.time),
      rowTag:event===report.verification?.lastTimeout?threatAiAnalysisTag('最后一条 ConnectionAcquireTimeout','green'):''
    })).join('');
    if(reveal){
      list.scrollIntoView({block:'start',behavior:'instant'});
      list.querySelector('[data-log-expand]')?.focus({preventScroll:true});
    }
  }

  function showResults(key,events,{views=[],deployment=false,verification,footer=''}={}) {
    const extracted=['extract','cluster','baseline'].includes(key);
    const body=panels[key].querySelector(`.threat-ai-${key}-body`);
    const id=key==='results'?'threat-ai':`threat-ai-${key}`;
    const fields=extracted?[...threatAiFields,...threatAiExtractedFields]:threatAiFields;
    const tabPanels=[`${id}-events-panel`,...views.map(view=>`${id}-${view.id}-panel`)];
    const fieldGroup=(label,suffix,extracted=false)=>`<div class="threat-ai-fields"${extracted?' data-node-id="39:5002" data-chart-color-mode="141:8"':''}>
      <strong id="${id}-${suffix}">${label}</strong>
      <div class="threat-ai-field-buttons"${extracted?' data-extracted':''} role="group" aria-labelledby="${id}-${suffix}"></div>
    </div>`;
    body.querySelector('.threat-ai-result-content').insertAdjacentHTML('beforeend',`
      ${threatAiHistogram(events,{deployment,verification})}
      ${catalogueTabs({
        labels:[`事件 ${threatAiNumber.format(events.length)}`,...views.map(view=>view.label)],label:'检索结果',
        underline:true,node:'27:1745',panels:tabPanels,selectedIndex:views.length
      })}
      <div id="${id}-events-panel" class="threat-ai-events-panel" role="tabpanel" aria-labelledby="${id}-events-panel-tab" data-node-id="27:1819"${views.length?' hidden':''}>
        ${fieldGroup('已选字段','fields-title')}
        ${extracted?fieldGroup('智能体抽取字段','extracted-title',true):''}
        <div id="${id}-field-card" class="threat-ai-field-card" popover="manual" role="dialog" aria-labelledby="${id}-field-title" data-node-id="${extracted?'40:5090':'32:2438'}" data-chart-color-mode="141:8"></div>
        ${verification?renderImportantInfoBar(verification.summary,{
          tone:'green',node:'90:13674',leading:specimenAsset('threat-ai/verification-success','green-text')
        }):''}
        <div class="log-results-toolbar">
          ${selectControl(`${id}-log-display`,'日志展示方式',false,{size:'small'})}
          <div class="log-results-actions">
            ${threatAiButton('展示配置',{action:'fields',icon:'log-search/config'}).replace('<button ',`<button aria-expanded="false" aria-controls="${id}-field-options" `)}
            ${threatAiButton('下载',{action:'download',icon:'log-search-results/f8d21'})}
          </div>
        </div>
        <fieldset id="${id}-field-options" class="threat-ai-box threat-ai-field-options" hidden>
          <legend>展示字段</legend>${fields.map(key=>catalogueChoice('checkbox',{name:'field',value:key,label:key,checked:true})).join('')}
        </fieldset>
        <ul class="log-results-list" aria-label="${deployment?'示例变更日志':'示例错误日志'}"></ul>
        ${footer}
        ${deployment||verification?'':`<div class="log-results-pagination pagination-scroll">
          ${renderPagination(`${id}-page-size`,{size:'small',label:'错误日志结果分页'})}
        </div>`}
      </div>
      ${views.map((view,index)=>`<div id="${tabPanels[index+1]}" class="threat-ai-analytics-panel" data-analysis-view="${view.id}"
        role="tabpanel" aria-labelledby="${tabPanels[index+1]}-tab"${index+1===views.length?'':' hidden'}>${view.content}</div>`).join('')}`);
    wireResultTabs(body);
    const pagerRoot=body.querySelector('.ds-pagination');
    const pager=pagerRoot?createPagination(pagerRoot,{totalItems:events.length,pageSize:40,pageSizes:[20,40,100]}):undefined;
    const display=createSelect(body.querySelector(`[data-select="${id}-log-display"]`),{
      label:'日志展示方式',options:[{label:'单行展示',value:'single'},{label:'完整事件展示',value:'full'}],
      fitMenu:true,onChange:value=>body.querySelector('.log-results-list').toggleAttribute('data-full-event',value==='full')
    });
    display.setValue('single');
    const report={
      id,body,events,fields,pager,display,extracted,deployment,verification,card:body.querySelector('.threat-ai-field-card'),
      stats:summarizeThreatAiFields(events,fields),visibleFields:new Set(fields)
    };
    reports[key]=report;
    // Wheel events over a top-layer card need to scroll the workspace beneath it.
    report.card.addEventListener('wheel',event=>{
      if(!event.shiftKey)scrollViewportByWheel(workspace,event);
    },{passive:false,signal:lifecycle.signal});
    pagerRoot?.addEventListener('paginationchange',()=>drawEvents(report,{reveal:true}),{signal:lifecycle.signal});
    drawFieldButtons(report);
    drawEvents(report);
  }

  document.addEventListener('pointerdown',event=>{
    if(fieldTrigger&&!fieldCard.contains(event.target)&&!event.target.closest('[data-threat-ai-field]'))closeFieldCard();
  },{signal:lifecycle.signal});
  document.addEventListener('keydown',event=>{
    if(fieldTrigger&&event.key==='Escape'){
      event.preventDefault();
      closeFieldCard(fieldCard.contains(document.activeElement));
    }
  },{signal:lifecycle.signal});
  workspace.addEventListener('scroll',positionFieldCard,{passive:true,signal:lifecycle.signal});
  window.addEventListener('resize',positionFieldCard,{signal:lifecycle.signal});

  root.addEventListener('change',event=>{
    const input=event.target;
    if(input.name==='source'&&canEditScope()&&!input.disabled&&scopeBody.contains(input)){
      if(input.checked)selected.add(input.value);else selected.delete(input.value);
      input.parentElement.querySelector('.choice-art + span').textContent=input.checked?'已选择':'选择';
      syncScopeSelection();
    }else if(input.name==='field'&&reports[panel]){
      setFieldVisible(reports[panel],input.value,input.checked);
    }
  },{signal:lifecycle.signal});
  root.addEventListener('submit',event=>{
    if(!event.target.matches('.threat-ai-scope-form'))return;
    event.preventDefault();
    if(!canEditScope()||!selected.size)return;
    phase='results';
    timestamps.results=new Date();
    delete reviews.results;
    reviews.scope=`${selected.size} 个只读数据源`;
    const sources=selectedSources();
    const scopeInputs=scopeBody.querySelectorAll('input[name="source"]:not(:disabled)');
    scopeInputs.forEach(input=>input.disabled=true);
    syncScopeSelection();
    const indexFilter=searchIndex(sources);
    const {start,end}=scopeRange;
    // The picker displays minute precision, so include the whole end minute.
    const from=start?.getTime()??-Infinity;
    const until=end?end.getTime()+60_000:Infinity;
    const timeFilter=start&&end?` earliest=${from/1000} latest=${until/1000}`:'';
    const query=`${indexFilter} service="${service}" level=ERROR${timeFilter}`;
    resultsBody.innerHTML=`<div class="threat-ai-result-content">
      ${renderSplContainer(query,{label:'示例搜索语句'})}
      ${renderThreatAiLoading('searching','正在搜索中',{hidden:true})}
    </div>`;
    const searchLoading=resultsBody.querySelector('.ds-search-state');
    progress(resultsPanel,'正在编写搜索语句','loading');
    const finishTyping=animateSplTyping(resultsBody.querySelector('.ds-spl-container'),{
      duration:threatAiSplWritingDuration,signal:lifecycle.signal
    });
    runChecks(searchChecks,threatAiSplStageDuration,()=>{
      const events=threatAiSampleLogs(sources,service,sampleDay).filter(event=>event.time>=from&&event.time<until);
      const feedback=formatThreatAiSearchFeedback(events,{start,end});
      progress(resultsPanel,feedback,'success');
      searchLoading.remove();
      if(!events.length){
        resultsBody.querySelector('.threat-ai-result-content').insertAdjacentHTML('beforeend',`<div class="threat-ai-empty-results">
          ${renderEmptyArtwork('search')}<p role="status">此分析范围内暂无匹配日志</p>
          ${threatAiButton('调整分析范围',{action:'edit-scope'})}
        </div>`);
        phase='results-empty';
        reviews.results='未找到匹配日志';
        scopeInputs.forEach(input=>input.disabled=false);
        drawSteps();
        syncScopeSelection();
        return;
      }
      showResults('results',events);
      completeStage('results',`命中 ${threatAiNumber.format(events.length)} 条 ERROR 事件`,()=>startExtraction(query,events,feedback));
    },{
      firstDuration:threatAiSplWritingDuration,
      onFirstCheck:()=>{
        finishTyping?.();
        progress(resultsPanel,'正在检索错误日志','loading');
        searchLoading.hidden=false;
      }
    });
    drawSteps();
    selectPanel('results',{focus:true});
  },{signal:lifecycle.signal});
  root.addEventListener('click',event=>{
    const field=event.target.closest('[data-threat-ai-field]');
    if(field){
      if(fieldTrigger===field){
        closeFieldCard();
      }else{
        openFieldCard(field);
        if(event.detail===0&&fieldTrigger)fieldCard.querySelector('button').focus({preventScroll:true});
      }
      return;
    }
    const evidence=event.target.closest('[data-threat-ai-evidence]');
    if(evidence){
      const [key,tab,selector]=threatAiConclusionEvidenceTargets[evidence.dataset.threatAiEvidence];
      selectPanel(key,{focus:true});
      if(tab)panels[key].querySelector(`[aria-controls="threat-ai-${key}-${tab}${key==='alternatives'?'':'-panel'}"]`)?.click();
      const item=panels[key].querySelector(selector);
      if(item){
        item.tabIndex=-1;
        item.focus({preventScroll:true});
        item.scrollIntoView({block:'nearest',behavior:'instant'});
      }
      return;
    }
    const switcher=event.target.closest('[data-threat-ai-panel],[data-conversation-action]');
    if(switcher&&!switcher.disabled){
      const reviewIndex=Number(switcher.dataset.conversationAction?.slice('result-'.length));
      const key=switcher.dataset.threatAiPanel??stages[reviewIndex]?.key;
      selectPanel(key,{focus:true});
      return;
    }
    const report=reports[panel];
    const expand=event.target.closest('[data-log-expand]');
    if(expand){
      const row=expand.closest('.log-results-record');
      const details=row.querySelector('.log-results-details');
      const open=expand.getAttribute('aria-expanded')!=='true';
      expand.setAttribute('aria-expanded',String(open));
      row.toggleAttribute('data-expanded',open);
      details.hidden=!open;
      if(open){
        const event=report.events.find(({id})=>id===Number(expand.dataset.logExpand));
        details.innerHTML=threatAiResultFields(event.fields,[...report.visibleFields]);
      }
      return;
    }
    const button=event.target.closest('[data-threat-ai-action]');
    switch(button?.dataset.threatAiAction){
      case 'open-advice':
        showAdvice(button);
        break;
      case 'copy-verification': {
        const text=button.closest('.threat-ai-verification-recap').querySelector('.ds-desc').innerText;
        copyButtonText(button,`复盘摘要\n${text}`).then(()=>toast('已复制复盘摘要'),()=>toast('复制失败，请选中文字复制'));
        break;
      }
      case 'edit-scope':
        selectPanel('scope',{focus:true});
        scopeBody.querySelector('[data-time-picker]').focus();
        break;
      case 'field-report': {
        const field=fieldTrigger.dataset.threatAiField;
        const {coverage,values}=report.stats.get(field);
        closeFieldCard(true);
        showTableDetails([
          ['字段覆盖率',threatAiPercent.format(coverage)],
          ...values.map(({value,count,share})=>[value,`${threatAiNumber.format(count)} 条 · ${threatAiPercent.format(share)}`])
        ],{title:`${field} 字段报表`});
        break;
      }
      case 'remove-field': {
        const field=fieldTrigger.dataset.threatAiField;
        const next=fieldTrigger.nextElementSibling??fieldTrigger.previousElementSibling;
        const nextField=next?.dataset.threatAiField;
        report.body.querySelector(`[name="field"][value="${field}"]`).checked=false;
        setFieldVisible(report,field,false);
        const focusTarget=nextField?report.body.querySelector(`[data-threat-ai-field="${nextField}"]`):report.body.querySelector('[data-threat-ai-action="fields"]');
        focusTarget?.focus({preventScroll:true});
        break;
      }
      case 'fields': {
        const options=report.body.querySelector('.threat-ai-field-options');
        options.hidden=!options.hidden;
        button.setAttribute('aria-expanded',String(!options.hidden));
        break;
      }
      case 'download':
        downloadTableCsv([['时间',...report.fields,'原始日志'],...report.events.map(item=>[
          item.time.toISOString(),...report.fields.map(key=>item.fields[key]??''),item.inline
        ])],`${record.id}-${report.verification?'执行后验证':report.deployment?'变更记录':'示例错误日志'}.csv`);
        break;
    }
  },{signal:lifecycle.signal});

  renderScope();
  drawSteps();
  showThreatAnalysisView(view,sourceView);
  timerObserver.observe(root,{attributes:true,attributeFilter:['hidden']});
  selectPanel('scope',{focus:true});
  runChecks(scopeChecks,threatAiScopeDuration,()=>{
    phase='scope-ready';
    renderScope();
    updateTimelineHeader();
    const actions=steps.querySelector('[aria-current="step"] .ds-vertical-step-actions');
    actions.querySelector('.threat-ai-step-clock').insertAdjacentHTML('beforeend',`<span>${threatAiScopeDuration/1000}s</span>`);
    actions.insertAdjacentHTML('beforeend',scopeSummary());
    revealTimelineStage('scope');
  });
}
