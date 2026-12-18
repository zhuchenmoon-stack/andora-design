'use strict';

// Both library views share the page shell and the same twelve-column grid.
const libraryIcons = window.designSystemIcons;
const libraryTokens = window.designSystemTokens;
const tokensById = new Map(libraryTokens.map(token=>[token.id,token]));

const flowCanvas=mountFlowCanvas($('#nodes-view .flow-canvas-demo'));
mountFlowNodeLibrary($('#nodes-view .flow-node-reference'),flowCanvas);

function renderLoadingIconPreview(id,title,renderIcon) {
  return `<section class="catalogue-card" aria-labelledby="${id}">
    <header class="catalogue-card-heading"><h2 id="${id}">${title}</h2></header>
    <div class="loading-animation-preview loading-icon-preview">
      <div class="loading-icon-sizes">${[16,20,24].map(size=>`<figure>${renderIcon(size)}<figcaption>${size} px</figcaption></figure>`).join('')}</div>
    </div>
  </section>`;
}

function renderDotLoader(variant='swap',size=18) {
  const file=variant==='spiral'?'dots-spiral':'dots-swap';
  const src=catalogueAssetURL('loading-animations/'+file);
  return `<picture style="display:flex">
    <source media="(prefers-reduced-motion:reduce)" srcset="${src}#${file}">
    <img src="${src}" data-ink="icon-canvas" width="${size}" height="${size}" alt="正在加载" loading="lazy">
  </picture>`;
}

function renderLoadingArtwork(name) {
  return ['light','dark'].map(theme=>`<img src="assets/loading-animations/${name}-${theme}.svg" data-preview-theme="${theme}" data-ink="none" alt="" loading="lazy" width="500" height="500">`).join('');
}

$('#loading-animations-view .catalogue-grid').insertAdjacentHTML('afterbegin',
  renderLoadingIconPreview('loading-icon-heading','正在加载',size=>
    `<span style="transform:scale(${size/16})">${specimenAsset('icons/d51df','icon-canvas','ds-loading-icon')}</span>`) +
  renderLoadingIconPreview('thinking-icon-heading','思考中',size=>renderAiStatusIcon({size,lazy:true})) +
  renderLoadingIconPreview('loading-dots-swap-heading','换位',size=>renderDotLoader('swap',size)) +
  renderLoadingIconPreview('loading-dots-spiral-heading','旋合',size=>renderDotLoader('spiral',size)) +
  [
    ['search','正在搜索','searching'],
    ['analysis','正在分析','analyzing'],
    ['dashboard','正在生成看板','dashboard'],
    ['report','流水线报告','pipeline-report'],
    ['connecting','正在对接中','connecting'],
    ['reading-database','正在读取数据库','reading-database'],
    ['uploading','正在上传','uploading'],
    ['generating-tool','正在生成工具','generating-tool']
  ]
    .map(([id,title,artwork])=>`<section class="catalogue-card loading-animation-card" aria-labelledby="loading-${id}-heading">
      <header class="catalogue-card-heading"><h2 id="loading-${id}-heading">${title}</h2></header>
      <div class="loading-animation-preview ds-loading-animation">${renderLoadingArtwork(artwork)}</div>
    </section>`).join('')
);

function tokenValue(token,mode) { return token.values[mode] || token.values[token.themeModes?.[mode]] || token.values[token.defaultModeId]; }
function tokenRGBA(value,mode) {
  if(value.color){const base=tokenRGBA(value.color,mode);return {...base,a:(base.a??1)*(value.opacity??100)/100};}
  if(value.type==='VARIABLE_ALIAS')return tokenRGBA(tokenValue(tokensById.get(value.id),mode),mode);
  return value;
}
function tokenSample(value) {
  const rgb=['r','g','b'].map(channel=>Math.round(value[channel]*255));
  const hex='#'+rgb.map(channel=>channel.toString(16).padStart(2,'0')).join('');
  const alpha=value.a??1;
  if(alpha===1)return {text:hex,copy:hex};
  const percent=Number((alpha*100).toFixed(2));
  return {text:hex,opacity:`${Number.isInteger(percent)?percent:percent}%`,copy:`rgba(${rgb.join(', ')}, ${Number(alpha.toFixed(4))})`};
}
function tokenReference(value) {
  if(value.color)return `color-mix(in srgb, ${tokenReference(value.color)} ${value.opacity??100}%, transparent)`;
  return value.type==='VARIABLE_ALIAS'?`var(${tokensById.get(value.id).cssName})`:'';
}
function libraryToolbar(id, placeholder, download, label, {searchIcon=false,downloadIcon=''}={}) {
  const field=catalogueField(searchIcon?'search':'input',false,{id:`${id}-filter`,label:placeholder,placeholder,className:'library-filter'});
  return `<div class="library-toolbar">${field}<a class="button library-download${downloadIcon?' left-icon':''}" href="${download}" download>${downloadIcon?`<img src="${downloadIcon}" alt="" data-ink="icon-canvas">`:''}${label}</a></div>`;
}

$('#icons-view').innerHTML=libraryToolbar('icons','搜索图标名称','assets/图标库-SVG.zip','下载所有图标',{searchIcon:true,downloadIcon:libraryIcons.find(icon=>icon.nodeId==='65:79').assets[0]})+
  '<div class="icon-catalog content-grid" id="icon-catalog" aria-label="图标库"></div>';
wireCatalogueField($('.library-filter',$('#icons-view')));
function iconCategory(icon) {
  if(/^(?:[1-9]|密码-[0-9])$/.test(icon.name)||icon.name.startsWith('勾选'))return '步骤与状态';
  if(/安全|病毒|攻击|防火墙|告警|钓鱼|修复|debug/.test(icon.name))return '安全与诊断';
  if(/节点|服务器|路由|网关|无线|MESH|芯片|数据库|手机/.test(icon.name))return '设备与数据';
  if(/首页|导航|侧边栏|图表库|日志库|文档检索|监控|智能体|账单|促销/.test(icon.name))return '导航与业务';
  if(/成功|失败|警告|消息|通知|时间|沙漏|日历|上涨|下跌|加载/.test(icon.name))return '状态与通知';
  return '工具操作';
}
function iconKey(icon) { return 'icon-'+icon.nodeId.replace(':','-'); }
function iconAsset(name, ink='icon-canvas') {
  const icon=libraryIcons.find(item=>item.name===name);
  return `<img src="${escapeHTML(icon.assets[0])}" alt="" data-ink="${ink}">`;
}
function renderIconCatalog() {
  const query=$('#icons-filter').value.trim().toLowerCase();
  const matches=libraryIcons.filter(icon=>[icon.name,...(icon.aliases??[]),iconCategory(icon),iconKey(icon)].some(value=>value.toLowerCase().includes(query)));
  $('#icon-catalog').innerHTML=matches.length?matches.map(icon=>`<article class="icon-card" data-node-id="${icon.nodeId}">
    <header class="catalogue-card-heading"><h2 title="${escapeHTML(icon.name)}">${escapeHTML(icon.name)}</h2></header>
    <button class="icon-card-open" type="button" data-icon-detail="${icon.nodeId}" aria-label="查看${escapeHTML(icon.name)}图标详情">
      <span class="icon-card-art"><span class="icon-preview" aria-hidden="true">${icon.markup}</span><span class="icon-card-expand" aria-hidden="true">${iconAsset('放大')}</span></span>
    </button>
  </article>`).join(''):'<p class="library-empty">没有找到匹配的图标</p>';
  $$('[data-icon-detail]',$('#icon-catalog')).forEach(button=>button.addEventListener('click',()=>openIconDetail(libraryIcons.find(icon=>icon.nodeId===button.dataset.iconDetail))));
}
$('#icons-filter').addEventListener('input',renderIconCatalog);
renderIconCatalog();

const iconDetailDialog=document.createElement('dialog');
iconDetailDialog.className='ds-modal-dialog icon-detail-dialog';
iconDetailDialog.setAttribute('aria-labelledby','icon-detail-title');
document.body.append(iconDetailDialog);
function openIconDetail(icon) {
  iconDetailDialog.innerHTML=modalMarkup({footer:true,close:true,id:'icon-detail',resizable:false});
  $('#icon-detail-title',iconDetailDialog).textContent=icon.name;
  $('.ds-modal',iconDetailDialog).classList.add('icon-detail-modal');
  $('.ds-modal-body',iconDetailDialog).innerHTML=`<div class="icon-detail-layout">
    <div class="icon-detail-preview"><span class="icon-preview" aria-hidden="true">${icon.markup}</span></div>
    <div class="icon-detail-info"><dl>
      <div><dt>分类</dt><dd>${iconCategory(icon)}</dd></div>
      <div><dt>资源标识</dt><dd><span class="tag">${iconKey(icon)}</span></dd></div>
      <div><dt>来源</dt><dd>设计系统 · 图标库</dd></div>
    </dl></div>
  </div>`;
  $('.ds-modal-footer',iconDetailDialog).innerHTML=`<button type="button" class="button left-icon" id="copy-icon-svg">${iconAsset('复制')}<span id="icon-copy-label" aria-live="polite">复制</span></button><a class="button primary left-icon" href="${escapeHTML(icon.assets[0])}" download data-icon-download="${icon.nodeId}">${iconAsset('下载','color-ff')}下载 SVG</a>`;
  $('[data-modal-close]',iconDetailDialog).addEventListener('click',()=>iconDetailDialog.close());
  $('#copy-icon-svg',iconDetailDialog).addEventListener('click',async event=>{
    const button=event.currentTarget;
    const label=$('#icon-copy-label',button);
    try{await copyButtonText(button,icon.svgSource,{fallback:true});label.textContent='已复制';}
    catch{label.textContent='复制失败';}
  });
  iconDetailDialog.showModal();
}

$('#tokens-view').innerHTML='<div class="token-catalog content-stack" id="token-catalog"></div>';
const tokenGroupTitles={red:'红色',yellow:'黄色',green:'绿色'};
const systemThemeSections=[
  ['背景',['--color-ff','--color-ff-64','--bg-canvas','--bg-card','--bg-card-highlight','--card-hover','--bg-modal','--bg-step','--bg-tab','--bg-tab-selected','--bg-table-header','--bg-describe-title','--bg-dropdown','--bg-notice','--bg-codebox','--bg-tooltip','--bg-tooltip-usual','--bg-info','--bg-button-info']],
  ['文字',['--text-primary','--text-secondary','--text-tertiary','--text-disabled']],
  ['描边与图标',['--bg-card-border','--button-border','--button-border-hover','--button-addon','--icon-input','--icon-canvas']],
  ['反白按钮',['--button-inverse-bg','--button-inverse-text','--button-inverse-bg-hover']],
  ['浮层',['--modal-shadow','--modal-siderbar-selected']]
];
function tokenModes(token) {
  return Object.keys(token.values).length===1?[[token.defaultModeId,'通用']]:[['5:0','浅色'],['5:1','深色']];
}
function tokenSamples(token) {
  return tokenModes(token).map(([mode,label])=>{
    const raw=tokenValue(token,mode);
    return {label,sample:tokenSample(tokenRGBA(raw,mode)),reference:tokenReference(raw)};
  });
}
function tokenCellText(sample) {
  if(sample.reference)return sample.reference;
  return sample.sample.opacity?`${sample.sample.text} ${sample.sample.opacity}`:sample.sample.text;
}
function tokenCell(sample) {
  const text=tokenCellText(sample);
  const detail=sample.reference?`${sample.sample.copy} · ${sample.reference}`:sample.sample.copy;
  const tooltip=detail===text?'':` data-tooltip="${escapeHTML(detail)}" data-tooltip-placement="top"`;
  return `<button type="button" class="token-list-value" data-color-value="${escapeHTML(sample.sample.copy)}"${tooltip} aria-label="复制${sample.label} ${escapeHTML(detail)}"><span class="token-swatch" aria-hidden="true"><span style="background:${sample.sample.copy}"></span></span><code>${escapeHTML(text)}</code></button>`;
}
function tokenRow(token) {
  return `<tr><th scope="row" title="${escapeHTML(token.cssName)}">${escapeHTML(token.cssName)}</th>${tokenSamples(token).map(sample=>`<td>${tokenCell(sample)}</td>`).join('')}</tr>`;
}
function tokenList(title,sections) {
  const modes=tokenModes(sections.flatMap(section=>section.tokens)[0]);
  const cols=`<colgroup><col class="token-list-name-col">${modes.map(()=>'<col class="token-list-mode">').join('')}</colgroup>`;
  const head=`<thead><tr><th scope="col">变量</th>${modes.map(([,label])=>`<th scope="col">${label}</th>`).join('')}</tr></thead>`;
  const body=sections.map(section=>{
    const label=section.title?`<tr class="token-list-section"><th scope="rowgroup" colspan="${modes.length+1}">${escapeHTML(section.title)}</th></tr>`:'';
    return `<tbody>${label}${section.tokens.map(tokenRow).join('')}</tbody>`;
  }).join('');
  return `<div class="token-list-scroll"><table class="token-list" aria-label="${escapeHTML(title)}">${cols}${head}${body}</table></div>`;
}
function systemTokenSections(tokens) {
  const byName=new Map(tokens.map(token=>[token.cssName,token]));
  const used=new Set();
  const sections=systemThemeSections.map(([title,names])=>{
    const list=names.map(name=>byName.get(name)).filter(Boolean);
    list.forEach(token=>used.add(token.cssName));
    return {title,tokens:list};
  }).filter(section=>section.tokens.length);
  const rest=tokens.filter(token=>!used.has(token.cssName));
  if(rest.length)sections.push({title:'其他',tokens:rest});
  return sections;
}
function wireTokenCopy(root) {
  $$('[data-color-value]',root).forEach(button=>button.addEventListener('click',async()=>{
    const value=button.dataset.colorValue;
    let copied=false;
    try{await navigator.clipboard.writeText(value);copied=true;}catch{
      const input=document.createElement('textarea');input.className='clipboard-buffer';input.value=value;document.body.append(input);input.select();copied=document.execCommand('copy');input.remove();button.focus();
    }
    toast(copied?`已复制 ${value}`:'复制失败');
  }));
}
function renderTokenCatalog() {
  const groups=new Map();
  libraryTokens.forEach(token=>{
    const key=`${token.collectionName}\n${token.group||''}`;
    if(!groups.has(key))groups.set(key,{title:token.group?(tokenGroupTitles[token.group]||token.group):token.collectionName,tokens:[]});
    groups.get(key).tokens.push(token);
  });
  $('#token-catalog').innerHTML=libraryTokens.length?[...groups.values()].map(group=>{
    const sections=group.title==='系统主题'?systemTokenSections(group.tokens):[{title:'',tokens:group.tokens}];
    return `<section class="token-group" aria-label="${escapeHTML(group.title)}"><h2 class="token-group-title">${escapeHTML(group.title)}</h2>${tokenList(group.title,sections)}</section>`;
  }).join(''):'<p class="library-empty">没有找到匹配的颜色变量</p>';
  wireTokenCopy($('#token-catalog'));
}
renderTokenCatalog();

// Blob downloads work both from a local HTML file and the preview server.
document.addEventListener('click',event=>{
  const link=event.target.closest('[data-icon-download]');
  if(!link)return;
  event.preventDefault();
  const icon=libraryIcons.find(item=>item.nodeId===link.dataset.iconDownload);
  const url=URL.createObjectURL(new Blob([icon.svgSource],{type:'image/svg+xml'}));
  const download=document.createElement('a');download.href=url;download.download=icon.name+'-'+iconKey(icon)+'.svg';document.body.append(download);download.click();download.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
});
