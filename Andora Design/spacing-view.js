'use strict';
const spacingScale=[
  {value:4,name:'紧密关联',use:'图标与短文字等紧密关联元素。',example:'搜索框里的图标与输入文字',kind:'gap'},
  {value:8,name:'组件内部',use:'标题与其直接描述属于亲密关系，垂直间距为 8px。按钮图文和同组操作按钮也使用这一档。',example:'同组按钮之间',kind:'gap'},
  {value:12,name:'块内元素',use:'12 列栅格的横向和纵向间距，以及同一内容块内同级元素的间距。',example:'同一内容块内的元素',kind:'gap'},
  {value:16,name:'常规布局',use:'页面左右内边距、弹窗内边距。',example:'常规容器内边距',kind:'padding'},
  {value:24,name:'内容分组',use:'独立内容大块之间的上下间距，例如表格区域与代码区域。',example:'两个信息组之间',kind:'gap'},
  {value:32,name:'宽松留白',use:'组件展示区内边距、较大内容块的留白。',example:'展示区域内边距',kind:'padding'}
];
function layoutGuideCard(id,title,body,actions='') {
  return catalogueContentCard({
    id,title,titleId:id+'-heading',headingLevel:2,body,actions,className:'layout-guide-card'
  });
}
$('#spacing-view').innerHTML=`
  ${layoutGuideCard('spacing-scale','标准间距',`<div class="spacing-intro">以 4px 为基础，按距离的用途选择档位。<strong>12px</strong> 用于同组卡片，<strong>16px</strong> 用于页面左右留白，<strong>24px</strong> 用于分隔独立内容块。</div>
    <div class="spacing-scale-grid">${spacingScale.map(item=>`<article class="spacing-scale-item">
      <h3>${item.name}</h3><p>${item.use}</p>
      <div class="spacing-value">${item.value}<span>px</span></div>
      <div class="spacing-scale-track"><span style="width:var(--space-${item.value})"></span></div>
      <code>--space-${item.value}</code>
    </article>`).join('')}</div>`)}
  ${layoutGuideCard('spacing-examples-title','间距使用示例',`<div class="spacing-examples">${spacingScale.map(item=>`<article class="spacing-example"><div class="spacing-example-heading"><h3>${item.example}</h3><span class="tag">${item.value}px</span></div><div class="spacing-sample" style="--sample-space:var(--space-${item.value})">${item.kind==='padding'?`<div class="spacing-padding-demo"><div class="spacing-demo-surface">内容区域</div></div>`:item.value===4?`<div class="spacing-search-demo field"><span class="input-icon"><img src="assets/91314.svg" alt="" data-ink="icon-input"></span><span class="spacing-gap-mark" aria-hidden="true"></span><span>搜索图标名称</span></div>`:item.value===8?`<div class="spacing-gap-demo"><span class="button">取消</span><span class="spacing-gap-mark" aria-hidden="true"></span><span class="button primary">确认</span></div>`:`<div class="spacing-gap-demo"><span class="spacing-demo-surface">信息组 A</span><span class="spacing-gap-mark" aria-hidden="true"></span><span class="spacing-demo-surface">信息组 B</span></div>`}</div><p>${item.kind==='padding'?'蓝色区域为容器内边距，四边均为':'蓝色区域为两项之间的间距，宽度为'} ${item.value}px。</p></article>`).join('')}</div>`)}
  ${layoutGuideCard('spacing-play-title','间距体验',`<div class="spacing-play-toolbar"><span id="spacing-play-status" role="status">当前间距：16px</span></div><div id="spacing-play-panel" class="spacing-play-panel" role="tabpanel" aria-labelledby="space-tab-16" style="--sample-space:var(--space-16)"><div><h3>元素间距 · gap</h3><div class="spacing-gap-demo"><span class="spacing-demo-surface">元素 A</span><span class="spacing-gap-mark" aria-hidden="true"></span><span class="spacing-demo-surface">元素 B</span></div></div><div><h3>容器内边距 · padding</h3><div class="spacing-padding-demo"><div class="spacing-demo-surface">内容区域</div></div></div></div>`,`<div class="tabs" role="tablist" aria-label="间距大小">${spacingScale.map(item=>`<button type="button" class="tab" role="tab" id="space-tab-${item.value}" aria-controls="spacing-play-panel" aria-selected="${item.value===16}" tabindex="${item.value===16?0:-1}" data-space="${item.value}">${item.value}px</button>`).join('')}</div>`)}
  ${layoutGuideCard('spacing-type-title','文字与行高',`<div class="spacing-type-grid"><article class="spacing-type-item"><h3>固定单行文字 · 中文等高，英文 +2px</h3><p>明确为固定长度、单行展示的按钮文字、标题文字、标签等，纯中文保持行高与字号一致：14/14 或 16/16。含英文字母时，整行增加 2px，使用 14/16 或 16/18；12px 标签对应 12/14。纯数字保持原样。</p><div class="spacing-type-samples"><div><span class="spacing-type-label">14px 字号 / 14px 行高</span><span class="spacing-type-single spacing-type-14">确认保存</span></div><div><span class="spacing-type-label">16px 字号 / 16px 行高</span><span class="spacing-type-single spacing-type-16">基本信息</span></div><div><span class="spacing-type-label">英文 14px / 16px</span><span class="spacing-type-single spacing-type-14">Typography gyjpq</span></div><div><span class="spacing-type-label">英文 16px / 18px</span><span class="spacing-type-single spacing-type-16">Typography gyjpq</span></div></div></article><article class="spacing-type-item"><h3>段落型文字 · 14/22</h3><p>明显属于段落的文字，例如输入框下方的说明文字、解释文字等，统一使用 14px 字号、22px 行高，换行后也保持这一标准。</p><div class="spacing-type-paragraph-demo"><span class="spacing-type-label">14px 字号 / 22px 行高</span><p>请输入便于识别的名称，方便后续查找和管理。名称应简洁清晰，并能准确表达内容用途。</p></div></article></div><p class="spacing-note">以上数值按「字号 / 行高」标注。中英混排共享一个行盒，出现英文时整行增加 2px；段落仍保持 14/22。行高控制文字内部的排布；同一内容块内的同级元素上下间距使用 12px，独立内容大块之间使用 24px。</p>`)}
  ${layoutGuideCard('spacing-rules-title','间距使用原则',`<div class="spacing-rules"><div><h3>优先使用标准档位</h3><p>同层级、同用途的间距保持一致。独立内容块之间上下间隔 24px。页面采用 12 列栅格，同块卡片的横向和纵向间距均为 12px。</p></div><div><h3>按内容关系选择间距</h3><p>用自动布局的 gap 设置间距。标题与其直接描述间隔 8px，同一内容块内的同级元素间隔 12px，独立内容块之间间隔 24px。容器内部上下留白 24px、左右留白 16px，底部留白跟随内容尾部。避免额外 margin 叠加间距。</p></div><div><h3>图标允许视觉校正</h3><p>图标路径留白不均时，可使用 1px、2px 等偏移来校正视觉中心。保留图标框和按钮点击区域的尺寸，不用移动整行来补偿一个图标。</p></div><div><h3>特殊值只在局部使用</h3><p>例如现有侧栏折叠按钮距左侧 10px，可作为定位例外保留。记录例外的用途与原因；不要将它扩展为新的通用间距档位。</p></div></div><p class="spacing-note">本页用于统一后续设计与实现。既有组件的特殊定位、图标留白和 1px 描边按组件规范保留。</p>`)}
`;
const spaceTabs=$$('#spacing-view [data-space]');
function chooseSpace(button) {
  selectTab(button);
  $('#spacing-play-panel').style.setProperty('--sample-space',`var(--space-${button.dataset.space})`);
  $('#spacing-play-panel').setAttribute('aria-labelledby',button.id);
  $('#spacing-play-status').textContent=`当前间距：${button.dataset.space}px`;
}
spaceTabs.forEach((button,index)=>{
  button.addEventListener('click',()=>chooseSpace(button));
  button.addEventListener('keydown',event=>{let next;if(event.key==='ArrowRight')next=(index+1)%spaceTabs.length;if(event.key==='ArrowLeft')next=(index+spaceTabs.length-1)%spaceTabs.length;if(event.key==='Home')next=0;if(event.key==='End')next=spaceTabs.length-1;if(next!==undefined){event.preventDefault();chooseSpace(spaceTabs[next]);spaceTabs[next].focus();}});
});
