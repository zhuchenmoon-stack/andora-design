'use strict';
(() => {
  // Start from Figma 221:1243, then simulate incoming samples for the preview.
  const data={...homeMetricInitialData};
  const latencyHistory=[58,63,66,64,62,67,72,71,data.duration];
  const formatValue=({id,precision=0})=>data[id].toFixed(precision);
  const root=document.getElementById('home-view');
  const metricCards=renderHomeMetricCards({data});
  root.innerHTML=`<section class="home-metrics" aria-label="今日数据" data-node-id="228:1215">${metricCards}</section><div class="home-content-grid" data-node-id="905:5758">${window.homeAnomalies.render()}${window.homeQuota.render()}</div>${window.homeActivity.render()}`;
  window.homeAnomalies.init(root);
  window.homeQuota.init(root);
  window.homeActivity.init(root);
  const line=root.querySelector('.home-trend');
  const storage=root.querySelector('.home-storage');
  const series=[...root.querySelectorAll('.ds-data-card-bars')].map(chart=>({
    bars:chart.querySelectorAll('.ds-data-card-bar'),
    samples:[...homeMetricBarHeights]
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
    homeMetricDefinitions.forEach((metric,index)=>updateText(values[index],formatValue(metric)));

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
