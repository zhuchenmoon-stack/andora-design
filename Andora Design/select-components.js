'use strict';
const selectArrowAssets={closed:'fields/select-chevron-down',open:'fields/select-chevron-up'};
const selectExamples=[['single','单选'],['searchable','带搜索'],['cascade','级联单选'],['multiple','多选'],['cascade-multiple','级联多选'],['small','小尺寸','single']];
const selectMenuNodes={single:'241:3274',searchable:'241:3305',cascade:'241:3337',multiple:'241:3405','cascade-multiple':'241:3426','cascade-child':'241:3374','cascade-multiple-child':'241:3463'};
const regionExamples=[
  ['广东省',[['广州市',['越秀区','天河区']],['深圳市',['福田区','南山区']]]],
  ['浙江省',[['杭州市',['西湖区','滨江区']],['宁波市',['海曙区','鄞州区']]]],
  ['江苏省',[['南京市',['玄武区','秦淮区']],['苏州市',['姑苏区','吴中区']]]],
  ['山东省',[['济南市',['历下区','市中区']],['青岛市',['市南区','崂山区']]]],
  ['福建省',[['福州市',['鼓楼区','仓山区']],['厦门市',['思明区','湖里区']]]],
  ['四川省',[['成都市',['锦江区','武侯区']],['绵阳市',['涪城区','游仙区']]]],
  ['湖北省',[['武汉市',['江岸区','武昌区']],['宜昌市',['西陵区','伍家岗区']]]],
  ['湖南省',[['长沙市',['岳麓区','长沙县']],['株洲市',['荷塘区','天元区']]]]
].map(([label,cities])=>({label,children:cities.map(([label,districts])=>({label,children:districts}))}));
function selectControl(id,label,disabled=false,{placeholder,triggerId='',multiple=id.includes('multiple'),size='regular'}={}){
  const small=size==='small';
  return `<div class="ds-select${multiple?' is-multiple':''}" data-select="${id}"${small?' data-size="small" data-node-id="652:2361"':''}${placeholder?` data-placeholder="${escapeHTML(placeholder)}"`:''}><button type="button"${triggerId?` id="${escapeHTML(triggerId)}"`:''} class="ds-select-trigger" aria-label="${escapeHTML(label)}" aria-haspopup="dialog" aria-expanded="false" aria-controls="select-popup-${id}"${disabled?' disabled':''}><span class="ds-select-value">${escapeHTML(placeholder??`请选择${multiple?'多个':'一个'}选项`)}</span><span class="ds-select-arrow">${specimenAsset(selectArrowAssets.closed,disabled?'button-border':'icon-input')}</span></button><button type="button" class="ds-select-clear" aria-label="清空${escapeHTML(label)}" hidden>${specimenAsset(closeIconAssets.small,'icon-input')}</button></div>`;
}
function renderSelectExamples() {
  return `<div class="select-examples">${selectExamples.map(([id,label])=>`<div class="select-example">
    <span class="select-example-label">${label}</span>
    ${selectControl(id,label,false,{placeholder:id==='cascade'?'请选择省市区':undefined,size:id==='small'?'small':'regular'})}
  </div>`).join('')}</div>`;
}
function renderSelectDisabled(){return selectControl('disabled','下拉选择框（禁用）',true);}
let activeSelectClose;
function closeActiveSelect() {
  activeSelectClose?.();
}
function wireSelectExamples(){
  selectExamples.forEach(([id,label,variant=id])=>createSelect($('[data-select="'+id+'"]'),{label,variant,options:id==='cascade'?regionExamples:undefined}));
}
function createSelect(host,{label='下拉选择框',variant='single',options,fitOptions=false,fitMenu=false,align='start',placement='auto',closedArrow=selectArrowAssets.closed,assetBase='assets/',assetURL=file=>`${assetBase}${file}.svg`,portalRoot,preventPageScroll=false,onChange}={}){
  const id=host.dataset.select;
  const base=['选项一','选项二','选项三','选项四','选项五','选项六'];
  const trigger=$('.ds-select-trigger',host),value=$('.ds-select-value',host),arrow=$('.ds-select-arrow img',host),clear=$('.ds-select-clear',host);
  const multi=variant.includes('multiple'),cascade=variant.includes('cascade'),searchable=variant==='searchable';
  const placeholder=host.dataset.placeholder??`请选择${multi?'多个':'一个'}选项`;
  const labels=multi?['多选一','多选二','这里是多选三','多选四','多选五','多选六']:base;
  const entries=options??labels.map((label,i)=>{
    const hasChildren=cascade&&(!multi||[0,3,4,5].includes(i));
    return {label,children:hasChildren?['一','二','三','四','五','六'].map(n=>`子项${n}`):[]};
  });
  const nodes=new Map();
  function normalize(entry,index,parent=null){
    const {label,value,tagLabel,children}=typeof entry==='string'?{label:entry}:entry;
    const node={id:parent?`${parent.id}-${index}`:String(index),label,value:value??label,tagLabel,parent,
      level:parent?parent.level+1:0,pathLabel:parent?`${parent.pathLabel} / ${label}`:label};
    nodes.set(node.id,node);
    node.children=cascade&&children?.length?children.map((child,i)=>normalize(child,i,node)):null;
    node.leaves=node.children?node.children.flatMap(child=>child.leaves):[node];
    return node;
  }
  const data=entries.map((entry,index)=>normalize(entry,index));
  const leaves=data.flatMap(node=>node.leaves),selected=new Set();
  const controller=new AbortController();
  const listen=(target,type,handler,capture=false)=>target.addEventListener(type,handler,{capture,signal:controller.signal});
  let sizing;
  if(fitOptions&&!multi&&!cascade){
    host.classList.add('ds-select-fit-options');
    sizing=document.createElement('div');
    sizing.className='select-width-options';
    sizing.setAttribute('aria-hidden','true');
    sizing.inert=true;
    sizing.innerHTML=data.map(node=>`<span>${escapeHTML(node.label)}</span>`).join('');
    host.append(sizing);
  }
  let branches=[],query='',composing=false,restoringParent=false;
  const popup=document.createElement('div');popup.className='ds-select-popup';popup.id=`select-popup-${id}`;popup.setAttribute('role','dialog');popup.setAttribute('aria-label',label+'选项');popup.hidden=true;
  (portalRoot??host.closest('dialog')??document.body).append(popup);
  popup.dataset.selectPopup=variant;
  popup.toggleAttribute('data-fit-menu',fitMenu&&!cascade);
  popup.classList.toggle('is-multiple',multi);
  const state=n=>{const count=n.leaves.filter(leaf=>selected.has(leaf.id)).length;return count===n.leaves.length?'true':count?'mixed':'false';};
  function sync(){
    const chosen=leaves.filter(n=>selected.has(n.id));
    value.classList.toggle('has-value',chosen.length>0);
    value.innerHTML=chosen.length?(multi?chosen.slice(0,3).map(n=>`<span class="tag">${escapeHTML(n.tagLabel??n.label)}</span>`).join('')+(chosen.length>3?`<span class="select-more">+${chosen.length-3}</span>`:''):escapeHTML(chosen[0].pathLabel)):escapeHTML(placeholder);
    trigger.title=chosen.map(n=>multi?n.label:n.pathLabel).join('、');
    clear.hidden=!(multi&&chosen.length&&!popup.hidden);
    arrow.parentElement.style.visibility=clear.hidden?'':'hidden';
    arrow.classList.toggle('source-arrow',popup.hidden&&closedArrow!==selectArrowAssets.closed);
    arrow.src=assetURL(popup.hidden?closedArrow:selectArrowAssets.open);
  }
  function position(){
    if(popup.hidden)return;
    if(!host.getClientRects().length){close();return;}
    const rect=trigger.getBoundingClientRect();
    if(!cascade&&!fitMenu)popup.style.setProperty('--select-menu-width',`${rect.width}px`);
    popup.style.maxHeight=Math.max(0,innerHeight-16)+'px';
    const width=popup.offsetWidth,height=popup.offsetHeight;
    popup.style.left=Math.max(8,Math.min(align==='end'?rect.right-width+2:rect.left-2,innerWidth-width-8))+'px';
    const below=rect.bottom+4,above=rect.top-height-4;
    const openAbove=(placement==='top'&&above>=8)||below+height>innerHeight-8;
    popup.style.top=Math.max(8,openAbove?above:below)+'px';
  }
  function row(n){
    const checked=state(n),hasChildren=!!n.children;
    const expanded=branches[n.level]===n;
    const art=multi?`<span class="choice-art select-check" aria-hidden="true">${checkboxMark(checked==='true'?'checked':checked==='mixed'?'mixed':'unchecked')}</span>`:`<span class="select-tick" aria-hidden="true">${checked==='true'?specimenAsset(checkIconAsset,'icon-canvas'):''}</span>`;
    return `<div class="select-option-row${expanded?' branch-open':''}"><button type="button" class="select-option" role="${multi?'menuitemcheckbox':'menuitemradio'}" aria-checked="${checked}" data-option="${n.id}" data-child="${n.level>0}">${art}<span class="select-option-label">${escapeHTML(n.label)}</span></button>${hasChildren?`<button type="button" class="select-expand" aria-label="展开${escapeHTML(n.label)}" aria-expanded="${expanded}" data-expand="${n.id}">${specimenAsset('d616a','icon-canvas')}</button>`:''}</div>`;
  }
  const filter=nodes=>nodes.filter(n=>!query||n.label.includes(query)||n.children?.some(c=>c.label.includes(query)));
  const resultMarkup=()=>filter(data).map(n=>row(n)).join('')||'<p class="select-empty" role="status">暂无匹配选项</p>';
  function childMenuMarkup(branch){
    const node=selectMenuNodes[variant+'-child'];
    return `<div class="select-menu select-child-menu" data-select-level="${branch.level+1}" data-node-id="${node}"><div role="menu" aria-label="子选项">${branch.children.map(row).join('')}</div></div>`;
  }
  function render(){
    const search=searchable?catalogueField('search',false,{label:'搜索选项',placeholder:'搜索选项',value:query,className:'select-menu-search'}):'';
    popup.innerHTML=`<div class="select-menu" data-select-level="0" data-node-id="${selectMenuNodes[variant]}">${search}<div role="menu" aria-label="${escapeHTML(label)}">${resultMarkup()}</div></div>${branches.map(childMenuMarkup).join('')}`;
    position();
  }
  // Update only the results; replacing the input cancels the browser's IME session.
  function updateSearchResults(){
    $('.select-menu > [role="menu"]',popup).innerHTML=resultMarkup();
    $('.select-menu-search .catalogue-clear',popup).hidden=!query;
    position();
  }
  function close(focus=false){
    if(activeSelectClose===close)activeSelectClose=undefined;
    popup.hidden=true;
    trigger.setAttribute('aria-expanded','false');
    branches=[];
    composing=false;
    sync();
    if(focus)trigger.focus({preventScroll:preventPageScroll});
  }
  function open(){
    closeActiveSelect();activeSelectClose=close;generalTooltip?.dismissPrompt(trigger);
    query='';
    popup.classList.remove('using-pointer');
    const chosen=cascade&&!multi?nodes.get(selected.values().next().value):undefined;
    for(let parent=chosen?.parent;parent;parent=parent.parent)branches.unshift(parent);
    popup.hidden=false;trigger.setAttribute('aria-expanded','true');render();sync();
    return chosen;
  }
  function setBranch(level,branch,focus=false){
    if(branches[level]!==branch){
      branches=branches.slice(0,level);
      $$('.select-child-menu',popup).slice(level).forEach(menu=>menu.remove());
      const current=$(`[data-select-level="${level}"]`,popup);
      $$('.select-option-row',current).forEach(row=>{
        const exp=$('[data-expand]',row),active=Boolean(exp&&exp.dataset.expand===branch?.id);
        row.classList.toggle('branch-open',active);
        exp?.setAttribute('aria-expanded',String(active));
      });
      if(branch){branches.push(branch);popup.insertAdjacentHTML('beforeend',childMenuMarkup(branch));}
      position();
    }
    if(focus)$(`[data-select-level="${level+1}"] .select-option`,popup)?.focus();
  }
  function expand(node,focus=false){setBranch(node.level,node.children?node:undefined,focus);}
  listen(trigger,'click',()=>{
    if(!popup.hidden){close();return;}
    const chosen=open();
    if(chosen)$(`[data-option="${chosen.id}"]`,popup)?.scrollIntoView({block:'nearest',inline:'nearest'});
  });
  listen(trigger,'keydown',e=>{
    if(e.key==='Escape'){if(!popup.hidden){e.preventDefault();close();}return;}
    if(!['ArrowDown','ArrowUp'].includes(e.key))return;
    e.preventDefault();
    const chosen=popup.hidden?open():cascade&&!multi?nodes.get(selected.values().next().value):undefined;
    popup.classList.remove('using-pointer');
    const target=chosen&&$(`[data-option="${chosen.id}"]`,popup);
    (target??(searchable?$('input',popup):$('.select-option',popup)))?.focus();
  });
  listen(clear,'click',()=>{selected.clear();sync();render();trigger.focus();onChange?.(getValue());});
  listen(popup,'click',e=>{
    if(e.target.closest('.select-menu-search .catalogue-clear')){query='';composing=false;const input=$('input',popup);input.value='';updateSearchResults();input.focus();return;}
    const exp=e.target.closest('[data-expand]');if(exp){expand(nodes.get(exp.dataset.expand),true);return;}
    const option=e.target.closest('[data-option]');if(!option)return;
    const n=nodes.get(option.dataset.option);
    if(n.children&&!multi){expand(n,true);return;}
    if(multi){const on=state(n)!=='true';n.leaves.forEach(c=>on?selected.add(c.id):selected.delete(c.id));render();$(`[data-option="${n.id}"]`,popup)?.focus();}
    else{selected.clear();selected.add(n.id);close(true);}
    sync();
    onChange?.(getValue());
  });
  const trackPointer=e=>{
    popup.classList.add('using-pointer');
    const row=e.target.closest('.select-option-row'),option=row?.querySelector('[data-option]');
    if(option&&cascade)expand(nodes.get(option.dataset.option));
  };
  listen(popup,'pointerover',trackPointer);
  listen(popup,'pointermove',trackPointer);
  listen(popup,'focusin',e=>{
    if(!cascade||restoringParent||popup.classList.contains('using-pointer'))return;
    const option=e.target.closest('[data-option]');
    if(option)expand(nodes.get(option.dataset.option));
  });
  listen(popup,'compositionstart',e=>{if(e.target.matches('input'))composing=true;});
  listen(popup,'compositionend',e=>{if(!e.target.matches('input'))return;composing=false;query=e.target.value;updateSearchResults();});
  listen(popup,'input',e=>{if(!e.target.matches('input')||composing||e.isComposing)return;query=e.target.value;updateSearchResults();});
  listen(popup,'keydown',e=>{
    if(composing||e.isComposing||e.keyCode===229)return;
    popup.classList.remove('using-pointer');
    if(e.key==='Escape'){e.preventDefault();close(true);return;}
    if(e.key==='Tab'){close(true);return;}
    const option=e.target.closest('[data-option]');
    const node=option&&nodes.get(option.dataset.option);
    if(e.key==='ArrowRight'&&node?.children){e.preventDefault();expand(node,true);return;}
    if(e.key==='ArrowLeft'&&node?.parent){
      e.preventDefault();
      const parent=node.parent;
      restoringParent=true;
      $(`[data-option="${parent.id}"]`,popup)?.focus();
      restoringParent=false;
      setBranch(parent.level,undefined);
      return;
    }
    if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)&&(!e.target.matches('input')||e.key==='ArrowDown')){
      e.preventDefault();const menu=e.target.closest('[role=menu]')||$('[role=menu]',popup),items=$$('[data-option]',menu);if(!items.length)return;
      const i=items.indexOf(e.target),next=e.key==='Home'?0:e.key==='End'?items.length-1:(i+(e.key==='ArrowUp'?-1:1)+items.length)%items.length;items[next].focus();
    }
  });
  listen(document,'pointerdown',e=>{if(!popup.hidden&&!host.contains(e.target)&&!popup.contains(e.target))close();});
  listen(document,'scroll',position,true);
  listen(window,'resize',position);
  const observer=new ResizeObserver(position);
  observer.observe(trigger);
  observer.observe(popup);
  sync();
  function getValue(){const chosen=leaves.filter(n=>selected.has(n.id)).map(n=>n.value??n.label);return multi?chosen:(chosen[0]??'');}
  return {
    getValue,
    setValue(value){
      const values=new Set(multi&&Array.isArray(value)?value:[value]);
      selected.clear();
      for(const leaf of leaves){
        if(values.has(leaf.value)){selected.add(leaf.id);if(!multi)break;}
      }
      close();
    },
    reset(){selected.clear();close();},
    destroy(){
      controller.abort();
      observer.disconnect();
      if(activeSelectClose===close)activeSelectClose=undefined;
      trigger.setAttribute('aria-expanded','false');
      popup.remove();
      if(sizing){
        sizing.remove();
        host.classList.remove('ds-select-fit-options');
      }
    }
  };
}
