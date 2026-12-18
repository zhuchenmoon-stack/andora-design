'use strict';

const aiChatRecentQuestions=[
  'Checkout 服务近 1 小时错误日志里出现最多的异常',
  '今天 14:00 之后部署过的服务和配置变更记录',
  '哪些下游依赖接口响应变慢拖累了支付主链路',
  '对比昨天同时段 payment-service 的 5xx 错误率变化趋势',
  '统计网关层触发超时重试最多的上游服务与状态码分布',
  '排查数据库连接池耗尽告警前 10 分钟的慢查询日志'
];

const aiChatFields=[
  {id:'metric',label:'查询指标',options:['告警日志数量','异常日志数量','日志总量']},
  {id:'limit',label:'返回条数',options:['TOP5','TOP10','TOP20']},
  {id:'source',label:'来源字段',options:['服务端口名称','服务名称','来源 IP']}
];
const aiChatParseDuration=5000;

function renderAiChat() {
  const field=({id,label})=>selectControl(`ai-chat-${id}`,label);
  const actionButton=(id,label,type='')=>catalogueButton({id,title:label,label,type},false,false,{demo:false})
    .replace('<button ',`<button data-ai-chat-action="${id}" `);
  return `<search-owl class="ai-chat-avatar" state="idle" entrance paused aria-hidden="true"></search-owl>
  <div class="ai-chat-flow">
    <form class="ai-chat-composer" data-node-id="434:7617">
      <span class="ds-data-card-background ds-data-card-background--ai-dialog" data-chart-color-mode="141:10" aria-hidden="true"></span>
      ${catalogueField('input',false,{label:'输入问题',id:'ai-chat-question',placeholder:'请输入问题来使用小易',clearable:false})}
      ${catalogueButton({id:'ai-ask',title:'询问',label:'询问',type:'primary'},false,false,{demo:false,submit:true})}
      ${catalogueButton({id:'ai-close',title:'关闭小易对话',label:'关闭小易对话',type:'icon-button large ai-chat-close',icon:closeIconAssets.large,ink:'icon-input'},false,false,{demo:false})}
    </form>
    <section class="ai-chat-panel ai-chat-recent" aria-labelledby="ai-chat-recent-title" data-node-id="434:7633">
      <h2 id="ai-chat-recent-title">最近</h2>
      <div class="ai-chat-recent-list"></div>
    </section>
    <section class="ai-chat-panel ai-chat-review" aria-label="查询拆解" data-node-id="434:7749" hidden>
      <div class="ai-chat-review-body">
        <div class="ai-chat-status" role="status" aria-atomic="true" tabindex="-1">
          <span class="ai-chat-status-text">正在拆解自然语言</span>
        </div>
        <div class="ai-chat-parameters" hidden>
          <div class="ai-chat-query-row">
            ${renderTimeTrigger('ai-chat-time',{long:true,chevron:'time-notifications/73ae5'})}
            ${field(aiChatFields[0])}
            ${field(aiChatFields[1])}
          </div>
          <div class="ai-chat-query-row">
            ${catalogueTag(catalogueTagVariants[0],false,{label:'按来源',info:true})}
            ${field(aiChatFields[2])}
          </div>
        </div>
      </div>
      <footer class="ai-chat-actions" data-node-id="434:7781" hidden>
        <p>本次查询将会以以上字段进行查询，是否继续？</p>
        <div>
          ${actionButton('cancel','取消')}
          ${actionButton('continue','继续','primary')}
        </div>
      </footer>
    </section>
    <div class="ai-chat-mobile-bar">
      <a class="button left-icon ai-chat-mobile-entry" href="../%E5%B0%8F%E6%98%93%E7%A7%BB%E5%8A%A8%E7%AB%AF/index.html">${specimenAsset('icons/phone','icon-canvas')}<span>手机端体验</span></a>
    </div>
  </div>`;
}

function wireAiChat(trigger) {
  const shell=trigger.closest('.app-shell');
  const dialog=document.createElement('dialog');
  dialog.id='ai-chat-dialog';
  dialog.className='ds-modal-dialog ai-chat-dialog';
  dialog.dataset.nodeId='434:7614';
  dialog.setAttribute('aria-label','小易对话');
  dialog.innerHTML=renderAiChat();
  document.body.append(dialog);

  const form=$('form',dialog),input=$('input',form),ask=$('[type="submit"]',form);
  const avatar=$('.ai-chat-avatar',dialog);
  const closeButton=$('.ai-chat-close',form);
  const recent=$('.ai-chat-recent',dialog),recentList=$('.ai-chat-recent-list',dialog);
  const review=$('.ai-chat-review',dialog),status=$('.ai-chat-status',review),parameters=$('.ai-chat-parameters',review);
  const statusText=$('.ai-chat-status-text',status);
  const footer=$('.ai-chat-actions',review);
  const parsedFields=$$('.ai-chat-query-row > *',parameters);
  const timePicker=window.dsTimePicker.attach($('[data-time-picker]',review));
  const selects=aiChatFields.map(({id,label,options})=>createSelect($(`[data-select="ai-chat-${id}"]`,review),{label,options}));
  let history=[...aiChatRecentQuestions],step='compose',question='',parseTimer,composing=false,opener;

  input.autocomplete='off';

  function renderRecent() {
    recentList.innerHTML=history.map((item,index)=>`<button class="ds-action-menu-item" type="button" data-ai-recent="${index}">
      <span class="ds-action-menu-icon" aria-hidden="true">${specimenAsset('f3e8a','text-secondary')}${specimenAsset('icons/9ae46','text-primary')}</span>
      <span class="ds-action-menu-label">${escapeHTML(item)}</span>
    </button>`).join('');
  }

  function syncComposer() {
    const hasQuestion=Boolean(input.value.trim());
    const canAsk=step==='compose'&&hasQuestion;
    const showAsk=step==='parsing'||canAsk;
    closeButton.hidden=showAsk;
    ask.hidden=!showAsk;
    ask.disabled=!canAsk;
    const pose=step==='review'?'found':step==='parsing'?'working':canAsk?'thinking':'idle';
    if(avatar.state!==pose)avatar.state=pose;
    form.dataset.nodeId=step==='compose'?(canAsk?'434:7679':'434:7617'):'434:7737';
  }

  function showStep(next) {
    step=next;
    recent.hidden=next!=='compose';
    review.hidden=next==='compose';
    statusText.classList.toggle('ds-loading-text-sweep',next==='parsing');
    statusText.textContent=next==='review'?'已拆解自然语言':'正在拆解自然语言';
    $('.ds-ai-status-icon',status)?.remove();
    if(next==='parsing')status.insertAdjacentHTML('afterbegin',renderAiStatusIcon({variant:'spiral'}));
    parameters.hidden=next==='compose';
    parameters.inert=next!=='review';
    footer.hidden=next!=='review';
    parsedFields.forEach(field=>field.hidden=next!=='review');
    input.readOnly=next!=='compose';
    syncComposer();
  }

  function revealField(index=0) {
    parseTimer=setTimeout(()=>{
      if(!dialog.open||step!=='parsing')return;
      if(index<parsedFields.length){
        parsedFields[index].hidden=false;
        revealField(index+1);
      }else{
        showStep('review');
        if(document.activeElement===input)status.focus({preventScroll:true});
      }
    },aiChatParseDuration/(parsedFields.length+1));
  }

  function open() {
    if($('dialog:modal'))return;
    opener=document.activeElement===document.body?trigger:document.activeElement;
    closeActiveSelect();
    closeActiveActionMenu?.();
    clearTimeout(parseTimer);
    question='';
    input.value='';
    renderRecent();
    showStep('compose');
    dialog.showModal();
    avatar.removeAttribute('paused');
    input.focus({preventScroll:true});
  }

  trigger.addEventListener('click',open);
  if(new URLSearchParams(location.search).get("preview")==="xiaoyi") requestAnimationFrame(open);
  closeButton.addEventListener('click',()=>dialog.close());
  document.addEventListener('keydown',event=>{
    if(shell?.hidden||event.isComposing||!(event.metaKey||event.ctrlKey)||event.key.toLowerCase()!=='k'||$('dialog:modal'))return;
    event.preventDefault();
    open();
  });
  input.addEventListener('input',syncComposer);
  input.addEventListener('compositionstart',()=>{composing=true;});
  input.addEventListener('compositionend',()=>{composing=false;syncComposer();});
  input.addEventListener('keydown',event=>{
    if(event.key==='Enter'&&(composing||event.isComposing||event.keyCode===229))event.preventDefault();
  });
  recentList.addEventListener('click',event=>{
    const button=event.target.closest('[data-ai-recent]');
    if(!button)return;
    input.value=history[Number(button.dataset.aiRecent)];
    syncComposer();
    input.focus({preventScroll:true});
  });
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if(ask.disabled||composing)return;
    question=input.value.trim();
    history=[question,...history.filter(item=>item!==question)].slice(0,aiChatRecentQuestions.length);
    input.value='';
    timePicker.setValue(timeExampleRange());
    selects.forEach((select,index)=>select.setValue(aiChatFields[index].options[0]));
    showStep('parsing');
    input.focus({preventScroll:true});
    revealField();
  });
  footer.addEventListener('click',event=>{
    const action=event.target.closest('[data-ai-chat-action]')?.dataset.aiChatAction;
    if(action==='cancel'){
      input.value=question;
      renderRecent();
      showStep('compose');
      input.focus({preventScroll:true});
    }
    if(action==='continue'){
      const [metric,limit,source]=selects.map(select=>select.getValue());
      dialog.dispatchEvent(new CustomEvent('aichatquery',{bubbles:true,detail:{question,time:timePicker.getValue(),metric,limit,groupBy:'来源',source}}));
      dialog.close();
    }
  });
  dialog.addEventListener('close',()=>{
    if(dialog.open)return;
    clearTimeout(parseTimer);
    avatar.setAttribute('paused','');
    avatar.state='idle';
    $('.ds-ai-status-icon',status)?.remove();
    composing=false;
    timePicker.close();
    closeActiveSelect();
    const focusTarget=[opener,trigger,$('#directory-toggle')].find(control=>control?.getClientRects().length);
    focusTarget?.focus({preventScroll:true});
  });
  return open;
}
