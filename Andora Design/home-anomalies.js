'use strict';
// Figma 241:2093. Original heatmap artwork and sample summary values.
window.homeAnomalies=(() => {
  const base='assets/home-anomalies/';
  const heatSwatches=['d3ba2','f1cbf','6b7ee','7acb5','2fc0a','b78d9'];
  const weeklyNotice={title:'周四晚间18:00-23:00出现集中报错',time:'18:00-23:00',day:'周四'};
  const levels=[[0,0,0,0,0,0,0],[0,0,0,0,0,0,0],[0,0,0,100,60,40,40],[0,0,0,100,60,100,0],[0,0,10,10,60,0,0],[0,0,0,20,0,60,60],[0,0,0,0,0,0,0],[0,0,10,20,20,10,0],[0,0,10,0,20,10,40],[0,10,0,0,0,40,0],[10,0,100,100,0,0,40],[0,0,20,20,20,0,0],[0,0,0,20,0,0,0],[0,0,0,0,10,0,0],[0,100,0,0,0,0,0],[20,20,0,100,0,0,40],[0,100,0,0,0,0,0],[0,0,0,0,20,0,0],[0,0,0,0,10,20,10],[0,20,40,20,20,20,0],[0,0,0,100,0,0,0],[0,0,40,100,60,0,0],[0,0,0,100,60,60,0],[0,0,0,0,0,40,0]];
  const artwork={
    empty:base+'91c54.svg',
    columns:Object.fromEntries(Object.entries({1:'a21bd',2:'a0a7c',3:'c643d',4:'3125f',5:'b6b05',7:'5d05d',8:'41635',9:'b8ea4',10:'ee116',11:'eb3db',13:'1b5f0',14:'bd75e',15:'a391f',16:'bd75e',17:'65fdc',19:'2a942',20:'46fdb',21:'34003',22:'f81c9'}).map(([hour,file])=>[hour,base+file+'.svg'])),
    cells:{'12-3':base+'2b53a.svg','18-4':base+'bf7a7.svg','18-5':base+'2b53a.svg','18-6':base+'bf7a7.svg','23-5':base+'e3c5e.svg'}
  };
  // Representative counts preserve the Figma sample's weekly total and hourly peak.
  const countsByLevel={0:0,10:60,20:128,40:211,60:280,100:375};
  const hourlyCounts=levels.map(column=>column.map(level=>countsByLevel[level]));
  const chart=(options={})=>window.renderWeeklyChart({artwork,levels,hourlyCounts,node:'241:5452',label:'异常日志时段，设计示例，红色越深表示异常越多',...options});
  function formatTime(seconds) {
    const parts=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60];
    return parts.map(part=>String(part).padStart(2,'0')).join(':');
  }
  function todayChart(samples) {
    // Split each hourly sample into seven time buckets with illustrative counts.
    const weights=[0,0,1,3,6,8,9,10];
    const buckets=samples.map((count,hour)=>{
      const parts=weights.slice(1).map((end,row)=>Math.round(count*end/10)-Math.round(count*weights[row]/10));
      return parts.map((_,row)=>parts[(row+hour)%parts.length]);
    });
    const peak=Math.max(1,...buckets.flat());
    return chart({
      showWeekdays:false,
      label:'今日异常日志时段示例，24 个小时列，每小时均分 7 格',
      renderCell(hour,row) {
        const count=buckets[hour][row];
        const shade=Math.ceil(count/peak*(heatSwatches.length-1));
        const boundary=index=>formatTime(hour*3600+Math.round(index*3600/buckets[hour].length));
        const label=`今日 ${boundary(row)}–${boundary(row+1)}`;
        return `<span class="weekly-chart-cell home-heat-cell" data-level="${shade}" ${chartTooltipCell(label,count,'home-red',hour===0&&row===0)}><img class="home-heat-art" src="${base+heatSwatches[shade]}.svg" alt="" data-ink="none"></span>`;
      }
    });
  }
  function summaries(values) {
    return values.map((value,index)=>renderSmallValue(value,['异常日志总数','高异常时段','单个时段峰值'][index],{tone:index===0?'danger':'default',node:['247:5826','247:5829','247:5832'][index]})).join('');
  }
  function todayNotice(hour) {
    const timeLabel=value=>formatTime(value*3600).slice(0,5);
    const time=`${timeLabel(hour)}-${timeLabel(hour+1)}`;
    return {
      title:`今日${time}出现集中报错`,
      time,
      day:'今日'
    };
  }
  function render() {
    return `<section class="ds-content-card home-anomalies" aria-labelledby="home-anomalies-title" data-node-id="241:2093" data-range="week">
        <header class="ds-content-card-header">
          <h3 id="home-anomalies-title">异常日志时段</h3>
          ${catalogueTabs({labels:['本周','今日'],label:'异常日志时间范围',small:true,node:'241:2096'})}
        </header>
        <div class="home-anomaly-panel" id="home-anomaly-panel" role="tabpanel">
          <div class="home-anomaly-summary">${summaries(['10972','5','375'])}</div>
          <div class="home-anomaly-heatmap">${chart()}</div>
          <div class="home-anomaly-legend">
            <span class="home-anomaly-unit">每格代表一小时</span>
            <div class="home-anomaly-scale" aria-label="异常数量由无到多"><span>无</span>${heatSwatches.map((file,index)=>`<span class="home-anomaly-swatch${index===0?' is-empty':''}"><img src="${base+file}.svg" alt="" data-ink="none"></span>`).join('')}<span>多</span></div>
          </div>
          <div class="home-anomaly-notice-wrap">
            ${renderInfoBar(weeklyNotice.title,{tone:'red',actionLabel:'搜索',actionIcon:'ai-results/d50af',node:'454:3517'})}
          </div>
        </div>
      </section>`;
  }
  function init(root) {
    const card=root.querySelector('.home-anomalies');
    const tabs=[...card.querySelectorAll('[role="tab"]')];
    const panel=card.querySelector('[role="tabpanel"]');
    const noticeBar=card.querySelector('.home-anomaly-notice-wrap .ds-info-bar');
    let notice=weeklyNotice;
    tabs.forEach((tab,index)=>{
      tab.id='home-anomaly-tab-'+index;
      tab.setAttribute('aria-controls',panel.id);
    });
    panel.setAttribute('aria-labelledby',tabs[0].id);
    function select(index) {
      const today=index===1;
      tabs.forEach((tab,i)=>{tab.setAttribute('aria-selected',String(i===index));tab.tabIndex=i===index?0:-1;});
      panel.setAttribute('aria-labelledby',tabs[index].id);
      card.dataset.range=today?'today':'week';
      // Today's hourly totals come from the matching weekday in the Figma sample.
      const dayIndex=(new Date().getDay()+6)%7;
      const samples=hourlyCounts.map(column=>column[dayIndex]);
      const peak=Math.max(...samples);
      const values=today?[samples.reduce((sum,n)=>sum+n,0),samples.filter(n=>n>=300).length,peak]:['10972','5','375'];
      card.querySelector('.home-anomaly-summary').innerHTML=summaries(values);
      card.querySelector('.home-anomaly-heatmap').innerHTML=today?todayChart(samples):chart();
      card.querySelector('.home-anomaly-unit').textContent=today?'每小时分为七格':'每格代表一小时';
      notice=today?todayNotice(samples.indexOf(peak)):weeklyNotice;
      noticeBar.querySelector('p').textContent=notice.title;
    }
    tabs.forEach((tab,index)=>{
      tab.addEventListener('click',()=>select(index));
      tab.addEventListener('keydown',event=>{
        let next;
        if(event.key==='ArrowRight'||event.key==='ArrowLeft')next=1-index;
        if(event.key==='Home')next=0;
        if(event.key==='End')next=1;
        if(next!==undefined){event.preventDefault();select(next);tabs[next].focus();}
      });
    });
    wireInfoBar(noticeBar,{onAction:()=>toast(`搜索 ${notice.day} ${notice.time} 的报错（示例）`)});
  }
  return {render,init};
})();

