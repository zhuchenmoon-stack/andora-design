'use strict';
(() => {
  const root=document.getElementById('chart-colors-view');
  const {collection,tokens}=window.chartColorData;
  const defaultKey='design-system-chart-color-default';
  const validMode=id=>collection.modes.some(mode=>mode.modeId===id)?id:null;
  let defaultMode=null;
  let initialMode=collection.defaultModeId;
  try {
    defaultMode=validMode(localStorage.getItem(defaultKey));
    initialMode=defaultMode||validMode(localStorage.getItem('design-system-chart-color-mode'))||initialMode;
  } catch {}
  const groups=new Map();
  tokens.forEach(token=>{
    if(!groups.has(token.group))groups.set(token.group,[]);
    groups.get(token.group).push(token);
  });
  const hueLabels={blue:'蓝色',cyan:'青色',green:'绿色',purple:'紫色',gray:'灰色',brown:'棕色',yellow:'黄色',orange:'橙色',pink:'粉色',red:'红色'};
  const channels=['r','g','b'];
  const format=value=>{
    const rgb=channels.map(c=>Math.round(value[c]*255));
    return value.a===1?'#'+rgb.map(c=>c.toString(16).padStart(2,'0')).join(''):`rgba(${rgb.join(', ')}, ${Number(value.a.toFixed(4))})`;
  };
  const linearize=channel=>channel<=0.04045?channel/12.92:((channel+0.055)/1.055)**2.4;
  function swatchInk(color,surface){
    const [r,g,b]=channels.map((channel,index)=>linearize(color[channel]*color.a+surface[index]*(1-color.a)));
    const luminance=0.2126*r+0.7152*g+0.0722*b;
    // At this threshold black and white have equal contrast against the composited swatch.
    return luminance>=0.179?'#000':'var(--color-ff)';
  }
  const modes=collection.modes.map(mode=>({label:mode.name,value:mode.modeId,id:`color-mode-${mode.modeId.replace(':','-')}`}));
  const paletteTabs=renderTopFilters(modes,{label:'图表颜色模式',tabPanel:'chart-colors-palettes',node:'451:3200'});
  const defaultButtonMarkup=catalogueButton({
    id:'chart-color-default',title:'已设为默认',label:'已设为默认',
    type:'chart-colors-default inverse left-icon',icon:checkIconAsset,ink:'button-inverse-text'
  },false,false,{demo:false,labelSlot:true});
  const colorScales=[...groups].map(([name,colors])=>{
    colors.sort((a,b)=>a.level-b.level);
    const {hue,order}=colors[0];
    return `<section class="chart-color-card" aria-labelledby="chart-color-heading-${order}">
      <header class="chart-color-heading">
        <h2 id="chart-color-heading-${order}">${escapeHTML(hueLabels[hue]??hue)}</h2>
        <p>${escapeHTML(name)}</p>
      </header>
      <div class="chart-color-scale">${colors.map(token=>`
        <button type="button" class="chart-color-item" data-color-id="${token.id}" data-level="${token.level}" style="background-color:var(${token.cssName})">
          <span>${escapeHTML(`${token.hue}-${token.level}`)}</span>
          <span class="chart-color-value"></span>
        </button>`).join('')}</div>
    </section>`;
  }).join('');
  root.innerHTML=`
    <div class="chart-colors-toolbar">${paletteTabs}${defaultButtonMarkup}</div>
    <div class="chart-color-palettes" id="chart-colors-palettes" role="tabpanel">${colorScales}</div>`;
  const paletteFilters=root.querySelector('[data-top-filters="tabs"]');
  const paletteControl=wireTopFilters(paletteFilters);
  const palettes=root.querySelector('#chart-colors-palettes');
  const firstScale=palettes.querySelector('.chart-color-scale');
  const swatches=tokens.map(token=>({token,item:palettes.querySelector(`[data-color-id="${token.id}"]`)}));
  const defaultButton=root.querySelector('.chart-colors-default');
  const filterDefs=document.querySelector('.theme-filters defs');
  filterDefs.insertAdjacentHTML('beforeend',`
    <filter id="chart-palette-heat" color-interpolation-filters="sRGB"></filter>
    ${['red','blue','purple'].map(name=>`<filter id="chart-palette-${name}" color-interpolation-filters="sRGB"><feFlood flood-color="var(--chart-color-${name}-100)"/><feComposite in2="SourceGraphic" operator="in"/></filter>`).join('')}
    <filter id="chart-palette-purple-line" color-interpolation-filters="sRGB"><feFlood/><feComposite in2="SourceGraphic" operator="in"/></filter>
  `);
  const heatFilter=filterDefs.querySelector('#chart-palette-heat');
  const heatToken=tokens.find(token=>token.cssName==='--chart-color-red-100');
  const purpleToken=tokens.find(token=>token.cssName==='--chart-color-purple-100');

  function applyDefaultPalette() {
    if(!defaultMode) {
      delete document.documentElement.dataset.chartColorMode;
      return;
    }
    document.documentElement.dataset.chartColorMode=defaultMode;
    const red=heatToken.values[defaultMode];
    // The original heatmap SVGs combine red marks and neutral cells in one image.
    const sourceRed=[235,98,98];
    const channels=['r','g','b'].map((channel,index)=>{
      const target=Math.round(red[channel]*255);
      const table=transferTable([[11,11],[sourceRed[index],target]]);
      return `<feFunc${channel.toUpperCase()} type="table" tableValues="${table}"/>`;
    });
    heatFilter.innerHTML=`<feComponentTransfer>${channels.join('')}</feComponentTransfer>`;
    const sourcePurple=[173,120,212];
    const sourceLine=[128,81,195];
    const purple=purpleToken.values[defaultMode];
    const lineColor=['r','g','b'].map((channel,index)=>Math.round(purple[channel]*255*sourceLine[index]/sourcePurple[index]));
    filterDefs.querySelector('#chart-palette-purple-line feFlood').setAttribute('flood-color',`rgb(${lineColor.join(',')})`);
  }

  function updateDefaultButton(id) {
    const isDefault=id===(defaultMode||collection.defaultModeId);
    const label=isDefault?'已设为默认':'设为默认';
    defaultButton.classList.toggle('inverse',isDefault);
    defaultButton.classList.toggle('left-icon',isDefault);
    defaultButton.classList.toggle('background-button',!isDefault);
    defaultButton.querySelector('img').hidden=!isDefault;
    defaultButton.querySelector('[data-button-label]').textContent=label;
    defaultButton.setAttribute('aria-label',label);
    defaultButton.setAttribute('aria-disabled',String(isDefault));
  }

  function updateSwatches(id){
    const surface=getComputedStyle(firstScale).backgroundColor.match(/[\d.]+/g).slice(0,3).map(channel=>Number(channel)/255);
    for(const {token,item} of swatches){
      const color=token.values[id],value=format(color);
      item.querySelector('.chart-color-value').textContent=format({...color,a:1});
      item.title=token.name+' · '+value;
      item.setAttribute('aria-label',`复制 ${token.group}，${token.level}% 色阶，${value}`);
      item.dataset.colorValue=value;
      item.style.setProperty('--chart-color-ink',swatchInk(color,surface));
    }
  }

  function setMode(id){
    root.dataset.chartColorMode=id;
    updateDefaultButton(id);
    paletteControl.setValue(id);
    palettes.setAttribute('aria-labelledby',modes.find(mode=>mode.value===id).id);
    updateSwatches(id);
  }
  defaultButton.addEventListener('click',()=>{
    if(defaultButton.getAttribute('aria-disabled')==='true')return;
    defaultMode=root.dataset.chartColorMode;
    applyDefaultPalette();
    updateDefaultButton(defaultMode);
    try { localStorage.setItem(defaultKey,defaultMode); } catch {}
  });
  paletteFilters.addEventListener('topfilterchange',event=>setMode(event.detail.values[0]));
  swatches.forEach(({item})=>item.addEventListener('click',async()=>{
    let copied=false;
    try{await navigator.clipboard.writeText(item.dataset.colorValue);copied=true;}catch{
      const input=document.createElement('textarea');input.className='clipboard-buffer';input.value=item.dataset.colorValue;document.body.append(input);input.select();copied=document.execCommand('copy');input.remove();item.focus();
    }
    toast(copied?`已复制 ${item.dataset.colorValue}`:'复制失败');
  }));
  applyDefaultPalette();
  setMode(initialMode);
  new MutationObserver(()=>updateSwatches(root.dataset.chartColorMode))
    .observe(document.documentElement,{attributeFilter:['data-theme']});
})();
