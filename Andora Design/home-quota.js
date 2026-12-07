'use strict';
window.homeQuota=(() => {
  const tickHours=new Set([0,3,6,9,12,15,18,21,23]);
  const columnHeights=[56,63,55,23,31,29,18,30,50,35,26,44,64,80,138,111,97,28,26,47,51,29,23,31];
  const samples=columnHeights.map((height,hour)=>{
    const time=`${String(hour).padStart(2,'0')}:00`;
    return {height,time,label:tickHours.has(hour)?time:'',highlight:hour>=13&&hour<=16};
  });
  const quotaActions=[
    {id:'set-quota',title:'设置配额',type:'regular'},
    {id:'increase-quota',title:'增加配额',type:'primary'}
  ];
  function render() {
    const actions=quotaActions.map(button=>catalogueButton({...button,label:button.title},false,true,{demo:false})).join('');
    return catalogueContentCard({
      title:'日志写入配额',titleId:'home-quota-title',className:'home-quota',node:'905:6002',
      actions:`<div class="home-quota-actions">${actions}</div>`,
      body:`<div class="home-quota-summary">
          ${renderSmallValue('892103','今日已写入',{tone:'default',node:'905:6009'})}
          ${renderSmallValue('14:00','峰值时段',{tone:'warning',node:'905:6012'})}
          ${renderSmallValue('67.18%','每日配额占比',{tone:'default',node:'905:6015'})}
        </div>
        <header class="home-quota-trend-heading" data-node-id="905:6018">
          <h4>写入趋势</h4>
          <span>每1小时</span>
        </header>
        <div class="home-quota-volume" data-node-id="905:6021">
          ${renderColumnChart({layout:'fixed-gap',tone:'orange',rounded:true,samples,title:'日志写入量',label:'24 小时日志写入趋势'})}
        </div>
        <div class="home-quota-notice-wrap">
          ${renderImportantInfoBar('13:00–15:00 写入趋势开始激增',{
            tone:'yellow',node:'905:6081',leading:specimenAsset('info-bar/d9b55','none'),
            actionLabel:'开始调查',actionIcon:'inside-stroke/b3b88'
          })}
        </div>`
    });
  }
  function init(root) {
    root.querySelectorAll('.home-quota-actions button').forEach(button=>button.addEventListener('click',()=>{
      toast(`${button.textContent}（设计示例，尚未接入配额管理）`);
    }));
    wireInfoBar(root.querySelector('.home-quota-notice-wrap .ds-info-bar'),{onAction:()=>{
      const now=new Date();
      const end=new Date(now);
      end.setHours(15,0,0,0);
      if(end>now)end.setDate(end.getDate()-1);
      const start=new Date(end);
      start.setHours(13);
      showContentView('log-search');
      $('#log-search-view').dispatchEvent(new CustomEvent('logsearchreturn',{
        detail:{query:'index=* | timechart span=1m count',range:{preset:null,start,end}}
      }));
    }});
  }
  return {render,init};
})();
