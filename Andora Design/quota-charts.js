'use strict';
// Shared Figma charts: gallery specimens and the homepage use the same geometry.
const endpointErrorSamples = [
  {name:'POST/v2/charge',counts:[389,281,109]},
  {name:'POST/v2/refund',counts:[276,139,165]},
  {name:'GET/v2/methods',counts:[373,145,50]},
  {name:'POST/v2/refund/stripe',counts:[296,126,129]},
  {name:'GET/v2/orders',counts:[127,242,109]},
  {name:'POST/v2/payment/confirm',counts:[165,281,22]},
  {name:'GET/v2/customers',counts:[47,171,194]},
  {name:'POST/v2/subscriptions',counts:[147,36,207]},
  {name:'GET/v2/invoices',counts:[134,133,9]},
  {name:'DELETE/v2/payment/method',counts:[49,127,9]}
];
const endpointErrorSeries = [
  {label:'504 超时',tone:'blue'},
  {label:'503 不可用',tone:'green'},
  {label:'502 网关错误',tone:'purple'}
];

function renderEndpointErrorChart({rows=endpointErrorSamples,label='接口错误数 TOP10'}={}) {
  const totals = rows.map(row => row.counts.reduce((sum, count) => sum + count, 0));
  const scale = Math.max(1, ...totals);
  const chartRows = rows.map((row, index) => ({
    label:row.name,
    value:totals[index].toLocaleString('en-US'),
    segments:endpointErrorSeries.map(({tone,label}, i) => ({
      tone, label,
      value:row.counts[i].toLocaleString('en-US'),
      fill:row.counts[i] / scale * 100
    }))
  }));
  return renderHorizontalBarChart({node:'425:2149',rows:chartRows,headings:['接口','错误数'],label});
}

function renderHorizontalBarChart({node,rows,headings,label}) {
  let hasTabStop=false;
  const renderedRows=rows.map(({label,value,fill,tone,segments})=>{
    const series=segments??[{tone,label:headings[1],value,fill}];
    const details=series.filter(segment=>segment.label&&segment.value!=null);
    const name=segments?`${label}，${value}`:label;
    const tooltip=details.length?chartTooltipTrigger(details,name,!hasTabStop):'';
    if(tooltip)hasTabStop=true;
    const bars=series.filter(segment=>segment.fill>0)
      .map(segment=>`<span style="width:${segment.fill}%;background:var(--chart-color-${segment.tone}-100)"></span>`).join('');
    return `<div class="horizontal-bar-row"${tooltip?' '+tooltip:''}>
      <div class="horizontal-bar-data"><span>${escapeHTML(label)}</span><strong>${escapeHTML(value)}</strong></div>
      <div class="horizontal-bar-track" aria-hidden="true">${bars}</div>
    </div>`;
  }).join('');
  return `<div class="horizontal-bar-chart" data-node-id="${escapeHTML(node)}" role="group" aria-label="${escapeHTML(label)}">
    <div class="horizontal-bar-heading"><span>${escapeHTML(headings[0])}</span><span>${escapeHTML(headings[1])}</span></div>
    ${renderedRows}
  </div>`;
}

function renderIndexLifecycleChart() {
  const series=[{label:'热存储',tone:'purple'},{label:'冷存储',tone:'blue'},{label:'温存储',tone:'green'}];
  const rows=[
    ['Access',200,141,261],['Audit',181,84,281],['Error',152,119,177],
    ['Debug',97,196,113],['Ciodes',107,121,131],['Tipworks',114,95,94]
  ];
  // The reference plot ends 18px beyond the final tick; bar lengths come from the design sample.
  const axisUnit=(624/17)*16/120;
  const ticks=Array.from({length:17},(_,i)=>({
    offset:i*7.5*axisUnit/606*100,
    label:i%4===0?String(i*7.5).padStart(2,'0'):''
  }));
  const bars=rows.map(([name,...widths],index)=>{
    const details=series.map((item,i)=>({...item,value:`约 ${Math.round(widths[i]/axisUnit)}`}));
    const tooltip=chartTooltipTrigger(details,name,index===0,name);
    return `<div class="axis-bar-row" ${tooltip}>
      <span class="axis-bar-name">${name}</span>
      <div class="axis-bar-track" aria-hidden="true">${series.map(({tone},i)=>`<span style="--segment-share:${widths[i]/602};--segment-color:var(--chart-color-${tone}-100)"></span>`).join('')}</div>
    </div>`;
  }).join('');
  return `<div class="axis-bar-chart" data-node-id="454:4545" data-chart-color-fallback="141:10" role="group" aria-label="索引生命周期，设计示例">
    ${renderChartLegend(series,'axis-bar-legend')}
    <div class="axis-bar-plot">
      <div class="axis-bar-grid" aria-hidden="true">${ticks.map(({offset,label})=>`<span class="axis-bar-tick" style="--tick-offset:${offset}%"><span class="axis-bar-line"><img src="assets/charts/horizontal-axis/1209a.svg" alt="" data-ink="none"></span>${label?`<span class="axis-bar-tick-label">${label}</span>`:''}</span>`).join('')}</div>
      <div class="axis-bar-rows">${bars}</div>
    </div>
  </div>`;
}
