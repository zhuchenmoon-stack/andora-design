'use strict';

// Figma 405:257. All query data is local demonstration data.
(() => {
  const root=document.getElementById('ai-results-view');
  root.dataset.chartColorFallback='141:10';
  const defaultQuery={question:'再帮我找一下前天的同期的异常端口情况',title:'前天的端口错误问题',service:'payment',period:'前天同期',status:'5xx',mode:'条形图',fixture:true};
  const hourlyShape=[14,79,33,45,29,98,106,128,97,80,46,36,47,32,47,60,26,14,40,8,32,59,15,37];
  const hour=number=>String(number).padStart(2,'0');
  const hourRange=index=>`${hour(index)}:00–${hour(index+1)}:00`;
  const trendPreview=new URLSearchParams(location.search).get('mode')==='trend';
  // The design curves are independent illustrative series. Sample them at the plotted hourly positions.
  const trendArtwork=[
    {file:'7a170',top:21.9,values:[15027,14196,14412,14481,13142,13818,12853,12457,13443,12552,11857,11803,12050,11586,11843,11765,11493,11819,11648,11718,11815,11437]},
    {file:'7b3bd',top:85.85,values:[8433,8862,8702,8703,9607,10156,9812,9603,9797,8607,9133,9757,9800,9219,9642,9865,9548,8858,9685,9427,8903,9565]},
    {file:'9b9e1',top:128.48,values:[6686,6809,6734,6723,7140,6946,7313,7509,7321,7816,7670,7729,8071,7707,7859,7736,7442,7802,7659,7797,8041,8293]}
  ];
  const suggestions=['错误从什么时候开始增加？','查看charge的504错误日志','和昨天同时段对比','请告诉我接下来最好的处理方式'];
  const recommendations=['优先检查高频错误接口的上游依赖与超时配置','关联异常时段的发布记录，确认是否有配置变更','结合trace ID查看完整调用链，进一步定位原因'];
  const generationDuration=8000;
  const fmt=value=>value.toLocaleString('en-US');
  const btn=(label,action,type='',small=true,icon)=>catalogueButton({id:action,title:label,label,type,icon},false,small,{demo:false}).replace('<button ',`<button data-result-action="${action}" `);
  const tag=label=>catalogueTag(catalogueTagVariants[0],false,{label,info:true});
  const heading=(title,controls='')=>`<header class="ai-results-section-heading"><h3>${title}</h3>${controls}</header>`;
  let state,timer;
  function activeRows(query=state){
    const factor=(query.service==='gateway'?1.4:query.service==='checkout'?.65:1)*(query.period==='过去 24 小时'?7:1);
    return endpointErrorSamples.map((row,index)=>{
      const counts=row.counts.map((count,i)=>query.status!=='5xx'&&i!==['504','503','502'].indexOf(query.status)?0:Math.round(count*factor));
      return {id:index+1,name:row.name,counts,total:counts.reduce((a,b)=>a+b,0)};
    }).sort((a,b)=>b.total-a.total);
  }
  function snapshot(query=state){
    const rows=activeRows(query),total=rows.reduce((n,row)=>n+row.total,0),top=rows[0];
    return {rows,total,top,share:Math.round(top.total/total*10000)/100};
  }
  function summary(query=state){
    const {top,total,share}=snapshot(query);
    return `${query.service} 服务${query.period}共出现 ${fmt(total)} 次 ${query.status} 错误。${top.name} 占 ${share}%，建议优先关注该接口。`;
  }
  function querySource(){
    if(state.fixture)return [
      '<div class="columns-2">',
      '      <p>Well,let me tell you something,...</p>',
      '      <p class="break-inside-avoid">Well,let me tg,...</p>',
      '      <p>Well,let me tell you something,...</p>',
      '      <p>Well,let me tell you something,...</p>',
      '      // 查询网关的错误日志',
      '</div>'
    ];
    return [
      'SELECT method, route, COUNT(*) AS errors',
      'FROM http_server_requests',
      `WHERE service = '${state.service}'`,
      `  AND timestamp >= NOW() - INTERVAL '${state.period==='过去 24 小时'?'24':'1'} hour'`,
      `  AND ${state.status==='5xx'?'status BETWEEN 500 AND 599':`status = ${state.status}`}`,
      'GROUP BY method, route',
      'ORDER BY errors DESC LIMIT 10;'
    ];
  }
  const body=`
    <section class="ai-results-query" aria-label="问题拆解" data-node-id="414:2819">
      <div class="ai-results-query-tabs">${catalogueTabs({labels:['问题拆解','查看语句'],label:'问题拆解显示方式',node:'425:1983'})}</div>
      <div class="ai-results-parsed" id="ai-result-parsed" role="tabpanel" aria-labelledby="ai-query-tab-0" tabindex="0"></div>
      <div class="ai-results-source" id="ai-result-source" role="tabpanel" aria-labelledby="ai-query-tab-1" hidden></div>
    </section>
    <section class="ai-results-query-result" data-node-id="416:1122">${heading('查询结果')}<div class="ai-results-metrics"></div></section>
    <section class="ai-results-chart" data-node-id="416:1557">${heading('错误分布',catalogueTabs({labels:['条形图','趋势图','表格'],label:'结果展示方式',node:'416:1658'}))}<div class="ai-results-legend">${endpointErrorSeries.map(({tone,label})=>`<span><i data-tone="${tone}"></i>${label}</span>`).join('')}</div><div class="ai-results-plot" id="ai-result-plot" role="tabpanel"></div></section>
    <section class="ai-results-observation" data-node-id="416:2202">${heading('时间分布','<span>每1小时</span>')}<div class="ai-results-mini-trend"></div>${renderInfoBar('昨天下午16:00–24:00之间有过多异常告警',{tone:'red',actionLabel:'去处理',node:'425:1866'})}</section>
    <section class="ai-results-recommendation" data-node-id="425:1703">${heading('排查建议','<span>不分优先级</span>')}${recommendations.map((message,index)=>renderInfoBar(message,{actionLabel:['去处理','搜索',''][index],node:['425:1828','425:1838','425:1847'][index]})).join('')}</section>
    <section class="ai-results-explore" data-node-id="425:1914">${heading('继续追问小易')}<div class="ai-results-suggestions">${suggestions.map((q,i)=>btn(q,`follow-${i}`,'background-button',false)).join('')}</div></section>`;
  root.innerHTML=`<div class="ai-results-layout"><div class="ai-results-conversation-slot">${renderAiConversation('ai-results-conversation',{resultsHeader:true})}</div>${catalogueContentCard({title:defaultQuery.title,actions:'<nav class="ai-results-history pagination-pages" aria-label="切换分析结果"></nav>',body,className:'ai-results-center',node:'411:2630'})}</div>`;
  const resultsPanel=$('.ai-results-center',root);
  const [resultsHeader,resultsBody]=resultsPanel.children;
  resultsPanel.insertAdjacentHTML('beforeend',`<div class="ai-results-loading ds-loading-caption-layout" data-node-id="465:5657" hidden>
    <div class="ai-results-loading-art ds-loading-animation" data-node-id="465:5659" aria-hidden="true">
      <img src="assets/loading-animations/dashboard-light.svg" data-preview-theme="light" data-ink="none" alt="" loading="lazy" width="500" height="500">
      <img src="assets/loading-animations/dashboard-dark.svg" data-preview-theme="dark" data-ink="none" alt="" loading="lazy" width="500" height="500">
    </div>
    <p class="ds-loading-caption ds-loading-text-sweep" data-node-id="459:5399">正在生成数据看板</p>
  </div>`);
  const resultsLoading=$('.ai-results-loading',resultsPanel);
  const queryTabs = $$('.ai-results-query .tab', root);
  const queryPanels = [$('#ai-result-parsed', root), $('#ai-result-source', root)];
  queryTabs.forEach((tab, index) => {
    tab.id = `ai-query-tab-${index}`;
    tab.setAttribute('aria-controls', queryPanels[index].id);
  });
  function selectQueryTab(tab) {
    selectTab(tab);
    queryPanels.forEach((panel, index) => {
      panel.hidden = queryTabs[index] !== tab;
    });
  }
  const conversation=wireAiConversation($('#ai-results-conversation'),{
    onSubmit(question,detail){
      submitQuestion(question,detail.attachments);
    },
    onResult(result){
      selectResult(result);
      resultsPanel.scrollIntoView({block:'start',behavior:'instant'});
    }
  });
  function resultHistory(){return state.messages.flatMap(message=>message.result?[message.result]:[]);}
  function renderHistory(){
    const history=resultHistory(),index=history.indexOf(state.selectedResult);
    const navigation=$('.ai-results-history',root);
    navigation.hidden=history.length<2;
    navigation.innerHTML=['previous','next'].map((direction,i)=>renderPaginationArrow(direction,{label:i?'下一个分析结果':'上一个分析结果',disabled:state.busy||(i?index>=history.length-1:index<=0),asset:`ai-results/${i?'2427e':'1f07e'}`,actionAttribute:`data-result-action="${direction}" data-tooltip`})).join('');
  }
  function selectResult(result,{scrollConversation=false}={}){
    state.selectedResult=result;showResult(result.query);
    conversation.selectResult(result);
    if(!scrollConversation)return;
    const index=state.messages.findIndex(message=>message.result===result);
    const card=$(`.ds-ai-result[data-conversation-action="result-${index}"]`,root);
    const log=card?.closest('.ds-ai-messages');
    if(log){
      const reply=card.closest('.ds-ai-message');
      const turn=reply.previousElementSibling?.matches('.is-user')?reply.previousElementSibling:reply;
      const inset=parseFloat(getComputedStyle(log).paddingTop);
      const anchor=Math.max(turn.getBoundingClientRect().top-inset,card.getBoundingClientRect().bottom-log.clientHeight+inset);
      log.scrollTo({
        top:log.scrollTop+anchor-log.getBoundingClientRect().top,
        behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'
      });
    }
  }
  function renderMessages({showLatestTurn=false}={}){
    conversation.setMessages(state.messages,{loading:state.busy,selectedResult:state.selectedResult,showLatestTurn});
    resultsPanel.setAttribute('aria-busy',String(state.busy));
    resultsHeader.hidden=resultsBody.hidden=state.busy;
    resultsLoading.hidden=!state.busy;
    renderHistory();
  }
  function distributeByHour(total,weights=hourlyShape){
    const sum=weights.reduce((a,b)=>a+b,0);
    let weightSoFar=0,allocated=0;
    return weights.map(weight=>{
      weightSoFar+=weight;
      const next=Math.round(total*weightSoFar/sum);
      const count=next-allocated;
      allocated=next;
      return count;
    });
  }
  function samples(){
    const counts=distributeByHour(snapshot().total);
    return hourlyShape.map((height,i)=>({
      height,value:counts[i],time:hourRange(i),
      label:i%5===0||i===23?hour(i):'',highlight:i>=5&&i<=9
    }));
  }
  function renderTrend(rows){
    const fixture=state.fixture;
    const series=endpointErrorSeries.map((definition,index)=>{
      if(fixture){
        const {file,top,values}=trendArtwork[index];
        return {...definition,src:`assets/ai-results/trend/${file}.svg`,top,values};
      }
      const total=rows.reduce((sum,row)=>sum+row.counts[index],0);
      const weights=hourlyShape.map((_,hour)=>hourlyShape[(hour+index*3)%hourlyShape.length]);
      return {...definition,values:distributeByHour(total,weights)};
    });
    const step=Math.max(1,Math.ceil(Math.max(...series.flatMap(item=>item.values))/4));
    const buckets=series[0].values.map((_,i)=>hourRange(i));
    return renderMultiAreaChart({
      node:'434:7497',label:'接口错误趋势',series,artworkWidth:731,buckets,
      yLabels:fixture?['18000','12000','10000','8000','']:[4,3,2,1,0].map(n=>String(step*n)),
      xLabels:buckets.map((_,i)=>i%4===0&&(!fixture||i<=16)?hour(i):''),
      maximum:step*4
    });
  }
  function renderPlot(){
    const {rows}=snapshot(),plot=$('.ai-results-plot',root);
    dismissChartTooltipWithin(plot);
    $('.ai-results-legend',root).hidden=state.mode==='表格';
    plot.classList.toggle('ai-results-trend',state.mode==='趋势图');
    if(state.mode==='条形图')plot.innerHTML=renderEndpointErrorChart({rows,label:`${state.service} 接口错误数 TOP10`});
    else if(state.mode==='趋势图')plot.innerHTML=renderTrend(rows);
    else plot.innerHTML=renderDataTable(rows.map(row=>({...row,status504:fmt(row.counts[0]),status503:fmt(row.counts[1]),status502:fmt(row.counts[2]),count:fmt(row.total)})),{actions:false,label:'接口错误统计',columns:[{title:'接口',key:'name',className:'ai-result-route-col'},{title:'504',key:'status504'},{title:'503',key:'status503'},{title:'502',key:'status502'},{title:'合计',key:'count'}]});
    const tabs=$$('.ai-results-chart .tab',root);
    tabs.forEach((tab,index)=>{tab.id=`ai-result-tab-${index}`;tab.setAttribute('aria-controls',plot.id);tab.setAttribute('aria-selected',String(tab.textContent===state.mode));tab.tabIndex=tab.textContent===state.mode?0:-1;});
    plot.setAttribute('aria-labelledby',tabs.find(tab=>tab.textContent===state.mode).id);
  }
  function renderResults(){
    const {rows,total,share}=snapshot();
    $('.ai-results-center > .ds-content-card-header > h3',root).textContent=state.title;
    const labels=state.fixture?[timeFormatRange(state.fixtureRange),'告警日志数量','TOP10','按照来源来做是','服务端口名称','告警日志数量','告警日志数量','按来源','告警日志数量']:[state.period,'告警日志数量','TOP10','按来源','服务端口名称',state.service,state.status];
    $('.ai-results-parsed',root).toggleAttribute('data-fixture',state.fixture);
    $('.ai-results-parsed',root).innerHTML=labels.map(tag).join('');
    $('.ai-results-source',root).innerHTML=catalogueCodeContainer({source:querySource(),highlightedLines:new Set(),label:'当前查询语句（本地示例）',lineNumbers:false,language:state.fixture?'html':'sql'});
    const metrics=state.fixture?[['错误总数','9087','','昨天下午13:00-18:00'],['主要接口占比','97.64','%','错误数最多的接口'],['错误总数','35','个','按错误数降序排列']]:[['错误总数',fmt(total),'',state.period],['主要接口占比',share,'%','错误数最多的接口'],['涉及接口',rows.length,'个','按错误数降序排列']];
    const metricStyles=['is-error','is-primary-share','is-interface-count'];
    $('.ai-results-metrics',root).innerHTML=metrics.map(([title,value,unit,detail],i)=>renderDataCard({title,value,unit,titleId:`result-metric-${i}`,node:['444:1567','444:1578','444:1589'][i],icon:'',className:`ai-results-metric ${metricStyles[i]}`,detail:`<span class="ai-results-metric-detail">${escapeHTML(detail)}</span>${btn('搜索',`metric-${i}`,'text-button text-right',true,'ai-results/d50af')}`})).join('');
    const distribution=$('.ai-results-mini-trend',root);
    dismissChartTooltipWithin(distribution);
    distribution.innerHTML=renderColumnChart({layout:'fixed-gap',tone:'red',height:128,rounded:true,samples:samples(),label:'告警数量时间分布（设计示例）'});
    $('.ai-results-observation .ds-info-bar p',root).textContent=state.fixture
      ?'昨天下午16:00–24:00之间有过多异常告警'
      :`${hourRange(hourlyShape.indexOf(Math.max(...hourlyShape)))} 异常告警较多`;
    renderPlot();renderHistory();
  }
  function readQuery(question,base){
    const query={...base,question,fixture:false,title:question.length>28?question.slice(0,28)+'…':question};
    query.service=question.match(/\b(payment|checkout|gateway)\b/i)?.[1]?.toLowerCase()||base.service;
    query.status=question.match(/\b(5xx|504|503|502)\b/i)?.[1]?.toLowerCase()||base.status;
    if(/24\s*小时|一天/.test(question))query.period='过去 24 小时';
    else if(/一小时|1\s*小时/.test(question))query.period='过去 1 小时';
    return query;
  }
  function showResult(query){Object.assign(state,query);renderResults();}
  function addReply(text,query,time=new Date()){
    const result=query?(query.fixture
      ?{title:'接口错误分析',query,service:'Payment',total:'1876'}
      :{title:query.title,query,service:query.service,total:snapshot(query).total}):null;
    state.messages.push({role:'assistant',text,time,status:'已生成结果',result});
    if(result){state.selectedResult=result;showResult(query);}
  }
  function generateResult(question,attachments,finish){
    if(typeof attachments==='function'){finish=attachments;attachments=[];}
    state.messages.push({role:'user',text:question,time:new Date(),attachments});
    state.busy=true;
    dismissChartTooltipWithin(resultsBody);
    renderMessages();
    if(!root.hidden)resultsPanel.scrollIntoView({block:'start',behavior:'instant'});
    timer=setTimeout(()=>{
      state.busy=false;
      selectQueryTab(queryTabs[0]);
      finish();
      renderMessages();
      if(!root.hidden)resultsPanel.scrollIntoView({block:'start',behavior:'instant'});
    },generationDuration);
  }
  function submitQuestion(question,attachments=[]){
    question=question.trim();if(!question||state.busy)return;
    const query=readQuery(question,state);
    // Keep only the query snapshot on a result, never the mutable conversation state.
    const next={question:query.question,title:query.title,service:query.service,period:query.period,status:query.status,mode:defaultQuery.mode,fixture:false};
    conversation.reset();
    generateResult(question,attachments,()=>{
      if(/昨天|对比/.test(question)){
        addReply('当前可查看本次查询的统计。昨日记录缺失，暂时无法对比同一时段。接入日志后可以按相同条件比较两个时段。');
        state.mode=defaultQuery.mode;
        renderPlot();
      }else {
        let reply=`已整理 ${next.service} 服务的错误统计。${summary(next)}图表已整理好，可以继续追问。`;
        if(/什么时候|趋势|开始/.test(question))reply='下午时段的错误数明显增加。可在「趋势图」中查看并对照发布时间继续排查。';
        if(/日志/.test(question)&&/504|charge/.test(question)){next.status='504';reply='已筛选 504 并展示接口统计。当前尚未连接原始日志，可先查看聚合统计。';}
        if(/处理方式|上游|超时配置/.test(question))reply='建议先检查高频错误接口的上游依赖与超时配置，再关联发布记录和 trace ID 验证原因。当前为示例分析。';
        addReply(reply,next);
      }
    });
  }
  function start(detail={}){
    clearTimeout(timer);conversation.reset();
    state={...defaultQuery,messages:[],busy:false,selectedResult:null};
    if(detail.question){
      const query=readQuery(detail.question,defaultQuery);
      generateResult(query.question,()=>{
        addReply(`已完成查询。${summary(query)}图表已整理好，可以继续追问。`,query);
      });
      return;
    }
    const switched=trendPreview;
    selectQueryTab(queryTabs[switched?1:0]);
    const first={...defaultQuery,question:'昨天下午的异常日志主要来自哪里',title:'接口错误分析',period:'昨天下午'};
    const today=timeDay(new Date());
    const current=switched?{...defaultQuery,mode:'趋势图'}:defaultQuery;
    for(const [query,daysAgo] of [[first,1],[current,2]]){
      const start=new Date(today);
      start.setDate(start.getDate()-daysAgo);
      start.setHours(13);
      const end=new Date(start);
      end.setHours(18);
      const time=new Date(start);
      time.setHours(9,14);
      const question=daysAgo===2?'这里是对话内容'.repeat(3)+'这':query.question;
      state.messages.push({role:'user',text:question,time});
      addReply('这里是输出的内容'.repeat(11),{...query,fixtureRange:{start,end}},time);
    }
    renderMessages({showLatestTurn:true});
  }
  $$('.ds-info-bar',root).forEach((bar,index)=>wireInfoBar(bar,{onAction:()=>conversation.requestFollowup(index===2?'查询异常时段的发布记录':recommendations[0])}));
  root.addEventListener('click',event=>{
    const tab=event.target.closest('.tab');
    if(tab?.closest('.ai-results-chart')){state.mode=tab.textContent;renderPlot();return;}
    if(tab?.closest('.ai-results-query')){
      selectQueryTab(tab);
      return;
    }
    const action=event.target.closest('[data-result-action]')?.dataset.resultAction;
    if(action==='previous'||action==='next'){
      const history=resultHistory(),index=history.indexOf(state.selectedResult)+(action==='next'?1:-1);
      if(history[index])selectResult(history[index],{scrollConversation:true});return;
    }
    if(action?.startsWith('follow-'))conversation.setDraft(suggestions[Number(action.slice(7))]);
    if(action?.startsWith('metric-')){
      state.mode='表格';renderPlot();$('.ai-results-chart',root).scrollIntoView({block:'center',behavior:'smooth'});$('.ai-results-chart .tab[aria-selected="true"]',root).focus({preventScroll:true});
    }
  });
  $$('.tabs',root).forEach(tablist=>{
    tablist.addEventListener('keydown',event=>{
      const tabs=$$('.tab',tablist),index=tabs.indexOf(document.activeElement);let next;
      if(event.key==='ArrowRight')next=(index+1)%tabs.length;if(event.key==='ArrowLeft')next=(index-1+tabs.length)%tabs.length;
      if(event.key==='Home')next=0;if(event.key==='End')next=tabs.length-1;
      if(next!==undefined){event.preventDefault();tabs[next].click();tabs[next].focus();}
    });
  });
  document.addEventListener('aichatquery',event=>{showContentView('ai-results');start(event.detail);});
  start();
})();
