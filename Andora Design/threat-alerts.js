'use strict';

const threatRisks=[
  {value:'high',label:'高风险',color:'red'},
  {value:'medium',label:'中风险',color:'yellow'},
  {value:'low',label:'低风险',color:'green'}
];
const threatRiskOptions=[{value:'all',label:'全部',checked:true},...threatRisks];
const threatStatuses=[
  {value:'all',label:'全部',checked:true},
  {value:'pending-analysis',label:'待分析'},
  {value:'unsuccessful',label:'未成功'},
  {value:'successful',label:'成功'},
  {value:'false-positive',label:'误报'},
  {value:'pending',label:'待处理'},
  {value:'processed',label:'已处理'}
];
const defaultThreatStatus=threatStatuses.find(status=>status.checked).value;

// Enterprise ATT&CK labels and IDs. Alerts and affected assets are synthetic.
const threatTactics=[
  {id:'TA0001',label:'初始访问',techniques:[
    ['T1078','有效账户','身份网关'],
    ['T1566','钓鱼','邮件网关']
  ]},
  {id:'TA0002',label:'执行',techniques:[
    ['T1059','命令与脚本解释器','办公终端'],
    ['T1204','用户执行','办公终端']
  ]},
  {id:'TA0006',label:'凭据访问',techniques:[
    ['T1110','暴力破解','身份网关'],
    ['T1003','操作系统凭据转储','办公终端']
  ]},
  {id:'TA0007',label:'发现',techniques:[
    ['T1046','网络服务发现','业务网段'],
    ['T1087','账户发现','目录服务']
  ]},
  {id:'TA0008',label:'横向移动',techniques:[
    ['T1021','远程服务','运维节点'],
    ['T1570','横向工具传输','业务主机']
  ]}
];
const threatTechniqueOptions=threatTactics.map(tactic=>({label:tactic.label,
  children:tactic.techniques.map(([id,name])=>({value:id,label:`${id} · ${name}`,tagLabel:id}))
}));
const threatColumns=[
  {title:'名称',key:'name',truncate:true},
  {title:'分类',key:'category',truncate:true},
  {title:'内容',key:'description',truncate:true},
  {title:'状态',className:'threat-risk-col',render:row=>row.tag}
];
function threatRowActions(row) {
  return [['details','查看详情'],['investigate','问小易']].map(([action,label])=>
    `<button type="button" class="table-action" data-table-action="${action}" aria-label="${label}，${escapeHTML(row.name)}">${label}</button>`).join('');
}
const threatEmptyLabel='暂无内容';
const threatEmptyContent=`<div class="threat-empty-state">${renderEmptyArtwork('content')}<span>${threatEmptyLabel}</span></div>`;

function sampleThreatAlerts() {
  const statusesByValue=new Map(threatStatuses.map(status=>[status.value,status.label]));
  const risksByValue=new Map(threatRisks.map(risk=>[risk.value,risk]));
  const outcomes=['unsuccessful','successful','false-positive','pending','processed'];
  const scenarios=[
    ['T1110','登录失败波动','身份与访问','同一账号短时出现多次登录失败','low'],
    ['T1078','异常账号登录','身份与访问','陌生设备在非工作时段登录管理账号','high'],
    ['T1566','疑似钓鱼邮件','邮件安全','邮件网关隔离含可疑链接的邮件','medium'],
    ['T1003','凭据访问告警','终端防护','终端阻止未授权进程访问凭据存储','high'],
    ['T1046','服务访问异常','网络监测','同一来源短时访问多个内部服务','low'],
    ['T1059','异常脚本执行','终端防护','终端发现未经登记的脚本进程','medium'],
    ['T1087','目录查询激增','目录服务','服务账号的目录查询偏离日常基线','low'],
    ['T1021','非例行远程会话','运维审计','办公网段出现未登记的远程会话','medium'],
    ['T1570','主机文件传输','网络监测','业务主机之间出现异常文件传输','medium'],
    ['T1204','可疑附件打开','终端防护','终端记录到外部邮件附件被打开','medium'],
    ['','访问策略变更','配置审计','应用网关记录一项白名单变更','low'],
    ['','外联流量波动','网络监测','业务主机外联流量短时超出基线','low'],
    ['','非例行任务启动','运维审计','定时任务在维护时段外启动','low']
  ];
  return Array.from({length:6},(_,batch)=>scenarios.map(([techniqueId,name,category,description,risk],index)=>{
    const tactic=threatTactics.find(t=>t.techniques.some(([id])=>id===techniqueId));
    const technique=tactic?.techniques.find(([id])=>id===techniqueId);
    const status=batch===0?'pending-analysis':outcomes[(batch+index)%outcomes.length];
    const id=`AL-${String(batch*scenarios.length+index+1).padStart(5,'0')}`;
    return {id,name,category,description,risk:risksByValue.get(risk),status,statusLabel:statusesByValue.get(status),
      techniqueId,technique:technique?`${techniqueId} · ${technique[1]}`:'待确认',stage:tactic?.label??'待确认',
      asset:`${technique?.[2]??category} ${String(batch+1).padStart(2,'0')}`};
  })).flat();
}

function renderThreatAlerts() {
  const button=(type,label,icon,primary=false)=>`<button type="${type}" class="button left-icon specimen-button${primary?' primary':''}">${specimenAsset(`table-bulk/${icon}`,primary?'color-ff':'icon-input')}${label}</button>`;
  return `<div class="content-stack" data-node-id="380:2709">
    <div class="threat-filter-row" data-node-id="380:3575"><strong>威胁等级</strong>
      ${renderRiskFilter(threatRiskOptions.map(risk=>({...risk,count:0})),{name:'threat-risk',label:'威胁等级',horizontal:true,node:'476:1632'})}
    </div>
    <div class="threat-filter-row" data-node-id="380:3046"><strong>威胁状态</strong>
      ${renderTopFilters(threatStatuses.map(status=>({...status,count:0})),{label:'威胁状态',node:'380:3093'})}
    </div>
  </div>
  <div class="content-block" data-node-id="381:3579">
    <form class="threat-search" aria-label="搜索威胁告警" data-node-id="381:3580">
      ${catalogueField('input',false,{id:'threat-id',label:'威胁ID',placeholder:'请输入威胁ID'})}
      ${catalogueField('input',false,{id:'threat-name',label:'威胁名称',placeholder:'请输入威胁名称'})}
      ${selectControl('threat-technique','MITRE ATT&CK',false,{placeholder:'请选择MITRE ATT&CK',multiple:true})}
      ${selectControl('threat-stage','威胁阶段',false,{placeholder:'请选择威胁阶段'})}
      ${button('reset','重置','ae0b3')}${button('submit','搜索','c383a',true)}
    </form>
    <div class="threat-table">${renderDataTable([],{label:'威胁告警列表',columns:threatColumns,node:'381:3811',actions:threatRowActions,emptyContent:threatEmptyContent})}</div>
    <span class="visually-hidden threat-table-status" role="status"></span>
    <div class="threat-pagination" hidden>${renderPagination('threat-page-size',{node:'381:4292',label:'威胁告警分页'})}</div>
  </div>`;
}

function wireThreatAlerts(root) {
  const records=sampleThreatAlerts();
  const form=root.querySelector('.threat-search');
  const idInput=form.querySelector('#threat-id'),nameInput=form.querySelector('#threat-name');
  const technique=createSelect(form.querySelector('[data-select="threat-technique"]'),{label:'MITRE ATT&CK',variant:'cascade-multiple',options:threatTechniqueOptions});
  const stage=createSelect(form.querySelector('[data-select="threat-stage"]'),{label:'威胁阶段',options:threatTactics.map(tactic=>tactic.label)});
  const riskFilter=root.querySelector('.ds-risk-filter');
  const statusFilter=root.querySelector('[data-top-filters]');
  const statusControl=wireTopFilters(statusFilter);
  const table=root.querySelector('.threat-table');
  const body=table.querySelector('tbody');
  const columnCount=table.querySelector('thead tr').cells.length;
  const tableStatus=root.querySelector('.threat-table-status');
  const paginationRegion=root.querySelector('.threat-pagination');
  const pagination=paginationRegion.querySelector('.ds-pagination');
  const pager=createPagination(pagination,{totalItems:0,pageSize:20});
  const download=document.createElement('button');
  download.type='button';download.className='button left-icon specimen-button';
  download.dataset.nodeId='381:3599';
  download.innerHTML=`${specimenAsset('table-bulk/c4642','icon-input')}下载当前数据`;
  const reports=new Map();
  let filters={},filtered=[],current=[],refreshTimer;

  function refreshRows() {
    const {start,end}=pager.getState();
    const next=filtered.slice(Math.max(0,start-1),end);
    clearTimeout(refreshTimer);
    table.setAttribute('aria-busy','true');
    tableStatus.textContent='正在加载告警';
    download.disabled=true;
    paginationRegion.hidden=!current.length||!next.length;
    body.innerHTML=renderDataTableSkeleton(Math.max(1,body.rows.length>1?body.rows.length:next.length),columnCount);

    // The list uses local data. Keep the loading state visible for the preview.
    refreshTimer=setTimeout(()=>{
      current=next;
      body.innerHTML=renderDataTableRows(current.map(record=>({
        ...record,tag:catalogueTag(catalogueTagVariants.find(variant=>variant.color===record.risk.color),false,{label:record.risk.label})
      })),threatColumns,{actions:threatRowActions,emptyContent:threatEmptyContent});
      table.removeAttribute('aria-busy');
      const hasRows=current.length>0;
      tableStatus.textContent=hasRows?`已加载 ${current.length} 条告警`:threatEmptyLabel;
      download.disabled=!hasRows;
      paginationRegion.hidden=!hasRows;
    },420);
  }

  function update(resetPage=true) {
    const risk=riskFilter.querySelector('input:checked').value;
    const status=statusFilter.querySelector('[aria-checked="true"]').dataset.filterValue;
    const matches=records.filter(record=>
      (!filters.id||record.id.toLowerCase().includes(filters.id))&&(!filters.name||record.name.includes(filters.name))&&
      (!filters.techniques?.length||filters.techniques.includes(record.techniqueId))&&(!filters.stage||record.stage===filters.stage));
    const matchesStatus=record=>status==='all'||record.status===status;
    const byRisk=risk==='all'?matches:matches.filter(record=>record.risk.value===risk);
    filtered=byRisk.filter(matchesStatus);
    const byStatus=matches.filter(matchesStatus);
    riskFilter.querySelectorAll('input').forEach(input=>{
      const count=input.value==='all'?byStatus.length:byStatus.filter(record=>record.risk.value===input.value).length;
      input.closest('label').querySelector('.ds-risk-count').textContent=count;
    });
    statusFilter.querySelectorAll('[data-filter-value]').forEach(button=>{
      const value=button.dataset.filterValue;
      button.querySelector('.ds-top-filter-count').textContent=value==='all'?byRisk.length:byRisk.filter(record=>record.status===value).length;
    });
    pager.setTotalItems(filtered.length);
    if(resetPage&&pager.getState().page!==1)pager.setPage(1);
    else refreshRows();
  }

  riskFilter.addEventListener('change',()=>update());
  statusFilter.addEventListener('topfilterchange',()=>update());
  pagination.addEventListener('paginationchange',refreshRows);
  form.addEventListener('submit',event=>{
    event.preventDefault();
    filters={id:idInput.value.trim().toLowerCase(),name:nameInput.value.trim(),techniques:technique.getValue(),stage:stage.getValue()};
    update();
  });
  form.addEventListener('reset',event=>{
    event.preventDefault();
    for(const input of [idInput,nameInput]){input.value='';input.dispatchEvent(new Event('input',{bubbles:true}));}
    technique.reset();stage.reset();
    riskFilter.querySelectorAll('input').forEach(input=>{input.checked=input.defaultChecked;});
    statusControl.setValue(defaultThreatStatus);
    filters={};update();
  });
  table.addEventListener('click',event=>{
    const button=event.target.closest('[data-table-action]');
    if(!button)return;
    const record=current.find(row=>row.id===button.closest('tr').dataset.row);
    if(!record)return;
    if(button.dataset.tableAction==='investigate'){
      openThreatInvestigation(record,report=>{reports.set(record.id,report);showThreatReport(report);});
    }else if(reports.has(record.id)){
      showThreatReport(reports.get(record.id));
    }else{
      showTableDetails([['威胁 ID',record.id],['威胁名称',record.name],['MITRE ATT&CK',record.technique],['威胁阶段',record.stage],['威胁等级',record.risk.label],['威胁状态',record.statusLabel],['涉及资产',record.asset],['告警摘要',record.description]]);
    }
  });
  download.addEventListener('click',()=>downloadTableCsv([
    ['威胁 ID','威胁名称','MITRE ATT&CK','威胁阶段','威胁等级','威胁状态','涉及资产','告警摘要'],
    ...current.map(row=>[row.id,row.name,row.technique,row.stage,row.risk.label,row.statusLabel,row.asset,row.description])
  ],'威胁告警.csv'));
  window.pageLayout.registerView('threat-alerts',{items:[{label:'威胁告警'},{label:'告警列表'}],actions:download});
  if(root.hidden){
    const firstVisit=new MutationObserver(()=>{
      if(root.hidden)return;
      firstVisit.disconnect();
      update();
    });
    firstVisit.observe(root,{attributes:true,attributeFilter:['hidden']});
  }else{
    window.pageLayout.showView('threat-alerts');
    update();
  }
}

document.addEventListener('DOMContentLoaded',()=>wireThreatAlerts(document.getElementById('threat-alerts-view')));
