'use strict';
window.homeQuota=(() => {
  const tickHours=new Set([0,3,6,9,12,15,19,21,23]);
  const columnHeights=[57,63,55,47,67,67,57,83,108,72,50,65,97,161,196,188,132,98,79,47,51,29,44,97];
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
      title:'日志写入配额',titleId:'home-quota-title',className:'home-quota',node:'247:5841',
      actions:`<div class="home-quota-actions">${actions}</div>`,
      body:`<div class="home-quota-summary">
          ${renderSmallValue('892103','今日已写入',{tone:'default',node:'261:529'})}
          ${renderSmallValue('14:00','峰值时段',{tone:'warning',node:'261:532'})}
          ${renderSmallValue('67.18%','每日配额占比',{tone:'default',node:'261:535'})}
        </div>
        <header class="home-quota-trend-heading" data-node-id="476:247">
          <h4>写入趋势</h4>
          <span>每1小时</span>
        </header>
        <div class="home-quota-volume" data-node-id="259:6637">
          ${renderColumnChart({layout:'fixed-gap',tone:'orange',rounded:true,samples,title:'日志写入量',label:'24 小时日志写入趋势'})}
        </div>`
    });
  }
  function init(root) {
    root.querySelectorAll('.home-quota-actions button').forEach(button=>button.addEventListener('click',()=>{
      toast(`${button.textContent}（设计示例，尚未接入配额管理）`);
    }));
  }
  return {render,init};
})();
