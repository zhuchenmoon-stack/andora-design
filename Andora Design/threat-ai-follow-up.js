'use strict';

const threatAiClusterThreshold=0.8;
const threatAiReleaseVersion='2.8.6';
const threatAiBaselineVersion='2.8.5';
const threatAiPreviousPoolMax=30;
const threatAiPoolMax=5;
const threatAiDiffIcons={removed:'threat-ai/advice-remove',added:'threat-ai/advice-add'};
const threatAiPatternDistribution={
  baseline:[0,0,140,610,1000],
  abnormal:[550,790,960,990,1000]
};
const threatAiPatterns=[
  {id:'P1',name:'ConnectionAcquireTimeout',message:'ConnectionAcquireTimeout: Timeout after {duration} waiting for connection from pool \'{service}-db\' (active=5, max={max}, pending={pending})'},
  {id:'P2',name:'TxnAborted',message:'Transaction aborted: unable to obtain JDBC connection, order={order}'},
  {id:'P3',name:'RedisTimeout',message:'Redis GET timeout after 200ms key=pay:idem:{order}'},
  {id:'P4',name:'CardDeclined',message:'Payment authorization failed: card_declined (issuer={issuer})'},
  {id:'P5',name:'UpstreamTimeout',message:'Upstream timeout calling risk-service after {duration}'}
];

function threatAiDemoError(id,bucket,service) {
  const sample=(id*137)%1000;
  const baseline=bucket<threatAiSpikeStart;
  const distribution=baseline?threatAiPatternDistribution.baseline:threatAiPatternDistribution.abnormal;
  const index=distribution.findIndex(limit=>sample<limit);
  const pattern=threatAiPatterns[index];
  const release=!baseline&&(index<2||id%5===0);
  const order='ORD-'+((index<2?100:200)+(id-1)%6);
  const values={
    service,duration:id%2===0?'1000ms':'2000ms',max:threatAiPoolMax,pending:1+id%7,
    order,issuer:id%2===0?'bank-a':'bank-b'
  };
  return {
    order,version:release?threatAiReleaseVersion:threatAiBaselineVersion,
    error:{type:pattern.name,message:pattern.message.replace(/\{(\w+)\}/g,(_,key)=>values[key])}
  };
}

function summarizeThreatAiPatterns(events,service) {
  const rows=threatAiPatterns.map(pattern=>({
    ...pattern,events:[],trend:Array(threatAiHistogramWeights.length).fill(0),
    baseline:0,abnormal:0,versions:{[threatAiBaselineVersion]:0,[threatAiReleaseVersion]:0}
  }));
  const byName=new Map(rows.map(row=>[row.name,row]));
  for(const event of events){
    const row=byName.get(event.fields['error.type']);
    row.events.push(event);
    row.trend[event.bucket]++;
    if(event.bucket<threatAiSpikeStart)row.baseline++;else row.abnormal++;
    row.versions[event.fields['app.version']]++;
  }
  const baseMinutes=(threatAiBucketTime(threatAiSpikeStart)-threatAiBucketTime(0))/60000;
  const abnormalMinutes=40-baseMinutes;
  const rateFormat=new Intl.NumberFormat('en-US',{maximumFractionDigits:1});
  return rows.map(row=>{
    const before=row.baseline/baseMinutes,after=row.abnormal/abnormalMinutes;
    const change=!row.baseline&&row.abnormal?'new':after>before*1.25?'rising':after<before*.75?'falling':'steady';
    return {
      ...row,change,count:row.events.length,share:row.events.length/events.length,
      template:row.message.replaceAll('{service}',service).replaceAll('{max}',String(threatAiPoolMax)).replace(/\{\w+\}/g,'<*>'),
      first:row.events[0]?.time,
      rate:[before,after].map(value=>rateFormat.format(value)).join(' – ')
    };
  });
}

function threatAiAnalysisTag(label,color='') {
  return catalogueTag(catalogueTagVariants.find(variant=>variant.color===color),false,{label});
}

function threatAiPatternTag(row,{baseline=false}={}) {
  if(row.change==='new')return threatAiAnalysisTag('新出现','red');
  if(row.change==='rising')return threatAiAnalysisTag(baseline?'次生':'上升-次生','yellow');
  return threatAiAnalysisTag(row.change==='falling'?'下降':'持平');
}

function renderThreatAiPatternTable(patterns,total) {
  const [first,second]=patterns;
  const firstOrders=new Set(first.events.map(event=>event.fields.order_id));
  const sharesOrders=second.events.some(event=>firstOrders.has(event.fields.order_id));
  const summary='从 '+threatAiNumber.format(total)+' 条事件中聚出 '+patterns.length+' 个模式（相似度阈值 '+threatAiClusterThreshold+'）。'
    +(sharesOrders?'P1 和 P2 共享同一批订单号，是同一个问题的两段日志。':'');
  const rows=[...patterns].sort((left,right)=>right.count-left.count);
  return renderImportantInfoBar(summary,{tone:'yellow',node:'42:6944'})+
    renderDataTable(rows,{label:'日志模式',node:'42:7055',actions:false,columns:[
      {title:'编号',key:'id',className:'threat-ai-cluster-id'},
      {title:'模式(<*>为变量)',key:'template',className:'threat-ai-cluster-message'},
      {title:'事件数',key:'count',className:'threat-ai-analysis-number'},
      {title:'占比',render:row=>threatAiPercent.format(row.share),className:'threat-ai-analysis-number'},
      {title:'趋势(13:50–14:30)',className:'threat-ai-cluster-trend',render:row=>{
        const tone=row.change==='new'?'red':'blue';
        const samples=row.trend.map((count,bucket)=>({height:count,value:count,time:threatAiClock.format(threatAiBucketTime(bucket)),tone}));
        return '<div class="threat-ai-pattern-trend" data-change="'+row.change+'">'+
          renderColumnChart({samples,tone,layout:'fixed-gap',height:20,label:row.id+' 事件趋势'})+'</div>';
      }},
      {title:'首次出现',className:'threat-ai-analysis-time',render:row=>row.first?threatAiClock.format(row.first):'—'},
      {title:'相比基线',className:'threat-ai-analysis-time',render:threatAiPatternTag}
    ]});
}

function renderThreatAiBaselineTable(patterns) {
  const newPatterns=patterns.filter(row=>row.change==='new');
  const onlyRelease=newPatterns.length&&newPatterns.every(row=>row.versions[threatAiBaselineVersion]===0);
  const summary=newPatterns.length
    ?newPatterns.map(row=>row.id).join('、')+' 在基线期为 0。'+(onlyRelease?'新模式全部来自 v'+threatAiReleaseVersion+'。':'')
    :'基线期与异常期均观察到这些日志模式。';
  return renderImportantInfoBar(summary,{tone:'yellow',node:'51:11033'})+
    renderDataTable(patterns,{label:'基线对比',node:'45:9368',actions:false,columns:[
      {title:'cluster_label',render:row=>escapeHTML(row.id+' '+row.name)},
      {title:'基线期',key:'baseline',className:'threat-ai-analysis-number'},
      {title:'异常期',key:'abnormal',className:'threat-ai-analysis-number'},
      {title:'条/分钟',key:'rate',className:'threat-ai-analysis-time'},
      {title:'变化',className:'threat-ai-analysis-time',render:row=>threatAiPatternTag(row,{baseline:true})},
      {title:'V'+threatAiBaselineVersion,className:'threat-ai-analysis-number',render:row=>row.versions[threatAiBaselineVersion]},
      {title:'V'+threatAiReleaseVersion,className:'threat-ai-analysis-number',render:row=>row.versions[threatAiReleaseVersion]}
    ]});
}

function threatAiDeploymentEvents(service,day) {
  const bucket=threatAiSpikeStart-1;
  const release=threatAiBucketTime(threatAiSpikeStart,day).getTime()-55_000;
  return ['发布','配置生效','健康检查'].map((action,index)=>{
    const time=new Date(release+index*7000);
    const fields={host:'deploy-runner-02',source:'cd:pipeline',sourcetype:'deploy:event',level:'INFO',service,linecount:1};
    const data={
      timestamp:time.toISOString(),action,version:'v'+threatAiReleaseVersion,rollout:'prod',pipeline:4821,
      operator:'release-bot',config_diff:index===0?{'db.pool.max':[threatAiPreviousPoolMax,threatAiPoolMax],'feature.risk_v2':[false,true]}:null,
      ...fields
    };
    return {id:index+1,time,bucket,fields,inline:JSON.stringify(data)};
  });
}

function renderThreatAiDeploymentDiff(events,patterns) {
  const {fields}=events[0];
  const related=patterns[0].events.some(event=>Number(event.fields.pool_max)===threatAiPoolMax);
  const values=['host','source','sourcetype'];
  const rows=[
    {kind:'removed',code:'db.pool.max: '+threatAiPreviousPoolMax},
    {kind:'added',code:'db.pool.max: '+threatAiPoolMax,note:related?'与 P1 日志中的 max='+threatAiPoolMax+' 一致':''},
    {code:'db.pool.timeout_ms: 5000'},
    {kind:'removed',code:'feature.risk_v2: false'},
    {kind:'added',code:'feature.risk_v2: true'}
  ];
  return '<div class="threat-ai-config-diff" data-node-id="69:2076">'+catalogueCodeDiff({
    file:fields.service+' / prod · 配置差异 · 流水线 #4821',summary:'',rows,lineNumbers:false,signIcons:threatAiDiffIcons
  })+threatAiResultFields(fields,values)+'</div>';
}

const threatAiAlternativeMetrics=[
  {key:'db_cpu',title:'数据库 CPU',axis:'CPU 使用率',tone:'orange',maximum:60,unit:'%',node:'71:3068',
    values:[33,33,34,33,35,34,34,35,36,35,36,37,37,38,39,40,41,42,43,43,45,46,45,47,46,48,49,49,48,50]},
  {key:'slow_q',title:'慢查询数',axis:'慢查询数',tone:'green',maximum:16,unit:' 条',node:'71:3225',
    values:[3,3,3,3,3,4,3,3,4,4,3,4,4,5,6,8,10,11,12,11,9,8,7,6,5,5,5,6,5,5]},
  {key:'net_timeout',title:'网关到数据库的 TCP 超时率',axis:'TCP 超时率',tone:'blue',maximum:16,unit:'%',node:'71:3311',
    ratio:true,values:[0.022,0.021,0.021,0.022,0.023,0.022,0.021,0.023,0.022,0.022,0.021,0.021,0.022,0.023,0.04,0.09,0.14,0.09,0.045,0.03,0.023,0.022,0.023,0.022,0.022,0.021,0.023,0.022,0.022,0.023]},
  {key:'risk_timeout',title:'risk-service 调用超时',axis:'调用超时数',tone:'purple',maximum:16,unit:' 次',node:'71:3397',
    values:[1,1,1,1,1,2,1,2,2,1,2,2,2,2,3,4,6,8,7,5,4,5,7,10,9,8,7,6,5,5]}
];

function threatAiAlternativeSamples(release) {
  const start=new Date(release);
  start.setHours(13,50,0,0);
  return threatAiAlternativeMetrics[0].values.map((_,index)=>({
    time:new Date(start.getTime()+index*60_000),
    ...Object.fromEntries(threatAiAlternativeMetrics.map(({key,values})=>[key,values[index]]))
  }));
}

function renderThreatAiAlternativeCharts(samples,release) {
  const times=samples.map(row=>threatAiMinute.format(row.time));
  const xLabels=Array.from({length:5},(_,index)=>times[Math.round(index*(times.length-1)/4)]);
  const position=100*(release-samples[0].time)/(samples.at(-1).time-samples[0].time);
  const releaseMark=`<span class="threat-ai-alternative-release" style="inset-inline-start:${position}%"
    title="发布 ${threatAiClock.format(release)}"><span>发布</span></span>`;
  const status=catalogueTag({...catalogueTagVariants[0],asset:closeIconAssets.large},true,{label:'不支持该原因'});
  const spike=threatAiMinute.format(threatAiBucketTime(threatAiSpikeStart));
  const note=renderImportantInfoBar(`用来排除替代原因：如果是数据库、网络或 risk_v2 开关的问题，这些指标应该在 ${spike} 后明显变差。`,{
    tone:'yellow',node:'74:4492'
  });
  return note+threatAiAlternativeMetrics.map(({key,title,axis,tone,maximum,unit,ratio,node})=>{
    const formatValue=value=>`${Number(value.toFixed(2))}${unit}`;
    const yLabels=Array.from({length:5},(_,index)=>`${maximum*(4-index)/4}${unit==='%'?'%':''}`);
    return catalogueContentCard({
      title,node,className:'investigation-chart-card threat-ai-alternative-chart',
      actions:status,
      body:renderMultiAreaChart({
        title:axis,label:`${title}趋势，发布时间 ${threatAiClock.format(release)}`,
        xLabels,yLabels,maximum,buckets:times,linear:true,solidFill:true,plotAnnotations:releaseMark,
        series:[{tone,label:title,formatValue,values:samples.map(row=>row[key]*(ratio?100:1))}]
      })
    });
  }).join('');
}

function renderThreatAiAlternativeStatistics(samples) {
  return renderDataTable(samples.map((row,index)=>({...row,id:index+1})),{
    label:'替代原因统计',node:'75:4825',actions:false,
    columns:[
      {title:'_time',className:'threat-ai-alternative-time',render:row=>threatAiMinute.format(row.time)},
      ...threatAiAlternativeMetrics.map(({key})=>({title:key,key}))
    ]
  });
}

const threatAiConclusionEvidenceTargets={
  volume:['results',null,'.threat-ai-histogram'],
  pool:['cluster','patterns','[data-analysis-view="patterns"] [data-row="P1"]'],
  version:['baseline','statistics','[data-analysis-view="statistics"] .ds-table-frame'],
  deployment:['changes',null,'.threat-ai-config-diff'],
  database:['alternatives','charts','[data-node-id="71:3068"]'],
  network:['alternatives','charts','[data-node-id="71:3311"]'],
  risk:['alternatives','charts','[data-node-id="71:3397"]'],
  permission:['scope',null,'tr[data-row="db_audit"]'],
  redis:['cluster','patterns','[data-analysis-view="patterns"] [data-row="P3"]']
};

function threatAiConclusionReport(service,release,patterns) {
  const [pool,transaction]=patterns;
  const poolLog=pool.events.find(event=>Number(event.fields.pool_max)===threatAiPoolMax);
  const version=`v${threatAiReleaseVersion}`;
  const change=`${threatAiPreviousPoolMax} → ${threatAiPoolMax}`;
  const spike=threatAiMinute.format(new Date(release.getTime()+55_000));
  const peak=patterns.reduce((total,row)=>total+row.trend[threatAiSpikeStart],0);
  const baseline=patterns.reduce((total,row)=>total+row.baseline,0)/threatAiSpikeStart;
  const versionEvents=pool.versions[threatAiReleaseVersion]+transaction.versions[threatAiReleaseVersion];
  const versionShare=threatAiPercent.format(versionEvents/Math.max(1,pool.count+transaction.count));
  const support=[
    ['deployment',poolLog?`配置 db.pool.max ${change}，发布早于连接池超时`:`配置 db.pool.max ${change}`,'86:9616']
  ];
  if(poolLog)support.unshift(
    ['volume',baseline&&peak>baseline?`错误量在 ${spike} 上升，约为基线的 ${threatAiNumber.format(Math.round(peak/baseline*10)/10)} 倍`:`在异常期检索到连接池超时，首条出现在 ${threatAiClock.format(poolLog.time)}`,'86:9604'],
    ['pool',`模式 P1 占 ${threatAiPercent.format(pool.share)}，日志写明 max=${threatAiPoolMax}`,'86:9608'],
    ['version',`P1、P2 中 ${versionShare} 来自 ${version} 实例`,'86:9612']
  );
  const milestones=[
    [release,`发布 ${version}`,`db.pool.max ${change}`,false],
    [new Date(release.getTime()+135_000),'滚动发布完成 6/6','错误量升高',true],
    [new Date(release.getTime()+325_000),'告警触发','5XX 错误率 12.8%',true]
  ];
  if(poolLog)milestones.push([poolLog.time,'首条连接池超时',`日志中 max=${threatAiPoolMax}`,true]);
  const timeline=milestones.sort(([left],[right])=>left-right).map(([date,title,description,problem])=>({
    time:threatAiClock.format(date),dateTime:date.toISOString(),title,description,problem
  }));
  const message=poolLog
    ?`${version} 把连接池上限 db.pool.max 从 ${threatAiPreviousPoolMax} 改为 ${threatAiPoolMax}，连接池被打满，导致 ${service} 接口出现 5xx。`
    :'当前分析范围内未检索到连接池超时证据，暂无法确认连接池变更与这次告警的关系。';
  return {message,timeline,support,actionable:Boolean(poolLog)};
}

function renderThreatAiConclusion(report) {
  const actions=report.actionable
    ?threatAiButton('查看处置建议',{primary:true,action:'open-advice'})
      .replace('<button ','<button aria-haspopup="dialog" ')
    :'';
  const groups=[
    ['支持的证据','支持的','blue',checkIconAsset,'color-brand','86:9417',report.support],
    ['已排除证据','排除的','neutral','threat-ai/evidence-excluded','text-secondary','86:9654',[
      ['database','数据库负载：CPU、慢查询未在发布时间同步突变','86:9747'],
      ['network','网络抖动：TCP 超时率未在发布时间同步突变','86:9772'],
      ['risk','feature.risk_v2：risk-service 超时未在发布时间同步突变','86:9782']
    ]],
    ['仍不确定','仍不确定的','yellow','icons/5afe0','yellow','86:9792',[
      ['permission','没有查看数据库侧的连接日志（db_audit 无读权限）','86:9838'],
      ['redis','P3 Redis 超时判断为次生影响，需要复核','86:9852']
    ]]
  ];
  return renderImportantInfoBar(report.message,{tone:'blue',node:'75:5333',actions})+
    renderEventTimeline(report.timeline,{label:'结论时间线',node:'86:9371'})+
    groups.map(([title,description,tone,icon,ink,node,rows])=>catalogueContentCard({
      title,node,className:'threat-ai-evidence-group',
      actions:`<span class="threat-ai-evidence-count">${rows.length} 个${description}证据</span>`,
      body:`<div class="threat-ai-evidence-rows">${rows.map(([key,summary,rowNode])=>renderInfoBar(summary,{
        tone,node:rowNode,leading:specimenAsset(icon,ink),
        actions:catalogueButton({
          title:`查看证据：${summary}`,label:'查看',type:'text-button text-right',
          icon:'inside-stroke/b3b88',ink:'text-secondary'
        },false,true,{demo:false}).replace('<button ',`<button data-threat-ai-evidence="${key}" `)
      })).join('')}</div>`
    })).join('');
}

function threatAiVerificationReport(events,release) {
  const alert=new Date(release.getTime()+325_000);
  const rollback=new Date(release.getTime()+675_000);
  const recovered=new Date(rollback.getTime()+62_000);
  const anomalyStart=threatAiBucketTime(threatAiSpikeStart,release);
  const minute=60_000;
  const recoveredMinute=Math.ceil(recovered.getTime()/minute)*minute;
  const bucketFor=time=>threatAiHistogramWeights.findLastIndex((_,index)=>threatAiBucketTime(index,release)<=time);
  const isTimeout=event=>JSON.parse(event.inline).error.type==='ConnectionAcquireTimeout';
  const counts=new Map();
  const verified=events.filter(event=>{
    if(event.time>=anomalyStart&&event.time<recovered)return true;
    if(event.time>=recovered&&isTimeout(event))return false;
    const bucket=Math.floor(event.time.getTime()/minute);
    const count=counts.get(bucket)??0;
    const limit=event.time>=recovered||bucket%5===0?7:6;
    if(count>=limit)return false;
    counts.set(bucket,count+1);
    return true;
  });
  const lastTimeout=verified.findLast(isTimeout);
  const previewEnd=lastTimeout?verified.indexOf(lastTimeout)+1:verified.length;
  const baselineMinutes=(anomalyStart-threatAiBucketTime(0,release))/minute;
  const baseline=(verified.filter(({time})=>time<anomalyStart).length/baselineMinutes).toFixed(1);
  const stable=(verified.filter(({time})=>time>=recoveredMinute&&time<recoveredMinute+5*minute).length/5).toFixed(1);
  const window=`${threatAiMinute.format(recoveredMinute)}–${threatAiMinute.format(recoveredMinute+4*minute)}`;
  const summary=`${threatAiClock.format(lastTimeout?.time??recovered)} 之后没有再出现 ConnectionAcquireTimeout · ${window} 平均 ${stable} 条/分（基线 ${baseline} 条/分）`;
  const bucketCounts=Array(threatAiHistogramWeights.length).fill(0);
  verified.forEach(({bucket})=>bucketCounts[bucket]++);
  const peak=Math.max(...bucketCounts);
  return {
    events:verified,preview:verified.slice(Math.max(0,previewEnd-4),previewEnd),lastTimeout,summary,peak,
    alert,rollback,recovered,anomalyStart,alertBucket:bucketFor(alert),rollbackBucket:bucketFor(rollback)
  };
}

function renderThreatAiVerificationRecap(report,service,supportCount) {
  const duration=Math.round((report.recovered-report.anomalyStart)/60_000);
  const window=`${threatAiMinute.format(report.anomalyStart)}–${threatAiMinute.format(report.recovered)}`;
  const fields=[
    ['影响',`${window} ${service} 接口出现 5xx，峰值 ${threatAiNumber.format(report.peak)} 条/分，错误率最高 12.8%，持续约 ${duration} 分钟`],
    ['原因',`v${threatAiReleaseVersion} 把 db.pool.max 从 ${threatAiPreviousPoolMax} 改为 ${threatAiPoolMax}，连接池耗尽（${supportCount} 条支持证据）`],
    ['处置',`${threatAiClock.format(report.rollback)} 回滚 db.pool.max = ${threatAiPreviousPoolMax}（模拟执行）`],
    ['验证',report.summary],
    ['后续','1. 连接池参数加入发布前校验　2. 建议增加 P1 模式告警　3. 补充 db_audit 读权限后复核']
  ];
  return catalogueContentCard({
    title:'复盘摘要',className:'threat-ai-verification-recap',node:'95:13815',
    actions:threatAiButton('复制',{action:'copy-verification',icon:'threat-ai/verification-copy'}),
    body:renderDescriptionList(fields.map(([label,value])=>[[label,value,4]]),{label:'复盘摘要内容'})
  });
}

function openThreatAiAdvice({service,supportCount,trigger,started,onStart}) {
  const id='threat-ai-advice';
  const title=`回滚 ${service} 连接池配置`;
  const tagged=(label,value,color)=>`<span class="threat-ai-advice-tagged">${threatAiAnalysisTag(label,color)}<span>${escapeHTML(value)}</span></span>`;
  const fields=[
    ['目标','6 个实例，热更新，不需要重启'],
    ['依据',`结论「连接池上限被改为 ${threatAiPoolMax}」，支持证据 ${supportCount} 条，反证 0 条`],
    ['影响',`数据库连接数 ${6*threatAiPoolMax} → ${6*threatAiPreviousPoolMax}；${service}-db 上限 600，余量充足`],
    ['风险',()=>tagged('低风险',`${threatAiPreviousPoolMax} 是 v${threatAiBaselineVersion} 稳定运行 14 天的值`,'green')],
    ['回退',`一键恢复为 ${threatAiPoolMax}`],
    ['验证',()=>tagged('结果一','5 分钟内 ConnectionAcquireTimeout < 10 条/分')+
      tagged('结果二','错误量回到基线 2 倍以内（≤ 12.4 条/分）')]
  ];
  const diff=catalogueCodeDiff({
    file:`配置中心 ${service}/prod`,summary:'',lineNumbers:false,
    signIcons:threatAiDiffIcons,
    rows:[
      {kind:'removed',code:`db.pool.max: ${threatAiPoolMax}`},
      {kind:'added',code:`db.pool.max: ${threatAiPreviousPoolMax}`}
    ]
  });
  const share=catalogueButton({
    title:'分享处置建议',label:'分享处置建议',type:'regular left-icon',icon:'threat-ai/share-advice'
  },false,false,{demo:false,labelSlot:true}).replace('<button ','<button data-threat-ai-share ');
  const startLabel=started?'执行已开始':'开始执行';
  const start=catalogueButton({
    title:startLabel,label:startLabel,type:'primary left-icon',icon:'threat-ai/start-analysis'
  },started,false,{demo:false}).replace('<button ','<button data-threat-ai-execute ');
  const dialog=document.createElement('dialog');
  dialog.className='ds-modal-dialog threat-ai-advice';
  dialog.dataset.nodeId='89:9998';
  dialog.setAttribute('aria-labelledby',`${id}-title`);
  dialog.innerHTML=modalMarkup({
    id,title:'处置建议',resizable:false,actions:share+start,
    body:`<h4>${escapeHTML(title)}</h4>${diff}${renderDescriptionList(
      fields.map(([label,value])=>[[label,value,4]]),{label:'处置方案详情',node:'90:10468'}
    )}`
  });
  dialog.addEventListener('click',async event=>{
    if(event.target===dialog||event.target.closest('[data-modal-close]'))dialog.close();
    if(event.target.closest('[data-threat-ai-execute]')&&!started){
      dialog.close();
      onStart();
    }
    const button=event.target.closest('[data-threat-ai-share]');
    if(!button)return;
    let status='已复制处置建议';
    try{await copyButtonText(button,`处置建议\n${dialog.querySelector('.ds-modal-body').innerText}`);}
    catch{status='复制失败，请选中文字复制';}
    button.querySelector('[data-button-label]').textContent=status;
    button.setAttribute('aria-label',status);
  });
  dialog.addEventListener('close',()=>{
    dialog.remove();
    if(trigger.getClientRects().length)trigger.focus({preventScroll:true});
  },{once:true});
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}
