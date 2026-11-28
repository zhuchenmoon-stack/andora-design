'use strict';
// 页面示例 · 日志分发。所有控件均来自组件库的渲染函数，本文件只负责组合与示例数据。
const logDistStatuses=[
  {value:'all',label:'全部',checked:true},
  {value:'running',label:'运行中'},
  {value:'paused',label:'已暂停'},
  {value:'error',label:'异常'}
];
const logDistStatusLabels=Object.fromEntries(logDistStatuses.map(status=>[status.value,status.label]));
const logDistStatusTones={running:'green',paused:'',error:'red'};
const logDistSources=['应用日志','网关日志','安全日志','审计日志','系统日志'];
const logDistTargets=['Kafka','Elasticsearch','S3 对象存储','Syslog','HTTP Webhook'];
const logDistEmptyLabel='暂无分发任务';
const logDistEmptyContent=`<div class="log-dist-empty">${renderEmptyArtwork('content')}<span>${logDistEmptyLabel}</span></div>`;

// Synthetic preview data; not connected to a distribution service.
const logDistRanges={
  today:{label:'今日',volume:'1.28 亿',failed:23,samples:[212,186,164,150,142,158,204,286,352,398,420,436,418,402,426,448,462,440,398,356,318,284,256,232]
    .map((value,hour)=>({value,height:value,label:String(hour).padStart(2,'0'),time:`${String(hour).padStart(2,'0')}:00`,highlight:hour>=14&&hour<=17}))},
  week:{label:'本周',volume:'8.94 亿',failed:131,samples:[2860,3012,2944,3120,3236,2018,1876]
    .map((value,index)=>{const day=`11-${21+index}`;return {value,height:value,label:day,time:day,highlight:index===6};})}
};

function sampleLogDistributions() {
  return [
    ['网关访问日志实时分发','网关日志','Kafka','kafka-01:9092 / gateway-access','running',46210933],
    ['订单服务日志归档','应用日志','S3 对象存储','s3://andora-archive/order/','running',18342105],
    ['安全告警推送 SIEM','安全日志','Syslog','10.12.0.18:514','error',0],
    ['支付链路检索索引','应用日志','Elasticsearch','es-cluster-02 / pay-*','running',9820417],
    ['审计日志合规留存','审计日志','S3 对象存储','s3://andora-audit/2026/','running',2310582],
    ['主机系统日志汇聚','系统日志','Kafka','kafka-02:9092 / host-syslog','paused',0],
    ['登录异常回调','安全日志','HTTP Webhook','https://hooks.example.com/login','running',86214],
    ['CDN 访问日志分析','网关日志','Elasticsearch','es-cluster-01 / cdn-*','running',27106338],
    ['库存服务调试日志','应用日志','Kafka','kafka-01:9092 / stock-debug','paused',0],
    ['数据库慢查询告警','系统日志','HTTP Webhook','https://hooks.example.com/slow-sql','error',1204],
    ['运维操作审计同步','审计日志','Syslog','10.12.0.21:514','running',418230],
    ['用户行为埋点分发','应用日志','Kafka','kafka-03:9092 / user-events','running',21480916],
    ['WAF 拦截日志备份','安全日志','S3 对象存储','s3://andora-waf/backup/','running',1630447],
    ['容器标准输出采集','系统日志','Elasticsearch','es-cluster-02 / k8s-stdout-*','paused',0]
  ].map(([name,source,targetType,address,status,volume],index)=>({
    id:`LD-${String(index+1).padStart(4,'0')}`,name,source,targetType,address,status,volume,filter:'',enabled:status!=='paused'
  }));
}

function logDistStatusTag(record) {
  const variant=catalogueTagVariants.find(item=>item.color===logDistStatusTones[record.status]);
  return catalogueTag(variant,false,{label:logDistStatusLabels[record.status]});
}

const logDistColumns=[
  {title:'任务名称',key:'name',className:'log-dist-name-col',truncate:true},
  {title:'日志来源',key:'source',className:'log-dist-source-col'},
  {title:'分发目标',key:'targetLabel',className:'log-dist-target-col',truncate:true},
  {title:'今日分发量',key:'volumeLabel',className:'log-dist-volume-col'},
  {title:'状态',className:'log-dist-status-col',render:row=>logDistStatusTag(row)},
  {title:'启用',className:'log-dist-switch-col',render:row=>catalogueSwitch(row.enabled,false,{label:`启用${row.name}`})}
];

function logDistRowActions(row) {
  return [['edit','编辑',''],['delete','删除',' danger']].map(([action,label,tone])=>
    `<button type="button" class="table-action${tone}" data-table-action="${action}" aria-label="${label}，${escapeHTML(row.name)}">${label}</button>`).join('');
}

function renderLogDistribution() {
  const button=(type,label,icon,primary=false)=>`<button type="${type}" class="button left-icon specimen-button${primary?' primary':''}">${specimenAsset(`table-bulk/${icon}`,primary?'color-ff':'icon-input')}${label}</button>`;
  const overview=catalogueContentCard({
    title:'分发概览',titleId:'log-dist-overview-title',className:'log-dist-overview',
    actions:catalogueTabs({labels:['今日','本周'],label:'分发概览时间范围',small:true}),
    body:'<div class="log-dist-summary" role="group" aria-label="分发概览数据"></div><div class="log-dist-chart"></div>'
  });
  return `${overview}
  <div class="log-dist-alert" hidden></div>
  <div class="content-block">
    <div class="log-dist-filter-row"><strong>任务状态</strong>
      ${renderTopFilters(logDistStatuses.map(status=>({...status,count:0})),{label:'任务状态'})}
    </div>
    <form class="log-dist-search" aria-label="搜索分发任务">
      ${catalogueField('input',false,{id:'log-dist-keyword',label:'任务名称或 ID',placeholder:'请输入任务名称或 ID'})}
      ${selectControl('log-dist-source-filter','日志来源',false,{placeholder:'请选择日志来源'})}
      ${selectControl('log-dist-target-filter','目标类型',false,{placeholder:'请选择目标类型'})}
      ${button('reset','重置','ae0b3')}${button('submit','搜索','c383a',true)}
    </form>
    <div class="log-dist-table">${renderDataTable([],{label:'日志分发任务列表',columns:logDistColumns,actions:logDistRowActions,emptyContent:logDistEmptyContent})}</div>
    <span class="visually-hidden log-dist-table-status" role="status"></span>
    <div class="log-dist-pagination" hidden>${renderPagination('log-dist-page-size',{label:'日志分发分页'})}</div>
  </div>`;
}

function renderLogDistributionForm() {
  const field=(id,label,content,required=true)=>formExampleRow(id,label,content,{required});
  return `<form id="log-dist-form" class="ds-drawer-form" aria-label="分发任务表单" novalidate>
    ${field('log-dist-name','任务名称',catalogueField('input',false,{id:'log-dist-name',label:'任务名称',placeholder:'请输入任务名称',required:true}))}
    ${field('log-dist-source-trigger','日志来源',selectControl('log-dist-source','日志来源',false,{placeholder:'请选择日志来源',triggerId:'log-dist-source-trigger'}))}
    ${field('log-dist-target-trigger','目标类型',selectControl('log-dist-target','目标类型',false,{placeholder:'请选择目标类型',triggerId:'log-dist-target-trigger'}))}
    ${field('log-dist-address','目标地址',catalogueField('input',false,{id:'log-dist-address',label:'目标地址',placeholder:'如 kafka-01:9092 / topic',required:true}))}
    ${field('log-dist-filter','过滤条件',catalogueField('textarea',false,{id:'log-dist-filter',label:'过滤条件',placeholder:'如 level:ERROR AND service:order，留空表示分发全部日志'}),false)}
    ${field('log-dist-enabled','启用',`<div class="form-example-switch">${catalogueSwitch(true,false,{id:'log-dist-enabled',label:'启用分发任务'})}<label for="log-dist-enabled">保存后立即开始分发</label></div>`,false)}
  </form>`;
}

function wireLogDistribution(root) {
  const records=sampleLogDistributions();
  const form=$('.log-dist-search',root);
  const keyword=$('#log-dist-keyword',form);
  const sourceFilter=createSelect($('[data-select="log-dist-source-filter"]',form),{label:'日志来源',options:logDistSources});
  const targetFilter=createSelect($('[data-select="log-dist-target-filter"]',form),{label:'目标类型',options:logDistTargets});
  const statusFilter=$('[data-top-filters]',root);
  const statusControl=wireTopFilters(statusFilter);
  const table=$('.log-dist-table',root);
  const body=$('tbody',table);
  const columnCount=$('thead tr',table).cells.length;
  const tableStatus=$('.log-dist-table-status',root);
  const paginationRegion=$('.log-dist-pagination',root);
  const pagination=$('.ds-pagination',paginationRegion);
  const pager=createPagination(pagination,{totalItems:0,pageSize:10,pageSizes:[10,20,50]});
  const alertRegion=$('.log-dist-alert',root);
  const summary=$('.log-dist-summary',root);
  const chart=$('.log-dist-chart',root);
  const rangeTabs=$('.log-dist-overview .tabs',root);
  const statusColumn=logDistColumns.findIndex(column=>column.className==='log-dist-status-col');
  let filters={},filtered=[],current=[],range='today',refreshTimer,sequence=records.length;

  const decorate=record=>({...record,
    targetLabel:`${record.targetType} · ${record.address}`,
    volumeLabel:record.volume.toLocaleString('zh-CN')});

  function renderSummary() {
    const data=logDistRanges[range];
    const running=records.filter(record=>record.status==='running').length;
    summary.innerHTML=[
      renderSmallValue(String(records.length),'分发任务',{tone:'none'}),
      renderSmallValue(String(running),'运行中',{tone:'none'}),
      renderSmallValue(data.volume,`${data.label}分发日志（条）`,{tone:'none'}),
      renderSmallValue(String(data.failed),`${data.label}失败批次`,{tone:'danger'})
    ].join('');
  }
  function renderChart() {
    const data=logDistRanges[range];
    chart.innerHTML=renderColumnChart({layout:'fixed-gap',tone:'blue',rounded:true,height:140,samples:data.samples,
      title:'分发批次',label:`${data.label}分发批次趋势（示例数据）`});
  }
  function renderAlert() {
    const errors=records.filter(record=>record.status==='error');
    alertRegion.hidden=!errors.length;
    if(!errors.length){alertRegion.replaceChildren();return;}
    alertRegion.innerHTML=renderInfoBar(`${errors.length} 个分发任务写入目标失败，请检查目标连接后重新启用`,{tone:'red',actionLabel:'查看异常'});
    wireInfoBar($('.ds-info-bar',alertRegion),{onAction:()=>{statusControl.setValue('error');update();}});
  }
  const matchesSearch=record=>
    (!filters.keyword||record.name.includes(filters.keyword)||record.id.toLowerCase().includes(filters.keyword.toLowerCase()))&&
    (!filters.source||record.source===filters.source)&&(!filters.target||record.targetType===filters.target);

  function syncCounts() {
    const matches=records.filter(matchesSearch);
    $$('[data-filter-value]',statusFilter).forEach(option=>{
      const value=option.dataset.filterValue;
      $('.ds-top-filter-count',option).textContent=value==='all'?matches.length:matches.filter(record=>record.status===value).length;
    });
    renderSummary();
    renderAlert();
    return matches;
  }

  function refreshRows() {
    const {start,end}=pager.getState();
    const next=filtered.slice(Math.max(0,start-1),end);
    clearTimeout(refreshTimer);
    table.setAttribute('aria-busy','true');
    tableStatus.textContent='正在加载分发任务';
    body.innerHTML=renderDataTableSkeleton(Math.max(1,next.length),columnCount);
    // Local data; keep the shared table loading state visible in the preview.
    refreshTimer=setTimeout(()=>{
      current=next;
      body.innerHTML=renderDataTableRows(current.map(decorate),logDistColumns,{actions:logDistRowActions,emptyContent:logDistEmptyContent});
      $$('.ds-switch',body).forEach(wireCatalogueSwitch);
      table.removeAttribute('aria-busy');
      tableStatus.textContent=current.length?`已加载 ${current.length} 个分发任务`:logDistEmptyLabel;
      paginationRegion.hidden=!current.length;
    },320);
  }

  function update(resetPage=true) {
    const status=$('[aria-checked="true"]',statusFilter).dataset.filterValue;
    const matches=syncCounts();
    filtered=status==='all'?matches:matches.filter(record=>record.status===status);
    pager.setTotalItems(filtered.length);
    if(resetPage&&pager.getState().page!==1)pager.setPage(1);
    else refreshRows();
  }

  // Overview range: the shared tab wiring updates aria-selected first.
  const syncRange=()=>{
    const next=$('.tab[aria-selected="true"]',rangeTabs)===$('.tab',rangeTabs)?'today':'week';
    if(next===range)return;
    range=next;renderSummary();renderChart();
  };
  rangeTabs.addEventListener('click',syncRange);
  rangeTabs.addEventListener('keydown',syncRange);

  statusFilter.addEventListener('topfilterchange',()=>update());
  pagination.addEventListener('paginationchange',refreshRows);
  form.addEventListener('submit',event=>{
    event.preventDefault();
    filters={keyword:keyword.value.trim(),source:sourceFilter.getValue(),target:targetFilter.getValue()};
    update();
  });
  form.addEventListener('reset',event=>{
    event.preventDefault();
    keyword.value='';keyword.dispatchEvent(new Event('input',{bubbles:true}));
    sourceFilter.reset();targetFilter.reset();
    statusControl.setValue('all');
    filters={};update();
  });

  body.addEventListener('change',event=>{
    const control=event.target.closest('.ds-switch');
    const row=control?.closest('tr');
    const record=records.find(item=>item.id===row?.dataset.row);
    if(!record)return;
    record.enabled=control.getAttribute('aria-checked')==='true';
    record.status=record.enabled?'running':'paused';
    row.cells[statusColumn].innerHTML=logDistStatusTag(record);
    syncCounts();
    toast(`「${record.name}」已${record.enabled?'启用':'暂停'}`);
  });

  // Create / edit drawer reuses the library drawer, form rows, fields, selects and switch.
  const drawer=createDrawer({
    id:'log-dist-drawer',panelId:'log-dist-panel',title:'新建分发',body:renderLogDistributionForm(),
    actions:`<button type="button" class="button" data-modal-close="cancel">取消</button>
      <button type="submit" class="button primary" form="log-dist-form">保存</button>`
  });
  const drawerForm=$('#log-dist-form',drawer.panel);
  const drawerTitle=$('#log-dist-drawer-title',drawer.panel);
  const nameInput=$('#log-dist-name',drawerForm),addressInput=$('#log-dist-address',drawerForm),filterInput=$('#log-dist-filter',drawerForm);
  const sourceTrigger=$('#log-dist-source-trigger',drawerForm),targetTrigger=$('#log-dist-target-trigger',drawerForm);
  const sourceSelect=createSelect($('[data-select="log-dist-source"]',drawerForm),{label:'日志来源',options:logDistSources});
  const targetSelect=createSelect($('[data-select="log-dist-target"]',drawerForm),{label:'目标类型',options:logDistTargets});
  const enabledSwitch=$('#log-dist-enabled',drawerForm);
  $$('.catalogue-field:has(.catalogue-clear)',drawerForm).forEach(wireCatalogueField);
  wireCatalogueSwitch(enabledSwitch);
  let editing=null;

  const setField=(input,value)=>{input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));};
  const setSwitch=checked=>{enabledSwitch.setAttribute('aria-checked',String(checked));enabledSwitch.dataset.switchState=checked?'on':'off';};
  function openEditor(trigger,record=null) {
    editing=record;
    drawerTitle.textContent=record?'编辑分发':'新建分发';
    drawerForm.reset();
    setField(nameInput,record?.name??'');
    setField(addressInput,record?.address??'');
    filterInput.value=record?.filter??'';
    if(record){sourceSelect.setValue(record.source);targetSelect.setValue(record.targetType);}
    else{sourceSelect.reset();targetSelect.reset();}
    setSwitch(record?record.enabled:true);
    drawer.open(trigger);
  }
  drawerForm.addEventListener('focusout',event=>{
    event.target.removeAttribute?.('data-validation-focus');
    generalTooltip?.dismissPrompt(event.target);
  });
  drawerForm.addEventListener('submit',event=>{
    event.preventDefault();
    const checks=[
      [nameInput,()=>nameInput.value.trim(),'请填写任务名称'],
      [sourceTrigger,()=>sourceSelect.getValue(),'请选择日志来源'],
      [targetTrigger,()=>targetSelect.getValue(),'请选择目标类型'],
      [addressInput,()=>addressInput.value.trim(),'请填写目标地址']
    ];
    for(const [control,valid,message] of checks){
      if(valid())continue;
      control.setAttribute('data-validation-focus','');
      control.focus();
      generalTooltip?.showPrompt(control,message);
      return;
    }
    const enabled=enabledSwitch.getAttribute('aria-checked')==='true';
    const values={name:nameInput.value.trim(),source:sourceSelect.getValue(),targetType:targetSelect.getValue(),
      address:addressInput.value.trim(),filter:filterInput.value.trim(),enabled,status:enabled?'running':'paused'};
    const updated=Boolean(editing);
    if(editing)Object.assign(editing,values);
    else records.unshift({id:`LD-${String(++sequence).padStart(4,'0')}`,volume:0,...values});
    closeDrawer();
    update(!updated);
    toast(updated?'分发任务已更新':'分发任务已创建');
  });

  table.addEventListener('click',async event=>{
    const button=event.target.closest('[data-table-action]');
    const record=records.find(item=>item.id===button?.closest('tr').dataset.row);
    if(!record)return;
    if(button.dataset.tableAction==='edit'){openEditor(button,record);return;}
    const confirmed=await openConfirmation({variant:'icon',title:'确认删除该分发任务？',
      description:`删除「${record.name}」后将停止向 ${record.targetType} 分发日志，且无法恢复。`});
    if(!confirmed)return;
    records.splice(records.indexOf(record),1);
    update(false);
    toast('已删除分发任务');
  });

  const holder=document.createElement('div');
  holder.innerHTML=catalogueButton({title:'新建分发',label:'新建分发',type:'primary'},false,false,{demo:false});
  const create=holder.firstElementChild;
  create.addEventListener('click',()=>openEditor(create));
  window.pageLayout.registerView('log-distribution',{items:[{label:'日志管理'},{label:'日志分发'}],actions:create});
  if(!root.hidden)window.pageLayout.showView('log-distribution');

  renderChart();
  update();
}

document.addEventListener('DOMContentLoaded',()=>wireLogDistribution(document.getElementById('log-distribution-view')));
