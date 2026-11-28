'use strict';

let reportEvidenceDrawer;

const deploymentChangeRows=[
  {kind:'section',code:'@@ datasource @@'},
  {before:'41',after:'41',code:'db.url: jdbc:postgresql://payments-db:5432/payments'},
  {kind:'removed',before:'42',code:'db.pool.max: 30'},
  {kind:'added',after:'42',code:'db.pool.max: 5'},
  {before:'43',after:'43',code:'db.pool.connectionTimeout: 3000ms'},
  {kind:'section',code:'@@ notification @@'},
  {kind:'removed',before:'88',code:'receipt.template: v3'},
  {kind:'added',after:'88',code:'receipt.template: v4'}
];

function renderDeploymentChange() {
  const fields=[['版本','v2.8.5 → v2.8.6'],['流水线','#4471 · 提交 9c41e2a'],['发布人','李沐（支付平台组）'],['完成时间','14:02:41 UTC+8']];
  const diff=catalogueCodeDiff({
    file:'config/application-production.yaml',summary:'2 处变更',rows:deploymentChangeRows
  });
  return `${renderDescriptionList(fields.map(([term,value])=>[[term,value,4]]),{bordered:true,label:'部署记录'})}
    ${diff}
    <p class="evidence-note">提交说明：「降低 staging 连接数」，该值误写入 production 配置。回执模板变更与支付链路无关。</p>`;
}

function reportEvidenceCode(label) {
  return label.match(/[A-Z]-\d+$/)?.[0]??label;
}

function evidenceCopyButton(label,text) {
  return catalogueButton({title:label,type:'icon-button',icon:'icons/4b33a'},false,true,{demo:false})
    .replace('<button ',`<button data-copy-evidence="${escapeHTML(text)}" `);
}

function renderEvidenceCode(text,label) {
  const code=catalogueCodeContainer({source:[text],highlightedLines:new Set(),label,lineNumbers:false,language:'plain'});
  return `<div class="evidence-code">${code}${evidenceCopyButton('复制'+label,text)}</div>`;
}

function renderEvidenceLogs(logs,related,tag) {
  const samples=logs.map(([time,level,instance,message,traceId])=>{
    const tone=level==='ERROR'?'red':level==='WARN'?'yellow':'';
    const linked=related&&traceId===related.traceId;
    const raw=[time,level,instance,message,traceId?`traceId=${traceId}`:''].filter(Boolean).join(' ');
    return {
      summary:`<span class="evidence-log-summary"${linked?' data-linked-log':''}>
        <time>${escapeHTML(time)}</time><span>${tag(level,tone)}</span>
        <span class="evidence-log-instance">${escapeHTML(instance)}</span>
        <span class="evidence-log-message">${escapeHTML(message)}</span>
      </span>`,
      body:renderEvidenceCode(raw,`原始日志 ${time}`)
    };
  });
  const relatedButton=related?reportDetailButton(related.code,`查看关联 Trace ${related.code}`)
    .replace('<button ',`<button data-evidence-related="${escapeHTML(related.code)}" `):'';
  return `<section class="evidence-logs">
    <h4>样本 ${logs.length} 条 · 原始时间戳 UTC+8</h4>
    ${renderAccordion(samples,{label:'原始日志样本',bordered:true})}
    ${related?`<p class="evidence-note evidence-log-relation">高亮样本与 Trace ${relatedButton} 为同一请求（traceId ${escapeHTML(related.traceId)}）。</p>`:''}
  </section>`;
}

function renderEvidenceTrace({columns,rows,warningRows=[],note}) {
  const table=renderDataTable(rows.map((values,id)=>({id,values})),{
    label:'Trace 统计',actions:false,
    columns:columns.map((title,index)=>({
      title,render:({id,values})=>index===2&&warningRows.includes(id)
        ?`<strong class="evidence-trace-warning">${escapeHTML(values[index])}</strong>`
        :escapeHTML(values[index])
    }))
  });
  return `<section class="evidence-trace"><h4>Trace 统计</h4>${table}<p class="evidence-note">${escapeHTML(note)}</p></section>`;
}

function renderEvidenceTrend({title,unit,tone,maximum,threshold,points}) {
  const deploymentMinute=12+18/60;
  const windowEnd=points.at(-1)[0];
  const position=minute=>minute/40;
  const format=value=>value.toLocaleString('en-US');
  const value=format(points.at(-1)[1])+(unit==='%'?'':' ')+unit;
  const xLabels=['13:50','14:00','14:10','14:20','14:30'];
  const yLabels=[maximum,maximum/2,0].map(tick=>format(tick)+(unit==='%'?'%':''));
  const plotAnnotations=`<span class="evidence-trend-window" aria-hidden="true" style="left:${100*position(13)}%;width:${100*position(windowEnd-13)}%"></span>
    <span class="evidence-trend-marker" style="left:${100*position(deploymentMinute)}%"><span>部署 v2.8.6</span></span>
    <span class="evidence-trend-marker is-cutoff" style="left:${100*position(windowEnd)}%"><span>14:12 截止</span></span>`;
  const chart=renderMultiAreaChart({
    title:unit,label:`${title}，调查截止值 ${value}${threshold?'，'+threshold.label:''}`,
    xLabels,yLabels,maximum,threshold,plotAnnotations,linear:true,solidFill:true,
    series:[{tone,values:points.map(([,count])=>count),positions:points.map(([minute])=>position(minute))}]
  });
  return `<section class="evidence-trend"><h4>${escapeHTML(title)}<strong>${escapeHTML(value)}</strong></h4>${chart}</section>`;
}

function openReportEvidence(trigger,{item,service,record,references,started,ended,tag,onShowInReport,onOpenRelated}) {
  reportEvidenceDrawer??=createDrawer({id:'report-evidence',title:'证据详情',body:'',footer:false});
  const {panel}=reportEvidenceDrawer;
  const body=panel.querySelector('.ds-modal-body'),heading=panel.querySelector('h3');
  const deployment=item.kind==='deployment';
  const code=reportEvidenceCode(item.label);
  const type={
    deployment:['变更','Deployments'],log:['日志','Logs'],metric:['指标','Metrics'],trace:['Trace','Traces']
  }[item.kind];
  const kind=type?.[0]??item.label.replace(code,'').trim();
  const source=type?.[1]??kind;
  const title=item.title??(deployment?'部署 v2.8.6：配置差异':item.label);
  const time=date=>date.toLocaleTimeString('en-GB',{timeZone:'Asia/Shanghai'});
  const window=item.window??(deployment?'14:02:18 – 14:02:41':time(started)+' – '+time(ended));
  const metadata=[['数据源',source],['服务',service],['时间范围（UTC+8）',window],['采集方式','只读查询']];
  const fields=renderDescriptionList([metadata.map(([term,value])=>[term,value,1])],{vertical:true,label:'证据来源'});
  const query=item.query?`<section><h4>查询条件</h4>${renderEvidenceCode(item.query,'查询条件')}</section>`:'';
  const trend=item.trend?renderEvidenceTrend(item.trend):'';
  const records=item.logs?renderEvidenceLogs(item.logs,item.related,tag):item.trace?renderEvidenceTrace(item.trace):'';
  const sourceDetail=deployment?renderDeploymentChange():query+(records||trend);
  const detail=deployment?sourceDetail:type?query+trend+records:renderDescriptionList([
    [['关联告警',record.id,4]],[['涉及资产',record.asset,4]]
  ],{bordered:true,label:'关联信息'});
  const action=(label,attribute,icon)=>{
    return catalogueButton({title:label,label,type:icon?'regular left-icon':'regular',icon},false,true,{demo:false})
      .replace('<button ',`<button ${attribute} `);
  };
  const sourceAction=sourceDetail?action(deployment?'在 Deployments 中打开':`查看 ${source} 记录`,'data-evidence-source','icons/edfe8'):'';
  const verifiedTag=deployment?catalogueTag({
    ...catalogueTagVariants.find(variant=>variant.color==='green'),asset:'icons/dcdb7'
  },true,{label:'完整性已校验'}):'';
  const refs=references.length?`<section><h4>被引用于</h4>${renderAccordion(references,{bordered:true,label:'证据引用'})}</section>`:'';
  const overview=`<div class="evidence-sheet"><div class="evidence-intro">
    <div class="evidence-id"><code>${escapeHTML(code)}</code>${tag(kind)}${verifiedTag}
      <div class="evidence-actions">${sourceAction}${action('在证据页打开','data-evidence-show-in-report')}</div>
    </div>
    <p class="evidence-note">${escapeHTML(item.detail)}${deployment?' 同次发布还更新了回执模板。':''}</p></div>
    <div class="desc-examples evidence-source-fields">${fields}</div>${detail}${refs}</div>`;
  function showOverview(){
    heading.textContent=title;
    body.innerHTML=overview;
    body.scrollTop=0;
  }
  body.onclick=async event=>{
    const button=event.target.closest('button');
    if(!button)return;
    if(button.hasAttribute('data-copy-evidence')){
      try{await navigator.clipboard.writeText(button.dataset.copyEvidence);toast('已复制');}
      catch{toast('可选中代码或日志文字复制');}
    }else if(button.hasAttribute('data-evidence-show-in-report')){
      onShowInReport();
    }else if(button.hasAttribute('data-evidence-related')){
      onOpenRelated(button.dataset.evidenceRelated);
    }else if(button.hasAttribute('data-evidence-source')){
      heading.textContent=deployment?'Deployments · 部署记录 #4471':`${source} · ${title}`;
      body.innerHTML=`<div class="evidence-sheet">${action('返回证据详情','data-evidence-back')}<p class="evidence-note">${escapeHTML(service)} · production</p>${sourceDetail}</div>`;
      body.scrollTop=0;
      body.querySelector('[data-evidence-back]').focus();
    }else if(button.hasAttribute('data-evidence-back')){
      showOverview();
      body.querySelector('[data-evidence-source]').focus();
    }
  };
  showOverview();
  reportEvidenceDrawer.open(trigger);
}
