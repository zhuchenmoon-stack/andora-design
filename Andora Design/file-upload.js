'use strict';

const fileUploadLimit=100*1024*1024;
const fileUploadHint='文件大小不得超过100M';
const fileUploadSizeError='文件大小不得超过100M，请重新上传';
const fileUploadNodes={empty:'363:3420',uploaded:'363:3422',uploading:'476:1759',error:'476:1777'};

function renderUploadProgress(value,icon='icons/d51df') {
  return `<div class="ds-upload-progress" role="progressbar" aria-label="上传进度" aria-valuenow="${value}">
    ${specimenAsset(icon,'text-secondary','ds-loading-icon')}<strong class="ds-upload-percent">${value}%</strong>
  </div>`;
}

function setUploadProgress(indicator,value) {
  indicator.setAttribute('aria-valuenow',String(value));
  indicator.querySelector('.ds-upload-percent').textContent=`${value}%`;
}

function previewLocalUpload(indicator,complete) {
  const duration=1600;
  const started=performance.now();
  const timer=setInterval(()=>{
    const percent=Math.min(100,Math.floor((performance.now()-started)/duration*100));
    setUploadProgress(indicator,percent);
    if(percent===100){
      clearInterval(timer);
      complete();
    }
  },80);
  return ()=>clearInterval(timer);
}

function renderFileUpload(id,{filename='',progress=null,error=''}={}) {
  const hintId=`${id}-hint`;
  const state=error?'error':progress!==null?'uploading':filename?'uploaded':'empty';
  const uploaded=state==='uploaded';
  const uploading=state==='uploading';
  const trigger=catalogueButton({id:'file-upload-trigger',type:'left-icon',title:'上传文件',label:'上传文件',icon:'image-upload/0ac39',ink:'icon-input'},false,true,{demo:false});
  return `<div class="ds-file-upload" id="${escapeHTML(id)}" data-file-upload data-upload-state="${state}" data-uploaded="${uploaded}" data-node-id="${fileUploadNodes[state]}">
    <div class="ds-file-upload-empty"${uploaded||uploading?' hidden':''}>
      ${trigger}
      <p class="ds-file-upload-hint" id="${escapeHTML(hintId)}" aria-live="polite">${escapeHTML(error||fileUploadHint)}</p>
    </div>
    <div class="ds-file-upload-uploading"${uploading?'':' hidden'}>
      ${renderUploadProgress(progress??0,'file-upload/f0d48')}
      <span class="ds-file-upload-name">${escapeHTML(filename)}</span>
    </div>
    <div class="ds-file-upload-filled"${uploaded?'':' hidden'}>
      <span class="ds-file-upload-icon">${specimenAsset('icons/9d62f','icon-input')}</span>
      <span class="ds-file-upload-name">${escapeHTML(filename)}</span>
      <button type="button" class="icon-button inline-icon-button" data-file-remove data-tooltip aria-label="删除文件">${specimenAsset('icons/d13d7')}</button>
    </div>
    <input type="file" hidden>
  </div>`;
}

function renderFileUploadExamples() {
  const filename='2026年日志行业白皮书.docx';
  return `<div class="file-upload-examples">
    ${renderFileUpload('file-upload-empty')}
    ${renderFileUpload('file-upload-filled',{filename})}
    ${renderFileUpload('file-upload-progress',{filename,progress:67})}
    ${renderFileUpload('file-upload-error',{error:fileUploadSizeError})}
  </div>`;
}

function wireFileUpload(root) {
  const empty=root.querySelector('.ds-file-upload-empty');
  const filled=root.querySelector('.ds-file-upload-filled');
  const uploading=root.querySelector('.ds-file-upload-uploading');
  const name=filled.querySelector('.ds-file-upload-name');
  const pendingName=uploading.querySelector('.ds-file-upload-name');
  const indicator=uploading.querySelector('.ds-upload-progress');
  const trigger=empty.querySelector('.button');
  const hint=empty.querySelector('.ds-file-upload-hint');
  const removeButton=filled.querySelector('[data-file-remove]');
  const input=root.querySelector('input[type="file"]');
  let selectedFile=null,cancelProgress;

  trigger.setAttribute('aria-describedby',hint.id);

  function showState(state,message=fileUploadHint) {
    const uploaded=state==='uploaded';
    root.dataset.uploadState=state;
    root.dataset.uploaded=String(uploaded);
    root.dataset.nodeId=fileUploadNodes[state];
    empty.hidden=uploaded||state==='uploading';
    filled.hidden=!uploaded;
    uploading.hidden=state!=='uploading';
    hint.textContent=message;
  }

  function setFile(file) {
    selectedFile=file;
    name.textContent=file?.name??'';
    showState(file?'uploaded':'empty');
    root.dispatchEvent(new CustomEvent('fileuploadchange',{bubbles:true,detail:{file}}));
  }

  trigger.addEventListener('click',()=>input.click());
  input.addEventListener('change',()=>{
    const [file]=input.files;
    input.value='';
    if(!file)return;
    cancelProgress?.();
    if(file.size>fileUploadLimit){
      showState('error',fileUploadSizeError);
      trigger.focus({preventScroll:true});
      return;
    }
    const restoreFocus=document.activeElement===trigger;
    pendingName.textContent=file.name;
    setUploadProgress(indicator,0);
    showState('uploading');
    cancelProgress=previewLocalUpload(indicator,()=>{
      cancelProgress=undefined;
      setFile(file);
      if(restoreFocus&&document.activeElement===document.body)removeButton.focus({preventScroll:true});
    });
  });
  removeButton.addEventListener('click',async()=>{
    const file=selectedFile;
    const confirmed=await openConfirmation({id:`${root.id}-confirmation`,title:'确认删除文件？',description:'删除后可重新上传文件。'});
    if(confirmed&&selectedFile===file&&root.dataset.uploadState==='uploaded'){
      setFile(null);
      trigger.focus({preventScroll:true});
    }
    else removeButton.focus({preventScroll:true});
  });
}
