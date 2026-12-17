'use strict';

function renderLogResultRow(event,{skeleton=false,fields='',idPrefix='log-results-record',timeLabel=formatLogSearchTime(event.time),rowTag=''}={}) {
  const label=`展开第 ${event.id} 条日志`;
  const detailsId=`${idPrefix}-${event.id}`;
  const expand=skeleton
    ?'<span class="log-results-skeleton-expand"><span class="ds-skeleton-block"></span></span>'
    :catalogueButton({title:label,type:'icon-button inline-icon-button',icon:'inside-stroke/b3b88',ink:'icon-input'},false,false,{demo:false})
      .replace('<button ',`<button aria-expanded="false" aria-controls="${detailsId}" data-log-expand="${event.id}" `)
      .replace('</button>',`${specimenAsset('log-search-results/ff01c','icon-input','log-results-expand-full')}</button>`);
  const raw=skeleton
    ?'<div class="log-results-raw log-results-skeleton-raw"><span class="ds-skeleton-block"></span></div>'
    :`<div class="log-results-raw" tabindex="0">${escapeHTML(event.inline)}</div>`;
  const time=`<time class="log-results-time${skeleton?' ds-skeleton-block log-results-skeleton-time':''}" datetime="${event.time.toISOString()}" title="${escapeHTML(timeLabel)}">
    ${catalogueTag(catalogueTagVariants[1],false,{label:timeLabel})}
  </time>`;
  return `<li class="log-results-record${skeleton?' log-results-skeleton':''}"${skeleton?' aria-hidden="true"':''}${rowTag?' data-log-tagged':''}>
    <div class="log-results-record-head">
      ${expand}
      <div class="log-results-record-body">
        ${skeleton?'':`<div class="log-results-details" id="${detailsId}" hidden></div>`}
        <div class="log-results-record-fields">${fields}</div>
        <div class="log-results-record-content">${rowTag}${time}${raw}</div>
      </div>
    </div>
  </li>`;
}

const logSearchResults=(()=>{
  const view='log-search-results';
  const searchDuration=8000;
  const root=$(`#${view}-view`);
  const searchNavigation=$('[data-nav="log-search"]');
  const toolbarButton=(label,icon)=>catalogueButton({
    title:label,label,type:'left-icon',icon,ink:'icon-input'
  },false,false,{demo:false,labelSlot:true,size:'small'});
  const backToTopButton=catalogueButton({
    title:'回到顶部',label:'回到顶部',type:'icon-button large log-results-back-to-top',icon:'icons/a98b9'
  },false,false,{demo:false,floating:true}).replace('<button ','<button data-node-id="499:8445" aria-controls="log-results-viewport" hidden ');
  const code=(text,label)=>catalogueCodeContainer({source:text.split(/\r?\n/),label,lineNumbers:false,language:'plain',highlightedLines:new Set()});
  const querySubmit=catalogueButton({title:'搜索',label:'搜索',type:'primary'},false,true,{demo:false,submit:true});
  root.innerHTML=`
    <section class="log-results-query" aria-labelledby="log-results-query-title" data-node-id="493:4663">
      <div class="log-results-query-heading" data-node-id="493:4664">
        <h2 id="log-results-query-title">搜索语句</h2>
        ${renderTimeTrigger('log-results-time',{chevron:'time-notifications/73ae5'})}
      </div>
      <button type="button" class="log-results-query-preview" aria-label="编辑搜索语句" aria-expanded="false" aria-controls="log-results-query-editor" data-node-id="631:4886"></button>
      <form id="log-results-query-editor" aria-label="修改后重新搜索" data-node-id="495:6858" hidden>
        ${catalogueField('textarea',false,{id:'log-results-query-input',label:'搜索语句',placeholder:'请输入搜索语句',footer:querySubmit})}
      </form>
      <div class="log-results-query-summary" data-node-id="775:5273">
        ${renderDataCard({
          title:'搜索到的事件总数',value:0,detail:'',
          icon:specimenAsset('log-search-results/search-progress','color-ff','ds-loading-icon'),
          titleId:'log-results-count-title',node:'775:5274',className:'log-results-count'
        })}
        ${renderLogSearchShortcuts({node:'775:5282'})}
      </div>
    </section>
    <section class="log-results-events" aria-label="搜索结果" data-node-id="488:2159">
      <div class="log-results-status ds-search-state" data-node-id="493:4603" hidden>
        <div class="log-results-loading-art ds-loading-animation" data-node-id="493:4461" aria-hidden="true" hidden>
          ${renderLoadingArtwork('searching')}
        </div>
        ${renderEmptyArtwork('search')}
        <p role="status" data-node-id="493:4464"></p>
      </div>
      <div class="log-results-tab-area">
        <div class="log-results-controls">
          ${catalogueTabs({labels:['列表','图表','AI总结'],label:'搜索结果视图',underline:true,node:'491:2736'})}
          <div class="log-results-toolbar" data-node-id="834:3774">
            ${selectControl('log-results-display','日志展示方式',false,{triggerId:'log-results-display-trigger',size:'small'})}
            <div class="log-results-actions" data-node-id="490:2622">
              <span data-log-settings>${toolbarButton('展示配置','log-search/config')}</span>
              <span data-log-export>${toolbarButton('下载','log-search-results/f8d21')}</span>
            </div>
          </div>
        </div>
        <div id="log-results-list-panel" class="log-results-list-panel" role="tabpanel" data-node-id="490:2629">
          <div class="ds-list-frame log-results-list-frame">
            <div class="ds-list-scroll" id="log-results-viewport" role="region" aria-label="日志记录" tabindex="0">
              <ul class="log-results-list" data-node-id="834:3783" aria-label="日志列表"></ul>
            </div>
            <div class="ds-list-scrollbar" role="scrollbar" aria-label="日志列表纵向滚动" aria-orientation="vertical" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0" hidden>
              <span class="ds-list-scrollbar-thumb" aria-hidden="true"></span>
            </div>
            ${backToTopButton}
          </div>
          <div class="log-results-pagination" data-node-id="834:3794">${renderPagination('log-results-page-size',{size:'small',node:'834:3795',label:'日志结果分页'})}</div>
        </div>
        <div id="log-results-chart-panel" class="log-results-extra" role="tabpanel" hidden></div>
        <div id="log-results-ai-panel" class="log-results-extra" role="tabpanel" hidden></div>
      </div>
    </section>`;

  const queryPreview=$('.log-results-query-preview',root);
  const queryForm=$('#log-results-query-editor',root);
  const queryInput=$('textarea',queryForm);
  const syncQueryInput=wireLogSearchEditor(queryForm);
  const results=$('.log-results-events',root);
  const shortcuts=$('.log-results-query-summary .log-search-shortcuts',root);
  const status=$('.log-results-status',results);
  const loadingArtwork=$('.log-results-loading-art',status);
  const emptyArtwork=$('.ds-empty-artwork',status);
  emptyArtwork.dataset.nodeId='495:6441';
  const statusMessage=$('[role="status"]',status);
  const countCard=$('.log-results-count',root);
  const countTitle=$('#log-results-count-title',countCard);
  const count=$('strong',countCard);
  const tabArea=$('.log-results-tab-area',root);
  const toolbar=$('.log-results-toolbar',root);
  const list=$('.log-results-list',root);
  const viewport=$('#log-results-viewport',root);
  wireDataList(viewport.closest('.ds-list-frame'));
  const workspace=root.closest('.workspace');
  const backToTop=$('.log-results-back-to-top',root);
  backToTop.addEventListener('click',()=>{
    const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
    viewport.scrollTo({top:0,behavior:reducedMotion?'instant':'smooth'});
  });
  const topbar=$('.topbar',workspace.closest('.app-shell'));
  function syncBackToTop() {
    backToTop.hidden=list.hasAttribute('data-full-event')||viewport.scrollTop<=0;
  }
  viewport.addEventListener('scroll',syncBackToTop,{passive:true});
  const timeTrigger=$('[data-time-picker]',root);
  const timePicker=window.dsTimePicker.attach(timeTrigger);
  const pageControl=$('.ds-pagination',root);
  const pagination=createPagination(pageControl,{totalItems:0,pageSize:40,pageSizes:[20,40,100]});
  const settings=$('[data-log-settings] button',root);
  const download=$('[data-log-export] button',root);
  const settingsIcon=$('img',settings);
  const downloadLabel=$('[data-button-label]',download);
  const tabs=$$('.tabs-underline .tab',root);
  const panels=$$('[role="tabpanel"]',root);
  const scrollers=[viewport,...panels.slice(1)];
  const tabScrollOffsets=panels.map(()=>0);
  const displayControl=$('[data-select="log-results-display"]',root);
  displayControl.dataset.nodeId='834:3775';
  const display=createSelect(displayControl,{
    label:'日志展示方式', options:[{label:'单行展示',value:'single'},{label:'完整事件展示',value:'full'}],
    fitMenu:true, closedArrow:'time-notifications/73ae5', preventPageScroll:true,
    onChange:setDisplayMode
  });
  display.setValue('single');
  setDisplayMode('single');

  function setDisplayMode(value) {
    const full=value==='full';
    list.toggleAttribute('data-full-event',full);
    syncBackToTop();
    toolbar.dataset.nodeId=full?'492:3118':'834:3774';
    settingsIcon.src=catalogueAssetURL(full?'log-search-results/ef76d':'log-search/config');
    downloadLabel.textContent=full?'下载CSV':'下载';
    download.setAttribute('aria-label',full?'下载CSV':'下载');
  }

  let query=logSearchExampleQuery;
  let range=timePicker.getValue();
  let pendingRange;
  let tabIndex=0;
  let filtered=[];
  let searchTimer;
  let progressTimer;
  let pageTimer;
  let completedSearch;
  const records=makeLogSearchSamples();
  const hiddenEventFields=new Set();
  const recordActions=['查看上下文','实时查看','配置字段提取','添加到知识库','添加动态字段'];
  let contextDrawer;

  function isQueryControl(node) {
    if(queryForm.contains(node)||timeTrigger.contains(node)||timePicker.element.contains(node)||shortcuts.contains(node))return true;
    const menu=node?.closest?.('[role="menu"]');
    return Boolean(menu&&$$('[aria-controls]',shortcuts).some(trigger=>trigger.getAttribute('aria-controls')===menu.id));
  }
  function closeQueryEditor() {
    if(pendingRange){
      pendingRange=undefined;
      timePicker.setValue(range);
    }
    queryForm.hidden=true;
    queryPreview.hidden=false;
    queryPreview.setAttribute('aria-expanded','false');
  }
  function openQueryEditor() {
    if(queryForm.hidden){
      queryForm.hidden=false;
      queryPreview.hidden=true;
      queryPreview.setAttribute('aria-expanded','true');
      syncQueryInput();
    }
    queryInput.focus();
    return queryInput;
  }
  queryPreview.addEventListener('click',openQueryEditor);
  document.addEventListener('click',event=>{
    if(!queryForm.hidden&&!isQueryControl(event.target))closeQueryEditor();
  },true);
  queryForm.addEventListener('keydown',event=>{
    if(event.isComposing)return;
    if(event.key==='Tab'){
      requestAnimationFrame(()=>{
        if(!isQueryControl(document.activeElement))closeQueryEditor();
      });
    }
    if(event.key!=='Escape')return;
    event.preventDefault();
    queryInput.value=query;
    closeQueryEditor();
    queryPreview.focus();
  });
  queryForm.addEventListener('submit',event=>{
    event.preventDefault();
    const value=queryInput.value.trim();
    if(!value)return;
    $('#log-search-view').dispatchEvent(new CustomEvent('logsearchremember',{detail:value}));
    const timeRange=pendingRange??range;
    // The prototype shows an empty response when the time range is refined.
    const empty=pendingRange!==undefined;
    setSearch(value,timeRange);
    startSearch(timeRange,{empty});
    queryPreview.focus({preventScroll:true});
  });

  function eyeIcon(visible) {
    return `log-search-results/eye-${visible?'open':'closed'}`;
  }

  function renderFieldEye(key) {
    const visible=!hiddenEventFields.has(key);
    const field=escapeHTML(key);
    return catalogueButton({
      title:`在完整事件中显示字段 ${field}`,type:'icon-button inline-icon-button log-results-eye',icon:eyeIcon(visible),ink:'text-secondary'
    },false,false,{demo:false}).replace('<button ',`<button data-log-field="${field}" aria-pressed="${visible}" `);
  }

  function renderEventFields(fields,{expanded=false,skeleton=false}={}) {
    const displayedFields=expanded?fields:fields.filter(([key])=>!hiddenEventFields.has(key));
    if(!displayedFields.length)return '';
    const firstRowSize=expanded?5:6;
    const rows=[displayedFields.slice(0,firstRowSize),displayedFields.slice(firstRowSize)].filter(group=>group.length);
    const field=([key,value])=>`
      <div class="log-results-field${skeleton?' ds-skeleton-block':''}">
        ${expanded?renderFieldEye(key):''}
        ${catalogueTag(catalogueTagVariants[0],false,{label:key})}<span class="log-results-field-value">${escapeHTML(value)}</span>
      </div>`;
    return `<div class="log-results-field-list">${rows.map(group=>`
      <div class="log-results-field-row">${group.map(field).join('')}</div>`).join('')}</div>`;
  }

  function renderExpandedEvent(event) {
    const actions=recordActions.map((label,index)=>catalogueButton({
      title:label,label,type:'text-button'
    },false,false,{demo:false,size:'extra-small'}).replace('<button ',
      index===0?'<button data-log-context aria-haspopup="dialog" aria-expanded="false" ':'<button data-log-demo-action '));
    return `<div class="log-results-record-actions">${actions.join('')}</div>${renderEventFields(event.fields,{expanded:true})}`;
  }

  function row(event,skeleton) {
    return renderLogResultRow(event,{skeleton,fields:renderEventFields(event.fields,{skeleton})});
  }

  function renderList(skeleton=false) {
    clearTimeout(pageTimer);
    pageTimer=undefined;
    const {start,end}=pagination.getState();
    if(skeleton)list.setAttribute('aria-busy','true');
    list.innerHTML=filtered.slice(Math.max(0,start-1),end).map(event=>row(event,skeleton)).join('');
    if(!skeleton)list.removeAttribute('aria-busy');
  }
  function revealRecord(record) {
    const bounds=viewport.getBoundingClientRect();
    const row=record.getBoundingClientRect();
    // Scroll only as far as needed. For tall details keep the row header visible.
    viewport.scrollTop+=Math.min(row.top-bounds.top,Math.max(0,row.bottom-bounds.bottom));
  }

  function renderChartOrSummary() {
    dismissChartTooltipWithin(panels[1]);
    if(tabIndex===0||!filtered.length)return;
    const panel=panels[tabIndex];
    if(tabIndex===1){
      const buckets=new Map();
      filtered.slice().reverse().forEach(event=>{
        const hour=new Date(event.time);hour.setMinutes(0,0,0);
        const stamp=hour.getTime();buckets.set(stamp,(buckets.get(stamp)||0)+1);
      });
      const samples=[...buckets].map(([stamp,value],index)=>{
        const time=timeFormat(new Date(stamp));
        return {height:value,value,time,label:index%4===0?time.slice(-5):''};
      });
      panel.innerHTML=`<h2>事件时间分布</h2>${renderColumnChart({samples,height:200,layout:'fixed-gap',label:'示例事件时间分布'})}`;
      return;
    }
    const latest=formatLogSearchTime(filtered[0].time);
    const earliest=formatLogSearchTime(filtered.at(-1).time);
    const sources=new Set(filtered.map(event=>event.data.module));
    panel.innerHTML=`<h2>示例日志摘要</h2><p>当前时间范围内共有 ${filtered.length} 条示例日志，涉及 ${sources.size} 个模块。</p><p>记录时间范围为 ${earliest} 至 ${latest}。</p>`;
  }

  function showResultState(state) {
    const loading=state==='loading';
    const empty=state==='empty';
    results.dataset.state=state;
    countCard.dataset.state=state;
    countTitle.textContent=loading?'正在搜索':'搜索到的事件总数';
    count.textContent=loading?'0%':String(filtered.length);
    tabArea.hidden=loading||empty;
    status.hidden=!loading&&!empty;
    loadingArtwork.hidden=!loading;
    emptyArtwork.hidden=!empty;
    status.classList.toggle('ds-loading-caption-layout',loading);
    statusMessage.classList.toggle('ds-loading-caption',loading);
    statusMessage.classList.toggle('ds-loading-text-sweep',loading);
    statusMessage.textContent=loading?'正在搜索中':empty?'搜索结果为空，请修改时间或重新搜索':'';
    syncBackToTop();
  }

  function updateRange(value,{empty=false}={}) {
    range=value;
    filtered=empty?[]:records.filter(({time})=>(!range.start||time>=range.start)&&(!range.end||time<=range.end));
    completedSearch={query,range};
    download.disabled=!filtered.length;
    pagination.setTotalItems(filtered.length);
    pagination.setPage(1);
    tabScrollOffsets.fill(0);
    renderList();
    renderChartOrSummary();
    showResultState(filtered.length?'ready':'empty');
    scrollers[tabIndex].scrollTop=0;
    syncBackToTop();
  }

  function clearSearchTimers() {
    clearTimeout(searchTimer);
    clearInterval(progressTimer);
    searchTimer=undefined;
    progressTimer=undefined;
  }

  function startSearch(value,{empty=false}={}) {
    clearSearchTimers();
    if(pageTimer!==undefined)renderList();
    range=value;
    dismissChartTooltipWithin(panels[1]);
    showResultState('loading');
    const startedAt=performance.now();
    progressTimer=setInterval(()=>{
      const percent=Math.min(99,Math.floor((performance.now()-startedAt)/searchDuration*100));
      count.textContent=`${percent}%`;
    },100);
    searchTimer=setTimeout(()=>{
      clearSearchTimers();
      // Keep the active query controls in view when loading finishes.
      if(!queryForm.hidden||timeTrigger.getAttribute('aria-expanded')==='true')workspace.scrollTop=0;
      updateRange(value,{empty});
    },searchDuration);
  }

  function switchTab(index) {
    if(index===tabIndex)return;
    tabScrollOffsets[tabIndex]=scrollers[tabIndex].scrollTop;
    setTab(index);
    renderChartOrSummary();
    scrollers[index].scrollTop=tabScrollOffsets[index];
    syncBackToTop();
  }

  tabs.forEach((tab,index)=>{
    tab.id=`log-results-tab-${index}`;
    tab.setAttribute('aria-controls',panels[index].id);
    panels[index].setAttribute('aria-labelledby',tab.id);
    wireTab(tab,selected=>switchTab(tabs.indexOf(selected)),{preventPageScroll:true});
  });
  timeTrigger.addEventListener('timechange',({detail})=>{
    pendingRange=detail;
    // Let the picker close and restore focus before moving focus into the editor.
    queueMicrotask(()=>{
      if(!root.hidden&&pendingRange===detail)openQueryEditor();
    });
  });
  workspace.addEventListener('scroll',()=>{
    if(timeTrigger.getAttribute('aria-expanded')==='true'&&timeTrigger.getBoundingClientRect().bottom<=topbar.getBoundingClientRect().bottom){
      timePicker.close();
    }
  },{passive:true});
  pageControl.addEventListener('paginationchange',()=>{
    if(root.hidden||results.dataset.state!=='ready')return;
    renderList(true);
    viewport.scrollTop=0;
    syncBackToTop();
    // Local results are immediate, so let the loading state show briefly as in the alert list.
    pageTimer=setTimeout(renderList,420);
  });
  function showRecordContext(trigger,record) {
    contextDrawer??=createDrawer({id:'log-result-context',title:'查看上下文',footer:false,body:'<div class="log-results-context-code"></div>'});
    $('.log-results-context-code',contextDrawer.panel).innerHTML=code(JSON.stringify(record.data,null,2),`第 ${record.id} 条日志完整内容`);
    trigger.setAttribute('aria-controls',contextDrawer.panel.id);
    contextDrawer.open(trigger);
  }
  function toggleEventField(key) {
    if(hiddenEventFields.has(key))hiddenEventFields.delete(key);
    else hiddenEventFields.add(key);
    const visible=!hiddenEventFields.has(key);
    const iconPath=`assets/${eyeIcon(visible)}.svg`;
    $$('[data-log-field]',list).forEach(eye=>{
      if(eye.dataset.logField!==key)return;
      eye.setAttribute('aria-pressed',String(visible));
      $('img',eye).src=iconPath;
    });
    $$('.log-results-record',list).forEach(row=>{
      const id=Number($('[data-log-expand]',row).dataset.logExpand);
      $('.log-results-record-fields',row).innerHTML=renderEventFields(records[id-1].fields);
    });
  }
  function setRecordExpanded(trigger,expanded) {
    const id=Number(trigger.dataset.logExpand);
    const detail=document.getElementById(trigger.getAttribute('aria-controls'));
    if(expanded&&!detail.firstElementChild)detail.innerHTML=renderExpandedEvent(records[id-1]);
    detail.hidden=!expanded;
    trigger.closest('.log-results-record').toggleAttribute('data-expanded',expanded);
    trigger.setAttribute('aria-expanded',String(expanded));
    trigger.setAttribute('aria-label',`${expanded?'收起':'展开'}第 ${id} 条日志`);
  }
  list.addEventListener('click',event=>{
    const trigger=event.target.closest('button');
    if(!trigger)return;
    if(trigger.hasAttribute('data-log-expand')){
      const expanded=$('[data-log-expand][aria-expanded="true"]',list);
      if(expanded)setRecordExpanded(expanded,false);
      if(trigger!==expanded){
        setRecordExpanded(trigger,true);
        revealRecord(trigger.closest('.log-results-record'));
      }
    }else if(trigger.hasAttribute('data-log-field')){
      toggleEventField(trigger.dataset.logField);
    }else if(trigger.hasAttribute('data-log-context')){
      const row=trigger.closest('.log-results-record');
      const id=Number($('[data-log-expand]',row).dataset.logExpand);
      showRecordContext(trigger,records[id-1]);
    }else if(trigger.hasAttribute('data-log-demo-action')){
      toast(`${trigger.textContent} · 已点击`);
    }
  });

  let drawer;
  settings.setAttribute('aria-haspopup','dialog');
  settings.setAttribute('aria-expanded','false');
  settings.addEventListener('click',()=>{
    if(!drawer){
      drawer=createDrawer({id:'log-results-settings',title:'展示配置',footer:false,body:`
        <div class="log-results-setting">${catalogueSwitch(true,false,{id:'log-results-show-time',label:'显示时间标签'})}<label for="log-results-show-time">显示时间标签</label></div>`});
      const toggle=$('#log-results-show-time',drawer.panel);
      toggle.addEventListener('click',()=>{
        const checked=toggle.getAttribute('aria-checked')!=='true';
        toggle.setAttribute('aria-checked',String(checked));
        toggle.dataset.switchState=checked?'on':'off';
        list.toggleAttribute('data-hide-time',!checked);
      });
      settings.setAttribute('aria-controls',drawer.panel.id);
    }
    drawer.open(settings);
  });

  download.addEventListener('click',()=>{
    const cell=value=>`"${String(value).replaceAll('"','""')}"`;
    const rows=filtered.map(event=>[formatLogSearchTime(event.time),event.inline].map(cell).join(','));
    const url=URL.createObjectURL(new Blob(['\uFEFF','时间,日志\r\n',rows.join('\r\n')],{type:'text/csv;charset=utf-8'}));
    const link=document.createElement('a');
    link.href=url;link.download='日志搜索结果.csv';document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  });

  function returnToSearch() {
    showContentView('log-search',searchNavigation);
    $('#log-search-view').dispatchEvent(new CustomEvent('logsearchreturn',{detail:{query,range}}));
  }
  new MutationObserver(()=>{
    if(!root.hidden)return;
    closeQueryEditor();
    timePicker.close();
    if(pageTimer!==undefined)renderList();
    if(searchTimer===undefined)return;
    clearSearchTimers();
    setSearch(completedSearch.query,completedSearch.range);
    showResultState(filtered.length?'ready':'empty');
  }).observe(root,{attributes:true,attributeFilter:['hidden']});
  wireLogSearchShortcuts(shortcuts,{getEditor:openQueryEditor,fillQuery:value=>{
    openQueryEditor().value=value;
    syncQueryInput();
  }});
  window.pageLayout.registerView(view,{items:[
    {label:'日志搜索',onSelect:returnToSearch},
    {label:'搜索结果'}
  ]});

  function setTab(index) {
    tabIndex=index;
    toolbar.hidden=index!==0;
    panels.forEach((panel,i)=>{panel.hidden=i!==tabIndex;});
  }

  function setSearch(value,timeRange) {
    query=value;
    range=timeRange;
    queryPreview.textContent=query;
    queryPreview.title=query;
    queryInput.value=query;
    pendingRange=undefined;
    closeQueryEditor();
    setTab(0);
    selectTab(tabs[0]);
    timePicker.setValue(timeRange);
  }
  setSearch(query,range);
  updateRange(range);
  if(!root.hidden)window.pageLayout.showView(view);
  return {open(value,timeRange){
    setSearch(value,timeRange);
    showContentView(view,searchNavigation);
    startSearch(timeRange);
    $('#topbar-heading .ds-breadcrumbs button').focus({preventScroll:true});
  }};
})();

function formatLogSearchTime(date) {
  return `${timeFormat(date)}:${timePad(date.getSeconds())}`;
}

function makeLogSearchSamples() {
  const end=new Date();end.setSeconds(0,0);
  const scenarios=[
    {module:'Agent',action:'read',result:'success',status_code:200,hostname:'collector-01',page_referer:'/logs/search',user_name:'demo-analyst'},
    {module:'Gateway',action:'write',result:'accepted',status_code:202,hostname:'gateway-02',page_referer:'/logs/import',user_name:'demo-operator'},
    {module:'Auth',action:'login',result:'denied',status_code:403,hostname:'identity-01',page_referer:'/auth/sign-in',user_name:'demo-guest'},
    {module:'Scheduler',action:'sync',result:'timeout',status_code:504,hostname:'worker-03',page_referer:'/jobs/schedules',user_name:'demo-service'},
    {module:'Audit',action:'export',result:'queued',status_code:202,hostname:'audit-02',page_referer:'/audit/reports',user_name:'demo-auditor'}
  ];
  const fieldNames=['api_version','result','source','hostname','page_referer','action','module','user_name','event_id'];
  return Array.from({length:480},(_,index)=>{
    const id=index+1;
    const scenarioIndex=index%scenarios.length;
    const scenario=scenarios[scenarioIndex];
    const time=new Date(end.getTime()-(index*3+1)*60000+52000);
    const data={
      api_version:'v3',timestamp:formatLogSearchTime(time).replace(/\./g,'-'),...scenario,
      user_id:scenarioIndex+1,domain:'logs.test',source:`/var/log/andora/${scenario.module.toLowerCase()}.log`,
      event_id:`LOG-${String(id).padStart(4,'0')}`
    };
    if(index%40===5)data.context={operation:`${scenario.module.toLowerCase()}.${scenario.action}`,status:scenario.status_code,trace_id:`demo-${id}`,message:'Sample event with extended context for reviewing long log entries and horizontally scrolling the single-line view.'};
    const inline='{'+Object.entries(data).map(([name,value])=>`${JSON.stringify(name)}: ${JSON.stringify(value)}`).join(', ')+'}';
    const fields=fieldNames.map(name=>[name,data[name]]);
    return {id,time,data,inline,fields};
  });
}
