'use strict';

(() => {
  const root=document.getElementById('charts-view');
  const days=['周一','周二','周三','周四','周五','周六','周日'];
  const tickHours=new Set([0,6,12,18,23]);
  // Sample counts for seven days, from hour 00 to hour 23.
  const counts=[
    [0,0,0,0,0,0,1,2,3,5,7,8,6,4,5,6,4,3,2,1,0,0,0,0],
    [0,0,0,0,0,0,0,2,4,6,8,10,7,5,6,7,5,3,2,0,0,0,0,0],
    [0,0,0,0,0,0,1,2,3,5,6,9,8,6,5,4,5,3,1,0,0,0,0,0],
    [0,0,0,0,0,0,0,1,3,6,7,9,7,6,8,10,8,6,4,2,1,0,0,0],
    [0,0,0,0,0,0,0,1,2,4,5,6,5,4,6,7,5,3,2,2,1,0,0,0],
    [0,0,0,0,0,0,0,0,1,2,3,4,4,3,2,2,1,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,1,2,3,2,2,3,2,1,0,0,0,0,0,0,0]
  ];

  const hourLabel=hour=>`${String(hour).padStart(2,'0')}:00`;

  function renderHour(hour,{artwork,levels,hourlyCounts,renderCell}) {
    const time=hourLabel(hour);
    const hasTick=tickHours.has(hour);
    const tick=hasTick?`<span class="weekly-chart-tick">${time}</span>`:'';
    const columnFile=artwork?artwork.columns[hour]:'assets/charts/03af0.svg';
    const columnArt=hasTick||renderCell?'':`<img class="${artwork?'home-heat-art':'weekly-chart-art'} weekly-chart-column-art" src="${columnFile}" alt="" data-ink="none">`;
    const cells=days.map((day,index)=>{
      if(renderCell) return renderCell(hour,index);
      const label=`${day} ${time}-${hourLabel(hour+1)}`;
      const tabStop=hour===0&&index===0;
      if(artwork) {
        const level=levels[hour][index];
        const cellFile=artwork.cells[`${hour}-${index}`]||artwork.empty;
        const cellArt=hasTick?`<img class="home-heat-art" src="${cellFile}" alt="" data-ink="none">`:'';
        return `<span class="weekly-chart-cell home-heat-cell" data-level="${level}" ${chartTooltipCell(label,hourlyCounts[hour][index],'home-red',tabStop)}>${cellArt}</span>`;
      }
      const count=counts[index][hour];
      const cellArt=hasTick?'<img class="weekly-chart-art" src="assets/charts/c7909.svg" alt="">':'';
      const color=count?` style="--weekly-cell-color:var(--chart-color-orange-${count*10})"`:'';
      return `<span class="weekly-chart-cell" data-count="${count}"${color} ${chartTooltipCell(label,count,'orange',tabStop)}>${cellArt}</span>`;
    });
    return `<div class="weekly-chart-hour" data-hour="${hour}">
      ${tick}${columnArt}<div class="weekly-chart-cells">${cells.join('')}</div>
    </div>`;
  }

  // Both gallery and homepage share the same column geometry and centered time labels.
  window.renderWeeklyChart=({artwork,levels,hourlyCounts,renderCell,showWeekdays=true,node='241:3983',label='每周数量分布，橙色越深表示数量越多'}={})=>`<div class="weekly-chart${artwork?' home-heat-chart':''}" role="group" aria-label="${escapeHTML(label)}" data-node-id="${escapeHTML(node)}">
    ${showWeekdays?`<div class="weekly-chart-days">${days.map(day=>`<span>${day}</span>`).join('')}</div>`:''}
    <div class="weekly-chart-scroll" role="region" aria-label="24 小时时间轴">
      <div class="weekly-chart-plot">${Array.from({length:24},(_,hour)=>renderHour(hour,{artwork,levels,hourlyCounts,renderCell})).join('')}</div>
    </div>
  </div>`;

  const dataCardAssets='assets/charts/data-card';
  const cardBarHeights=[20,17,14,28,16,22,10,16,23,14,16,28,13,22,16,27,12,25,16,13,27,17,24,14,23,11,17,17,24,22,27,10];
  const cardBars=renderDataCardBars(cardBarHeights,{
    label:'数据变化趋势（设计示例）', artwork:{1:`${dataCardAssets}/2d1d9.svg`}
  });
  const glassIcon=`<img src="${dataCardAssets}/6b8d6.svg" alt="">`;
  const serverIcon=(tone,asset)=>`<span class="ds-data-card-icon-tile" data-tone="${tone}"><img src="${dataCardAssets}/${asset}.svg" alt=""></span>`;
  const trend=(direction,asset,value)=>`<div class="ds-data-card-change" data-trend="${direction}">
    <span>较昨日</span><img src="${dataCardAssets}/${asset}.svg" alt="${direction==='up'?'上涨':'下跌'}"><strong>${value}</strong>
  </div>`;
  const dataCards=[
    {variant:'带图表',node:'372:1558',icon:glassIcon,detail:cardBars},
    {variant:'不带图表',node:'372:1560',icon:glassIcon,detail:trend('up','32efb','17.86%')},
    {variant:'纯卡片',node:'372:1671',icon:serverIcon('yellow','1a189'),detail:cardBars,plain:true},
    {variant:'纯卡片无图表',node:'372:2044',icon:serverIcon('purple','89550'),detail:trend('down','b442f','24.94%'),plain:true}
  ].map(card=>renderDataCard({title:'数据标题',value:'8888.88',unit:'Hz',...card})).join('');

  const columnGroups=[
    {id:'chart-columns-no-y',title:'柱形图 · 无 Y 轴 · 固定柱宽',node:'427:4953',layout:'fixed-width',width:902,variants:['无底色','有底色']},
    {id:'chart-columns-fixed-gap',title:'柱形图 · 无 Y 轴 · 固定间距',node:'427:5260',layout:'fixed-gap',width:854,variants:['无背景','带背景']}
  ].map(({id,title,node,layout,width,variants})=>`<section class="catalogue-card chart-card chart-series-card" id="${id}" data-node-id="${node}" aria-labelledby="${id}-title">
    <header class="catalogue-card-heading"><h2 id="${id}-title">${title}</h2></header>
    <div class="chart-card-body chart-column-examples">
      ${variants.map((variant,i)=>`<figure class="chart-series-example" style="--chart-reference-width:${width}px">
        <figcaption>${variant}</figcaption>
        ${renderColumnChart({layout,background:i===1,label:`${title} · ${variant}`})}
      </figure>`).join('')}
    </div>
  </section>`).join('');

  const pieSegments=[
    {tone:'blue',label:'蓝色系列',value:40},
    {tone:'cyan',label:'青色系列',value:30},
    {tone:'green',label:'绿色系列',value:20},
    {tone:'purple',label:'紫色系列',value:10}
  ];

  root.innerHTML=`<div class="catalogue-grid charts-grid">
    <section class="catalogue-card chart-card" id="chart-weekly-count" aria-labelledby="chart-weekly-count-title">
      <header class="catalogue-card-heading"><h2 id="chart-weekly-count-title">自适应图表-周数量</h2></header>
      <div class="chart-card-body">
        ${window.renderWeeklyChart()}
      </div>
    </section>
    <section class="catalogue-card chart-card" id="chart-horizontal-bars" aria-labelledby="chart-horizontal-bars-title">
      <header class="catalogue-card-heading"><h2 id="chart-horizontal-bars-title">条形图</h2></header>
      <div class="chart-card-body">${renderEndpointErrorChart()}</div>
    </section>
    <section class="catalogue-card chart-card" id="chart-index-lifecycle" aria-labelledby="chart-index-lifecycle-title" data-node-id="454:4545">
      <header class="catalogue-card-heading"><h2 id="chart-index-lifecycle-title">带横轴的堆叠条形图</h2></header>
      <div class="chart-card-body">${renderIndexLifecycleChart()}</div>
    </section>
    ${columnGroups}
    ${[
      ['chart-columns-style-1','柱形图样式 1',renderColumnChart({variant:'style-1'}),597],
      ['chart-columns-style-2','柱形图样式 2',renderColumnChart({variant:'style-2'}),613],
      ['chart-multi-area','多项面积图',renderMultiAreaChart(),613]
    ].map(([id,title,chart,width])=>`<section class="catalogue-card chart-card chart-series-card" id="${id}" aria-labelledby="${id}-title">
      <header class="catalogue-card-heading"><h2 id="${id}-title">${title}</h2></header>
      <div class="chart-card-body"><div class="chart-series-example" style="--chart-reference-width:${width}px">${chart}</div></div>
    </section>`).join('')}
    <section class="catalogue-card chart-card" id="chart-pie" aria-labelledby="chart-pie-title">
      <header class="catalogue-card-heading"><h2 id="chart-pie-title">饼图</h2></header>
      <div class="chart-card-body">${renderPieChart(pieSegments)}</div>
    </section>
    <section class="catalogue-card chart-card" id="chart-donut" aria-labelledby="chart-donut-title">
      <header class="catalogue-card-heading"><h2 id="chart-donut-title">环图</h2></header>
      <div class="chart-card-body">${renderPieChart(pieSegments,{label:'环图（设计示例）',node:'557:1321',cutout:.625})}</div>
    </section>
    <section class="catalogue-card chart-card" id="chart-data-cards" aria-labelledby="chart-data-cards-title" data-node-id="372:1559">
      <header class="catalogue-card-heading"><h2 id="chart-data-cards-title">数据卡片</h2></header>
      <div class="chart-card-body data-card-specimens">${dataCards}</div>
    </section>
    <section class="catalogue-card chart-card" id="chart-flow-card" aria-labelledby="chart-flow-card-title">
      <header class="catalogue-card-heading"><h2 id="chart-flow-card-title">动态背景数据卡</h2></header>
      <div class="chart-card-body" data-chart-color-fallback="141:10">${renderDataCard({title:'数据标题',titleId:'chart-flow-example-title',variant:'动态背景数据卡',node:'939:2168',className:'chart-flow-example',value:'8888.88',unit:'Hz',icon:glassIcon,detail:cardBars,flow:{glass:true}})}</div>
    </section>
    <section class="catalogue-card chart-card" id="chart-xy-axis" aria-labelledby="chart-xy-axis-title">
      <header class="catalogue-card-heading"><h2 id="chart-xy-axis-title">X+Y 轴</h2></header>
      <div class="chart-card-body">
        <div class="chart-axes-frame">
          ${renderChartAxes()}
          <button type="button" class="chart-axes-resize" data-axis-resize="width" aria-label="调整坐标轴宽度" title="拖动调整宽度，左右方向键微调"></button>
          <button type="button" class="chart-axes-resize" data-axis-resize="height" aria-label="调整坐标轴高度" title="拖动调整高度，上下方向键微调"></button>
          <button type="button" class="chart-axes-resize" data-axis-resize="both" aria-label="同时调整坐标轴宽度和高度" title="拖动调整宽度和高度，方向键微调"></button>
        </div>
      </div>
    </section>
    ${renderGalleryCharts().map(({id,title,content})=>`<section class="catalogue-card chart-card" id="${id}" aria-labelledby="${id}-title">
      <header class="catalogue-card-heading"><h2 id="${id}-title">${title}</h2></header>
      <div class="chart-card-body">${content}</div>
    </section>`).join('')}
  </div>`;

  const chartsGrid=root.querySelector('.charts-grid');
  const chartCards=Array.from(chartsGrid.children);
  const layoutChartCards=()=>{
    if(!chartsGrid.clientWidth)return;

    const gap=parseFloat(getComputedStyle(chartsGrid).rowGap);
    const heights=chartCards.map(card=>card.getBoundingClientRect().height);
    const columnOffsets=[0,0];
    chartCards.forEach((card,index)=>{
      const column=columnOffsets[0]<=columnOffsets[1]?0:1;
      card.style.setProperty('--chart-masonry-column',String(column+1));
      card.style.setProperty('--chart-masonry-offset',`${columnOffsets[column]}px`);
      columnOffsets[column]+=heights[index]+gap;
    });
    chartsGrid.dataset.masonry='';
  };
  const chartResizeObserver=new ResizeObserver(layoutChartCards);
  chartCards.forEach(card=>chartResizeObserver.observe(card,{box:'border-box'}));

  const axesFrame=root.querySelector('.chart-axes-frame');
  const resizeAxes=(width,height)=>{
    const availableWidth=axesFrame.parentElement.clientWidth-2*parseFloat(getComputedStyle(axesFrame.parentElement).paddingInlineStart);
    axesFrame.style.setProperty('--axis-demo-width',`${Math.min(availableWidth,Math.max(0,width))}px`);
    axesFrame.style.setProperty('--axis-demo-height',`${Math.max(0,height)}px`);
  };
  axesFrame.querySelectorAll('[data-axis-resize]').forEach(handle=>{
    wireResizeHandle(handle,{target:axesFrame,resize:resizeAxes,direction:handle.dataset.axisResize});
  });

  const requested=new URLSearchParams(location.search).get('view');
  const view=Object.hasOwn(pageTitles,requested)?requested:'home';
  showContentView(view,document.querySelector(`[data-nav="${view}"]`));
  layoutChartCards();
})();
