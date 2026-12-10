'use strict';

const imageUploadSample='assets/image-upload/76a3c.jpg';
const imageUploadLimit=10*1024*1024;
const imageUploadHint='请上传JPG/PNG格式，大小不超过10M';
const imageUploadSizeError='图片大小不得超过10M，请重新上传';
const imageUploadNodes={empty:'357:3035',uploaded:'357:3037',uploading:'476:1738',error:'476:1786'};

function renderImageUpload(id,{preview='',description='',progress=null,error=''}={}) {
  const hintId=`${id}-hint`;
  const state=error?'error':progress!==null?'uploading':preview?'uploaded':'empty';
  const uploaded=Boolean(preview);
  const uploading=state==='uploading';
  const label=uploaded||uploading?'重新上传':'上传图片';
  const trigger=catalogueButton({id:'upload-trigger',type:'left-icon',title:label,label,icon:'image-upload/0ac39',ink:'icon-input'},false,true,{demo:false,labelSlot:true});
  return `<div class="ds-image-upload" data-image-upload data-upload-state="${state}" data-uploaded="${uploaded}" data-node-id="${imageUploadNodes[state]}">
    <div class="ds-image-upload-thumb">
      ${uploaded?`<img class="ds-image-upload-photo" src="${escapeHTML(preview)}" alt="${escapeHTML(description)}" data-ink="none">`:''}
      ${specimenAsset('image-upload/c9702','text-tertiary','ds-image-upload-placeholder')}
      <div class="ds-image-upload-uploading"${uploading?'':' hidden'}>${renderUploadProgress(progress??0)}</div>
      <div class="ds-image-upload-actions"${uploaded?'':' hidden'}>
        <button type="button" class="icon-button" data-image-zoom data-tooltip aria-label="预览图片">${specimenAsset('image-upload/72f0a','color-ff')}</button>
        <button type="button" class="icon-button" data-image-remove data-tooltip aria-label="删除图片">${specimenAsset('icons/d13d7','color-ff')}</button>
      </div>
    </div>
    <div class="ds-image-upload-controls">
      ${trigger}<input type="file" accept="image/jpeg,image/png,.jpg,.jpeg,.png" hidden>
      <p class="ds-image-upload-hint" id="${escapeHTML(hintId)}" aria-live="polite">${escapeHTML(error||imageUploadHint)}</p>
    </div>
  </div>`;
}

function renderImageUploadExamples() {
  return `<div class="image-upload-examples">
    ${renderImageUpload('image-upload-empty')}
    ${renderImageUpload('image-upload-filled',{preview:imageUploadSample,description:'示例图片'})}
    ${renderImageUpload('image-upload-progress',{progress:67})}
    ${renderImageUpload('image-upload-error',{error:imageUploadSizeError})}
  </div>`;
}

function openImageUploadPreview(photo,onClose) {
  const dialog=document.createElement('dialog');
  dialog.className='ds-modal-dialog ds-image-upload-dialog';
  dialog.setAttribute('aria-labelledby','image-upload-preview-title');
  dialog.innerHTML=modalMarkup({id:'image-upload-preview',title:'图片预览',footer:false,resizable:false,body:'<img class="ds-image-upload-enlarged">'});
  const image=dialog.querySelector('.ds-image-upload-enlarged');
  image.src=photo.src;
  image.alt=photo.alt;
  dialog.addEventListener('click',event=>{
    if(event.target===dialog||event.target.closest('[data-modal-close]'))dialog.close();
  });
  dialog.addEventListener('close',()=>{
    dialog.remove();
    onClose();
  },{once:true});
  document.body.append(dialog);
  dialog.showModal();
}

async function isSupportedImage(file) {
  const bytes=new Uint8Array(await file.slice(0,8).arrayBuffer());
  return bytes[0]===0xff&&bytes[1]===0xd8&&bytes[2]===0xff||
    [0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a].every((value,index)=>bytes[index]===value);
}

function wireImageUpload(root) {
  const thumb=root.querySelector('.ds-image-upload-thumb');
  const actions=root.querySelector('.ds-image-upload-actions');
  const uploading=root.querySelector('.ds-image-upload-uploading');
  const indicator=uploading.querySelector('.ds-upload-progress');
  const trigger=root.querySelector('.ds-image-upload-controls .button');
  const caption=trigger.querySelector('[data-button-label]');
  const input=root.querySelector('input[type="file"]');
  const zoom=root.querySelector('[data-image-zoom]');
  const removeButton=root.querySelector('[data-image-remove]');
  const hint=root.querySelector('.ds-image-upload-hint');
  const photo=root.querySelector('.ds-image-upload-photo')||document.createElement('img');
  if(!photo.parentElement){
    photo.className='ds-image-upload-photo';
    photo.hidden=true;
    thumb.prepend(photo);
  }
  trigger.setAttribute('aria-describedby',hint.id);
  let objectUrl,cancelProgress,revision=0;

  function showState(state,message=imageUploadHint) {
    const loaded=photo.hasAttribute('src');
    const uploaded=loaded&&state!=='uploading';
    photo.hidden=actions.hidden=!uploaded;
    uploading.hidden=state!=='uploading';
    root.dataset.uploadState=state;
    root.dataset.uploaded=String(uploaded);
    root.dataset.nodeId=imageUploadNodes[state];
    thumb.removeAttribute('data-actions-visible');
    caption.textContent=state==='uploaded'||state==='uploading'?'重新上传':'上传图片';
    trigger.setAttribute('aria-label',caption.textContent);
    hint.textContent=message;
  }

  function change(file) {
    root.dispatchEvent(new CustomEvent('imageuploadchange',{bubbles:true,detail:{file}}));
  }

  async function select(file) {
    const current=++revision;
    cancelProgress?.();
    if(file.size>imageUploadLimit){showState('error',imageUploadSizeError);return;}
    setUploadProgress(indicator,0);
    showState('uploading');
    let previewUrl;
    try{
      const supported=await isSupportedImage(file);
      if(current!==revision)return;
      if(!supported){showState('error','请选择JPG或PNG格式的图片');return;}
      previewUrl=URL.createObjectURL(file);
      const image=new Image();
      image.src=previewUrl;
      await image.decode();
      if(current!==revision)return;
      const source=previewUrl;
      const stop=previewLocalUpload(indicator,()=>{
        cancelProgress=undefined;
        if(objectUrl)URL.revokeObjectURL(objectUrl);
        objectUrl=source;
        photo.src=source;
        photo.alt=file.name;
        showState('uploaded');
        change(file);
      });
      previewUrl=undefined;
      cancelProgress=()=>{
        stop();
        URL.revokeObjectURL(source);
      };
    }catch{
      if(current===revision)showState('error','无法读取这张图片，请重新上传');
    }finally{
      if(previewUrl)URL.revokeObjectURL(previewUrl);
    }
  }

  trigger.addEventListener('click',()=>input.click());
  input.addEventListener('change',()=>{
    const [file]=input.files;
    input.value='';
    if(file)select(file);
  });
  thumb.addEventListener('click',event=>{
    if(!actions.hidden&&!event.target.closest('button')&&matchMedia('(hover:none)').matches)thumb.toggleAttribute('data-actions-visible');
  });
  thumb.addEventListener('pointermove',()=>{
    if(thumb.hasAttribute('data-preview-dismissed'))thumb.removeAttribute('data-preview-dismissed');
  });
  zoom.addEventListener('click',()=>openImageUploadPreview(photo,()=>{
    thumb.removeAttribute('data-actions-visible');
    thumb.setAttribute('data-preview-dismissed','');
    if(trigger.isConnected)trigger.focus({preventScroll:true});
    generalTooltip?.dismiss(zoom);
  }));
  removeButton.addEventListener('click',async()=>{
    const source=photo.src;
    const confirmed=await openConfirmation({id:'image-upload-confirmation',title:'确认删除图片？',description:'删除后可重新上传图片。'});
    if(!confirmed||photo.src!==source||photo.hidden){
      removeButton.focus({preventScroll:true});
      return;
    }
    revision++;
    if(objectUrl)URL.revokeObjectURL(objectUrl);
    objectUrl=undefined;
    photo.removeAttribute('src');
    photo.alt='';
    showState('empty');
    change(null);
    trigger.focus({preventScroll:true});
  });
}
