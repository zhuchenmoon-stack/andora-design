'use strict';

const investigationSteps=[
  {
    "title": "检索日志样本",
    "description": "按服务、环境和时间范围筛选日志，抽取正常与异常样本进行对照。",
    "checks": [
      "按服务筛选日志",
      "核对运行环境和调查时间段",
      "抽取正常时段的对照样本",
      "提取与告警匹配的异常样本",
      "整理日志样本，记录检索范围"
    ]
  },
  {
    "title": "提取关键字段",
    "description": "提取时间戳、日志级别、服务名和请求 ID，统一格式，便于筛选和对比。",
    "checks": [
      "识别结构化日志和纯文本日志的格式",
      "提取时间戳、日志级别、服务名和运行环境",
      "解析请求 ID、链路 ID、响应状态与耗时",
      "统一时间格式、时区和日志级别的写法",
      "标记字段缺失或解析失败的日志，供后续核对"
    ]
  },
  {
    "title": "识别异常事件",
    "description": "按错误码和异常类型归类，找出错误率上升、请求超时或连续失败的服务。",
    "checks": [
      "筛出错误级别、失败状态码和请求超时的日志",
      "按服务、错误码和异常类型归类",
      "合并重复错误，保留每类异常的代表日志",
      "对比正常时段与异常时段，找出错误率突增的服务",
      "汇总高频错误，标记各类异常最早出现的时间"
    ]
  },
  {
    "title": "关联请求链路",
    "description": "用请求 ID 串联入口和下游服务的日志，定位最早出现异常的环节。",
    "checks": [
      "从代表性异常日志提取请求 ID 和链路 ID",
      "检索同一请求在入口和下游服务中的日志",
      "按时间戳排列日志，还原请求的调用顺序",
      "标记发生超时、重试和错误响应的服务",
      "定位最早出现异常的环节，保留对应日志"
    ]
  },
  {
    "title": "核对影响范围",
    "description": "按服务和时间段统计受影响的请求数，确认异常从何时开始、何时恢复。",
    "checks": [
      "确认异常首次出现和恢复的时间，计算持续时长",
      "按服务、环境和实例统计异常分布",
      "按请求 ID 去重，计算受影响的请求数和占比",
      "对比异常前后的错误率与请求耗时",
      "区分直接发生故障的服务与受波及的服务"
    ]
  },
  {
    "title": "生成排查报告",
    "description": "汇总关键日志、可能原因和影响范围，列出待验证事项与处理建议。",
    "checks": [
      "汇总异常时间线、主要现象和影响范围",
      "附上代表性日志、请求 ID 和可复用的检索条件",
      "记录可能原因及支撑判断的日志证据",
      "列出尚待核实的问题和验证方式",
      "整理建议的处理顺序和恢复后的观察指标"
    ]
  }
];


const investigationCheckIcon=()=>specimenAsset('icons/64e67','green-text','investigation-success');
function investigationButton(action,label,{primary=false,icon}={}) {
  const graphic=icon==='stop'?'<span class="investigation-stop" aria-hidden="true"></span>':
    icon?specimenAsset(icon,primary?'color-ff':'icon-input'):'';
  return `<button type="button" class="button${primary?' primary':''}${icon?' left-icon':''}" data-investigation-action="${action}">${graphic}${label}</button>`;
}

function openThreatInvestigation(record,onComplete) {
  const dialog=document.createElement('dialog');
  dialog.className='ds-modal-dialog investigation-dialog';
  dialog.setAttribute('aria-labelledby','investigation-title');
  dialog.innerHTML=modalMarkup({id:'investigation',title:'请选择要调查的内容',close:false,resizable:false,
    body:renderMultiSelectList(investigationSteps.map((step,index)=>({...step,value:String(index),checked:true})),{label:'调查内容'}),
    actions:investigationButton('cancel','取消')+investigationButton('start','开始调查',{primary:true})});
  dialog.querySelector('.ds-modal').insertAdjacentHTML('afterbegin',
    '<span class="ds-data-card-background ds-data-card-background--ai-dialog" data-chart-color-mode="141:10" aria-hidden="true"></span>');
  const heading=dialog.querySelector('h3'),body=dialog.querySelector('.ds-modal-body'),footer=dialog.querySelector('footer');
  const dot=document.createElement('log-ai-dot');
  dialog.querySelector('header').prepend(dot);
  heading.tabIndex=-1;
  let phase='choose',selected=[],checksDone=0,timer,due,remaining,started;
  const tickMs=640;
  const finishedAt=[];
  const selections=()=>Array.from(body.querySelectorAll('input:checked'),el=>Number(el.value));
  dialog.addEventListener('change',()=>{
    if(phase==='choose')footer.querySelector('[data-investigation-action="start"]').disabled=!selections().length;
  });
  function followLatestStep() {
    const current=body.querySelector('[aria-current="step"]');
    if(!current)return;
    const latest=current.querySelector('.investigation-checks li:last-child')??current.querySelector('.ds-vertical-step-title');
    const viewportBottom=body.getBoundingClientRect().top+body.clientTop+body.clientHeight;
    const inset=parseFloat(getComputedStyle(body).paddingBottom);
    const top=body.scrollTop+latest.getBoundingClientRect().bottom-viewportBottom+inset;
    body.scrollTo({top:Math.max(0,top),behavior:'instant'});
  }
  function drawSteps() {
    body.innerHTML=renderVerticalSteps(selected.map((index,position)=>{
      const item=investigationSteps[index];
      const count=Math.min(item.checks.length,Math.max(0,checksDone-position*5));
      const checks=item.checks.slice(0,count).map(text=>`<li>${investigationCheckIcon()}${escapeHTML(text)}</li>`).join('');
      const state=count===5?'complete':position===Math.floor(checksDone/5)?'current':'pending';
      return {title:item.title,state,actions:checks?`<ul class="investigation-checks">${checks}</ul>`:''};
    }),{label:'调查进度'});
    followLatestStep();
  }
  function renderControls() {
    const paused=phase==='paused';
    dialog.dataset.phase=phase;
    heading.textContent=paused?'暂停任务':'正在分析中';
    dot.setAttribute('state',paused?'default':'searching');
    footer.innerHTML=paused?investigationButton('cancel','取消')+investigationButton('resume','继续任务',{primary:true,icon:'icons/936fe'}):
      investigationButton('pause','暂停任务',{primary:true,icon:'stop'});
    footer.querySelector('.primary').focus({preventScroll:true});
  }
  function schedule(delay) {
    due=performance.now()+delay;
    timer=setTimeout(()=>{
      if(phase!=='running'||!dialog.open)return;
      checksDone++;
      if(checksDone%5===0)finishedAt.push(new Date());
      drawSteps();
      if(checksDone===selected.length*5){
        phase='complete';
        dialog.close();
        onComplete({record,selected,started,finishedAt,tickMs});
      }else schedule(tickMs);
    },delay);
  }
  function pause() {
    clearTimeout(timer);
    remaining=Math.max(0,due-performance.now());
    phase='paused';
    renderControls();
  }
  dialog.addEventListener('click',event=>{
    const action=event.target.closest('[data-investigation-action]')?.dataset.investigationAction;
    if(action==='cancel'){dialog.close();return;}
    if(action==='start'&&phase==='choose'){
      selected=selections();
      if(!selected.length)return;
      started=new Date();
      phase='running';
      body.scrollTop=0;
      renderControls();drawSteps();schedule(tickMs);
    }else if(action==='pause'&&phase==='running')pause();
    else if(action==='resume'&&phase==='paused'){
      phase='running';renderControls();followLatestStep();schedule(remaining);
    }
  });
  dialog.addEventListener('cancel',event=>{
    if(phase==='running'){event.preventDefault();pause();}
  });
  dialog.addEventListener('close',()=>{clearTimeout(timer);dialog.remove();},{once:true});
  document.body.append(dialog);
  dialog.showModal();heading.focus({preventScroll:true});
}

function showThreatReport({record,selected,started,finishedAt,tickMs}) {
  const root=document.getElementById('threat-report-view');
  const telemetry=investigationTelemetry(record);
  const {service}=telemetry;
  const tag=(label,color='')=>catalogueTag(catalogueTagVariants.find(v=>v.color===color),false,{label});
  const stamp=d=>d.toLocaleDateString('sv-SE').replaceAll('-','.')+' '+d.toLocaleTimeString('en-GB');
  const linkedEntity=record.techniqueId==='T1059'?['上游','checkout-api']:['资产',record.asset];
  const metadata=[['服务',service],['环境','production'],linkedEntity,['开始',stamp(started)],['调查窗口',stamp(finishedAt.at(-1))],['调查方式','小易'],['调查人员','Admin321']];
  const query=`index=logs service="${service}" alert_id="${record.id}" | table _time, host, level, message | sort -_time`;
  const example=record.techniqueId==='T1059'?paymentInvestigationExample:null;
  const evidence=example?.evidence??[
    {label:'图表证据 M-001',icon:'icons/0f0cc',detail:`${service} 的告警趋势，按时间段对照正常与异常日志。`},
    {label:'日志证据 S-002',icon:'icons/9f8d3',detail:record.description},
    {label:'网关证据 D-001',icon:'icons/71c8d',detail:`调查对象为 ${record.asset}，关联告警编号 ${record.id}。`},
    {label:'告警记录 A-001',icon:'icons/7981e',detail:`${record.id} · ${record.name} · ${record.risk.label} · ${record.statusLabel}`}
  ];
  const activities=[
    ['logs.search','已整理正常与异常时段的对照日志。',[0,1,2]],
    ['logs.parse','已对齐时间戳、服务名、主机与请求标识。',[0,1,2]],
    ['alerts.group',`已将「${record.name}」归入${record.category}，并保留代表性告警。`,[0,1,3]],
    ['traces.lookup',`已按请求标识整理 ${service} 及下游的事件顺序。`,[1,2]],
    ['metrics.compare',`已按服务和资产整理影响范围，重点核对 ${record.asset}。`,[0,2,3]],
    ['report.build','已整理调查记录、关联证据和后续核查建议。',[0,1,2,3]]
  ];
  if(example){
    activities[0][2]=[10,11];
    activities[1][2]=[1,10,11];
    activities[2][2]=[0,2,3,10];
    activities[3][2]=[8,9,10];
    activities[4][2]=[0,2,4,5,7,12,13];
  }
  const available=example?.evidenceOrder??[...new Set(selected.flatMap(i=>activities[i][2]))].sort();
  const hypotheses=(example?.hypotheses??[{
    title:`「${record.name}」可能与计划内操作有关，需结合变更记录核对。`,evidence:available
  }]).map(hypothesis=>({...hypothesis}));
  const evidenceButton=(id,variant)=>{
    const {label,icon}=evidence[id];
    const code=reportEvidenceCode(label);
    let button;
    if(variant==='overview'){
      button=reportDetailButton(code,`查看${label}`);
    }else{
      const spec=variant==='text'
        ? {title:`查看${label}`,label:'查看证据',type:'text-button'}
        : {title:label,label:variant==='code'?code:label,icon,type:'regular left-icon'};
      button=catalogueButton(spec,false,true,{demo:false});
    }
    return button
      .replace('<button ',`<button data-evidence="${id}" aria-haspopup="dialog" aria-controls="report-evidence-panel" aria-expanded="false" `);
  };
  const evidenceButtons=ids=>`<div class="investigation-evidence-buttons">${ids.map(id=>evidenceButton(id)).join('')}</div>`;
  const descriptionList=(label,fields)=>renderDescriptionList(fields.map(([term,detail])=>[[term,detail,4]]),{bordered:true,label});
  const activity=renderAccordion(selected.map(index=>{
    const step=investigationSteps[index], [tool,result,ids]=activities[index];
    const values=[['目的',step.description],['工具',tool]];
    if(index===1)values.push(['查询',()=>`<div class="investigation-query">${catalogueCodeContainer({source:['// 查询本次告警的日志',query],lineNumbers:false,highlightedLines:new Set(),language:'plain',label:'调查查询语句'})}<button class="icon-button" type="button" data-copy-query aria-label="复制查询语句">${specimenAsset('icons/4b33a','icon-input')}</button></div>`]);
    values.push(['结果',result],['证据',()=>evidenceButtons(ids)]);
    return {title:step.title,body:descriptionList(step.title,values)};
  }),{bordered:true,label:'Agent 活动'});
  const hypothesisTabLabel=()=>`假设 ${hypotheses.length}`;
  const tabNames=['概要',`Agent活动 ${selected.length}`,`证据 ${available.length}`,hypothesisTabLabel(),'处置','审计与报告'];
  const summary=descriptionList('调查摘要',[
    ['告警摘要',record.description],['涉及资产',record.asset],
    ['调查范围',selected.map(i=>investigationSteps[i].title).join('、')],['调查结果',activities[selected.at(-1)][1]]
  ]);
  const recommendation=example?.advice??`核对 ${record.asset} 的变更记录，并请资产负责人确认该操作是否符合预期。`;
  const renderOverview=()=>renderInvestigationOverview({example,telemetry,evidence,available,hypotheses,evidenceButton,tag,summary});
  const reportTime=finishedAt.at(-1).toLocaleTimeString('en-GB');
  let selectedHypothesis=0;
  const hypothesisOptions={tag,evidenceButton,evidenceItems:evidence,reportTime};
  const renderHypotheses=()=>renderReportHypotheses(hypotheses,selectedHypothesis,hypothesisOptions);
  const panels=[
    renderOverview(),
    activity,
    descriptionList('证据',available.map(id=>[evidence[id].label,()=>`<div class="evidence-detail-entry"><span>${escapeHTML(evidence[id].detail)}</span>${evidenceButton(id,'text')}</div>`])),
    renderHypotheses(),
    descriptionList('处置',[['处置建议 R-001',recommendation],['后续观察','跟踪同类告警的发生频率，并在复核后更新威胁状态。']]),
    descriptionList('审计与报告',[['告警编号',record.id],...selected.map((i,pos)=>[stamp(finishedAt[pos]),investigationSteps[i].title+' · 已完成']),['报告来源','小易']])
  ];
  const panelIds=['overview','activity','evidence','hypotheses','actions','audit'].map(key=>'investigation-panel-'+key);
  root.innerHTML=`<header class="investigation-overview" data-node-id="717:10991">
    <div class="investigation-headline" data-node-id="717:10992">
      <h2 tabindex="-1">${escapeHTML(record.name)}</h2>
      <div class="investigation-headline-tags" data-node-id="717:10994">${tag(record.category)}${tag(record.risk.label,record.risk.color)}</div>
    </div>
    <p data-node-id="717:10997">${escapeHTML(record.description)}</p>
    <dl class="investigation-metadata" data-node-id="717:10998">${metadata.map(([k,v])=>`<div><dt>${tag(k)}</dt><dd>${escapeHTML(v)}</dd></div>`).join('')}</dl>
    </header>${catalogueTabs({labels:tabNames,label:'分析报告',underline:true,panels:panelIds})}
    ${panels.map((html,i)=>`<section id="${panelIds[i]}" role="tabpanel" aria-labelledby="${panelIds[i]}-tab"${i===0?'':' hidden'}>${html}</section>`).join('')}`;
  const activityPanel=root.querySelector('#investigation-panel-activity');
  activityPanel.querySelectorAll('.ds-accordion-trigger').forEach(trigger=>{
    trigger.insertAdjacentHTML('beforeend',`<span class="investigation-duration">${investigationCheckIcon()}耗时${(5*tickMs/1000).toFixed(1)}秒</span>`);
  });
  root.querySelectorAll('[role=tab]').forEach(tab=>wireTab(tab,active=>{
    const activePanelId=active.getAttribute('aria-controls');
    if(activityPanel.hidden&&activityPanel.id===activePanelId){
      activityPanel.querySelectorAll('.ds-accordion-item[open]').forEach(step=>step.open=false);
    }
    root.querySelectorAll('[role=tabpanel]').forEach(panel=>panel.hidden=panel.id!==activePanelId);
  },{preventPageScroll:true}));
  function selectReportTab(destination) {
    const tab=root.querySelector(`#investigation-panel-${destination}-tab`);
    tab.click();
    tab.focus();
  }
  const overviewPanel=root.querySelector('#investigation-panel-overview');
  const wireOverviewBanner=()=>wireInfoBar(overviewPanel.querySelector('.ds-important-info-bar'),{
    onAction:()=>selectReportTab('evidence')
  });
  wireOverviewBanner();
  const hypothesisPanel=root.querySelector('#investigation-panel-hypotheses');
  hypothesisPanel.addEventListener('change',event=>{
    if(!event.target.matches('input[name="report-hypothesis"]'))return;
    selectedHypothesis=Number(event.target.value);
    hypothesisPanel.querySelector('.report-hypothesis-detail').innerHTML=renderHypothesisDetail(
      hypotheses[selectedHypothesis],selectedHypothesis,hypothesisOptions
    );
  });
  hypothesisPanel.addEventListener('click',async event=>{
    const button=event.target.closest('[data-hypothesis-action]');
    if(!button)return;
    const action=button.dataset.hypothesisAction;
    let index=Number(button.dataset.hypothesisIndex);
    const updatedAt=()=>new Date().toLocaleTimeString('en-GB');
    if(action==='add'){
      const proposed=await openReportHypothesisForm();
      if(!proposed)return;
      index=hypotheses.push({...proposed,updatedAt:updatedAt()})-1;
      root.querySelector('#investigation-panel-hypotheses-tab').textContent=hypothesisTabLabel();
      overviewPanel.innerHTML=renderOverview();
      wireOverviewBanner();
      toast('已提出假设');
    }else{
      const hypothesis=hypotheses[index];
      if(action==='confirm'){
        const confirmed=await openConfirmation({
          title:`确认将假设 ${reportHypothesisLetter(index)} 作为根因？`,
          description:'将在当前分析报告中记录此根因。'
        });
        if(!confirmed)return;
        hypothesis.decision='root';
        toast('已确认为根因');
      }else{
        hypothesis.decision=hypothesis.decision==='review'?undefined:'review';
        toast(hypothesis.decision?'已标记需复查':'已取消复查标记');
      }
      hypothesis.updatedAt=updatedAt();
    }
    selectedHypothesis=index;
    hypothesisPanel.innerHTML=renderHypotheses();
    const card=hypothesisPanel.querySelector(`#report-hypothesis-${index}`);
    const focus=action==='review'?card.querySelector('[data-hypothesis-action="review"]'):card.querySelector('h3');
    if(focus.tagName==='H3')focus.tabIndex=-1;
    focus.focus({preventScroll:action!=='add'});
  });
  function showEvidence(id,trigger){
    const item=evidence[id];
    const references=hypotheses.flatMap((hypothesis,index)=>{
      const stance=hypothesis.evidence.includes(id)?'支持':hypothesis.against?.includes(id)?'反对':'';
      return stance?[{title:`假设 ${reportHypothesisLetter(index)} · ${stance}`,body:escapeHTML(hypothesis.title)}]:[];
    });
    selected.forEach((step,pos)=>{
      if(activities[step][2].includes(id))references.push({
        title:`第 ${pos+1} 步 · ${investigationSteps[step].title}`,body:escapeHTML(activities[step][1])
      });
    });
    if(item.kind==='deployment')references.push({title:'处置建议 R-001 · 原因',body:escapeHTML(recommendation)});
    openReportEvidence(trigger,{
      item,service,record,references,started,ended:finishedAt.at(-1),tag,
      onShowInReport(){
        closeDrawer(false);
        const tab=root.querySelector('#investigation-panel-evidence-tab');
        tab.click();
        const rowButton=root.querySelector(`#investigation-panel-evidence [data-evidence="${id}"]`);
        (rowButton??tab).focus();
      },
      onOpenRelated(code){
        const relatedId=available.find(index=>reportEvidenceCode(evidence[index].label)===code);
        if(relatedId!==undefined)showEvidence(relatedId,trigger);
      }
    });
  }
  root.onclick=event=>{
    const destination=event.target.closest('[data-report-destination]');
    if(destination){
      selectReportTab(destination.dataset.reportDestination);
      return;
    }
    const button=event.target.closest('[data-evidence]');
    if(button)showEvidence(Number(button.dataset.evidence),button);
  };
  root.querySelector('[data-copy-query]')?.addEventListener('click',async()=>{
    try{await navigator.clipboard.writeText(query);toast('已复制查询语句');}catch{toast('可选中查询语句复制');}
  });
  window.pageLayout.registerView('threat-report',{items:[{label:'列表信息',onSelect:()=>showContentView('threat-alerts')},{label:record.name+'分析'}]});
  showContentView('threat-report');
  root.querySelector('h2').focus({preventScroll:true});
}
