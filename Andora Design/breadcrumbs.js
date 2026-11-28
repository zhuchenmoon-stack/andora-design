'use strict';

function createBreadcrumbs(items,{label='面包屑'}={}) {
  const nav=document.createElement('nav');
  nav.className='ds-breadcrumbs';
  nav.dataset.nodeId=items.length>3?'349:2744':'349:2736';
  nav.setAttribute('aria-label',label);
  const list=document.createElement('ol');
  list.className='ds-breadcrumb-list';
  list.setAttribute('role','list');
  items.forEach((item,index)=>{
    const current=index===items.length-1;
    const li=document.createElement('li');
    if(index){
      const separator=document.createElement('span');
      separator.className='breadcrumb-separator';
      separator.textContent='/';
      separator.setAttribute('aria-hidden','true');
      li.append(separator);
    }
    const selectable=!current&&typeof item.onSelect==='function';
    const crumb=document.createElement(selectable?'button':'span');
    crumb.className='breadcrumb-label';
    crumb.textContent=item.label;
    if(current)crumb.setAttribute('aria-current','page');
    if(selectable){
      crumb.type='button';
      crumb.addEventListener('click',item.onSelect);
    }
    li.append(crumb);
    list.append(li);
  });
  nav.append(list);
  nav.addEventListener('focusin',event=>{
    const view=nav.getBoundingClientRect(),item=event.target.getBoundingClientRect();
    if(item.left<view.left)nav.scrollLeft+=item.left-view.left;
    else if(item.right>view.right)nav.scrollLeft+=item.right-view.right;
  });
  return nav;
}

function wireBreadcrumbExamples(root) {
  const items=['数据库配置','数据库输出','新建输出','数据库输出'].map(label=>({
    label,onSelect:()=>toast(`${label} · 已选择`)
  }));
  const shortPath=items.slice(0,3);
  const preview=root.querySelector('[data-breadcrumb-preview]');
  preview.before(
    createBreadcrumbs(shortPath,{label:'三层面包屑示例'}),
    createBreadcrumbs(items,{label:'四层面包屑示例'})
  );
  preview.addEventListener('click',()=>{
    const active=document.getElementById('page-header').dataset.variant==='breadcrumbs';
    window.pageLayout.showView('components',active?{}:{breadcrumbs:shortPath});
  });
}
