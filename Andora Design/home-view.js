'use strict';
(() => {
  // Start from Figma 221:1243, then simulate incoming samples for the preview.
  const data = {logs:231.23, duration:73, success:99.98, indexes:807, storage:8};
  const metrics = [
    {id:'logs', node:'227:704', title:'今日日志提取量', precision:2, unit:'K', chart:'bars', flow:{base:'green',cool:'cyan',warm:'blue'}},
    {id:'duration', node:'227:828', title:'今日平均耗时', unit:'MS', chart:'line', flow:{base:'pink',cool:'red',warm:'orange'}},
    {id:'success', node:'227:970', title:'今日提取成功率', precision:2, unit:'%', chart:'bars', flow:{base:'purple',cool:'cyan',warm:'green'}},
    {id:'indexes', node:'227:1095', title:'今日索引数', unit:'', chart:'storage', flow:{base:'blue',cool:'orange',warm:'brown'}}
  ];
  const heights=[20,17,14,28,16,22,10,16,23,14,16,28,13,22,16,27,12,25,16,13,27,17,24,14,23,11,17,17,24,22,27,10];
  const latencyHistory=[58,63,66,64,62,67,72,71,data.duration];
  const formatValue=({id,precision=0})=>data[id].toFixed(precision);
  function chart(metric) {
    if(metric.chart==='line')return `<div class="home-trend" role="img" aria-label="今日平均耗时趋势（设计示例）"><img src="assets/home/25246.svg" alt="" data-ink="none" data-chart-ink="red"></div>`;
    if(metric.chart==='storage')return '<div class="home-storage"><span>占用存储</span><strong>8GB</strong></div>';
    return renderDataCardBars(heights,{label:`${metric.title}趋势（设计示例）`});
  }
  const root=document.getElementById('home-view');
  const metricCards=metrics.map(metric=>renderDataCard({
    title:metric.title, titleId:`home-${metric.id}-title`, value:formatValue(metric), unit:metric.unit,
    node:metric.node, className:`home-metric home-metric--${metric.id}`, detail:chart(metric), flow:metric.flow,
    icon:`
      <img class="home-icon-light" src="assets/home/${metric.id}@3x.png" alt="" data-ink="none">
      <img class="home-icon-dark" src="assets/home/${metric.id}-dark-glass-v2@4x.png" alt="" data-ink="none">`
  })).join('');
  root.innerHTML=`<section class="home-metrics" aria-label="今日数据" data-node-id="228:1215">${metricCards}</section><div class="home-content-grid" data-node-id="905:5758">${window.homeAnomalies.render()}${window.homeQuota.render()}</div>${window.homeActivity.render()}`;
  window.homeAnomalies.init(root);
  window.homeQuota.init(root);
  window.homeActivity.init(root);
  const line=root.querySelector('.home-trend');
  const storage=root.querySelector('.home-storage');
  const series=[...root.querySelectorAll('.ds-data-card-bars')].map(chart=>({
    bars:chart.querySelectorAll('.ds-data-card-bar'),
    samples:[...heights]
  }));
  const values=root.querySelectorAll('.ds-data-card-value strong');
  const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const randomInt=(min,max)=>min+Math.floor(Math.random()*(max-min+1));

  function animateRefresh(element) {
    if(!reducedMotion.matches)element.animate([{opacity:.45},{opacity:1}],{duration:320,easing:'ease-out'});
  }

  function updateText(element,text) {
    if(element.textContent===text)return;
    element.textContent=text;
    animateRefresh(element);
  }

  function updateLatencyChart() {
    latencyHistory.shift();
    latencyHistory.push(data.duration);
    const points=latencyHistory.map((sample,index)=>({
      x:1+262*index/(latencyHistory.length-1),
      y:31-(sample-48)*30/38
    }));
    let path=`M${points[0].x} ${points[0].y}`;
    for(let index=1;index<points.length;index++) {
      const previous=points[index-1];
      const current=points[index];
      const middle=(previous.x+current.x)/2;
      path+=` C${middle} ${previous.y} ${middle} ${current.y} ${current.x} ${current.y}`;
    }
    line.innerHTML=`<svg viewBox="0 0 264 33" preserveAspectRatio="none" aria-hidden="true">
      <path d="${path} L263 33 H1 Z" fill="var(--home-trend-fill,var(--red-16))"/>
      <path d="${path}" fill="none" stroke="var(--chart-color-red-100)" stroke-width="2" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
    </svg>`;
    animateRefresh(line.firstElementChild);
  }

  function refreshData() {
    data.logs+=randomInt(6,22)/100;
    data.duration=randomInt(62,84);
    data.success=randomInt(9990,9999)/100;
    data.indexes+=randomInt(1,3);
    data.storage=Math.min(16,data.storage+randomInt(1,3)/100);
    metrics.forEach((metric,index)=>updateText(values[index],formatValue(metric)));

    for(const {bars,samples} of series) {
      samples.shift();
      samples.push(randomInt(10,30));
      bars.forEach((bar,index)=>bar.style.setProperty('--bar-height',`${samples[index]}px`));
    }
    updateLatencyChart();
    storage.style.setProperty('--storage-used',`${data.storage/16*100}%`);
    updateText(storage.querySelector('strong'),`${data.storage.toFixed(2)}GB`);

  }

  let refreshTimer;
  function scheduleRefresh() {
    window.clearInterval(refreshTimer);
    if(!root.hidden&&!document.hidden)refreshTimer=window.setInterval(refreshData,5000);
  }
  new MutationObserver(scheduleRefresh).observe(root,{attributes:true,attributeFilter:['hidden']});
  document.addEventListener('visibilitychange',scheduleRefresh);
  scheduleRefresh();
})();
