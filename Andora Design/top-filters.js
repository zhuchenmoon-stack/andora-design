'use strict';

function renderTopFilters(options,{multiple=false,inverse=false,borderless=false,label=`${inverse?'反白':borderless?'无框':''}${multiple?'多选':'单选'}顶部筛选`,node,tabPanel}={}) {
  const initial=Math.max(0,options.findIndex(option=>option.checked));
  const icon=multiple?specimenAsset('top-filters/305a3','text-secondary'):'';
  const background=inverse||borderless?'':'<span class="ds-data-card-background ds-data-card-background--selected" aria-hidden="true"></span>';
  const kind=multiple?'multiple':tabPanel?'tabs':'single';
  const role={multiple:'group',tabs:'tablist',single:'radiogroup'}[kind];
  const appearance=inverse?' is-inverse':borderless?' is-borderless':'';
  return `<div class="ds-top-filters${appearance}" data-top-filters="${kind}" role="${role}" aria-label="${escapeHTML(label)}"${node?` data-node-id="${escapeHTML(node)}"`:''}>${options.map((option,index)=>{
    const checked=multiple?Boolean(option.checked):index===initial;
    const attributes=kind==='tabs'
      ?`role="tab" aria-selected="${checked}" aria-controls="${escapeHTML(tabPanel)}" tabindex="${checked?0:-1}"`
      :multiple?`aria-pressed="${checked}"`:`role="radio" aria-checked="${checked}" tabindex="${checked?0:-1}"`;
    const count=option.count===undefined?'':`<strong class="ds-top-filter-count">${escapeHTML(option.count)}</strong>`;
    const id=option.id?` id="${escapeHTML(option.id)}"`:'';
    return `<button type="button"${id} class="button ds-top-filter-option${count?' has-count':''}" data-filter-value="${escapeHTML(option.value)}" ${attributes}>${icon}<span class="ds-top-filter-label">${escapeHTML(option.label)}</span>${count}${background}</button>`;
  }).join('')}</div>`;
}

function wireTopFilters(root) {
  const kind=root.dataset.topFilters;
  const multiple=kind==='multiple';
  const attribute={multiple:'aria-pressed',tabs:'aria-selected',single:'aria-checked'}[kind];
  const options=Array.from(root.querySelectorAll('[data-filter-value]'));
  const checked=option=>option.getAttribute(attribute)==='true';

  function select(option,{notify=true}={}) {
    if(multiple)option.setAttribute(attribute,String(!checked(option)));
    else {
      if(checked(option))return;
      options.forEach(item=>{
        item.setAttribute(attribute,String(item===option));
        item.tabIndex=item===option?0:-1;
      });
    }
    const values=options.filter(checked).map(item=>item.dataset.filterValue);
    if(notify)root.dispatchEvent(new CustomEvent('topfilterchange',{bubbles:true,detail:{values}}));
  }

  root.addEventListener('click',event=>{
    const option=event.target.closest('[data-filter-value]');
    if(option&&options.includes(option))select(option);
  });
  if(multiple)return;
  root.addEventListener('keydown',event=>{
    const index=options.indexOf(event.target);
    if(index<0)return;
    const previous=(index-1+options.length)%options.length,next=(index+1)%options.length;
    const keys={ArrowLeft:previous,ArrowRight:next,Home:0,End:options.length-1};
    if(kind==='single'){keys.ArrowUp=previous;keys.ArrowDown=next;}
    const target=keys[event.key];
    if(target===undefined)return;
    event.preventDefault();
    select(options[target]);
    options[target].focus();
  });
  return {setValue(value){const option=options.find(item=>item.dataset.filterValue===value);if(option)select(option,{notify:false});}};
}

function renderTopFilterExamples() {
  const labels=['选项一','选项二','选项三','选项四','这里是选项五'];
  const options=labels.map((label,index)=>({label,value:String(index+1)}));
  const single=[{...options[0],label:'这里是选项一'},...options.slice(1)];
  const multiple=['已选选项一','默认选项二','悬停在选项三','选项四']
    .map((label,index)=>({...options[index],label,checked:index===0||index===3}));
  const inverseMultiple=[...multiple.slice(0,3),{...multiple[3],label:'已选选项四'}];
  const borderless=options.map((option,index)=>({...option,checked:index===2}));
  return `<div class="top-filter-examples">
    ${renderTopFilters(single,{node:'542:3255'})}
    ${renderTopFilters(multiple,{multiple:true,node:'542:3266'})}
    ${renderTopFilters(options,{inverse:true,node:'542:3287'})}
    ${renderTopFilters(inverseMultiple,{multiple:true,inverse:true,node:'542:3298'})}
    ${renderTopFilters(borderless,{borderless:true,node:'542:3319'})}
  </div>`;
}
