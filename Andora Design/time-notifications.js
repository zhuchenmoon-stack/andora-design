'use strict';

const notificationVariants={
  normal:{icon:'time-notifications/notice-default',ink:'color-brand',node:'542:2838'},
  success:{icon:'icons/solid-success',ink:'green-icon',node:'542:2852'},
  warning:{icon:'icons/solid-warning',ink:'yellow-icon',node:'542:2859'},
  error:{icon:'icons/solid-error',ink:'red-icon',node:'542:2866'}
};
const notificationExamples=[
  ['normal','这是一条普通通知','542:2838'],
  ['success','这是一条成功通知','542:2852'],
  ['normal','这是一条换行通知'.repeat(5),'542:2845'],
  ['warning','这是一条警告通知','542:2859'],
  ['error','这是一条错误通知','542:2866'],
  ['error','这是一条错误通知'.repeat(3),'581:1930']
];
function notificationMarkup(message,{tone='normal',node}={}) {
  if(!Object.hasOwn(notificationVariants,tone))tone='normal';
  const variant=notificationVariants[tone],colored=tone!=='normal';
  const icon=specimenAsset(variant.icon,variant.ink);
  const background=colored?'<span class="ds-data-card-background ds-data-card-background--selected" aria-hidden="true"></span>':'';
  return `<div class="ds-notification" data-tone="${tone}" data-node-id="${node||variant.node}">${background}<span class="ds-notification-icon">${icon}</span><p>${escapeHTML(message)}</p></div>`;
}
function renderNotificationExamples() {
  return `<div class="notification-examples">${notificationExamples.map(([tone,message,node],index)=>`<button type="button" data-notification-example="${index}" aria-label="预览${message}">${notificationMarkup(message,{tone,node})}</button>`).join('')}</div>`;
}
window.dsNotifications=(()=>{
  let stack;
  const maxVisible=5;
  const removeImmediately=new WeakMap();
  const motionDuration=element=>Math.max(0,...getComputedStyle(element).transitionDuration.split(',').map(value=>parseFloat(value)*(value.trim().endsWith('ms')?1:1000)));
  function removeSlot(slot) {
    if(!slot.isConnected)return;
    const siblings=[...stack.children].filter(child=>child!==slot),tops=new Map(siblings.map(child=>[child,child.getBoundingClientRect().top]));
    siblings.forEach(child=>child.getAnimations().forEach(animation=>animation.cancel()));
    slot.remove();
    for(const sibling of siblings){
      const delta=tops.get(sibling)-sibling.getBoundingClientRect().top,duration=motionDuration(sibling.firstElementChild);
      if(delta&&duration)sibling.animate([{transform:`translateY(${delta}px)`},{transform:'translateY(0)'}],{duration,easing:getComputedStyle(sibling).getPropertyValue('--motion-ease-standard').trim()||'ease'});
    }
  }
  function show(message,{tone='normal',duration=4000}={}) {
    if(!stack){stack=document.createElement('div');stack.className='ds-notification-stack';stack.setAttribute('aria-label','通知');document.body.append(stack);}
    const holder=document.createElement('div');holder.className='ds-notification-slot';holder.innerHTML=notificationMarkup(message,{tone});
    const notice=holder.firstElementChild;
    notice.setAttribute('role',tone==='error'?'alert':'status');
    notice.setAttribute('aria-atomic','true');
    let timer,exitTimer,started,remaining=duration,closing=false;
    const paused=new Set();
    const finish=()=>{
      closing=true;
      clearTimeout(timer);
      clearTimeout(exitTimer);
      removeSlot(holder);
    };
    const close=()=>{
      if(closing)return;closing=true;clearTimeout(timer);notice.inert=true;notice.setAttribute('aria-hidden','true');notice.dataset.state='leaving';
      const duration=motionDuration(notice);
      if(!duration){finish();return;}
      notice.addEventListener('transitionend',event=>{if(event.target===notice&&event.propertyName==='transform')finish();});
      // Keep its slot until the exit finishes, including when a background tab skips transition events.
      exitTimer=setTimeout(finish,duration+50);
    };
    const resume=reason=>{
      paused.delete(reason);if(closing||paused.size)return;
      clearTimeout(timer);if(remaining>0){started=Date.now();timer=setTimeout(close,remaining);}
    };
    const pause=reason=>{
      if(closing)return;paused.add(reason);clearTimeout(timer);
      if(started!==undefined){remaining=Math.max(1,remaining-(Date.now()-started));started=undefined;}
    };
    notice.addEventListener('pointerenter',()=>pause('pointer'));notice.addEventListener('pointerleave',()=>resume('pointer'));
    notice.addEventListener('focusin',()=>pause('focus'));notice.addEventListener('focusout',()=>resume('focus'));
    removeImmediately.set(holder,finish);
    if(stack.childElementCount>=maxVisible)removeImmediately.get(stack.firstElementChild)();
    notice.dataset.state='entering';stack.append(holder);
    // Resolve the starting style before transitioning to the resting position.
    getComputedStyle(notice).transform;notice.dataset.state='visible';
    resume();return {element:notice,close};
  }
  return {show};
})();

const timePresets=[['15m','最近15分钟',15],['1h','最近1小时',60],['3h','最近3小时',180],['24h','最近24小时',1440],['3d','最近3天',4320],['1w','最近1周',10080],['all','所有时间',null]];
const timePad=n=>String(n).padStart(2,'0');
const timeDateKey=date=>`${date.getFullYear()}-${timePad(date.getMonth()+1)}-${timePad(date.getDate())}`;
const timeFormat=date=>`${timeDateKey(date).replaceAll('-','.')} ${timePad(date.getHours())}:${timePad(date.getMinutes())}`;
const timeDay=date=>new Date(date.getFullYear(),date.getMonth(),date.getDate());
const timeFormatRange=({start,end})=>`${timeFormat(start)}-${timeFormat(end)}`;

function timeExampleRange(now=new Date()) {
  const start=timeDay(now);
  const end=timeDay(now);
  start.setDate(start.getDate()-7);
  end.setDate(end.getDate()-1);
  end.setHours(23,59,0,0);
  return {preset:null,start,end};
}

function renderTimeTrigger(id,{long=false,chevron='time-notifications/5afa9'}={}) {
  const label=long?timeFormatRange(timeExampleRange()):'最近24小时';
  return `<button type="button" class="ds-time-trigger" data-time-picker="${id}"${long?' data-time-long="true"':''} data-node-id="${long?'300:754':'300:728'}" aria-label="选择时间范围" aria-haspopup="dialog" aria-expanded="false" aria-controls="${id}-popup"><img class="ds-time-clock" src="assets/time-notifications/ce5ac.svg" alt="" data-ink="icon-input"><span class="ds-time-value">${label}</span>${specimenAsset(chevron,'icon-input','ds-time-chevron')}</button>`;
}
function renderTimeTriggerExamples() {
  return `<div class="time-trigger-examples">${renderTimeTrigger('time-default')}${renderTimeTrigger('time-long',{long:true})}</div>`;
}
window.dsTimePicker=(()=>{
  let closeActive;
  const instances=new WeakMap();
  const clone=value=>({preset:value.preset,start:value.start&&new Date(value.start),end:value.end&&new Date(value.end)});
  function mount(host,{trigger=null,now=()=>new Date(),value=null,onChange=()=>{},signal}={}) {
    if(instances.has(host))return instances.get(host);
    const chevron=trigger?.querySelector('.ds-time-chevron');
    const closedChevron=chevron?.getAttribute('src');
    const minuteNow=()=>{const n=new Date(now());n.setSeconds(0,0);return n;};
    const resolve=preset=>{const end=minuteNow(),minutes=timePresets.find(p=>p[0]===preset)[2];return {preset,start:minutes===null?null:new Date(end.getTime()-minutes*60000),end:minutes===null?null:end};};
    let committed=value?clone(value):resolve('24h'),draft,month,rangePending=false,hoverDay=null,lastEditedSide='end';
    const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
    const dateParts=date=>({year:date.getFullYear(),month:date.getMonth()+1,day:date.getDate(),hour:date.getHours(),minute:date.getMinutes()});
    function fieldLimits(part,parts) {
      return {year:[1000,minuteNow().getFullYear()],month:[1,12],day:[1,new Date(parts.year,parts.month,0).getDate()],hour:[0,23],minute:[0,59]}[part];
    }
    const label=value=>value.preset?timePresets.find(p=>p[0]===value.preset)[1]:timeFormatRange(value);
    const art=(file,ink='icon-input')=>`<img src="assets/time-notifications/${file}.svg" alt="" data-ink="${ink}">`;
    function row(side) {
      const title=side==='start'?'开始':'结束';
      const input=(part,max,length)=>`<input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" aria-label="${title}${{year:'年份',month:'月份',day:'日期',hour:'小时',minute:'分钟'}[part]}" data-side="${side}" data-part="${part}" maxlength="${length}" data-max="${max}">`;
      return `<div class="ds-time-row"><span>${side==='start'?'从':'至'}</span><div class="ds-time-field" role="group" aria-label="${title}日期">${input('year',9999,4)}<span>/</span>${input('month',12,2)}<span>/</span>${input('day',31,2)}</div><div class="ds-time-field" role="group" aria-label="${title}时间">${input('hour',23,2)}<span>:</span>${input('minute',59,2)}</div></div>`;
    }
    host.innerHTML=`<div class="ds-time-panel" data-node-id="300:1037"><div class="ds-time-presets" role="group" aria-label="快捷时间范围">${timePresets.map(([id,title])=>`<button type="button" class="ds-time-preset" data-preset="${id}" aria-pressed="false">${art('144ed','text-primary')}<span>${title}</span></button>`).join('')}</div><div class="ds-time-main"><div class="ds-time-inputs">${row('start')}${row('end')}</div><div class="ds-time-calendar"><div class="ds-time-month"><button type="button" data-month-step="-1" aria-label="上个月">${art('8eaa7','icon-canvas')}</button><strong aria-live="polite"></strong><button type="button" data-month-step="1" aria-label="下个月">${art('01712','icon-canvas')}<span class="ds-time-month-hover">${art('bd636','text-secondary')}</span></button></div><div class="ds-time-weekdays" aria-hidden="true">${['一','二','三','四','五','六','日'].map(d=>`<span>周${d}</span>`).join('')}</div><div class="ds-time-days" role="group" aria-label="选择日期范围"></div></div><footer class="ds-time-footer"><button type="button" class="button button-small" data-time-action="cancel">取消</button><button type="button" class="button primary button-small" data-time-action="confirm">确认</button></footer></div></div>`;
    const days=host.querySelector('.ds-time-days');
    const inputs=[...host.querySelectorAll('input')];
    function syncTrigger() {
      if(!trigger)return;
      const text=label(committed);trigger.querySelector('.ds-time-value').textContent=text;trigger.title=text;trigger.setAttribute('aria-label',`选择时间范围：${text}`);
      if(chevron)chevron.src=host.hidden?closedChevron:'assets/time-notifications/89e83.svg';
    }
    function syncFields() {
      for(const input of inputs){
        const d=draft[input.dataset.side],parts=d?dateParts(d):null;
        input.value=parts?(input.dataset.part==='year'?String(parts.year):timePad(parts[input.dataset.part])):'';
        const [min,max]=fieldLimits(input.dataset.part,parts||dateParts(minuteNow()));
        input.dataset.min=min;input.dataset.max=max;
      }
    }
    function syncPresets() {
      host.querySelectorAll('[data-preset]').forEach(button=>{const active=button.dataset.preset===draft.preset;button.setAttribute('aria-pressed',String(active));button.querySelector('img').src=`assets/time-notifications/${active?'8a1a0':'144ed'}.svg`;});
    }
    function paintRange() {
      const start=draft.preset||!draft.start?null:timeDay(draft.start).getTime();
      const end=start===null?null:rangePending?Math.max(start,hoverDay??start):timeDay(draft.end).getTime();
      const low=Math.min(start,end),high=Math.max(start,end);
      for(const button of days.querySelectorAll('button')){
        const date=Number(button.dataset.stamp),inRange=start!==null&&date>=low&&date<=high,endPoint=start!==null&&(date===start||(!rangePending&&date===end));
        button.classList.toggle('is-in-range',inRange&&low!==high);
        button.classList.toggle('is-range-start',inRange&&date===low);
        button.classList.toggle('is-range-end',inRange&&date===high);
        button.classList.toggle('is-endpoint',endPoint);
        button.setAttribute('aria-pressed',String(inRange));
      }
    }
    function calendar(focusKey) {
      const year=month.getFullYear(),m=month.getMonth(),count=new Date(year,m+1,0).getDate(),offset=(new Date(year,m,1).getDay()+6)%7;
      const today=timeDay(minuteNow()),rows=Math.max(5,Math.ceil((offset+count)/7));
      host.querySelector('.ds-time-month strong').textContent=`${year}年${m+1}月`;
      const previous=host.querySelector('[data-month-step="-1"]'),next=host.querySelector('[data-month-step="1"]');
      previous.disabled=year===1000&&m===0;next.disabled=year===today.getFullYear()&&m>=today.getMonth();
      next.querySelector('img').src=`assets/time-notifications/${next.disabled?'ac6f5':'01712'}.svg`;
      next.querySelector('img').dataset.ink=next.disabled?'button-border':'icon-canvas';
      previous.querySelector('img').dataset.ink=previous.disabled?'button-border':'icon-canvas';
      days.dataset.rows=rows;
      let selectedTab=focusKey||(!draft.preset&&draft.start&&draft.start.getFullYear()===year&&draft.start.getMonth()===m?timeDateKey(draft.start):timeDateKey(new Date(year,m,today.getFullYear()===year&&today.getMonth()===m?today.getDate():1)));
      days.innerHTML=Array.from({length:rows*7},(_,index)=>{
        const day=index-offset+1;if(day<1||day>count)return '<span aria-hidden="true"></span>';
        const date=new Date(year,m,day),key=timeDateKey(date),col=index%7,disabled=date>today;
        return `<button type="button" class="ds-time-day${col===0||day===1?' is-row-start':''}${col===6||day===count?' is-row-end':''}${date.getTime()===today.getTime()?' is-today':''}" data-date="${key}" data-stamp="${date.getTime()}" aria-label="${year}年${m+1}月${day}日" aria-pressed="false"${date.getTime()===today.getTime()?' aria-current="date"':''} tabindex="${key===selectedTab?0:-1}"${disabled?' disabled':''}>${timePad(day)}</button>`;
      }).join('');
      paintRange();if(focusKey)days.querySelector(`[data-date="${focusKey}"]`)?.focus();
    }
    function reset() {
      draft=committed.preset?resolve(committed.preset):clone(committed);
      month=new Date((draft.end||minuteNow()).getFullYear(),(draft.end||minuteNow()).getMonth(),1);
      rangePending=false;hoverDay=null;lastEditedSide='end';syncFields();syncPresets();calendar();syncTrigger();
    }
    function normalizeFields(input=null,final=false) {
      const values={},fallback=resolve('24h');
      const raw=input?.value.replace(/\D/g,'').slice(0,input.maxLength);
      const part=input?.dataset.part;
      // A partial value can become valid once the remaining digits are entered.
      const prefix=input&&!final&&raw.length<input.maxLength;
      if(input)lastEditedSide=input.dataset.side;
      for(const side of ['start','end']){
        const p=dateParts(draft[side]||fallback[side]);
        for(const field of inputs.filter(i=>i.dataset.side===side)){
          const digits=field.value.replace(/\D/g,'').slice(0,field.maxLength),key=field.dataset.part;
          const [min,max]=fieldLimits(key,p);
          if(digits!==''&&!(field===input&&prefix))p[key]=clamp(Number(digits),min,max);
        }
        // Clamp the day before constructing a Date, so Feb 31 never rolls into March.
        p.day=Math.min(p.day,new Date(p.year,p.month,0).getDate());
        values[side]=new Date(Math.min(new Date(p.year,p.month-1,p.day,p.hour,p.minute).getTime(),minuteNow().getTime()));
      }
      // Keep the other endpoint fixed and stop the edited endpoint at that boundary.
      if(values.start>values.end)values[lastEditedSide]=new Date(values[lastEditedSide==='start'?'end':'start']);
      draft={preset:null,...values};rangePending=false;hoverDay=null;syncFields();syncPresets();
      if(input&&!final){
        const normalized=dateParts(draft[input.dataset.side])[part];
        if(prefix||Number(raw)===normalized)input.value=raw;
      }
      const date=draft[lastEditedSide];month=new Date(date.getFullYear(),date.getMonth(),1);calendar();
    }
    function emit() {
      const value=clone(committed);onChange(value);(trigger||host).dispatchEvent(new CustomEvent('timechange',{bubbles:true,detail:value}));
    }
    function close(restoreFocus=false) {
      if(closeActive===dismiss)closeActive=undefined;
      if(trigger){host.hidden=true;trigger.setAttribute('aria-expanded','false');syncTrigger();if(restoreFocus)trigger.focus();}
    }
    const dismiss=()=>close();
    function position() {
      if(!trigger||host.hidden)return;
      if(!trigger.getClientRects().length||trigger.closest('[hidden],[inert]')){close();return;}
      const r=trigger.getBoundingClientRect();
      host.style.left=Math.max(8,Math.min(r.left,innerWidth-host.offsetWidth-8))+'px';
      host.style.top=Math.max(8,r.bottom+4+host.offsetHeight<=innerHeight-8?r.bottom+4:r.top-host.offsetHeight-4)+'px';
    }
    function open(focus=false) {
      closeActive?.();closeActive=dismiss;host.hidden=false;reset();trigger?.setAttribute('aria-expanded','true');syncTrigger();position();
      if(focus)host.querySelector(`[data-preset="${draft.preset||'24h'}"]`).focus();
    }
    function apply() {
      if(draft.preset)draft=resolve(draft.preset);
      else normalizeFields();
      committed=clone(draft);rangePending=false;hoverDay=null;syncTrigger();paintRange();emit();close(true);return true;
    }
    function pickDate(date) {
      draft.preset=null;
      if(!rangePending||date<timeDay(draft.start)){draft.start=new Date(date);draft.end=new Date(date);rangePending=true;hoverDay=null;}
      else {
        draft.end=new Date(date);
        draft.end.setHours(23,59,0,0);if(draft.end>minuteNow())draft.end=minuteNow();rangePending=false;hoverDay=null;
      }
      syncFields();syncPresets();paintRange();
    }
    host.addEventListener('click',event=>{
      const preset=event.target.closest('[data-preset]');
      if(preset){draft=resolve(preset.dataset.preset);rangePending=false;hoverDay=null;month=new Date(minuteNow().getFullYear(),minuteNow().getMonth(),1);syncFields();syncPresets();calendar();apply();return;}
      const step=event.target.closest('[data-month-step]');
      if(step&&!step.disabled){month=new Date(month.getFullYear(),month.getMonth()+Number(step.dataset.monthStep),1);hoverDay=null;calendar();return;}
      const day=event.target.closest('[data-date]');if(day&&!day.disabled){days.querySelectorAll('button').forEach(b=>b.tabIndex=b===day?0:-1);pickDate(new Date(Number(day.dataset.stamp)));return;}
      const action=event.target.closest('[data-time-action]')?.dataset.timeAction;
      if(action==='confirm')apply();if(action==='cancel'){reset();close(true);}
    });
    days.addEventListener('pointerover',event=>{const day=event.target.closest('[data-date]');if(rangePending&&day&&!day.disabled){hoverDay=Number(day.dataset.stamp);paintRange();}});
    days.addEventListener('pointerleave',()=>{hoverDay=null;paintRange();});
    host.addEventListener('focusin',event=>{
      const input=event.target.closest('input');if(input)input.select();
      const day=event.target.closest('[data-date]');if(rangePending&&day){hoverDay=Number(day.dataset.stamp);paintRange();}
    });
    host.addEventListener('input',event=>{
      const input=event.target.closest('input');if(!input||event.isComposing)return;
      normalizeFields(input);
    });
    host.addEventListener('compositionend',event=>{if(event.target.matches('input'))normalizeFields(event.target);});
    host.addEventListener('change',event=>{
      const input=event.target.closest('input');if(!input)return;
      normalizeFields(input,true);
    });
    host.addEventListener('paste',event=>{
      const input=event.target.closest('input');if(!input)return;
      const text=event.clipboardData.getData('text').trim(),date=text.match(/^(\d{4})[.\/-](\d{1,2})[.\/-](\d{1,2})(?:[ T](\d{1,2}):(\d{1,2}))?$/),time=text.match(/^(\d{1,2}):(\d{1,2})$/);
      if(!date&&!time)return;event.preventDefault();
      const values=date?{year:date[1],month:date[2],day:date[3],...(date[4]?{hour:date[4],minute:date[5]}:{})}:{hour:time[1],minute:time[2]};
      inputs.filter(i=>i.dataset.side===input.dataset.side).forEach(i=>{if(values[i.dataset.part]!==undefined)i.value=values[i.dataset.part];});
      input.dispatchEvent(new Event('change',{bubbles:true}));
    });
    host.addEventListener('keydown',event=>{
      if(event.isComposing)return;
      if(event.key==='Escape'){event.preventDefault();reset();close(true);return;}
      const input=event.target.closest('input');
      if(input){
        if(event.key==='Enter'){event.preventDefault();apply();return;}
        if(['ArrowLeft','ArrowRight'].includes(event.key)){event.preventDefault();inputs[(inputs.indexOf(input)+(event.key==='ArrowLeft'?-1:1)+inputs.length)%inputs.length].focus();return;}
        if(['ArrowUp','ArrowDown'].includes(event.key)){
          event.preventDefault();const direction=event.key==='ArrowUp'?1:-1,part=input.dataset.part;
          const min=['year','month','day'].includes(part)?(part==='year'?1000:1):0;
          input.value=String(Math.min(Number(input.dataset.max),Math.max(min,(Number(input.value)||min)+direction)));
          if(['year','month'].includes(part)){
            const fields=inputs.filter(i=>i.dataset.side===input.dataset.side),get=p=>fields.find(i=>i.dataset.part===p);
            get('day').value=String(Math.min(Number(get('day').value)||1,new Date(Number(get('year').value),Number(get('month').value),0).getDate()));
          }
          input.dispatchEvent(new Event('change',{bubbles:true}));input.select();return;
        }
      }
      const day=event.target.closest('[data-date]');
      if(day&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','PageUp','PageDown'].includes(event.key)){
        event.preventDefault();const date=new Date(Number(day.dataset.stamp)),weekday=(date.getDay()+6)%7;
        if(event.key==='PageUp'||event.key==='PageDown'){const d=date.getDate();date.setDate(1);date.setMonth(date.getMonth()+(event.key==='PageUp'?-1:1));date.setDate(Math.min(d,new Date(date.getFullYear(),date.getMonth()+1,0).getDate()));}
        else date.setDate(date.getDate()+({ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7,Home:-weekday,End:6-weekday}[event.key]));
        if(date>timeDay(minuteNow())||date.getFullYear()<1000)return;
        month=new Date(date.getFullYear(),date.getMonth(),1);calendar(timeDateKey(date));return;
      }
      const preset=event.target.closest('[data-preset]');
      if(preset&&['ArrowUp','ArrowDown','Home','End'].includes(event.key)){
        event.preventDefault();const list=[...host.querySelectorAll('[data-preset]')],index=list.indexOf(preset);list[event.key==='Home'?0:event.key==='End'?list.length-1:(index+(event.key==='ArrowUp'?-1:1)+list.length)%list.length].focus();
      }
      if(trigger&&event.key==='Tab'){
        const focusable=[...host.querySelectorAll('button:not(:disabled),input')].filter(e=>e.tabIndex>=0),first=focusable[0],last=focusable.at(-1);
        if((event.shiftKey&&event.target===first)||(!event.shiftKey&&event.target===last)){close();trigger.focus();}
      }
    });
    if(trigger){
      trigger.addEventListener('click',()=>host.hidden?open():close(),{signal});
      trigger.addEventListener('keydown',event=>{if(['ArrowDown','ArrowUp'].includes(event.key)){event.preventDefault();open(true);}if(event.key==='Escape'&&!host.hidden){event.preventDefault();reset();close();}if(event.key==='Tab')close();},{signal});
      document.addEventListener('pointerdown',event=>{if(!host.hidden&&!host.contains(event.target)&&!trigger.contains(event.target))close();},{signal});
      document.addEventListener('scroll',position,{capture:true,signal});
      window.addEventListener('resize',position,{signal});
      const sizeObserver=new ResizeObserver(position);
      sizeObserver.observe(host);
      const visibilityObserver=new MutationObserver(()=>{if(!trigger.getClientRects().length)close();});
      visibilityObserver.observe(document.getElementById('components'),{attributes:true,attributeFilter:['hidden']});
      signal?.addEventListener('abort',()=>{
        close();
        sizeObserver.disconnect();
        visibilityObserver.disconnect();
      },{once:true});
    }
    reset();
    const api={open,close,apply,getValue:()=>clone(committed),setValue(value){committed=clone(value);reset();},element:host};instances.set(host,api);return api;
  }
  function attach(trigger,{signal}={}) {
    const id=trigger.getAttribute('aria-controls');
    const existing=document.getElementById(id);
    if(existing)return instances.get(existing);
    const host=document.createElement('div');
    host.className='ds-time-host ds-time-portal';host.id=id;host.hidden=true;
    host.setAttribute('role','dialog');host.setAttribute('aria-label','选择时间范围');
    (trigger.closest('dialog')||document.body).append(host);
    const picker=mount(host,{trigger,value:trigger.dataset.timeLong?timeExampleRange():null,signal});
    signal?.addEventListener('abort',()=>host.remove(),{once:true});
    return picker;
  }
  function init() {
    document.querySelectorAll('[data-time-picker]').forEach(trigger=>attach(trigger));
  }
  return {mount,attach,init};
})();

document.addEventListener('DOMContentLoaded',()=>{
  window.dsTimePicker.init();
  document.querySelectorAll('[data-notification-example]').forEach(button=>button.addEventListener('click',()=>{const [tone,message]=notificationExamples[Number(button.dataset.notificationExample)];window.dsNotifications.show(message,{tone});}));
});
