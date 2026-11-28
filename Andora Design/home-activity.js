'use strict';
// Homepage third row: Figma 268:1451. Pipeline and index values are design samples.
window.homeActivity=(() => {
  const ranges=[{calls:1908,success:'94.52%',route:982},{calls:286,success:'96.85%',route:147}];
  function diagram() {
    const {width,height,layers,labels}=window.homePipelineArtwork;
    const inactiveLines=new Set(['265:199','265:200','265:202','265:204','265:206']);
    const inactiveNodes=new Set(['265:211','265:213','265:217']);
    const paletteTones={
      '3e9d5.svg':'purple-line','c5f66.svg':'purple-line','04604.svg':'purple-line',
      'f5333.svg':'purple','9de01.svg':'purple','c33d1.svg':'purple','1cb05.svg':'purple'
    };
    return `<div class="home-pipeline-scroll" role="region" aria-label="日志处理链路示意图，可横向滚动" tabindex="0"><div class="home-pipeline-canvas">
      <div class="home-pipeline-art" style="width:${width}px;height:${height}px" role="img" aria-label="采集经过结构解析、字段过滤或脱敏，再经日志聚合或格式转换，最终写入">
        ${layers.map(layer=>{
          const inactive=inactiveLines.has(layer.node)||inactiveNodes.has(layer.node);
          const paletteInk=inactive?'':` data-chart-ink="${paletteTones[layer.file]||'blue'}"`;
          return `<img src="assets/home-pipeline/${layer.file}" alt="" data-node-id="${layer.node}" data-ink="${inactiveLines.has(layer.node)?'icon-input':'none'}"${inactiveNodes.has(layer.node)?' class="home-pipeline-neutral"':''}${paletteInk} style="left:${layer.x}px;top:${layer.y}px">`;
        }).join('')}
        ${labels.map(({label,node,x,y,active})=>`<span class="home-pipeline-label${active?' is-active':''}" data-node-id="${node}" style="left:${x}px;top:${y}px">${escapeHTML(label)}</span>`).join('')}
      </div>
    </div></div>`;
  }
  function summary(range) {
    return renderSmallValue(range.calls,'处理调用',{tone:'default',node:'265:248'})+
      renderSmallValue(range.success,'成功率',{tone:'default',node:'265:251'})+
      renderSmallValue('8','节点数',{tone:'default',node:'265:254'});
  }
  const lifecycleActions=[
    {id:'index-policy',title:'查看策略',type:'regular'},
    {id:'index-archive',title:'立即归档',type:'primary',loadingLabel:'加载中'}
  ];
  function lifecycleCard() {
    const actions=lifecycleActions.map(button=>catalogueButton({...button,label:button.title},false,true,{demo:false})
      .replace('<button ',`<button data-lifecycle-action="${button.id}" `)).join('');
    const notice=renderInfoBar('将在24小时内转入冷存储的索引数量',{
      icon:false,detail:'125',actionLabel:'管理索引',actionIcon:'ai-results/d50af',node:'454:4639'
    });
    return catalogueContentCard({
      title:'索引生命周期',className:'home-lifecycle',node:'454:4528',
      actions:`<div class="home-lifecycle-actions">${actions}</div>`,
      body:`${renderIndexLifecycleChart()}<div class="home-lifecycle-notice">${notice}</div>`
    });
  }
  function render() {
    return `<div class="home-content-grid home-activity-grid" data-node-id="268:1451">
      <section class="ds-content-card home-pipeline" data-node-id="265:243" data-chart-color-fallback="141:10" aria-labelledby="home-pipeline-title">
        <header class="ds-content-card-header"><h3 id="home-pipeline-title">日志处理链路</h3>${catalogueTabs({labels:['本周','今日'],label:'日志处理链路时间范围',small:true,node:'265:246'})}</header>
        <div id="home-pipeline-panel" role="tabpanel">
          <div class="home-pipeline-summary">${summary(ranges[0])}</div>
          ${diagram()}
          <div class="home-pipeline-notice-wrap"><div class="home-pipeline-notice">
            <div class="home-pipeline-notice-copy"><span>解析-聚合调用次数</span><strong class="home-pipeline-route">${ranges[0].route}</strong></div>
            <button type="button" class="button" data-node-id="265:1035">优化链路</button>
          </div></div>
        </div>
      </section>
      ${lifecycleCard()}
    </div>`;
  }
  function init(root) {
    const pipeline=root.querySelector('.home-pipeline');
    const tabs=[...pipeline.querySelectorAll('[role="tab"]')];
    const panel=pipeline.querySelector('[role="tabpanel"]');
    let selected=0;
    tabs.forEach((tab,index)=>{tab.id=`home-pipeline-tab-${index}`;tab.setAttribute('aria-controls',panel.id);});
    panel.setAttribute('aria-labelledby',tabs[0].id);
    function select(index) {
      selected=index;
      tabs.forEach((tab,i)=>{tab.setAttribute('aria-selected',String(i===index));tab.tabIndex=i===index?0:-1;});
      panel.setAttribute('aria-labelledby',tabs[index].id);
      pipeline.querySelector('.home-pipeline-summary').innerHTML=summary(ranges[index]);
      pipeline.querySelector('.home-pipeline-route').textContent=ranges[index].route;
    }
    tabs.forEach((tab,index)=>{
      tab.addEventListener('click',()=>select(index));
      tab.addEventListener('keydown',event=>{
        const next={ArrowLeft:1-index,ArrowRight:1-index,Home:0,End:1}[event.key];
        if(next!==undefined){event.preventDefault();select(next);tabs[next].focus();}
      });
    });
    pipeline.querySelector('.home-pipeline-notice button').addEventListener('click',()=>toast(`${selected?'今日':'本周'}解析-聚合调用 ${ranges[selected].route} 次（设计示例，尚未接入链路优化）`));

    // Preserve original SVG shapes and alpha while remapping neutral fills for light mode.
    const source=[64.416,65.254,66.701],target=[214,215,216];
    const transfer=source.map((value,i)=>{
      const slope=(11-target[i])/(255-value),intercept=(target[i]-slope*value)/255;
      return `<feFunc${'RGB'[i]} type="linear" slope="${slope}" intercept="${intercept}"/>`;
    }).join('');
    document.querySelector('.theme-filters defs').insertAdjacentHTML('beforeend',`<filter id="theme-pipeline-neutral" color-interpolation-filters="sRGB"><feComponentTransfer>${transfer}</feComponentTransfer></filter>`);

    const lifecycle=root.querySelector('.home-lifecycle');
    lifecycle.querySelector('[data-lifecycle-action="index-policy"]').addEventListener('click',()=>toast('查看策略（设计示例）'));
    const archive=lifecycle.querySelector('[data-lifecycle-action="index-archive"]');
    archive.addEventListener('click',()=>{
      if(archive.getAttribute('aria-busy')==='true')return;
      archive.setAttribute('aria-busy','true');
      archive.setAttribute('aria-disabled','true');
      setTimeout(()=>{
        archive.removeAttribute('aria-busy');
        archive.removeAttribute('aria-disabled');
        toast('归档成功',{tone:'success'});
      },2000);
    });
    wireInfoBar(lifecycle.querySelector('.ds-info-bar'),{onAction:()=>toast('管理索引（设计示例）')});
  }
  return {render,init};
})();
