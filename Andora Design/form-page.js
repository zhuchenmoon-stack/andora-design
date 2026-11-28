'use strict';

const formStepLabels=['预览搜索字段','选择数据表','字段映射','快速创建定时任务','常规信息'];
const projectFormOrder={
  step:['project','creator','duration','directory','type','audience','cover','paper','access','invite'],
  left:['project','creator','duration','type','audience','directory','cover','paper','access','invite'],
  top:['project','creator','duration','type','audience','directory','cover','access','paper','invite']
};

function formExampleRow(id,label,content,{required=false,group='',headingExtra='',fullWidth=false}={}) {
  const title=group?'span':'label';
  const heading=`<${title} class="form-example-label"${group?` id="${id}-label"`:` for="${id}"`}>${required?'<span class="form-example-required" aria-hidden="true">*</span>':''}${escapeHTML(label)}</${title}>`;
  return `<div class="form-example-row${fullWidth?' form-example-row-wide':''}">
    ${headingExtra?`<div class="form-example-heading">${heading}${headingExtra}</div>`:heading}
    <div class="form-example-control"${group?` role="${group}" aria-labelledby="${id}-label"`:''}>${content}</div>
  </div>`;
}

function renderProjectFormFields(prefix,layout,{
  errorPreview=false,
  fieldNames=projectFormOrder[layout],
  inviteHint='开启后将允许成员邀请任何人加入，开启后将允许成员邀请任何人加入，开启后将允许成员邀请任何人加入。'
}={}) {
  const id=name=>`${prefix}-${name}`;
  const step=layout==='step',top=layout==='top';
  const nameField=(name,label,repeats)=>{
    const inputId=id(name);
    const errorId=errorPreview?`${inputId}-error`:'';
    const input=catalogueField('input',false,{
      id:inputId,label,placeholder:step?`请输入${label}`:undefined,
      required:step&&name==='project-name',error:errorPreview,
      value:errorPreview?'这里是错误样式':'',readOnly:errorPreview,describedBy:errorId
    });
    if(step)return input;
    const message=errorId?`<p class="form-example-error" id="${errorId}">${'这里是提示文字'.repeat(repeats)}</p>`:'';
    return `<div class="form-example-input-stack">${input}${message}</div>`;
  };
  const directoryLabel=step?'上传目录':'项目目录';
  const directory=selectControl(id('directory'),directoryLabel,false,{
    placeholder:step?'请选择一个上传目录':'请选择一个目录',triggerId:id('directory-trigger')
  });
  const localTag=catalogueTag(catalogueTagVariants[0],false,{label:'本地项目'});
  const access=catalogueSwitch(true,false,{id:id('access'),label:'允许任何人加入'});
  const invite=catalogueSwitch(false,false,{id:id('invite'),label:'邀请需创建者确认',describedBy:id('invite-hint')});
  const fields={
    project:()=>formExampleRow(id('project-name'),'项目名称',nameField('project-name','项目名称',1),{required:step}),
    creator:()=>formExampleRow(id('creator'),'创建者姓名',nameField('creator','创建者姓名',24)),
    duration:()=>formExampleRow(id('duration'),'持续时间',catalogueNumber({id:id('duration'),label:'持续时间（分钟）',required:step}),{required:step}),
    directory:()=>formExampleRow(id('directory-trigger'),directoryLabel,`<div class="form-example-directory">${directory}${top?'':localTag}</div>`,{required:step,headingExtra:top?localTag:''}),
    type:()=>{
      const types=['个人项目','团队项目','小组项目','企业项目'].map((label,index)=>catalogueChoice('radio',{label,name:id('project-type'),checked:index===1,disabled:index===3}));
      return formExampleRow(id('type'),'类型',`<div class="choice-group form-example-choices">${types.join('')}</div>`,{required:step,group:'radiogroup'});
    },
    audience:()=>{
      const audiences=['人群类型一','团队类型二','类型三','类型五','动物类型'].map((label,index)=>catalogueChoice('checkbox',{label,name:id('audience'),checked:index>=1&&index<=3,disabled:index===4}));
      return formExampleRow(id('audience'),top?'适应人群':'适用人群',`<div class="choice-group form-example-choices">${audiences.join('')}</div>`,{required:step,group:'group'});
    },
    cover:()=>formExampleRow(id('cover'),top?'上传图片':'项目封面',renderImageUpload(id('cover')),{group:'group'}),
    paper:()=>formExampleRow(id('paper'),top?'上传文件':'项目白皮书',renderFileUpload(id('paper')),{group:'group',fullWidth:top}),
    access:()=>formExampleRow(id('access'),'权限',`<div class="form-example-switch">${access}<label for="${id('access')}">允许任何人加入</label></div>`),
    invite:()=>formExampleRow(id('invite'),'成员邀请权限',`<div class="form-example-switch">${invite}<label for="${id('invite')}">邀请需创建者确认</label></div><p class="form-example-hint" id="${id('invite-hint')}">${escapeHTML(inviteHint)}</p>`,{fullWidth:top})
  };
  return fieldNames.map(field=>fields[field]()).join('');
}

function renderCatalogueGridFormActions({id,title}) {
  const tabs=catalogueTabs({label:`${title}状态`,labels:['默认','错误提示'],small:true,panels:[`${id}-default`,`${id}-error`]});
  return `<div class="catalogue-header-actions">${tabs}</div>`;
}

function renderCatalogueGridForm({id,formLayout,node,variants}) {
  const panelIds=[`${id}-default`,`${id}-error`];
  const actions=formLayout==='left'?renderStepActions({demo:true}):'';
  const panels=panelIds.map((panelId,index)=>{
    const errorPreview=index===1;
    return `<div class="grid-form-preview-panel" id="${panelId}" role="tabpanel" aria-labelledby="${panelId}-tab"${errorPreview?' hidden':''}>
      <form class="ds-grid-form" data-form-layout="${formLayout}" data-node-id="${errorPreview?variants.error:node}" aria-labelledby="heading-${id}">
        ${renderProjectFormFields(errorPreview?panelId:id,formLayout,{errorPreview})}
        ${actions}
      </form>
    </div>`;
  });
  return `<div class="grid-form-preview">${panels.join('')}</div>`;
}

function selectCatalogueGridFormVariant(tab) {
  const panelId=tab.getAttribute('aria-controls');
  $$('.grid-form-preview-panel',tab.closest('.catalogue-content-card')).forEach(panel=>{
    panel.hidden=panel.id!==panelId;
  });
}

function renderFormPage() {
  return `<section class="form-page" data-node-id="349:1520" aria-label="步骤表单">
    ${renderSteps(formStepLabels,{label:'表单步骤',node:'349:2764'})}
    <form class="form-example" data-node-id="363:3549" aria-label="表单示例" novalidate>
      <div class="form-example-fields">${renderProjectFormFields('form','step')}</div>
      ${renderStepActions({submit:true})}
    </form>
  </section>`;
}

function wireProjectFormDirectory(form,{assetBase,preventPageScroll}={}) {
  const host=$('.form-example-directory .ds-select',form);
  return createSelect(host,{
    label:$('.ds-select-trigger',host).getAttribute('aria-label'),
    options:['项目根目录','项目文档','共享目录'],
    assetBase,preventPageScroll
  });
}

function wireFormPage(container) {
  const form=$('form',container);
  const project=$('#form-project-name',form),duration=$('#form-duration',form);
  const directoryTrigger=$('#form-directory-trigger',form);
  const directory=wireProjectFormDirectory(form);
  const audience=$('[name="form-audience"]',form);
  const rules=new Map([
    [project,()=>project.value.trim()?null:{message:'请填写必填项'}],
    [duration,()=>{
      const {badInput,valueMissing,valid}=duration.validity;
      if(badInput)return {message:'请输入有效的数字',invalid:true};
      if(valueMissing)return {message:'请填写必填项'};
      if(!valid)return {message:'请输入大于或等于 0 的整数',invalid:true};
      return null;
    }],
    [directoryTrigger,()=>directory.getValue()?null:{message:'请选择一个上传目录'}],
    [audience,()=>$('[name="form-audience"]:checked',form)?null:{message:'请至少选择一项适用人群'}]
  ]);
  let invalidControl;
  form.addEventListener('input',event=>{
    if(event.target!==invalidControl||rules.get(invalidControl)()?.invalid)return;
    invalidControl.removeAttribute('aria-invalid');
    invalidControl=null;
  });
  form.addEventListener('focusout',event=>event.target.removeAttribute('data-validation-focus'));
  function canAdvance() {
    invalidControl?.removeAttribute('aria-invalid');
    invalidControl=null;
    for(const [control,check] of rules){
      const issue=check();
      if(!issue)continue;
      if(issue.invalid){
        invalidControl=control;
        control.setAttribute('aria-invalid','true');
      }
      control.toggleAttribute('data-validation-focus',!issue.invalid);
      control.focus();
      generalTooltip?.showPrompt(control,issue.message);
      return false;
    }
    return true;
  }
  wireSteps(container,{form,canAdvance,onConfirm:()=>toast('表单已确认（示例）')});
}
