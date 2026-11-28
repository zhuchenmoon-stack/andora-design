'use strict';

function renderChartAxes({
  title='错误数', content='', vertical=true, node='427:3386', className='',
  xLabels=Array.from({length:17},(_,hour)=>hour%4===0?String(hour).padStart(2,'0'):''),
  yLabels=['80','60','40','20','']
}={}) {
  const yTicks=yLabels.map((label,index)=>{
    const isBaseline=index===yLabels.length-1;
    const lineClass=isBaseline?' is-baseline':index===1?' is-second':'';
    return `<div class="ds-chart-axis-y-mark"><span class="ds-chart-axis-y-label">${escapeHTML(label)}</span><span class="ds-chart-axis-line ds-chart-axis-y-line${lineClass}" aria-hidden="true"></span></div>`;
  }).join('');
  const xTicks=xLabels.map(label=>`<div class="ds-chart-axis-x-mark"><span class="ds-chart-axis-line ds-chart-axis-x-line" aria-hidden="true"></span>${label?'<span class="ds-chart-axis-x-label">'+escapeHTML(label)+'</span>':''}</div>`).join('');
  const label=`${title}坐标轴，X 轴 ${xLabels.filter(Boolean).join('、')}，Y 轴 ${yLabels.filter(Boolean).join('、')}`;
  return `<div class="ds-chart-axes ${escapeHTML(className)}" data-node-id="${escapeHTML(node)}" role="${content?'group':'img'}" aria-label="${escapeHTML(label)}" style="--axis-y-rows:${Math.max(2,yLabels.length)}">
    <span class="ds-chart-axis-title">${escapeHTML(title)}</span>
    <div class="ds-chart-axes-plot">
      ${vertical?`<div class="ds-chart-axis-x" data-node-id="427:3342">${xTicks}</div>`:""}
      <div class="ds-chart-axis-y" data-node-id="427:3060">${yTicks}</div>
      ${content}
    </div>
  </div>`;
}

function renderChartLegend(series, className='') {
  return `<div class="ds-chart-legend ${escapeHTML(className)}">
    ${series.map(({label,tone})=>`<span><i style="--segment-color:var(--chart-color-${escapeHTML(tone)}-100)" aria-hidden="true"></i>${escapeHTML(label)}</span>`).join('')}
  </div>`;
}

