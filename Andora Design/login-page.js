'use strict';

const demoLoginKey='andora-demo-login';
let demoLoginActive=false;

function hasDemoLogin() {
  if(demoLoginActive)return true;
  try {if(sessionStorage.getItem(demoLoginKey)==='1')return true;}catch{}
  try {return Number(localStorage.getItem(demoLoginKey))>Date.now();}catch{return false;}
}

function setDemoLogin(active,{remember=false}={}) {
  demoLoginActive=active;
  try {
    if(active)sessionStorage.setItem(demoLoginKey,'1');
    else sessionStorage.removeItem(demoLoginKey);
  }catch{}
  try {
    if(active&&remember)localStorage.setItem(demoLoginKey,String(Date.now()+7*24*60*60*1000));
    else localStorage.removeItem(demoLoginKey);
  }catch{}
}

function loginFieldRow(id,label,control) {
  return `<div class="login-row"><label class="login-label" for="${id}">${escapeHTML(label)}</label>${control}</div>`;
}

function renderLoginPage() {
  const account=catalogueField('input',false,{id:'login-account',label:'账号',placeholder:'请输入账号或邮箱',required:true,autocomplete:'username'});
  const password=catalogueField('password',false,{id:'login-password',label:'密码',placeholder:'请输入密码',required:true,autocomplete:'current-password'});
  const remember=catalogueChoice('checkbox',{label:'7 天内自动登录',id:'login-remember',name:'login-remember'});
  const forgot=catalogueButton({title:'忘记密码',label:'忘记密码',type:'text-button'},false,false,{demo:false,size:'extra-small'});
  const back=catalogueButton({title:'返回上一页',label:'返回',type:'text-button left-icon login-back',icon:'log-search-results/67fda'},false,true,{demo:false});
  const submit=catalogueButton({title:'登录',label:'登录',type:'primary login-submit',loadingLabel:'登录中'},false,false,{demo:false,submit:true});
  const sso=catalogueButton({title:'企业 SSO 登录',label:'企业 SSO 登录',type:'regular login-sso'},false,false,{demo:false});
  return `<section class="login-page" aria-label="登录页">
    <div class="login-brand">
      <div class="topbar-logo login-logo" role="img" aria-label="Andora">
        <img class="topbar-logomark" src="assets/header/andora-jelly-mark.png" width="32" height="32" alt="" data-ink="none">
        <img class="topbar-wordmark" src="assets/header/andora-wordmark.svg" width="88" height="19" alt="" data-ink="text-primary">
      </div>
      <div class="login-art" aria-hidden="true">
        <div class="login-art-board">
          ${renderHeroWireframes([
            {name:'switches', left:'44px', top:62, delay:-5, duration:10},
            {name:'tabs', left:'328px', top:54, delay:-5.5, duration:10.5},
            {name:'select', left:'205px', top:147, delay:-2, duration:12},
            {name:'swatches', left:'47px', top:350, delay:-7, duration:10.5},
            {name:'slider', left:'348px', top:366, delay:-2.5, duration:10}
          ], false)}
        </div>
      </div>
    </div>
    <div class="login-panel">
      <form class="login-form" aria-labelledby="login-title" novalidate>
        <header class="login-heading">
          ${back}
          <h1 id="login-title">登录 Andora</h1>
          <p>欢迎回来，请使用工作账号登录。</p>
        </header>
        <div class="login-fields">
          ${loginFieldRow('login-account','账号',account)}
          ${loginFieldRow('login-password','密码',password)}
        </div>
        <div class="login-options">${remember}${forgot}</div>
        ${submit}
        <div class="login-divider" role="separator"><span>或</span></div>
        ${sso}
        <p class="login-footnote">还没有账号？请联系管理员开通。</p>
      </form>
    </div>
  </section>`;
}

function wireLoginPage(container,onSuccess) {
  const art=$('.login-art',container);
  const board=$('.login-art-board',art);
  new ResizeObserver(([{contentRect}])=>{
    const scale=Math.min(contentRect.width/board.offsetWidth,contentRect.height/board.offsetHeight,1.35);
    if(Number.isFinite(scale))board.style.setProperty('--art-scale',scale);
  }).observe(art);
  const form=$('.login-form',container);
  const account=$('#login-account',form),password=$('#login-password',form);
  const remember=$('#login-remember',form);
  const submit=$('.login-submit',form);
  let pending;
  function clearPending() {
    clearTimeout(pending);
    pending=null;
    submit.removeAttribute('aria-busy');
    submit.removeAttribute('aria-disabled');
  }
  function resetForm() {
    clearPending();
    form.reset();
    for(const control of [account,password]){
      control.removeAttribute('data-validation-focus');
      generalTooltip?.dismissPrompt(control);
      control.dispatchEvent(new Event('input',{bubbles:true}));
    }
    if(password.type==='text')$('.catalogue-reveal',form).click();
  }
  const prompt=(control,message,invalid=false)=>{
    control.toggleAttribute('data-validation-focus',!invalid);
    if(invalid)control.setAttribute('aria-invalid','true');
    control.focus();
    generalTooltip?.showPrompt(control,message);
  };
  for(const control of [account,password]){
    control.addEventListener('focusout',()=>{
      control.removeAttribute('data-validation-focus');
      generalTooltip?.dismissPrompt(control);
    });
    control.addEventListener('input',()=>control.removeAttribute('aria-invalid'));
  }
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if(pending)return;
    if(!account.value.trim()){prompt(account,'请输入账号');return;}
    if(!password.value){prompt(password,'请输入密码');return;}
    const validPassword=password.value.length>=6;
    const keepLogin=remember.checked;
    submit.setAttribute('aria-busy','true');
    submit.setAttribute('aria-disabled','true');
    pending=setTimeout(()=>{
      clearPending();
      if(!validPassword){prompt(password,'账号或密码错误',true);return;}
      setDemoLogin(true,{remember:keepLogin});
      resetForm();
      toast('登录成功（示例）');
      onSuccess();
    },1200);
  });
  $('.login-options .text-button',form).addEventListener('click',()=>toast('请联系管理员重置密码（示例）'));
  $('.login-sso',form).addEventListener('click',()=>toast('即将跳转企业 SSO（示例）'));
  return resetForm;
}
