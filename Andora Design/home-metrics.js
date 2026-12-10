'use strict';

const homeMetricInitialData = {logs:231.23, duration:73, success:99.98, indexes:807, storage:8};
const homeMetricDefinitions = [
  {id:'logs', node:'227:704', title:'今日日志提取量', precision:2, unit:'K', chart:'bars', flow:{base:'green',cool:'cyan',warm:'blue'}},
  {id:'duration', node:'227:828', title:'今日平均耗时', unit:'MS', chart:'line', flow:{base:'pink',cool:'red',warm:'orange'}},
  {id:'success', node:'227:970', title:'今日提取成功率', precision:2, unit:'%', chart:'bars', flow:{base:'purple',cool:'cyan',warm:'green'}},
  {id:'indexes', node:'227:1095', title:'今日索引数', unit:'', chart:'storage', flow:{base:'blue',cool:'orange',warm:'brown'}}
];
const homeMetricBarHeights=[20,17,14,28,16,22,10,16,23,14,16,28,13,22,16,27,12,25,16,13,27,17,24,14,23,11,17,17,24,22,27,10];

function renderHomeMetricCards({data=homeMetricInitialData,assetBase='assets/',idPrefix='home',inheritPalette=false}={}) {
  function chart(metric) {
    if(metric.chart==='line')return `<div class="home-trend" role="img" aria-label="今日平均耗时趋势（设计示例）"><img src="${assetBase}home/25246.svg" alt="" data-ink="none" data-chart-ink="red"></div>`;
    if(metric.chart==='storage')return `<div class="home-storage"><span>占用存储</span><strong>${data.storage}GB</strong></div>`;
    return renderDataCardBars(homeMetricBarHeights,{label:`${metric.title}趋势（设计示例）`});
  }

  return homeMetricDefinitions.map(metric=>renderDataCard({
    title:metric.title, titleId:`${idPrefix}-${metric.id}-title`,
    value:data[metric.id].toFixed(metric.precision??0), unit:metric.unit,
    node:metric.node, className:`home-metric home-metric--${metric.id}`, detail:chart(metric),
    flow:{...metric.flow,inheritPalette},
    icon:`
      <img class="home-icon-light" src="${assetBase}home/${metric.id}@3x.png" alt="" data-ink="none">
      <img class="home-icon-dark" src="${assetBase}home/${metric.id}-dark-glass-v2@4x.png" alt="" data-ink="none">`
  })).join('');
}
