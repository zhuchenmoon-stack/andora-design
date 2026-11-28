'use strict';

function renderGalleryCartesian({type,label,axes,legend,caption=''}) {
  return `<div class="ds-gallery-chart ds-${type}-chart" data-chart-tooltip-group data-chart-color-fallback="141:10" role="group" aria-label="${escapeHTML(label)}">
    ${renderChartLegend(legend,'ds-gallery-legend')}
    <div class="ds-gallery-plot">${renderChartAxes({...axes,node:'',className:'ds-gallery-axes'})}</div>
    ${caption?`<div class="ds-gallery-axis-caption">${escapeHTML(caption)}</div>`:''}
  </div>`;
}

function renderGalleryLineChart(buckets,series) {
  const maximum=1000;
  const lines=series.map(({tone,values})=>{
    const points=values.map((value,index)=>`${100*index/(buckets.length-1)},${100*(1-value/maximum)}`);
    return `<polyline points="${points.join(' ')}" stroke="var(--chart-color-${tone}-100)" vector-effect="non-scaling-stroke"/>`;
  }).join('');
  const content=`<svg class="ds-gallery-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>
    <div class="ds-area-interaction">${renderAreaHoverTargets(series,buckets)}</div>`;
  return renderGalleryCartesian({
    type:'line',label:'全天各来源请求量',legend:series,
    axes:{title:'请求量',content,xLabels:buckets.map(bucket=>bucket.slice(0,2)),yLabels:['1,000','750','500','250','0']}
  });
}

function renderGalleryGroupedChart(categories,series) {
  const maximum=1000;
  const groups=categories.map((category,index)=>{
    const rows=series.map(({label,tone,values})=>({label,tone,value:values[index].toLocaleString('en-US')}));
    const bars=series.map(({tone,values})=>`<span class="ds-gallery-bar" aria-hidden="true" style="--bar-height:${100*values[index]/maximum}%;--bar-color:var(--chart-color-${tone}-100)"></span>`).join('');
    return `<div class="ds-gallery-bar-group" ${chartTooltipTrigger(rows,category,index===0,category)}>${bars}</div>`;
  }).join('');
  return renderGalleryCartesian({
    type:'grouped',label:'各服务两个统计周期的请求量',legend:series,
    axes:{
      title:'请求量',
      content:`<div class="ds-gallery-bar-groups" style="--group-count:${categories.length}">${groups}</div>`,
      xLabels:['',...categories.flatMap(category=>[category,''])],
      yLabels:['1,000','750','500','250','0']
    }
  });
}

function renderGalleryScatterChart(series) {
  const maximumRate=12;
  const maximumLatency=240;
  let firstPoint=true;
  const points=series.flatMap(({label,tone,nodes})=>nodes.map(([name,rate,latency])=>{
    const rows=[
      {label:'吞吐量',value:`${rate} 千条/秒`,tone},
      {label:'P95 耗时',value:`${latency} ms`,tone}
    ];
    const tooltip=chartTooltipTrigger(rows,`${label}节点 ${name}`,firstPoint,`${label} · ${name}`);
    firstPoint=false;
    return `<span class="ds-gallery-scatter-point" style="--point-x:${100*rate/maximumRate}%;--point-y:${100*latency/maximumLatency}%;--point-color:var(--chart-color-${tone}-100)" ${tooltip}></span>`;
  })).join('');
  return renderGalleryCartesian({
    type:'scatter',label:'节点吞吐量与 P95 耗时',legend:series,caption:'吞吐量（千条/秒）',
    axes:{title:'P95 (ms)',content:`<div class="ds-gallery-scatter-points">${points}</div>`,xLabels:['0','2','4','6','8','10','12'],yLabels:['240','180','120','60','0']}
  });
}

function renderGalleryRadarChart(metrics,series) {
  const width=256, height=200, radius=72;
  const centerX=width/2, centerY=height/2+6;
  const point=(index,distance)=>{
    const angle=2*Math.PI*index/metrics.length-Math.PI/2;
    return [centerX+distance*Math.cos(angle),centerY+distance*Math.sin(angle)];
  };
  const grid=[.25,.5,.75,1].map(level=>`<polygon points="${metrics.map((_,index)=>point(index,radius*level).join(',')).join(' ')}"/>`).join('');
  const spokes=metrics.map((_,index)=>{
    const [x,y]=point(index,radius);
    return `<line x1="${centerX}" y1="${centerY}" x2="${x}" y2="${y}"/>`;
  }).join('');
  const profiles=series.map(({tone,scores})=>{
    const coordinates=scores.map((score,index)=>point(index,radius*score/100));
    const dots=coordinates.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2.5" fill="var(--chart-color-${tone}-100)"/>`).join('');
    return `<polygon class="ds-radar-profile" points="${coordinates.map(pair=>pair.join(',')).join(' ')}" fill="var(--chart-color-${tone}-20)" stroke="var(--chart-color-${tone}-100)"/>${dots}`;
  }).join('');
  const labels=metrics.map((metric,index)=>{
    const [x,y]=point(index,radius+19);
    const rows=series.map(({label,tone,scores})=>({label,tone,value:`${scores[index]} / 100`}));
    return `<span class="ds-radar-label" style="--point-x:${100*x/width}%;--label-y:${100*y/height}%" ${chartTooltipTrigger(rows,metric,index===0,metric)}>${escapeHTML(metric)}</span>`;
  }).join('');
  return `<div class="ds-radar-chart" data-chart-tooltip-group data-chart-color-fallback="141:10" role="group" aria-label="服务能力评分">
    ${renderChartLegend(series,'ds-radar-legend')}
    <div class="ds-radar-plot">
      <svg viewBox="0 0 ${width} ${height}" aria-hidden="true">
        <g class="ds-radar-grid">${grid}${spokes}</g>${profiles}
      </svg>
      ${labels}
    </div>
  </div>`;
}

function renderGalleryFunnelChart(stages) {
  const total=stages[0].count;
  const percentage=new Intl.NumberFormat('zh-CN',{style:'percent',maximumFractionDigits:1});
  const rows=stages.map(({label,count},index)=>{
    const remaining=count/total;
    const next=(stages[index+1]?.count??count)/total;
    const value=count.toLocaleString('en-US');
    const tooltip=chartTooltipTrigger([
      {label:'日志量',value:`${value} 条`,tone:'blue'},
      {label:'占接收量',value:percentage.format(remaining),tone:'cyan'}
    ],label,index===0,label);
    return `<div class="ds-funnel-row" ${tooltip}>
      <span class="ds-funnel-label">${escapeHTML(label)}</span>
      <span class="ds-funnel-segment" aria-hidden="true" style="--funnel-start:${50*remaining}%;--funnel-end:${50*next}%;--funnel-color:var(--chart-color-blue-${100-index*10})"></span>
      <strong class="ds-funnel-value">${value}</strong>
    </div>`;
  }).join('');
  return `<div class="ds-funnel-chart" data-chart-tooltip-group data-chart-color-fallback="141:10" role="group" aria-label="日志处理各阶段留存量">
    <div class="ds-funnel-rows">${rows}</div>
  </div>`;
}

function renderGalleryCharts() {
  return [
    {
      id:'chart-line',title:'多系列折线图',
      content:renderGalleryLineChart(['00:00','04:00','08:00','12:00','16:00','20:00','24:00'],[
        {label:'API 请求',tone:'blue',values:[240,180,450,760,680,840,400]},
        {label:'网关请求',tone:'green',values:[130,100,290,460,590,520,260]}
      ])
    },
    {
      id:'chart-grouped-columns',title:'分组柱形图',
      content:renderGalleryGroupedChart(['网关','查询','索引','告警','归档'],[
        {label:'本日',tone:'blue',values:[820,610,740,420,530]},
        {label:'昨日',tone:'purple',values:[650,710,560,340,470]}
      ])
    },
    {
      id:'chart-scatter',title:'散点图',
      content:renderGalleryScatterChart([
        {label:'写入',tone:'blue',nodes:[['I-01',1.6,55],['I-02',3,89],['I-03',4.5,67],['I-04',5.8,110],['I-05',7.2,96],['I-06',9,124],['I-07',10.5,156]]},
        {label:'查询',tone:'purple',nodes:[['Q-01',2.1,116],['Q-02',3.6,135],['Q-03',5.2,152],['Q-04',6.4,138],['Q-05',7.8,186],['Q-06',9.6,173],['Q-07',11,209]]}
      ])
    },
    {
      id:'chart-radar',title:'雷达图',
      content:renderGalleryRadarChart(['吞吐','时延','稳定','覆盖','存储'],[
        {label:'集群 A',tone:'blue',scores:[90,66,92,84,72]},
        {label:'集群 B',tone:'green',scores:[68,88,81,64,94]}
      ])
    },
    {
      id:'chart-funnel',title:'漏斗图',
      content:renderGalleryFunnelChart([
        {label:'接收',count:12000},{label:'解析',count:10320},{label:'标准化',count:8520},
        {label:'索引',count:7080},{label:'归档',count:6420}
      ])
    }
  ];
}
