'use strict';
(() => {
  const widths=[1024,1280,1440,1920];
  const baseline=1440;
  const sidebar=196;
  const minMargin=16;
  const centeredLimit=1680;
  const columns=12;
  const arrangements=[
    {label:'3 + 3 + 3 + 3',caption:'今日数据的指标卡可以各占 3 列。',blocks:[['指标卡',3],['指标卡',3],['指标卡',3],['指标卡',3]]},
    {label:'5 + 7',caption:'今日数据的异常日志与检索配额采用不等宽布局。',blocks:[['异常日志',5],['检索配额',7]]},
    {label:'4 + 8',caption:'小易查询页让对话占 4 列，查询结果占 8 列。',blocks:[['对话',4],['查询结果',8]]},
    {label:'居中 8 列',caption:'日志搜索可将内容放在第 3 至第 10 列，宽屏下限制内容最大宽度。',blocks:[['搜索区',8,3]]}
  ];

  function adaptationPanel(width) {
    const id=`layout-width-${width}`;
    const centered=Math.min(width-minMargin*2,centeredLimit);
    const margin=(width-centered)/2;
    return `<div id="${id}" class="layout-adaptation-panels" role="tabpanel" aria-labelledby="${id}-tab"
      style="--guide-frame-width:${width/widths.at(-1)*100}%;--guide-sidebar-width:${sidebar/width*100}%;--guide-centered-width:${centered/width*100}%"${width===baseline?'':' hidden'}>
      <article class="layout-adaptation-example">
        ${renderTitleDescription({title:'左右布局',description:'固定左侧导航宽度，右侧工作区随窗口伸缩。适合仪表盘和管理列表。',heading:true})}
        <div class="layout-viewport-stage" aria-hidden="true">
          <div class="layout-viewport layout-viewport--sidebar">
            <span class="layout-viewport-header"></span><span class="layout-viewport-navigation"></span><span class="layout-viewport-content"></span>
          </div>
        </div>
        <dl class="layout-example-measures">
          <div><dt>固定侧栏</dt><dd>${sidebar}px</dd></div><div><dt>工作区（含留白）</dt><dd>${width-sidebar}px</dd></div>
        </dl>
      </article>
      <article class="layout-adaptation-example">
        ${renderTitleDescription({title:'上下布局',description:'顶部导航横向铺开，正文居中。内容区随窗口伸缩，达到上限后增加两侧留白。',heading:true})}
        <div class="layout-viewport-stage" aria-hidden="true">
          <div class="layout-viewport layout-viewport--centered">
            <span class="layout-viewport-header"></span><span class="layout-viewport-content"></span>
          </div>
        </div>
        <dl class="layout-example-measures">
          <div><dt>居中内容区</dt><dd>${centered}px</dd></div><div><dt>单侧留白</dt><dd>${margin}px</dd></div>
        </dl>
      </article>
    </div>`;
  }

  function gridPanel({caption,blocks},index) {
    const id=`layout-arrangement-${index}`;
    return `<div id="${id}" class="layout-grid-panel" role="tabpanel" aria-labelledby="${id}-tab"${index===0?'':' hidden'}>
      <div class="layout-grid-stage">
        <div class="layout-grid-ruler" aria-hidden="true">${Array.from({length:columns},(_,column)=>`<span><i>${column+1}</i></span>`).join('')}</div>
        <div class="layout-grid-example">
          ${blocks.map(([label,span,start='auto'])=>`<div class="layout-grid-item" style="--col-start:${start};--col-span:${span}">
            <strong>${label}</strong><span class="layout-grid-span">${span} 列</span><span class="layout-grid-full-span">12 列</span>
          </div>`).join('')}
        </div>
      </div>
      <p class="layout-guide-copy">${caption}</p>
    </div>`;
  }

  const guide=$('#layout-guide');
  guide.innerHTML=`
    ${layoutGuideCard('layout-adaptation','画板与适配',`
      <p class="layout-guide-copy">桌面设计以 <strong>1440 × 900px</strong> 为基准。切换宽度，对比固定 ${sidebar}px 侧栏和居中内容两种布局。居中示例每侧至少留 ${minMargin}px，内容区上限为 ${centeredLimit}px。</p>
      ${widths.map(adaptationPanel).join('')}
    `,catalogueTabs({
      labels:widths.map(width=>`${width}px`),label:'画板宽度',small:true,
      selectedIndex:widths.indexOf(baseline),panels:widths.map(width=>`layout-width-${width}`)
    }))}
    ${layoutGuideCard('layout-grid','12 列栅格',`
      <p class="layout-guide-copy">列宽随可用空间均分，列与列之间的槽宽固定为 <strong>12px</strong>。让内容块的左右边缘对齐列边界。空间不足时，增加跨列数或改为整行排列。</p>
      ${arrangements.map(gridPanel).join('')}
      <p class="layout-guide-copy"><strong>表格和表单</strong>　默认填满所在容器的可用宽度。按页面分配的宽度伸缩，组件库里的示例宽度只用于预览。空间不足时，表格在自身容器内横向滚动，多列表单按需换行或改为单列。</p>
      <p class="layout-guide-copy layout-guide-note"><strong>设计交付</strong>　标注适配宽度、固定区与伸缩区、内容最大宽度、页面留白和槽宽，并注明各区块的起始列与跨列数。 <a href="https://ant.design/docs/spec/layout-cn/" target="_blank" rel="noopener noreferrer">参考 Ant Design 布局规范</a></p>
    `,catalogueTabs({
      labels:arrangements.map(({label})=>label),label:'栅格组合',small:true,
      panels:arrangements.map((_,index)=>`layout-arrangement-${index}`)
    }))}
  `;

  for(const list of $$('[role="tablist"]',guide)){
    const tabs=$$('[role="tab"]',list);
    const panels=tabs.map(tab=>document.getElementById(tab.getAttribute('aria-controls')));
    tabs.forEach(tab=>wireTab(tab,selected=>{
      const active=tabs.indexOf(selected);
      panels.forEach((panel,index)=>{panel.hidden=index!==active;});
    },{preventPageScroll:true}));
  }
})();
