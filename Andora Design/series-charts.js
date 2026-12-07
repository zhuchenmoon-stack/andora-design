'use strict';

// Shared design samples, measured from the diagram's 194px plotting area.
const fixedWidthColumnHeights=[59,71,79,38,79,36,68,76,50,71,108,185,145,161,180,194,127,63,97,42,35,33,28,20,27,11,60,27,13,74,31,50,19];
const fixedGapColumnHeights=[14,79,33,45,29,98,106,112,97,80,46,36,47,32,47,79,26,74,40,103];
const gradientColumnHeights=[103,158,79,38,79,36,139,76,50,71,116,84,84,57,88,149,127,77,86,72,86,66,74,168];

function renderColumnChart({
  variant='no-y',layout='fixed-width',background=false,samples,tone='blue',compact=false,
  height:plotHeight,rounded=false,title='错误数',label='柱形图（设计示例）'
}={}) {
  const hasAxis=variant!=='no-y';
  const fixedGap=!hasAxis&&layout==='fixed-gap';
  const track=!hasAxis&&background;
  const heights=hasAxis?gradientColumnHeights:fixedGap?fixedGapColumnHeights:fixedWidthColumnHeights;
  const data=samples||heights.map((height,index)=>{
    const last=index===heights.length-1;
    const highlight=fixedGap?(index>=5&&index<=9)||last:index>=10&&index<=16;
    return {height,label:fixedGap||index%4===0||last?String(index).padStart(2,'0'):'',highlight};
  });
  const scale=samples?Math.max(1,...data.map(sample=>sample.height)):194;
  const color=['blue','red','orange'].includes(tone)?tone:'blue';
  const axisNodes={'style-1':'427:4233','style-2':'427:4234'};
  const noAxisNodes=fixedGap?['427:5259','427:5261']:['427:4582','427:4954'];
  const node=hasAxis?axisNodes[variant]:noAxisNodes[Number(track)];
  const sourceTone=hasAxis?(variant==='style-1'?'blue':'orange'):color;
  const trackTone=fixedGap?'orange':'cyan';
  const bars=data.map((sample,index)=>{
    const time=sample.time||String(index).padStart(2,'0');
    // A design-only sample has no source counts; never present pixel heights as real data.
    const value=sample.value==null?'设计示例':`${sample.value} 次`;
    const swatch=sample.tone||(track?(sample.highlight?'blue':trackTone):sourceTone);
    const tooltip=chartTooltipTrigger([{label:time,value,tone:swatch}],`${time}，${title}`,index===0);
    const height=Math.max(0,Math.min(100,Number(sample.height)/scale*100));
    return `<div class="ds-column-slot" ${tooltip}>
      <span class="ds-column-rail" aria-hidden="true"><span class="ds-column-mark${sample.highlight?' is-highlight':''}" style="height:${height}%"></span></span>
      ${sample.label?`<span class="ds-column-label${index!==0&&index!==data.length-1?' is-intermediate':''}">${escapeHTML(sample.label)}</span>`:''}
    </div>`;
  }).join('');
  const plot=`<div class="ds-column-plot" style="--column-count:${data.length}">${bars}</div>`;
  const content=hasAxis
    ?renderChartAxes({title,xLabels:data.map(sample=>sample.label||''),vertical:false,content:plot,node,className:'ds-column-axes'})
    :fixedGap?plot:`<div class="ds-column-scroll">${plot}</div>`;
  const layoutAttributes=hasAxis?'':` data-layout="${fixedGap?'fixed-gap':'fixed-width'}"${track?' data-track':''}${fixedGap&&!samples?' data-dense-ticks':''}`;
  const heightStyle=!hasAxis&&Number.isFinite(plotHeight)?` style="--column-chart-height:${plotHeight+22}px"`:'';
  return `<div class="ds-column-chart${compact?' is-compact':''}${rounded?' has-rounded-columns':''}" data-variant="${escapeHTML(variant)}" data-tone="${color}" data-node-id="${node}"${layoutAttributes}${heightStyle} data-chart-color-fallback="141:10" role="group" aria-label="${escapeHTML(label)}">
    ${content}
  </div>`;
}

let areaChartSequence=0;
const galleryAreaSeries=[
  {tone:'green',label:'绿色系列',src:'assets/charts/series/50f5c.svg',top:5.9},
  {tone:'red',label:'红色系列',src:'assets/charts/series/3a1a1.svg',top:76.34},
  {tone:'yellow',label:'黄色系列',src:'assets/charts/series/3f436.svg',top:123.31}
];

function renderAreaArtwork(id,series,width,tooltip) {
  const filters=series.map(({tone})=>`<filter id="${id}-${tone}" color-interpolation-filters="sRGB"><feFlood flood-color="var(--chart-color-${tone}-100)"/><feComposite in2="SourceGraphic" operator="in"/></filter>`).join('');
  // Scale the common artboard while keeping the exported SVGs at their original sizes.
  const images=series.map(({tone,src,top})=>`<img src="${escapeHTML(src)}" alt="" data-ink="none" style="top:${top}px;filter:url(#${id}-${tone})">`).join('');
  return `<svg class="theme-filters" aria-hidden="true"><defs>${filters}</defs></svg>
    <div class="ds-area-art" data-artboard-width="${width}" ${tooltip}>
      <div class="ds-area-artboard" style="width:${width}px">${images}</div>
    </div>`;
}

function renderAreaSeries(id,series,maximum,{linear=false,solidFill=false,threshold}={}) {
  const gradients=[], paths=[];
  for(const {tone,values,positions} of series){
    const points=values.map((value,index)=>[1000*(positions?.[index]??index/Math.max(1,values.length-1)),200*(1-value/maximum)]);
    let line=`M${points[0].join(' ')}`;
    for(let index=1;index<points.length;index++){
      const [x,y]=points[index], [beforeX,beforeY]=points[index-1];
      const middle=(x+beforeX)/2;
      line+=linear?` L${x} ${y}`:` C${middle} ${beforeY} ${middle} ${y} ${x} ${y}`;
    }
    const gradient=`${id}-${tone}`;
    const ink=`var(--chart-color-${tone}-100)`;
    if(!solidFill)gradients.push(`<linearGradient id="${gradient}" x1="0%" y1="0%" x2="0%" y2="100%"><stop stop-color="${ink}" stop-opacity=".22"/><stop offset="100%" stop-color="${ink}" stop-opacity="0"/></linearGradient>`);
    const fill=solidFill?`var(--chart-color-${tone}-20)`:`url(#${gradient})`;
    const [startX]=points[0];
    const [endX]=points.at(-1);
    paths.push(`<path fill="${fill}" d="${line} L${endX} 200 H${startX} Z"/><path class="ds-area-outline" fill="none" stroke="${ink}" vector-effect="non-scaling-stroke" d="${line}"/>`);
  }
  const thresholdY=threshold?1-threshold.value/maximum:null;
  if(thresholdY!==null)paths.push(`<path class="ds-area-threshold" d="M0 ${200*thresholdY} H1000" fill="none" stroke="var(--red-text)" stroke-dasharray="6 4" vector-effect="non-scaling-stroke"/>`);
  return `<svg class="ds-area-series" viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true">
    <defs>${gradients.join('')}</defs>${paths.join('')}
  </svg>${thresholdY!==null?`<span class="ds-area-threshold-label" style="top:${100*thresholdY}%">${escapeHTML(threshold.label)}</span>`:''}`;
}

function renderAreaHoverTargets(series,buckets) {
  const last=buckets.length-1;
  return buckets.map((bucket,index)=>{
    const start=index===0?0:100*(index-.5)/last;
    const end=index===last?100:100*(index+.5)/last;
    const rows=series.map(({label,tone,values,formatValue})=>({
      label,tone,value:formatValue?formatValue(values[index]):values[index].toLocaleString('en-US')
    }));
    const tooltip=chartTooltipTrigger(rows,bucket,index===0,bucket);
    return `<div class="ds-area-time-bucket" style="left:${start}%;width:${end-start}%" ${tooltip}></div>`;
  }).join('');
}

function renderMultiAreaChart({
  title='报错数',label='多项面积图（设计示例）',node='427:4235',
  series=galleryAreaSeries,artworkWidth=556,buckets,xLabels,yLabels,maximum=1,
  linear=false,solidFill=false,threshold,plotAnnotations=''
}={}) {
  const id=`area-chart-${++areaChartSequence}`;
  const tooltip=buckets?'':chartTooltipTrigger(series.map(({tone,label})=>({label,tone,value:'设计示例'})),label,true);
  const art=series.every(item=>item.src)?renderAreaArtwork(id,series,artworkWidth,tooltip):
    renderAreaSeries(id,series,maximum,{linear,solidFill,threshold});
  const markers=buckets?`<div class="ds-area-interaction">${renderAreaHoverTargets(series,buckets)}</div>`:'';
  return `<div class="ds-multi-area-chart" data-node-id="${node}" data-chart-color-fallback="141:10" role="group" aria-label="${escapeHTML(label)}">
    ${renderChartAxes({title,content:plotAnnotations+art+markers,node,xLabels,yLabels,className:'ds-area-axes'})}
  </div>`;
}

function renderPieChart(segments,{label='饼图（设计示例）',node='555:1321',cutout=0}={}) {
  const data=segments.filter(({value})=>Number.isFinite(value)&&value>0);
  const total=data.reduce((sum,{value})=>sum+value,0);
  const diameter=286;
  const center=diameter/2;
  const radius=center-3;
  const innerRadius=radius*cutout;
  const formatShare=new Intl.NumberFormat('zh-CN',{style:'percent',maximumFractionDigits:1});
  const pointAt=(turn,r=radius)=>{
    const angle=turn*2*Math.PI;
    return [center+r*Math.sin(angle),center-r*Math.cos(angle)].map(value=>Number(value.toFixed(4))).join(' ');
  };
  const circlePath=r=>`M${pointAt(0,r)} A${r} ${r} 0 1 1 ${pointAt(.5,r)} A${r} ${r} 0 1 1 ${pointAt(0,r)} Z`;
  let cumulative=0;
  const slices=data.map(({label:name,tone,value},index)=>{
    const tooltip=chartTooltipTrigger([{label:name,value:formatShare.format(value/total),tone}],label,index===0);
    const attributes=`fill="var(--chart-color-${escapeHTML(tone)}-100)" ${tooltip}`;
    if(value===total){
      const contour=innerRadius?`${circlePath(radius)} ${circlePath(innerRadius)}`:circlePath(radius);
      return `<path d="${contour}" fill-rule="evenodd" ${attributes}/>`;
    }
    const start=cumulative/total;
    cumulative+=value;
    const end=cumulative/total;
    const largeArc=Number(value>total/2);
    const innerEdge=innerRadius
      ?`L${pointAt(end,innerRadius)} A${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${pointAt(start,innerRadius)}`
      :`L${center} ${center}`;
    return `<path d="M${pointAt(start)} A${radius} ${radius} 0 ${largeArc} 1 ${pointAt(end)} ${innerEdge} Z" ${attributes}/>`;
  });
  return `<svg class="ds-pie-chart" viewBox="0 0 ${diameter} ${diameter}" width="${diameter}" height="${diameter}" role="group" aria-label="${escapeHTML(label)}" data-node-id="${escapeHTML(node)}" data-chart-color-fallback="141:10">${slices.join('')}</svg>`;
}

// Container resizing also covers charts inserted by a page after initial load.
const areaChartObserver=new ResizeObserver(entries=>entries.forEach(({target,contentRect})=>{
  target.style.setProperty('--area-scale-x',contentRect.width/Number(target.dataset.artboardWidth));
  target.style.setProperty('--area-scale-y',contentRect.height/180.8);
}));
const observeAreaCharts=root=>{
  if(root.nodeType!==1)return;
  if(root.matches('.ds-area-art'))areaChartObserver.observe(root);
  root.querySelectorAll('.ds-area-art').forEach(node=>areaChartObserver.observe(node));
};
new MutationObserver(records=>records.forEach(record=>{
  record.addedNodes.forEach(observeAreaCharts);
  record.removedNodes.forEach(root=>{
    if(root.nodeType!==1)return;
    if(root.matches('.ds-area-art'))areaChartObserver.unobserve(root);
    root.querySelectorAll('.ds-area-art').forEach(node=>areaChartObserver.unobserve(node));
  });
})).observe(document.body,{childList:true,subtree:true});
