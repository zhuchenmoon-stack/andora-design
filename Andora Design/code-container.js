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

function catalogueCodeContainer({source=codeContainerLogExample,highlightedLines=codeContainerHighlightedLines,label='日志查询与异常记录代码示例',lineNumbers=true,language='javascript'}={}) {
  const lines=source.map((text,index)=>{
    const indent=text.match(/^ */)[0],number=index+1;
    const lineNumber=lineNumbers?`<span class="ds-codebox-line-number" aria-hidden="true" data-number="${number}"></span>`:'';
    const line=`<code class="ds-codebox-line" data-line="${number}">${lineNumber}<span class="ds-codebox-indent">${indent}</span><span class="ds-codebox-syntax">${codeContainerSyntax(text.slice(indent.length),language)}</span></code>`;
    return highlightedLines.has(number)?`<div class="ds-codebox-highlight" data-source-node="175:517" data-highlight-line="${number}">${line}</div>`:line;
  }).join('');
  return codeContainerMarkup(lines,{label,lineCount:source.length});
}

function codeContainerMarkup(content,{label,lineCount,diff=false}) {
  const numberDigits=String(lineCount).length;
  return `<div class="code-container-example"><div class="ds-codebox${diff?' ds-codebox--diff':''}" data-node-id="175:499" data-name="代码容器" style="--code-line-count:${lineCount};--code-line-number-digits:${numberDigits}" role="region" aria-label="${escapeHTML(label)}" tabindex="0">${content}</div></div>`;
}

function catalogueCodeDiff({file,summary,rows,label='配置差异'}) {
  const lines=rows.map(({before='',after='',kind='context',code})=>{
    const sign=kind==='added'?'+':kind==='removed'?'−':'';
    return `<tr data-change="${escapeHTML(kind)}">
      <td>${escapeHTML(before)}</td><td>${escapeHTML(after)}</td><td>${sign}</td><td><code>${escapeHTML(code)}</code></td>
    </tr>`;
  }).join('');
  const content=`<div class="ds-codebox-diff-file"><code>${escapeHTML(file)}</code><span>${escapeHTML(summary)}</span></div>
    <table aria-label="${escapeHTML(label)}">
      <thead class="visually-hidden"><tr><th scope="col">原行号</th><th scope="col">新行号</th><th scope="col">变更</th><th scope="col">代码</th></tr></thead>
      <tbody>${lines}</tbody>
    </table>`;
  return codeContainerMarkup(content,{label,lineCount:rows.length,diff:true});
}
