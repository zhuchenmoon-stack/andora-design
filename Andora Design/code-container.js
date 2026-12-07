'use strict';

const codeContainerLogExample = [
  '      // 查询网关的错误日志',
  '      const query = { service: "gateway", level: "error" };',
  '      const logs = await fetchLogs(query);',
  '      const requestId = "req_01A7";',
  '      // 按请求编号关联日志，方便定位问题',
  '      const related = logs.filter(log => log.requestId === requestId);',
  '      ',
  '      for (const log of related) {',
  '            const latency = Number(log.durationMs);',
  '            const message = `[${log.time}] ${log.message}`;',
  '            logger.info(message, { traceId: log.traceId });',
  '            // 分别记录响应超时和服务端错误',
  '            if (latency > 1000) {',
  '                  logger.warn("接口响应超时", { latency, requestId });',
  '            }',
  '            if (log.status >= 500) {',
  '                  logger.error("请求处理失败", { status: log.status });',
  '            }',
  '      }'
];
const codeContainerHighlightedLines = new Set([6,14,17]);

function codeContainerSyntax(text,language='javascript') {
  if(language==='plain')return escapeHTML(text);
  // Syntax accents follow the design; comments use the tertiary text token.
  const patterns={
    javascript:/"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`|\/\/[^\n]*|\b(?:const|await|for|of|if)\b/g,
    html:/"(?:\\.|[^"\\])*"|\/\/[^\n]*|<\/?[a-z][a-z0-9-]*/gi,
    sql:/'(?:''|[^'])*'|--[^\n]*|\b(?:SELECT|FROM|WHERE|AND|AS|GROUP|BY|ORDER|DESC|LIMIT|INTERVAL|BETWEEN|COUNT|NOW)\b/g
  };
  const pattern=patterns[language]||patterns.javascript;
  let html='',start=0;
  for(const match of text.matchAll(pattern)){
    html+=escapeHTML(text.slice(start,match.index));
    const kind=/^(?:\/\/|--)/.test(match[0])?'comment':/^["'`]/.test(match[0])?'string':'keyword';
    if(language==='html'&&match[0].startsWith('<')){
      const prefix=match[0].startsWith('</')?'</':'<';
      html+=escapeHTML(prefix)+`<span class="ds-codebox-tag">${escapeHTML(match[0].slice(prefix.length))}</span>`;
      start=match.index+match[0].length;continue;
    }
    const content=kind==='comment'?`<span class="ds-codebox-comment-marker">${escapeHTML(match[0].slice(0,2))}</span>${escapeHTML(match[0].slice(2))}`:escapeHTML(match[0]);
    html+=`<span class="ds-codebox-${kind}">${content}</span>`;
    start=match.index+match[0].length;
  }
  return html+escapeHTML(text.slice(start));
}

const splContainerExample=String.raw`index=prod_app sourcetype="payment:json" service="payment-service" level=ERROR
| spath
| rex field=error.message "active=(?<pool_active>\d+), max=(?<pool_max>\d+), pending=(?<pool_pending>\d+)"`;

function renderSplContainer(source,{label='SPL 语句',highlightedLines=[],commandTones={},chartMode='141:9'}={}) {
  const highlights=new Set(highlightedLines);
  // Consume quoted values as a unit so a pipe inside a regular expression stays plain.
  const tokens=/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\|[ \t]*(?:appendcols[ \t]+\[search\b|[a-z][\w-]*))/gi;
  const lines=source.split(/\r\n?|\n|\u2028|\u2029/).map((line,index)=>{
    const text=line.split(tokens).map((part,position)=>{
      if(position%2===0||!part.startsWith('|'))return escapeHTML(part);
      const command=part.match(/^\|\s*([\w-]+)/)[1].toLowerCase();
      const tone=Object.hasOwn(commandTones,command)?commandTones[command]:undefined;
      return `<span class="ds-spl-command"${tone?` data-tone="${escapeHTML(tone)}"`:''}>${escapeHTML(part)}</span>`;
    }).join('');
    return `<span class="ds-spl-line"${highlights.has(index+1)?' data-highlighted':''}>${text}</span>`;
  }).join('\n');
  return `<div class="ds-spl-container" role="group" aria-label="${escapeHTML(label)}" data-node-id="175:499" data-chart-color-mode="${escapeHTML(chartMode)}">
    <pre class="ds-spl-source"><code>${lines}</code></pre>
    <button type="button" class="icon-button inline-icon-button ds-spl-copy" aria-label="复制 SPL 语句">${specimenAsset('icons/4b33a','icon-input')}</button>
  </div>`;
}

function animateSplTyping(container,{duration,signal}) {
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  if(reducedMotion.matches||signal.aborted)return;
  const code=container.querySelector('.ds-spl-source code');
  const copy=container.querySelector('.ds-spl-copy');
  const characters=Array.from(code.textContent);
  if(!characters.length)return;
  const original=[...code.childNodes];
  const draft=document.createElement('span');
  draft.className='ds-spl-line ds-spl-draft';
  code.replaceChildren(draft);
  code.setAttribute('aria-hidden','true');
  copy.disabled=true;

  let frame,shown=0;
  const finish=()=>{
    if(frame===undefined)return;
    cancelAnimationFrame(frame);
    frame=undefined;
    code.replaceChildren(...original);
    code.removeAttribute('aria-hidden');
    copy.disabled=false;
    signal.removeEventListener('abort',finish);
    reducedMotion.removeEventListener('change',finish);
  };
  signal.addEventListener('abort',finish,{once:true});
  reducedMotion.addEventListener('change',finish,{once:true});
  const start=performance.now();
  const type=now=>{
    const count=Math.floor(Math.max(0,now-start)/duration*characters.length);
    if(count>=characters.length){finish();return;}
    if(count!==shown){
      draft.textContent=characters.slice(0,count).join('');
      shown=count;
    }
    frame=requestAnimationFrame(type);
  };
  frame=requestAnimationFrame(type);
  return finish;
}

function wireSplContainers() {
  document.addEventListener('click',async event=>{
    const button=event.target.closest('.ds-spl-copy');
    if(!button)return;
    const source=button.closest('.ds-spl-container').querySelector('.ds-spl-source code').textContent;
    try{await copyButtonText(button,source);toast('已复制 SPL 语句');}
    catch{toast('可选中 SPL 语句复制');}
  });
}

function catalogueCodeContainer({source=codeContainerLogExample,highlightedLines=codeContainerHighlightedLines,label='日志查询与异常记录代码示例',lineNumbers=true,language='javascript'}={}) {
  const lines=source.map((text,index)=>{
    const indent=text.match(/^ */)[0],number=index+1;
    const lineNumber=lineNumbers?`<span class="ds-codebox-line-number" aria-hidden="true" data-number="${number}"></span>`:'';
    const line=`<code class="ds-codebox-line" data-line="${number}">${lineNumber}<span class="ds-codebox-indent">${indent}</span><span class="ds-codebox-syntax">${codeContainerSyntax(text.slice(indent.length),language)}</span></code>`;
    return highlightedLines.has(number)?`<div class="ds-codebox-highlight" data-source-node="175:517" data-highlight-line="${number}">${line}</div>`:line;
  }).join('');
  return codeContainerMarkup(lines,{label,lineCount:source.length});
}

function codeContainerMarkup(content,{label,lineCount,diff=false,diffList=false}) {
  const numberDigits=String(lineCount).length;
  return `<div class="code-container-example"><div class="ds-codebox${diff?' ds-codebox--diff':''}${diffList?' ds-codebox--diff-list':''}" data-node-id="175:499" data-name="代码容器" style="--code-line-count:${lineCount};--code-line-number-digits:${numberDigits}" role="region" aria-label="${escapeHTML(label)}" tabindex="0">${content}</div></div>`;
}

function catalogueCodeDiff({file,summary,rows,label='配置差异',lineNumbers=true,signIcons={}}) {
  const lines=rows.map(({before='',after='',kind='context',code,note})=>{
    const removed=kind==='removed';
    const asset=removed?(signIcons.removed??'icons/decrease'):kind==='added'?signIcons.added:undefined;
    const sign=asset
      ?`${specimenAsset(asset,signIcons[kind]?'none':'red-text','ds-codebox-diff-icon')}<span class="visually-hidden">${removed?'删除':'新增'}</span>`
      :kind==='added'?'+':'';
    const text=`<code>${escapeHTML(code)}</code>`;
    const value=note?`<div class="ds-codebox-diff-line">${text}${catalogueTag(catalogueTagVariants[4],false,{label:note})}</div>`:text;
    const cells=!lineNumbers&&!sign?`<td colspan="2">${value}</td>`:`<td class="ds-codebox-diff-sign">${sign}</td><td>${value}</td>`;
    return `<tr data-change="${escapeHTML(kind)}">
      ${lineNumbers?`<td>${escapeHTML(before)}</td><td>${escapeHTML(after)}</td>`:''}
      ${cells}
    </tr>`;
  }).join('');
  const content=`<div class="ds-codebox-diff-file"><code>${escapeHTML(file)}</code><span>${escapeHTML(summary)}</span></div>
    <table aria-label="${escapeHTML(label)}">
      ${lineNumbers?'':'<colgroup><col class="ds-codebox-diff-sign-col"><col></colgroup>'}
      <thead class="visually-hidden"><tr>${lineNumbers?'<th scope="col">原行号</th><th scope="col">新行号</th>':''}<th scope="col">变更</th><th scope="col">代码</th></tr></thead>
      <tbody>${lines}</tbody>
    </table>`;
  return codeContainerMarkup(content,{label,lineCount:rows.length,diff:true,diffList:!lineNumbers});
}
