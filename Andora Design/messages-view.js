'use strict';

function openMessagesPage() {
  showContentView('messages');
  $('#messages-title').focus({preventScroll:true});
}

function wireMessagesPage(root) {
  const categories={
    system:{label:'系统通知',icon:'icons/aebbe',tone:'默认'},
    alert:{label:'告警通知',icon:'icons/5afe0',tone:'黄色'},
    activity:{label:'活动通知',icon:'icons/b5bf3',tone:'变色'}
  };
  const samples=[
    ['system','日志导出已完成','网关错误日志已导出，本次共处理 240 条记录。',25],
    ['alert','日志写入配额已达到 80%','应用日志写入量接近今日配额，主要流量来自网关服务。',58],
    ['system','日志索引维护安排','索引将在凌晨进行例行维护，维护期间历史查询可能短暂延迟。',190],
    ['activity','日志分析线上分享','本期将演示如何用聚合查询定位响应耗时异常。',540],
    ['alert','接口错误率超过阈值','过去 15 分钟内，支付网关的 5xx 错误率持续高于 2%。',1430],
    ['system','旧索引已归档','已将 3 个超过保留期限的索引迁移至冷存储。',1750],
    ['activity','Andora 组件更新','本次更新包含列表、顶部筛选和空状态示例。',2800],
    ['alert','日志采集已中断','订单服务的采集端连续 5 分钟未上报日志。',3500]
  ];
  const formatTime=new Intl.DateTimeFormat('zh-CN',{dateStyle:'short',timeStyle:'short',hourCycle:'h23'});
  const now=Date.now();
  const messages=samples.map(([category,text,description,minutesAgo])=>{
    const {label,icon,tone}=categories[category];
    const tag=catalogueTag(catalogueTagVariants.find(variant=>variant.name===tone),false,{label});
    const date=new Date(now-minutesAgo*60_000);
    return {
      category,text,description,leading:icon,leadingInk:'icon-canvas',
      trailing:`${tag}<time class="message-time" datetime="${date.toISOString()}">${escapeHTML(formatTime.format(date))}</time>`
    };
  });
  const filters=[
    {value:'all',label:'全部',count:messages.length},
    ...Object.entries(categories).map(([value,{label}])=>({
      value,label,count:messages.filter(message=>message.category===value).length
    }))
  ];

  root.innerHTML=catalogueContentCard({
    title:'消息中心',titleId:'messages-title',headingLevel:2,className:'messages-card',
    actions:renderTopFilters(filters,{label:'消息分类'}),
    body:`<div id="messages-list"></div>
      <div class="messages-empty" hidden>${renderEmptyArtwork('messages')}<span>暂无消息</span></div>
      <span class="visually-hidden messages-status" role="status"></span>`
  });
  $('#messages-title',root).tabIndex=-1;
  const filter=$('[data-top-filters]',root), list=$('#messages-list',root);
  const empty=$('.messages-empty',root),status=$('.messages-status',root);

  function showCategory(category) {
    const rows=category==='all'?messages:messages.filter(message=>message.category===category);
    list.innerHTML=rows.length?renderDataList([{rows}],{label:'消息列表',className:'messages-list'}):'';
    empty.hidden=Boolean(rows.length);
    status.textContent=rows.length?`${rows.length} 条消息`:'暂无消息';
  }

  wireTopFilters(filter);
  filter.addEventListener('topfilterchange',event=>showCategory(event.detail.values[0]));
  showCategory('all');
}
