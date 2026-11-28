'use strict';

// The payment incident is the local investigation sample shown in the overview design.
const paymentInvestigationExample={
  evidence:[
    {label:'图表证据M-001',icon:'icons/0f0cc',detail:'5XX 错误率在 14:07 超过 5% 告警阈值，较约 0.3% 的基线升至 12.8%。',...paymentEvidenceDetails['M-001']},
    {label:'日志证据S-002',icon:'icons/9f8d3',detail:'各服务间网络 span P95 约 8ms，部署前后无明显变化。'},
    {label:'图表证据M-002',icon:'icons/0f0cc',detail:'P95 延迟由 210 ms 升至 3,410 ms，与 5XX 错误率同步上升。',...paymentEvidenceDetails['M-002']},
    {label:'变更证据 D-001',kind:'deployment',icon:'icons/71c8d',detail:'14:02:18 部署 V2.8.6（流水线 #4471），db.pool.max 由 30 调为 5。'},
    {label:'网关证据D-002',icon:'icons/71c8d',detail:'checkout-api 下游重试升至 1,910 次/分。'},
    {label:'图表证据M-003',icon:'icons/0f0cc',detail:'payments-db CPU 为 33%，处于正常范围。'},
    {label:'日志证据S-003',icon:'icons/9f8d3',detail:'同批发布还有一项回执模板变更，当前样本中未发现与超时关联。'},
    {label:'网关证据D-003',icon:'icons/71c8d',detail:'orders-service 和 psp-gateway 在调查窗口内状态正常。'},
    {label:'链路证据 T-001',icon:'icons/71c8d',detail:'14:09:58 的代表请求在获取数据库连接时等待 3,000 ms，支付服务随后返回 HTTP 503。',...paymentEvidenceDetails['T-001']},
    {label:'链路证据 T-002',icon:'icons/71c8d',detail:'部署后连接获取中位耗时从 4 ms 升至 2,810 ms，13.1% 的请求达到 3,000 ms 超时上限。',...paymentEvidenceDetails['T-002']},
    {label:'日志证据 L-001',icon:'icons/9f8d3',detail:'ConnectionAcquireTimeout 首次出现于 14:03:06，截至 14:12 升至 415 次/分。',...paymentEvidenceDetails['L-001']},
    {label:'日志证据 L-002',icon:'icons/9f8d3',detail:'启动日志确认 maximumPoolSize=5。之后活跃连接持续为 5，空闲为 0，等待数升至 187。',...paymentEvidenceDetails['L-002']},
    {label:'图表证据 M-006',icon:'icons/0f0cc',detail:'配置生效后，连接池可用连接降至 0，等待请求数与 5XX 错误率同步上升。'},
    {label:'图表证据 M-005',icon:'icons/0f0cc',detail:'数据库查询 P95 维持在基线附近，慢查询数量未在调查窗口内上升。'}
  ],
  evidenceOrder:[0,3,2,9,10,11,1,4,5,6,7,8,12,13],
  hypotheses:[
    {
      shortTitle:'支付服务连接池配置变更',
      title:'14:02 部署 v2.8.6 把 db.pool.max 从 30 调为 5，连接池耗尽导致获取连接超时',
      evidence:[3,8,9,10,11,12],
      checks:[true,true,true,true],
      next:'恢复 db.pool.max = 30 后，观察错误率与 ConnectionAcquireTimeout 是否回落（需审批）。',
      updatedAt:'14:12:00'
    },
    {
      shortTitle:'数据库负载与慢查询',
      title:'数据库负载增长或慢查询导致连接等待',
      evidence:[],against:[5,13],ruledOut:true,updatedAt:'14:11:36'
    },
    {
      shortTitle:'上游集中重试',
      title:'checkout-api 的集中重试放大了 payment-service 的调用压力',
      evidence:[4,2],
      next:'对齐上游重试量与连接池等待曲线，核对重试升高的时间和影响范围。',
      updatedAt:'14:11:48'
    }
  ],
  advice:'核查连接池等待与获取超时日志，评估将 db.pool.max 恢复至发布前配置。变更后持续观察 5XX 错误率、P95 延迟和上游重试量。'
};

const investigationTimeOffsets=[0,2.5,4.6,6.8,8.4,10.8,12.6,14.1,15.9,16.8,17,18,19,20.3,21.6,23,24,25.3,26.2,27.5,29,30.6,32.3,33.8,35.6,37.1,38.4,40];

const investigationTrendCharts=[
  {
    title:'5XX错误率',axisTitle:'错误率',node:'722:11802',tone:'orange',unit:'%',maximum:16,
    threshold:{value:5,label:'阈值 5%'},
    values:[.28,.35,.29,.33,.24,.32,.30,.35,.23,.31,.38,.56,.88,1.52,2.35,3.70,4.62,6.6,9.65,12.35,13.08,12.60,12.89,12.55,12.98,12.68,12.93,12.80]
  },
  {
    title:'P95延迟',axisTitle:'延迟 (ms)',node:'722:12058',tone:'purple',unit:'ms',maximum:4000,
    threshold:{value:1000,label:'阈值 1000ms'},
    values:[208,222,201,217,193,212,222,198,218,216,233,280,344,475,655,970,1300,1770,2510,3100,3440,3310,3380,3300,3480,3360,3450,3410]
  }
];

const investigationServiceProfiles={
  '身份与访问':{service:'identity-gateway',upstream:'admin-console',dependencies:['auth-service','directory-service','audit-stream'],metrics:[.7,310]},
  '终端防护':{service:'endpoint-defense',upstream:'endpoint-agent',dependencies:['policy-service','event-ingest','alert-service'],metrics:[1.2,420]},
  '运维审计':{service:'ops-audit',upstream:'ops-console',dependencies:['session-service','audit-stream','log-store'],metrics:[.9,405]},
  '网络监测':{service:'network-monitor',upstream:'traffic-collector',dependencies:['flow-processor','metrics-store','alert-service'],metrics:[1.4,520]},
  '邮件安全':{service:'mail-gateway',upstream:'mail-relay',dependencies:['mail-scanner','quarantine-store','audit-stream'],metrics:[.6,630]},
  '目录服务':{service:'directory-service',upstream:'directory-gateway',dependencies:['directory-store','query-cache','audit-stream'],metrics:[1.1,460]},
  '配置审计':{service:'config-audit',upstream:'config-console',dependencies:['policy-service','config-store','audit-stream'],metrics:[.8,380]}
};

function investigationTelemetry(record) {
  if(record.techniqueId==='T1059')return {
    service:'payment-service',upstream:'checkout-api',upstreamStatus:'下游重试升高',link:'重试 1,910 次/分',
    status:'5XX 12.9%',tone:'red',dependencies:[
      ['payments-db','CPU 33% · 正常'],['orders-service','正常'],['psp-gateway','正常']
    ],charts:investigationTrendCharts
  };
  const {service,upstream,dependencies,metrics}=investigationServiceProfiles[record.category];
  const fluctuations=[.6,.56,.68,.63,.61,.58,.68,.73,.66,.71,.72,.78,.65,.72,.86,.8,.88,.96,1.16,1.07,.96,1.04,.91,.99,1.08,.96,1.03,1];
  const charts=investigationTrendCharts.map((chart,i)=>({
    ...chart,
    values:fluctuations.map(factor=>Number((metrics[i]*factor).toFixed(i===0?2:0)))
  }));
  return {
    service,upstream,upstreamStatus:'调用方',link:'服务调用',
    status:record.name,tone:record.risk.color==='green'?'':record.risk.color,
    dependencies:dependencies.map(name=>[name,'正常']),charts,sample:true
  };
}

function renderInvestigationTrend({title,axisTitle,node,tone,unit,maximum,threshold,values}) {
  const yUnit=unit==='%'?unit:'';
  const xLabels=['13:50','14:00','14:10','14:20','14:30'];
  const yLabels=Array.from({length:5},(_,i)=>`${maximum*(4-i)/4}${yUnit}`);
  const body=renderMultiAreaChart({
    title:axisTitle,label:`${title}趋势，${threshold.label}`,xLabels,yLabels,maximum,threshold,linear:true,solidFill:true,
    series:[{tone,values,positions:investigationTimeOffsets.map(offset=>offset/40)}]
  });
  const value=values.at(-1);
  return catalogueContentCard({
    title,node,className:'investigation-chart-card',
    actions:`<strong class="investigation-chart-value"${value>=threshold.value?' data-above-threshold':''}>${value}${unit}</strong>`,body
  });
}

function renderInvestigationDependencies({service,upstream,upstreamStatus,link,status,tone,dependencies,sample},tag) {
  const node=(name,status,tone)=>`<div class="investigation-service" data-tone="${tone}"><strong>${escapeHTML(name)}</strong>${tag(status,tone)}</div>`;
  const relationship=`${upstream} 调用 ${service}，后者依赖 ${dependencies.map(([name])=>name).join('、')}`;
  return catalogueContentCard({
    title:'服务依赖与影响',node:'731:2355',
    actions:`<span class="investigation-card-meta">${escapeHTML(service)} 及直接依赖</span>`,
    body:`<div class="investigation-dependencies" role="group" aria-label="${escapeHTML(relationship)}">
      ${node(upstream,upstreamStatus,sample?'':'yellow')}
      <div class="investigation-retry${sample?' is-neutral':''}"><span class="investigation-down-arrow" aria-hidden="true"></span><span>${escapeHTML(link)}</span></div>
      ${node(service,status,tone)}
      <div class="investigation-branch" aria-hidden="true">${dependencies.map(()=>'<span class="investigation-down-arrow"></span>').join('')}</div>
      <div class="investigation-service-set">${dependencies.map(([name,state])=>node(name,state,'green')).join('')}</div>
    </div>`
  });
}

function reportDetailButton(label,title=label) {
  return catalogueButton({...sections.find(section=>section.id==='text-icon'),title,label},false,true,{demo:false});
}

function renderInvestigationOverview({example,telemetry,evidence,available,hypotheses,evidenceButton,tag,summary}) {
  const evidenceList=`<ul class="investigation-info-bars investigation-evidence-list" role="list" aria-label="证据列表" data-node-id="736:2816">
    ${available.slice(0,6).map(id=>`<li>${renderInfoBar(evidence[id].detail,{
      leading:specimenAsset(evidence[id].icon,'icon-input'),
      actions:evidenceButton(id,'overview'),node:'736:2783'
    })}</li>`).join('')}
  </ul>`;
  const hypothesisList=`<ul class="investigation-info-bars investigation-hypothesis-list" role="list" aria-label="由证据得出的假设" data-node-id="736:3355">
    ${hypotheses.map(({title},index)=>{
      const letter=reportHypothesisLetter(index);
      return `<li><span class="visually-hidden">假设 ${letter}</span>${renderInfoBar(title,{
        tone:'blue',leading:letter,node:'736:3339'
      })}</li>`;
    }).join('')}
  </ul>`;
  const reviewButton=(target,label)=>catalogueButton({title:label,label,type:'regular'},false,true,{demo:false})
    .replace('<button ',`<button data-report-destination="${target}" `);
  const supported=hypotheses.filter(hasCompleteHypothesisEvidence).length;
  const banner=renderInfoBar(supported?`结论待审查：${supported} 条假设有证据支持`:'结论待审查：请核对调查证据',{
    tone:'yellow',iconAsset:'icons/todo',node:'722:11608',
    actions:reviewButton('actions','查看处置建议R-001')+reviewButton('evidence','核对证据')
  });
  const evidenceCard=catalogueContentCard({
    title:'证据列表',node:'717:11510',actions:`<span class="investigation-card-meta">${available.length}条证据</span>`,body:evidenceList
  });
  const hypothesesCard=catalogueContentCard({
    title:'由证据得出的假设',node:'722:12139',actions:reportDetailButton('查看详情').replace('<button ','<button data-report-destination="hypotheses" '),
    body:hypothesisList
  });
  return `<div class="investigation-overview-content" data-node-id="717:10988">
    ${banner}
    <div class="investigation-overview-grid">
      <div class="investigation-overview-column">${evidenceCard}${renderInvestigationDependencies(telemetry,tag)}</div>
      <div class="investigation-overview-column">${telemetry.charts.map(renderInvestigationTrend).join('')}${hypothesesCard}
        ${example?'':catalogueContentCard({title:'调查摘要',actions:'',body:summary})}</div>
    </div>
  </div>`;
}
