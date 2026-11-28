'use strict';

const reportHypothesisCriteria=['变更相关','链路定位','错误日志','替代原因排除'];

function hasCompleteHypothesisEvidence({checks,ruledOut}) {
  return !ruledOut && checks?.length===reportHypothesisCriteria.length && checks.every(Boolean);
}

function reportHypothesisLetter(index) {
  return (index+10).toString(36).toUpperCase();
}

function hypothesisAction(action,label,{index,icon,primary=false}={}) {
  const type=primary?'primary':icon?'regular left-icon':'regular';
  const target=index===undefined?'':` data-hypothesis-index="${index}"`;
  return catalogueButton({title:label,label,icon,type},false,true,{demo:false})
    .replace('<button ',`<button data-hypothesis-action="${action}"${target} `);
}

function reportHypothesisStatus(hypothesis) {
  if(hypothesis.decision==='root')return ['已确认为根因','green'];
  if(hypothesis.decision==='review')return ['待复查','yellow'];
  if(hypothesis.ruledOut)return ['已排除',''];
  if(hasCompleteHypothesisEvidence(hypothesis))return ['有证据支持','green'];
  return ['待验证','brand'];
}

function renderHypothesisDetail(hypothesis,index,{evidenceItems,evidenceButton,tag,reportTime}) {
  const {title,evidence,against=[],checks,next,updatedAt=reportTime,ruledOut,decision}=hypothesis;
  const [status,tone]=reportHypothesisStatus(hypothesis);
  const actions=[];
  if(!ruledOut&&decision!=='root'){
    actions.push(hypothesisAction('review',decision==='review'?'取消复查':'标记需复查',{index,icon:'icons/todo'}));
    if(hasCompleteHypothesisEvidence(hypothesis))actions.push(hypothesisAction('confirm','确认作为根因',{index,primary:true}));
  }
  const fields=[[['判断状态',()=>tag(status,tone),2],['最近更新',updatedAt,2]]];
  if(checks){
    const criteria=reportHypothesisCriteria.map((label,i)=>tag(label+(checks[i]?' · 已核实':' · 待核实'),checks[i]?'green':''));
    fields.push([['证据完备度',()=>`<div class="report-criteria"><strong>${checks.filter(Boolean).length} / ${reportHypothesisCriteria.length}</strong>${criteria.join('')}</div>`,4]]);
  }
  if(next)fields.push([['下一步检查',next,4]]);
  const id='report-hypothesis-'+index;
  const conclusion=catalogueContentCard({
    id,title:'假设 '+reportHypothesisLetter(index),titleId:id+'-title',
    actions:`<div class="report-hypothesis-actions">${actions.join('')}</div>`,
    body:`<div class="report-hypothesis-summary">${renderInfoBar(title,{tone:'blue',icon:false})}
      ${renderDescriptionList(fields,{vertical:true,label:'判断与复核'})}</div>`
  });
  const rows=[
    ...evidence.map(id=>({id,stance:'支持',tone:'green'})),
    ...against.map(id=>({id,stance:'反对',tone:'yellow'}))
  ];
  const table=renderDataTable(rows,{
    label:'关联证据',actions:false,emptyContent:'暂无关联证据',
    columns:[
      {title:'证据编号',className:'hypothesis-code-col',render:row=>evidenceButton(row.id,'overview')},
      {title:'关系',className:'hypothesis-stance-col',render:row=>tag(row.stance,row.tone)},
      {title:'调查记录',render:row=>escapeHTML(evidenceItems[row.id].detail)}
    ]
  });
  return conclusion+catalogueContentCard({
    title:'关联证据',actions:`<span class="report-evidence-count">支持 ${evidence.length} · 反对 ${against.length}</span>`,body:table
  });
}

function renderReportHypotheses(hypotheses,selectedIndex,options) {
  const rows=hypotheses.map((hypothesis,index)=>({
    content:catalogueChoice('radio',{
      name:'report-hypothesis',value:index,checked:index===selectedIndex,
      label:`假设 ${reportHypothesisLetter(index)} · ${reportHypothesisStatus(hypothesis)[0]}`,
      description:hypothesis.shortTitle||hypothesis.title
    })
  }));
  const selector=catalogueContentCard({
    title:'调查假设',titleId:'report-hypotheses-title',actions:hypothesisAction('add','提出新假设',{icon:'icons/36bb5'}),
    body:renderDataList([{rows}],{className:'ds-list--multiple',label:'选择要查看的假设'})
  });
  return `<div class="report-hypotheses"><div class="report-hypotheses-layout">${selector}
    <div class="report-hypothesis-detail">${renderHypothesisDetail(hypotheses[selectedIndex],selectedIndex,options)}</div>
  </div></div>`;
}

function openReportHypothesisForm() {
  const id='report-hypothesis-form';
  const dialog=document.createElement('dialog');
  dialog.className='ds-modal-dialog report-hypothesis-dialog';
  dialog.setAttribute('aria-labelledby',id+'-title');
  dialog.innerHTML=modalMarkup({
    id,title:'提出新假设',resizable:false,
    body:`<form id="${id}" class="report-hypothesis-form">
      <label for="${id}-hypothesis">假设内容</label>
      ${catalogueField('textarea',false,{id:id+'-hypothesis',label:'假设内容',placeholder:'描述可能的原因或影响',required:true,maxLength:160})}
      <label for="${id}-next">下一步检查（选填）</label>
      ${catalogueField('textarea',false,{id:id+'-next',label:'下一步检查',placeholder:'填写用于验证假设的检查项',maxLength:240})}
    </form>`,
    actions:catalogueButton({title:'取消',label:'取消',type:'regular'},false,false,{demo:false})
      .replace('<button ','<button data-modal-close="cancel" ')
      +catalogueButton({title:'提出假设',label:'提出假设',type:'primary'},false,false,{demo:false,submit:true})
        .replace('<button ',`<button form="${id}" `)
  });
  const field=dialog.querySelector('#'+id+'-hypothesis');
  let hypothesis=null;
  return new Promise(resolve=>{
    dialog.addEventListener('click',event=>{if(event.target.closest('[data-modal-close]'))dialog.close();});
    dialog.addEventListener('close',()=>{
      dialog.remove();
      resolve(hypothesis);
    },{once:true});
    field.addEventListener('input',()=>field.setCustomValidity(''));
    dialog.querySelector('form').addEventListener('submit',event=>{
      event.preventDefault();
      const title=field.value.trim();
      if(!title){
        field.setCustomValidity('请输入假设内容');
        field.reportValidity();
        return;
      }
      hypothesis={title,evidence:[],next:dialog.querySelector('#'+id+'-next').value.trim()};
      dialog.close();
    });
    document.body.append(dialog);
    dialog.showModal();
    field.focus();
  });
}
