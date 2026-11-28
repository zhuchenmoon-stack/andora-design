'use strict';
(() => {
  const root=$('#foundations-view'),data=window.foundationData;
  const tokens=id=>data.groups.find(g=>g.id===id).tokens;
  const tokenCode=t=>`<code class="foundation-token-name">${escapeHTML(t.name)}</code>`;
  const description=t=>`<div class="foundation-description"><h3>${t.label}</h3><p>${t.use}</p>${tokenCode(t)}</div>`;
  const panel=(id,title,content,actions='')=>layoutGuideCard('foundation-'+id,title,`<div class="foundation-body">${content}</div>`,actions);
  root.innerHTML=`
    ${panel('type','字号与行高',`<div class="foundation-type-grid">${tokens('sizes').map(t=>{
      const size=parseInt(t.value);
      return `<article class="foundation-type-item">${renderTitleDescription({title:t.label,description:t.use,heading:true})}<div class="foundation-type-sample" style="--sample-font:var(${t.name});--sample-leading:var(--line-height-${size})"><span>清晰呈现信息</span><span lang="en">Typography gyjpq</span></div><footer class="foundation-type-meta">${tokenCode(t)}<span class="foundation-spec">${size}px / ${size}px · 含英文时至少 ${size+2}px 行高</span></footer></article>`;
    }).join('')}</div><div class="foundation-text-rules"><article><h3>固定单行</h3><p>${data.rules.fixedText} 按钮、标题和标签使用此规则，避免在固定高度里容纳多行内容。</p><div class="foundation-inline-sample"><span class="tag">标签</span><button type="button" class="button" data-foundation-toast="固定单行文字使用 14/14">确认保存</button><span lang="en">English gyjpq</span></div></article><article><h3>段落说明 · 14/22</h3><p class="foundation-paragraph-sample">请输入便于识别的名称，方便后续查找和管理。名称应简洁清晰，并能准确表达内容用途；换行后仍保持 22px 行高。</p><code>--font-size-14 / --line-height-22</code></article></div>`)}
    ${panel('weight','字重',`<div class="foundation-weight-grid">${tokens('weights').map(t=>`<article><div class="foundation-weight-sample" style="font-weight:var(${t.name})">信息层级 Aa</div><div class="foundation-spec">${t.value} · ${t.label}</div><p>${t.use}</p>${tokenCode(t)}</article>`).join('')}</div><p class="foundation-note">普通导航使用 400。导航选中项、步骤条当前项及弹窗标题使用 600。</p>`)}
    ${panel('family','界面字体与等宽字体',`<div class="foundation-families">${tokens('families').map((t,i)=>`<article>${description(t)}<div class="foundation-font-sample" style="font-family:var(${t.name})">${i?'request_id = "req_01A7"<br>2026-11-04 09:42:08<br>0123456789 ABCDEF':'中文界面与 English<br>清晰阅读 Aa gyjpq 012345'}</div></article>`).join('')}</div><p class="foundation-note">不同系统的实际字形取决于已安装字体。等宽字体用于代码和标识，普通界面文案继续使用界面字体。</p>`)}
    ${panel('radius','圆角',`<div class="foundation-radius-grid">${tokens('radii').filter(t=>t.name!=='--radius-outline').map(t=>`<article class="foundation-radius-item"><div class="foundation-radius-shape" style="border-radius:var(${t.name})">${t.value}</div>${description(t)}</article>`).join('')}</div><p class="foundation-note">默认使用 4px。选项卡保持外层 4px、内层 3px；步骤条外层 4px、首尾内层 3px。4.5px 仅用于外扩 0.5px 的描边补偿，对应 <code>--radius-outline</code>。</p>`)}
    ${panel('shadow','阴影与层次',`<div class="foundation-shadow-grid">${tokens('shadows').filter(t=>['--shadow-focus','--shadow-popover','--shadow-modal','--shadow-header','--shadow-menu','--shadow-message'].includes(t.name)).map(t=>`<article><div class="foundation-shadow-stage"><div class="foundation-shadow-shape" style="box-shadow:var(${t.name})">${t.label}</div></div>${description(t)}</article>`).join('')}</div><p class="foundation-note">阴影表达焦点或浮层关系，描边表达边界。阴影颜色统一跟随现有颜色变量，随深浅主题切换；不要用增大阴影替代清晰的内容层级。</p>`)}
    ${panel('motion','动效时长与缓动',`<div class="foundation-motion-toolbar"><p>每档时长表示一次状态切换。点击播放，比较快速反馈、常规显隐和布局变化的节奏。</p></div><div class="foundation-motion-grid">${tokens('durations').map((t,i)=>`<article>${description(t)}<span class="foundation-spec">${t.value}</span><div class="foundation-motion-stage" data-motion-stage="${i}" data-duration-token="${t.name}"><span class="foundation-motion-object" aria-hidden="true"></span></div></article>`).join('')}</div><div class="foundation-easing-grid">${tokens('easings').map(t=>`<article><h3>${t.label}</h3><p>${t.use}</p>${tokenCode(t)}<code>${t.value}</code></article>`).join('')}</div><p class="foundation-note" id="foundation-motion-status" role="status">遵循系统的减少动态效果设置；关闭动画时直接展示结果。</p>`,`<div class="foundation-motion-actions">${catalogueChoice('checkbox',{label:'减少动态效果（预览）',id:'foundation-reduce-motion'})}<button type="button" class="button primary" id="foundation-motion-play">播放示例</button></div>`)}
    ${panel('usage','使用约定',`<div class="foundation-usage-grid"><article><h3>先选角色，再用变量</h3><p>正文通常使用 14px / 400，模块标题 16px / 600，强调页面标题可用 20px / 600。现有紧凑页面标题沿用 16px。24px 和 28px 用于独立指标，避免在普通表单中混用大字号。</p></article><article><h3>行高与间距分别控制</h3><p>段落说明使用 14/22。内容采用自动布局。标题与其直接描述间隔 8px，同一内容块内的同级元素间隔 12px，独立内容块之间间隔 24px。</p></article><article><h3>按需使用动效</h3><p>颜色反馈用短时长，显隐用常规时长，侧栏等布局变化用布局时长。避免循环播放或把等待时间做进装饰动画。</p></article><article><h3>记录局部例外</h3><p>原始 SVG 路径、图标视觉偏移和 AI 状态动画属于组件自身规则。基础变量管理通用界面样式，原有细节在组件规范中保留。</p></article></div><p class="foundation-note">按钮从低到高依次为文字按钮、背景按钮、按钮、主要按钮。背景按钮用于重要程度较低、需要底色提示的操作。图标是呈现形式，不参与排序。</p><pre class="foundation-code"><code>.description {
  font-family: var(--font-family-ui);
  font-size: var(--font-size-14);
  line-height: var(--line-height-22);
  font-weight: var(--font-weight-regular);
}
.floating-panel {
  border-radius: var(--radius-control);
  box-shadow: var(--shadow-popover);
  transition: opacity var(--motion-duration-standard) var(--motion-ease-enter);
}</code></pre>`)}
  `;
  const rail=$('#layout-view .catalogue-anchor-scroll');
  const items=$$('#layout-view .layout-guide-card').map(card=>({id:card.id,label:$('h2',card).textContent}));
  rail.innerHTML=renderAnchorNavigation(items,{label:'布局目录'});
  wireAnchorNavigation($('.ds-anchor-nav',rail),$('#workspace'),{navigationScroll:rail});

  $$('[data-foundation-toast]',root).forEach(b=>b.addEventListener('click',()=>toast(b.dataset.foundationToast)));
  const play=$('#foundation-motion-play'),reduce=$('#foundation-reduce-motion'),status=$('#foundation-motion-status');
  const preference=matchMedia('(prefers-reduced-motion: reduce)');
  let animations=[],run=0;
  function stop(){run++;animations.forEach(a=>a.cancel());animations=[];play.disabled=false;}
  function updatePreference(){
    stop();
    status.textContent=preference.matches?'系统已开启减少动态效果，示例将直接展示结果。':reduce.checked?'预览已开启减少动态效果，示例将直接展示结果。':'遵循系统的减少动态效果设置；关闭动画时直接展示结果。';
  }
  preference.addEventListener('change',updatePreference);reduce.addEventListener('change',updatePreference);
  play.addEventListener('click',async()=>{
    stop();const current=run,quiet=preference.matches||reduce.checked,style=getComputedStyle(document.documentElement);
    const frames=[[{background:'var(--bg-tab)'},{background:'var(--color-brand)'}],[{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],[{transform:'scaleX(.35)',transformOrigin:'left'},{transform:'scaleX(1)',transformOrigin:'left'}]];
    if(quiet){status.textContent='已直接展示最终状态，未播放位移、缩放或显隐动画。';return;}
    play.disabled=true;status.textContent='正在播放三种反馈节奏…';
    animations=$$('[data-motion-stage]',root).map((stage,i)=>$('.foundation-motion-object',stage).animate(frames[i],{duration:parseFloat(style.getPropertyValue(stage.dataset.durationToken)),easing:style.getPropertyValue(i===1?'--motion-ease-enter':'--motion-ease-standard').trim()}));
    await Promise.all(animations.map(a=>a.finished.catch(()=>{})));
    if(current===run){play.disabled=false;status.textContent=`播放完成。时长依次为 ${tokens('durations').map(t=>t.value).join('、')}，可再次播放对比。`;}
  });
  new MutationObserver(()=>{if($('#layout-view').hidden)stop();}).observe($('#layout-view'),{attributes:true,attributeFilter:['hidden']});
  updatePreference();
})();
