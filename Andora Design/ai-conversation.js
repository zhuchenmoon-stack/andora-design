'use strict';

const aiConversationModels=['GPT 6 Astra','GPT 6.1 Sol','GPT 5.6 Sol','Claude opus 5.5'];
const aiConversationWeekday=new Intl.DateTimeFormat('zh-CN',{weekday:'long'});
const aiAttachmentUploadDuration=2400;
const conversationReviewFields=[
  {id:'source',label:'来源字段',options:['服务端口名称','服务名称','来源 IP']},
  {id:'region',label:'环域',options:['环域','生产环境','测试环境']},
  {id:'metric',label:'查询指标',options:['告警日志数量','异常日志数量','日志总量']}
];

function conversationButton(label,action,{icon,type='',small=true,disabled=false,tooltip=false,ink='text-secondary'}={}) {
  return catalogueButton({id:action,title:label,label,type,icon,ink},disabled,small,{demo:false})
    .replace(/ data-hover-asset="[^"]*"/,'')
    .replace('<button ',`<button data-conversation-action="${action}"${tooltip?' data-tooltip':''} `);
}

function renderConversationReview(id) {
  const [source,region,metric]=conversationReviewFields.map(field=>selectControl(`${id}-review-${field.id}`,field.label));
  const tag=label=>catalogueTag(catalogueTagVariants[0],false,{label,info:true});
  return `<section class="ds-ai-review" role="dialog" aria-labelledby="${id}-review-title" data-node-id="542:3906">
    <div class="ds-ai-review-body">
      <h3 id="${id}-review-title" tabindex="-1">已拆解自然语言</h3>
      <div class="ds-ai-review-fields">
        ${renderTimeTrigger(`${id}-review-time`,{long:true,chevron:'time-notifications/73ae5'})}
        ${tag('按来源')}
        ${tag('按风雨')}
        ${source}
        ${region}
        ${tag('异常日志时间区间峰值')}
        ${metric}
      </div>
      <p>本次查询将会以以上字段进行查询，是否继续？</p>
    </div>
    <footer class="ds-ai-review-actions">
      ${conversationButton('取消','cancel-review',{small:false})}
      ${conversationButton('继续','confirm-review',{type:'primary',small:false})}
    </footer>
  </section>`;
}

// Sent attachments sit above the text bubble: images as thumbnails, other files as name cards.
function formatAttachmentSize(bytes) {
  if(!Number.isFinite(bytes))return '';
  if(bytes<1024)return `${bytes} B`;
  if(bytes<1024*1024)return `${(bytes/1024).toFixed(1)} KB`;
  return `${(bytes/1024/1024).toFixed(1)} MB`;
}
function renderMessageAttachments(list=[]) {
  if(!list?.length)return '';
  const images=list.filter(item=>item.type?.startsWith('image/')&&item.url);
  const files=list.filter(item=>!images.includes(item));
  const imageMarkup=images.length?`<div class="ds-ai-message-images" data-count="${Math.min(images.length,3)}">${images.map(item=>`<figure class="ds-ai-message-image"><img src="${escapeHTML(item.url)}" alt="${escapeHTML(item.name)}" loading="lazy"></figure>`).join('')}</div>`:'';
  const fileMarkup=files.map(item=>{
    const ext=(item.name.split('.').pop()||'').slice(0,4).toUpperCase();
    const size=formatAttachmentSize(item.size);
    return `<div class="ds-ai-message-file" title="${escapeHTML(item.name)}">
      <span class="ds-ai-message-file-icon" aria-hidden="true">${specimenAsset('ai-conversation/e85f0','text-secondary')}</span>
      <span class="ds-ai-message-file-meta"><span class="ds-ai-message-file-name">${escapeHTML(item.name)}</span><span class="ds-ai-message-file-detail">${[ext,size].filter(Boolean).join(' · ')}</span></span>
    </div>`;
  }).join('');
  return `<div class="ds-ai-message-attachments" role="group" aria-label="已发送附件 ${list.length} 个">${imageMarkup}${fileMarkup}</div>`;
}
function renderAiConversation(id,{resultsHeader=false}={}) {
  const title='<strong>你的日志分析助手</strong>';
  const header=resultsHeader
    ? `<header class="ds-ai-header ds-ai-header--owl" data-node-id="120:3511"><search-owl state="idle" aria-hidden="true"></search-owl>${title}</header>`
    : `<header class="ds-ai-header"><log-ai-dot state="default" aria-hidden="true"></log-ai-dot>${title}${conversationButton('新对话','new',{type:'left-icon',icon:'ai-conversation/d6929'})}</header>`;
  const controls=`${conversationButton('添加附件','attach',{icon:'ai-conversation/fa31f',type:'icon-button large',small:false})}<div class="ds-ai-composer-actions">${selectControl(`${id}-model`,'选择模型')}${conversationButton('发送','send',{type:'primary',disabled:true})}</div>`;
  return `<section class="ds-ai-conversation" id="${escapeHTML(id)}" aria-label="AI 对话框" data-node-id="542:3479" data-chart-color-fallback="141:9">
    <span class="ds-data-card-background" aria-hidden="true"></span>
    ${header}
    <div class="ds-ai-history"><div class="ds-ai-messages ds-ai-scroll" role="log" aria-label="对话记录" aria-live="polite" tabindex="0"></div></div>
    <form class="ds-ai-composer">${catalogueField('textarea',false,{id:`${id}-question`,label:'继续追问',placeholder:'继续追问',clearable:false,footer:controls})}<input type="file" multiple hidden aria-label="添加附件"></form>
    <div class="ds-ai-review-overlay" data-node-id="542:3905" hidden>${renderConversationReview(escapeHTML(id))}</div>
  </section>`;
}

function renderAiAnalysisCard(result,{index,selected=false,unavailable=false,showIcon=true}={}) {
  const count=typeof result.total==='number'?result.total.toLocaleString('en-US'):escapeHTML(result.total??'');
  const detail=result.detail===undefined?`<span>${escapeHTML(result.service)}</span> <span>${count}次错误</span>`:escapeHTML(result.detail);
  return `<button type="button" class="ds-ai-result" data-node-id="542:3991"${index===undefined?'':` data-conversation-action="result-${index}"`} aria-pressed="${selected}"${unavailable?' aria-disabled="true"':''}>
    <span class="ds-data-card-background" aria-hidden="true"></span>
    ${showIcon?`<span class="ds-ai-result-icon">${specimenAsset('ai-conversation/68bb8','icon-canvas')}</span>`:''}
    <span class="ds-ai-result-content">
      <strong>${escapeHTML(result.title||'接口错误分析')}</strong>
      <small>${detail}</small>
    </span>
    ${specimenAsset('d616a','icon-canvas','ds-ai-result-arrow')}
  </button>`;
}

function renderAiAnalysisCardExamples() {
  const result={service:'Payment',total:'1876'};
  return `<div class="ds-ai-result-examples">${renderAiAnalysisCard({...result,title:'错误日志里出现最多的异常'})}${renderAiAnalysisCard(result,{selected:true})}</div>`;
}

function renderAiStatusIcon({size=18,lazy=false,variant='thinking'}={}) {
  if(variant==='spiral')return `<span class="ds-ai-status-icon" aria-hidden="true">${renderDotLoader('spiral',size)}</span>`;
  return `<iframe class="ds-ai-status-icon" src="assets/ai-chat/thinking-dots-500.svg#${document.documentElement.dataset.theme}" width="${size}" height="${size}"${lazy?' loading="lazy"':''} sandbox="allow-scripts" title="思考中" tabindex="-1" aria-hidden="true"></iframe>`;
}

function renderAiStatus(status,announce=false) {
  const loading=status==='正在生成数据看板'||status==='正在拆解自然语言';
  const icon=loading?renderAiStatusIcon({variant:status==='正在拆解自然语言'?'spiral':'thinking'}):'';
  return `<div class="ds-ai-status"${announce?' role="status"':''}>${icon}<span class="ds-ai-status-label${loading?' ds-loading-text-sweep':''}">${escapeHTML(status)}</span></div>`;
}

function renderAiMessageTime(time=new Date(),today) {
  // Older examples passed a display label instead of a date.
  if(typeof time==='string'){
    const parts=/^((?:星期|周)[一二三四五六日天])\s*(\d{1,2}:\d{2})$/.exec(time);
    if(!parts)return `<time>${escapeHTML(time)}</time>`;
    return `<time><span>${parts[1]}</span> <span>${parts[2]}</span></time>`;
  }
  const weekday=aiConversationWeekday.format(time);
  const clock=`${timePad(time.getHours())}:${timePad(time.getMinutes())}`;
  return `<time datetime="${time.toISOString()}"><span data-message-weekday${timeDateKey(time)===today?' hidden':''}>${weekday}</span> <span>${clock}</span></time>`;
}

function refreshAiMessageWeekdays() {
  const now=new Date();
  const today=timeDateKey(now);
  document.querySelectorAll('.ds-ai-message-tools time[datetime]').forEach(stamp=>{
    stamp.querySelector('[data-message-weekday]').hidden=timeDateKey(new Date(stamp.dateTime))===today;
  });
  const midnight=timeDay(now);
  midnight.setDate(midnight.getDate()+1);
  setTimeout(refreshAiMessageWeekdays,midnight-now);
}
refreshAiMessageWeekdays();

function wireAiConversation(root,{onSubmit,onNew,onResult,previewScrollbar=false}={}) {
  const messages=root.querySelector('.ds-ai-messages');
  const owl=root.querySelector('.ds-ai-header search-owl');
  const dot=root.querySelector('.ds-ai-header log-ai-dot');
  const form=root.querySelector('form');
  const field=form.querySelector('.catalogue-field');
  const input=form.querySelector('textarea');
  const fileInput=form.querySelector('input[type="file"]');
  const send=form.querySelector('[data-conversation-action="send"]');
  send.type='submit';
  send.removeAttribute('aria-label');
  const model=createSelect(form.querySelector('[data-select]'),{label:'选择模型',options:aiConversationModels,placement:'top'});
  model.setValue(aiConversationModels[0]);
  const popup=document.getElementById(`select-popup-${root.id}-model`);
  popup.classList.add('ds-ai-model-menu');
  const attachments=document.createElement('div');
  attachments.className='ds-ai-attachments';
  attachments.hidden=true;
  field.prepend(attachments);
  const preview=document.createElement('div');
  preview.className='ds-ai-image-preview';
  preview.hidden=true;
  preview.setAttribute('popover','manual');
  document.body.append(preview);
  const review=root.querySelector('.ds-ai-review');
  const reviewOverlay=review.parentElement;
  const reviewBody=review.querySelector('.ds-ai-review-body');
  const background=[root.querySelector('.ds-ai-header'),messages.parentElement,form];
  const reviewTitle=review.querySelector('h3');
  const reviewTime=window.dsTimePicker.attach(review.querySelector('[data-time-picker]'));
  const reviewSelects=conversationReviewFields.map(({id,label,options})=>{
    const selectId=`${root.id}-review-${id}`;
    const control=createSelect(review.querySelector(`[data-select="${selectId}"]`),{label,options,closedArrow:'time-notifications/5afa9'});
    document.getElementById(`select-popup-${selectId}`).classList.add('ds-ai-review-menu');
    return control;
  });
  let items=[],files=[],pendingFiles=[],busy=false,composing=false,selected=-1,pending=null,previewLatestTurn=false;
  let analysisComplete=false;
  let parseTimer,uploadTimer;

  function syncScrollbarExample() {
    if(!previewScrollbar)return;
    messages.parentElement.toggleAttribute('data-scrollbar-example',
      selected>=0&&!pending&&messages.scrollHeight<=messages.clientHeight);
  }
  if(previewScrollbar)new ResizeObserver(syncScrollbarExample).observe(messages);
  function scrollToLatestMessages(){
    const preview=messages.querySelector('.ds-ai-preview-turn');
    messages.scrollTop=preview
      ?preview.getBoundingClientRect().top-messages.firstElementChild.getBoundingClientRect().top
      :messages.scrollHeight;
  }
  const previewObserver=new ResizeObserver(()=>{
    if(!messages.clientHeight)return;
    scrollToLatestMessages();
    previewObserver.disconnect();
  });

  function syncSend() {
    send.disabled=busy||Boolean(pending)||!input.value.trim()||files.some(file=>file.progress!==undefined);
  }
  function syncOwl() {
    if(!owl)return;
    if(pending||input.value.trim())analysisComplete=false;
    const pose=!reviewOverlay.hidden?'found':busy||pending?'working':
      input.value.trim()?'thinking':analysisComplete?'complete':'idle';
    if(owl.state!==pose)owl.state=pose;
  }
  function syncInput() {
    syncSend();
    syncOwl();
    input.style.height='66px';
    input.style.height=Math.min(154,Math.max(66,input.scrollHeight))+'px';
  }
  function hidePreview(){
    if(preview.matches(':popover-open'))preview.hidePopover();
    preview.hidden=true;
    preview.replaceChildren();
  }
  function positionPreview(){
    if(preview.hidden)return;
    if(!root.getClientRects().length){hidePreview();return;}
    const rect=field.getBoundingClientRect();
    preview.style.left=Math.max(8,Math.min(rect.left+12,innerWidth-216))+'px';
    preview.style.top=Math.max(8,rect.top-preview.offsetHeight+2)+'px';
  }
  document.addEventListener('scroll',positionPreview,true);
  window.addEventListener('resize',positionPreview);
  function stopUploadTimerIfIdle() {
    if(files.some(file=>file.uploadStartedAt!==undefined))return;
    clearInterval(uploadTimer);
    uploadTimer=undefined;
  }
  function renderAttachments() {
    hidePreview();
    attachments.hidden=!files.length;
    attachments.innerHTML=files.map((file,index)=>{
      const name=escapeHTML(file.name);
      const uploading=file.progress!==undefined;
      const icon=specimenAsset(file.type.startsWith('image/')?'ai-conversation/cb796':'ai-conversation/e85f0','text-secondary');
      const progress=uploading?`<span class="ds-ai-attachment-progress" role="progressbar" aria-label="正在上传 ${name}" aria-valuenow="${file.progress}" style="--attachment-progress:${file.progress}%">${file.progress}%</span>`:'';
      const remove=conversationButton(`${uploading?'取消上传':'移除'} ${name}`,`remove-${index}`,{type:'icon-button inline-icon-button',icon:closeIconAssets.large,small:false,tooltip:uploading});
      return `<span class="ds-ai-attachment">
        <button type="button" class="ds-ai-attachment-name" data-preview="${index}" title="${name}"${uploading?' disabled':''}>${icon}<span>${name}</span></button>
        ${progress}${remove}
      </span>`;
    }).join('');
    stopUploadTimerIfIdle();
    syncSend();
  }
  function updateAttachmentUploads() {
    const now=performance.now();
    files.forEach((file,index)=>{
      if(file.uploadStartedAt===undefined)return;
      const progress=Math.min(100,Math.floor((now-file.uploadStartedAt)/aiAttachmentUploadDuration*100));
      const card=attachments.children[index];
      const indicator=card.querySelector('.ds-ai-attachment-progress');
      if(progress<100){
        file.progress=progress;
        indicator.style.setProperty('--attachment-progress',`${progress}%`);
        indicator.setAttribute('aria-valuenow',String(progress));
        indicator.textContent=`${progress}%`;
        return;
      }
      delete file.uploadStartedAt;
      delete file.progress;
      indicator.remove();
      card.querySelector('[data-preview]').disabled=false;
      const remove=card.querySelector('[data-conversation-action]');
      remove.setAttribute('aria-label',`移除 ${file.name}`);
      remove.dataset.name=`移除 ${file.name}-默认`;
      remove.removeAttribute('data-tooltip');
    });
    stopUploadTimerIfIdle();
    syncSend();
  }
  function clearAttachments() {
    files.forEach(file=>{if(file.url?.startsWith('blob:'))URL.revokeObjectURL(file.url);});
    files=[];
    renderAttachments();
  }
  function showPreview(index) {
    const file=files[index];
    if(!file?.url||file.progress!==undefined){hidePreview();return;}
    const image=document.createElement('img');
    image.src=file.url;image.alt=file.name;
    image.addEventListener('load',positionPreview,{once:true});
    image.addEventListener('error',()=>{if(preview.contains(image))hidePreview();},{once:true});
    preview.replaceChildren(image);preview.hidden=false;
    if(!preview.matches(':popover-open'))preview.showPopover();
    positionPreview();
  }
  function messageTools(message,index,today) {
    const isUser=message.role==='user';
    const ink=isUser?'text-secondary':'icon-canvas';
    const second=isUser
      ?conversationButton('编辑问题',`edit-${index}`,{type:'icon-button',icon:'ai-conversation/d4ed0',small:false,tooltip:true})
      :conversationButton('复制分享内容',`share-${index}`,{type:'icon-button',icon:'ai-conversation/40074',ink,small:false,tooltip:true});
    return `<div class="ds-ai-message-tools">${conversationButton('复制内容',`copy-${index}`,{type:'icon-button',icon:'ai-conversation/40795',ink,small:false,tooltip:true})}${second}${renderAiMessageTime(message.time,today)}</div>`;
  }
  function renderMessages() {
    const visibleMessages=pending?[...items,pending]:items;
    const today=timeDateKey(new Date());
    const markup=visibleMessages.map((message,index)=>{
      const isUser=message.role==='user';
      const tools=messageTools(message,index,today);
      const text=message.text?`<div class="ds-ai-message-text">${escapeHTML(message.text)}</div>`:'';
      if(isUser)return `<article class="ds-ai-message is-user">${renderMessageAttachments(message.attachments)}${text}${tools}</article>`;

      const status=message.status?renderAiStatus(message.status):'';
      const result=message.result?renderAiAnalysisCard(message.result,{index,selected:selected===index,unavailable:busy}):'';
      return `<article class="ds-ai-message is-assistant"><div class="ds-ai-return">${status}${text}${result}</div>${tools}</article>`;
    });
    const preview=previewLatestTurn&&!pending&&!busy&&markup.length>=2;
    messages.innerHTML=(preview?`${markup.slice(0,-2).join('')}<div class="ds-ai-preview-turn">${markup.slice(-2).join('')}</div>`:markup.join(''))
      +(pending?renderAiStatus('正在拆解自然语言',true):busy?renderAiStatus('正在生成数据看板',true):'');
    if(dot)dot.state=busy?'searching':'default';
    previewObserver.disconnect();
    if(preview&&!messages.clientHeight)previewObserver.observe(messages);
    scrollToLatestMessages();
    syncInput();
    syncScrollbarExample();
  }
  function showReviewOverlay(visible) {
    reviewOverlay.hidden=!visible;
    background.forEach(element=>{element.inert=visible;});
    if(visible)reviewBody.scrollTop=0;
  }
  function startReview(question) {
    if(!question||busy||pending)return;
    hidePreview();
    closeActiveSelect();
    // Attachments go out with the question before parsing starts; the composer is emptied right away.
    pendingFiles=files;
    pending={role:'user',text:question,time:new Date(),attachments:files.map(({file,name,type,url})=>({file,name,type,url,size:file?.size}))};
    files=[];
    renderAttachments();
    reviewTime.setValue(timeExampleRange());
    reviewSelects.forEach((select,index)=>select.setValue(conversationReviewFields[index].options[0]));
    input.value='';
    form.inert=true;
    renderMessages();
    parseTimer=setTimeout(()=>{
      showReviewOverlay(true);
      syncOwl();
      root.dataset.nodeId='542:3838';
      if(root.getClientRects().length)reviewTitle.focus({preventScroll:true});
    },aiChatParseDuration);
  }
  function closeReview() {
    if(!pending)return;
    clearTimeout(parseTimer);
    pending=null;
    reviewTime.close();
    closeActiveSelect();
    showReviewOverlay(false);
    root.dataset.nodeId='542:3479';
    renderMessages();
  }
  function cancelReview() {
    if(!pending)return;
    input.value=pending.text;
    // Cancel puts the attachments back into the composer.
    files=pendingFiles;pendingFiles=[];
    renderAttachments();
    closeReview();
    input.focus();
  }
  function confirmReview() {
    if(!pending||reviewOverlay.hidden)return;
    const question=pending.text;
    const [source,region,metric]=reviewSelects.map(select=>select.getValue());
    const detail={model:model.getValue(),attachments:pending.attachments||[],review:{time:reviewTime.getValue(),source,region,metric}};
    // Sent images keep their preview URL for the message, so they are not revoked here.
    pendingFiles=[];
    closeReview();
    input.focus();
    onSubmit?.(question,detail);
  }
  const messageAt=index=>items[index]??pending;
  function selectResult(index) {
    selected=index;
    messages.querySelectorAll('.ds-ai-result').forEach(button=>{
      button.setAttribute('aria-pressed',String(button.dataset.conversationAction===`result-${index}`));
    });
    syncScrollbarExample();
  }
  root.addEventListener('click',async event=>{
    const button=event.target.closest('[data-conversation-action]');
    const action=button?.dataset.conversationAction;
    if(action==='cancel-review'){cancelReview();return;}
    if(action==='confirm-review'){confirmReview();return;}
    if(action==='attach')fileInput.click();
    if(action==='new'){closeReview();clearAttachments();input.value='';syncInput();onNew?.();}
    if(action?.startsWith('remove-')) {
      const [file]=files.splice(Number(action.slice(7)),1);
      if(file?.url?.startsWith('blob:'))URL.revokeObjectURL(file.url);
      renderAttachments();input.focus();
    }
    if(action?.startsWith('result-')){
      if(busy)return;
      selectResult(Number(action.slice(7)));
      onResult?.(items[selected].result);
    }
    if(action?.startsWith('edit-')){
      input.value=messageAt(Number(action.slice(5))).text;
      closeReview();syncInput();input.focus();
    }
    if(action?.startsWith('copy-')||action?.startsWith('share-')) {
      const message=messageAt(Number(action.split('-')[1]));
      try {await copyButtonText(button,message.text);toast('已复制内容');}
      catch {toast('复制失败，请检查浏览器剪贴板权限');}
    }
  });
  review.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&!event.defaultPrevented){event.preventDefault();cancelReview();}
  });
  fileInput.addEventListener('change',()=>{
    const uploadStartedAt=performance.now();
    for(const file of fileInput.files){
      if(file.size>fileUploadLimit){toast('文件大小不得超过 100 MB',{tone:'error'});continue;}
      files.push({name:file.name,type:file.type,file,url:file.type.startsWith('image/')?URL.createObjectURL(file):null,progress:0,uploadStartedAt});
    }
    fileInput.value='';renderAttachments();input.focus();
    // The prototype keeps attachments local while previewing the upload states.
    if(uploadTimer===undefined&&files.some(file=>file.uploadStartedAt!==undefined)){
      uploadTimer=setInterval(updateAttachmentUploads,80);
    }
  });
  attachments.addEventListener('pointerover',event=>{
    const card=event.target.closest('.ds-ai-attachment');
    if(event.pointerType==='touch'||!card||card.contains(event.relatedTarget))return;
    showPreview(Number(card.querySelector('[data-preview]').dataset.preview));
  });
  attachments.addEventListener('pointerout',event=>{
    const card=event.target.closest('.ds-ai-attachment');
    if(event.pointerType!=='touch'&&card&&!card.contains(event.relatedTarget))hidePreview();
  });
  attachments.addEventListener('focusin',event=>{
    const target=event.target.closest('[data-preview]:focus-visible');
    if(target)showPreview(Number(target.dataset.preview));
  });
  attachments.addEventListener('focusout',event=>{if(event.target.matches('[data-preview]'))hidePreview();});
  attachments.addEventListener('pointercancel',hidePreview);
  attachments.addEventListener('click',event=>{
    const target=event.target.closest('[data-preview]');
    if(event.pointerType==='touch'&&target)showPreview(Number(target.dataset.preview));
  });
  document.addEventListener('pointerdown',event=>{
    if(!preview.hidden&&!attachments.contains(event.target))hidePreview();
  });
  input.addEventListener('input',syncInput);
  input.addEventListener('compositionstart',()=>composing=true);
  input.addEventListener('compositionend',()=>{composing=false;syncInput();});
  input.addEventListener('keydown',event=>{
    if(event.key==='Enter'&&!event.shiftKey){
      event.preventDefault();
      if(!composing&&!event.isComposing&&event.keyCode!==229)form.requestSubmit();
    }
  });
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if(composing||send.disabled)return;
    startReview(input.value.trim());
  });
  window.addEventListener('pagehide',clearAttachments);
  return {
    setMessages(next,{loading=false,selectedResult=null,showLatestTurn=false}={}){
      // Celebrate whenever an active analysis finishes with an assistant reply, never on restored history.
      analysisComplete=busy&&!loading&&next.at(-1)?.role==='assistant';
      items=next;
      busy=loading;
      selected=selectedResult?items.findIndex(item=>item.result===selectedResult):-1;
      previewLatestTurn=showLatestTurn;
      renderMessages();
    },
    focus(){input.focus();},
    reset(){analysisComplete=false;closeReview();input.value='';clearAttachments();syncInput();},
    setDraft(text){
      closeReview();
      input.value=text;
      syncInput();
    },
    selectResult(result){
      selectResult(result?items.findIndex(item=>item.result===result):items.findLastIndex(item=>item.result));
    },
    requestFollowup(question){
      if(busy||pending)return;
      clearAttachments();
      startReview(question);
      messages.scrollIntoView({block:'nearest',behavior:'smooth'});
    }
  };
}

function renderAiConversationExample() {
  return `<div class="ds-ai-example-conversation">${renderAiConversation('ai-conversation-example',{resultsHeader:true})}</div>`;
}
function wireAiConversationExample() {
  const root=document.getElementById('ai-conversation-example');
  const sampleTime=timeDay(new Date());
  sampleTime.setDate(sampleTime.getDate()-1);
  sampleTime.setHours(9,14);
  let items=[{role:'user',time:sampleTime,text:'这里是对话内容'.repeat(10)+'这里'},{role:'assistant',time:sampleTime,text:'这里是输出的内容'.repeat(11),status:'已生成结果',result:{service:'Payment',total:'1876'}}];
  const controller=wireAiConversation(root,{
    previewScrollbar:true,
    onNew(){items=[];controller.setMessages(items);controller.focus();},
    onSubmit(text,detail){
      const time=new Date();
      items.push({role:'user',text,time,attachments:detail.attachments},{role:'assistant',time,text:detail.attachments.length?'附件已添加到本地演示对话。接入服务后可进行内容分析。':'这是组件交互演示，可以继续输入问题。'});
      controller.setMessages(items);
    }
  });
  controller.setMessages(items);
}
