'use strict';

function createTimestampConverter(title) {
  const id='timestamp-converter';
  const labels=['时间戳转日期','日期转时间戳'];
  const copyButton=label=>catalogueButton({type:'icon-button',title:`复制${label}`,label:'',icon:'icons/4b33a'},false,false,{demo:false});
  function resultField(key,label) {
    const fieldId=`${id}-${key}-result`;
    return `<div class="timestamp-field">
      <label for="${fieldId}">${label}</label>
      <div class="timestamp-result-value">
        ${catalogueField('input',false,{id:fieldId,label,readOnly:true})}
        ${copyButton(label)}
      </div>
    </div>`;
  }
  const drawer=createDrawer({id,title,footer:false,body:`
    <div class="timestamp-converter">
      ${catalogueTabs({labels,label:'转换方向'})}
      <div id="${id}-content" role="tabpanel" class="timestamp-converter-content">
        <form class="timestamp-form" aria-label="时间戳转换" novalidate>
          <div class="timestamp-settings">
            <div class="timestamp-field" data-timestamp-unit>
              <label for="${id}-unit-trigger">时间戳单位</label>
              ${selectControl(`${id}-unit`,'时间戳单位',false,{triggerId:`${id}-unit-trigger`})}
            </div>
            <div class="timestamp-field">
              <label for="${id}-zone-trigger">时区</label>
              ${selectControl(`${id}-zone`,'时区',false,{triggerId:`${id}-zone-trigger`})}
            </div>
          </div>
          <div class="timestamp-field">
            <label for="${id}-input">时间戳</label>
            ${catalogueField('input',false,{id:`${id}-input`,label:'时间戳',required:true,clearable:false})}
            <p id="${id}-error" class="timestamp-error" role="alert" hidden></p>
          </div>
          ${catalogueButton({type:'primary',title:'转换',label:'转换'},false,false,{demo:false,submit:true})}
        </form>
        <section class="timestamp-results" aria-labelledby="${id}-result-heading" hidden>
          <h4 id="${id}-result-heading">转换结果</h4>
          <div data-result-date hidden>${resultField('date','日期时间')}</div>
          <div data-result-timestamp hidden>
            ${resultField('seconds','秒级时间戳')}
            ${resultField('milliseconds','毫秒级时间戳')}
          </div>
        </section>
      </div>
    </div>`});

  const {panel}=drawer;
  const form=$('.timestamp-form',panel);
  const input=$(`#${id}-input`,form);
  const inputLabel=$(`label[for="${input.id}"]`,form);
  const submit=$('[type="submit"]',form);
  const error=$(`#${id}-error`,form);
  const results=$('.timestamp-results',panel);
  const dateResult=$('[data-result-date]',results);
  const timestampResult=$('[data-result-timestamp]',results);
  const tabs=$$('[role="tab"]',panel);
  const content=$(`#${id}-content`,panel);
  let fromDate=false;

  function syncInput() {
    input.placeholder=fromDate?'例如 2026-06-04 00:00:00':unit.getValue()==='s'?'例如 1780531200':'例如 1780531200000';
    error.hidden=true;
    input.removeAttribute('aria-invalid');
    results.hidden=true;
    submit.disabled=!input.value.trim();
  }
  const unit=createSelect($(`[data-select="${id}-unit"]`,form),{
    label:'时间戳单位',options:[{value:'s',label:'秒（s）'},{value:'ms',label:'毫秒（ms）'}],
    onChange:syncInput
  });
  const zone=createSelect($(`[data-select="${id}-zone"]`,form),{
    label:'时区',options:[{value:'local',label:'本地时区'}, {value:'utc',label:'UTC'}],onChange:syncInput
  });
  unit.setValue('s');
  zone.setValue('local');
  input.setAttribute('aria-describedby',error.id);

  function showDirection(tab) {
    fromDate=tab===tabs[1];
    content.setAttribute('aria-labelledby',tab.id);
    $('[data-timestamp-unit]',form).hidden=fromDate;
    const label=fromDate?'日期时间':'时间戳';
    inputLabel.textContent=label;
    input.setAttribute('aria-label',label);
    input.inputMode=fromDate?'text':'decimal';
    input.value='';
    syncInput();
  }
  tabs.forEach((tab,index)=>{
    tab.id=`${id}-direction-${index}`;
    tab.setAttribute('aria-controls',content.id);
    wireTab(tab,selected=>{if((selected===tabs[1])!==fromDate)showDirection(selected);});
  });
  showDirection(tabs[0]);
  input.addEventListener('input',syncInput);
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const value=input.value.trim();
    const utc=zone.getValue()==='utc';
    const seconds=unit.getValue()==='s';
    const date=fromDate?parseConverterDate(value,utc):parseConverterTimestamp(value,seconds);
    if(!date){
      results.hidden=true;
      error.textContent=fromDate?'请输入有效的日期时间，例如 2026-06-04 00:00:00。':seconds?'请输入有效的秒级时间戳，最多支持 3 位小数。':'请输入有效的毫秒级整数时间戳。';
      error.hidden=false;
      input.setAttribute('aria-invalid','true');
      input.focus();
      return;
    }
    if(fromDate){
      $(`#${id}-seconds-result`,results).value=formatConverterSeconds(date.getTime());
      $(`#${id}-milliseconds-result`,results).value=String(date.getTime());
    }else{
      $(`#${id}-date-result`,results).value=utc?date.toISOString():formatConverterLocalDate(date);
    }
    dateResult.hidden=fromDate;
    timestampResult.hidden=!fromDate;
    results.hidden=false;
  });
  results.addEventListener('click',async event=>{
    const button=event.target.closest('button');
    if(!button)return;
    const field=$('input',button.parentElement);
    try {
      await navigator.clipboard.writeText(field.value);
      toast('已复制转换结果');
    }catch{
      field.select();
      toast('已选中结果，可以手动复制');
    }
  });
  return drawer;
}

function parseConverterTimestamp(value,seconds) {
  const match=(seconds?/^([+-]?)(\d+)(?:\.(\d{1,3}))?$/:/^([+-]?)(\d+)$/).exec(value);
  if(!match)return null;
  const [,sign,whole,fraction='']=match;
  const milliseconds=seconds?whole+fraction.padEnd(3,'0'):whole;
  const date=new Date(Number(sign+milliseconds));
  return Number.isFinite(date.getTime())?date:null;
}

function parseConverterDate(value,utc) {
  const match=/^((?:\d{4}|[+-]\d{6})-\d{2}-\d{2})[T ](\d{2}:\d{2}:\d{2})(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})?$/.exec(value);
  if(!match)return null;
  const [,day,time,fraction='',offset]=match;
  const clock=`${day}T${time}`;
  // Date can normalize an impossible calendar date such as February 30.
  const wallClock=new Date(`${clock}Z`);
  if(!Number.isFinite(wallClock.getTime())||!wallClock.toISOString().startsWith(clock))return null;
  const date=new Date(clock+fraction+(offset??(utc?'Z':'')));
  if(!Number.isFinite(date.getTime()))return null;
  // A local time inside a daylight saving gap has no matching instant.
  if(!offset&&!utc&&!formatConverterLocalDate(date).startsWith(clock))return null;
  return date;
}

function formatConverterLocalDate(date) {
  const pad=(value,length=2)=>String(value).padStart(length,'0');
  const year=date.getFullYear();
  const yearText=year>=0&&year<=9999?pad(year,4):(year<0?'-':'+')+pad(Math.abs(year),6);
  const offset=-date.getTimezoneOffset();
  const offsetHours=pad(Math.floor(Math.abs(offset)/60));
  const offsetMinutes=pad(Math.abs(offset)%60);
  const zone=(offset<0?'-':'+')+offsetHours+':'+offsetMinutes;
  return `${yearText}-${pad(date.getMonth()+1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}.${pad(date.getMilliseconds(),3)}${zone}`;
}

function formatConverterSeconds(milliseconds) {
  const absolute=BigInt(Math.abs(milliseconds));
  const fraction=String(absolute%1000n).padStart(3,'0').replace(/0+$/,'');
  return `${milliseconds<0?'-':''}${absolute/1000n}${fraction?'.'+fraction:''}`;
}
