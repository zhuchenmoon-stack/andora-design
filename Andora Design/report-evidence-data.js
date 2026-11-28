'use strict';

const paymentTraceId='7f3a9c2e41b0';
const paymentEvidenceDetails={
  'M-001':{
    kind:'metric',title:'payment-service 5XX 错误率',window:'14:03:00 – 14:12:00',
    query:'rate:http.server.errors{service:payment-service,env:production,status:5xx} / rate:http.server.requests{service:payment-service,env:production} * 100',
    trend:{title:'5XX 错误率',unit:'%',tone:'orange',maximum:16,threshold:{value:5,label:'阈值 5%'},points:[
      [0,.28],[4,.35],[8,.27],[12,.31],[13,.48],[14,1.2],[15,2.18],[16,3.9],[17,6.2],[18,9.8],[19,12.9],[20,12.7],[21,13.01],[22,12.8]
    ]}
  },
  'M-002':{
    kind:'metric',title:'payment-service P95 延迟',window:'14:03:00 – 14:12:00',
    query:'p95:http.server.duration{service:payment-service,env:production}',
    trend:{title:'P95 延迟',unit:'ms',tone:'purple',maximum:5000,threshold:{value:1000,label:'阈值 1,000 ms'},points:[
      [0,210],[4,221],[8,206],[12,214],[13,260],[14,450],[15,820],[16,1510],[17,2370],[18,3070],[19,3420],[20,3390],[21,3440],[22,3410]
    ]}
  },
  'T-001':{
    kind:'trace',title:'代表请求的连接获取超时',window:'14:09:58.214 – 14:10:01.428',
    query:`traceId:${paymentTraceId} service:payment-service env:production`,
    trace:{
      columns:['调用片段','耗时','结果'],
      rows:[
        ['POST /checkout','3,214 ms','HTTP 502'],
        ['POST /payments/charge','3,062 ms','HTTP 503'],
        ['db.pool.acquire','3,000 ms','获取连接超时']
      ],
      note:'14:02:18 开始部署，14:02:41 生效。此请求在获取数据库连接时耗尽 3,000 ms 超时预算。'
    }
  },
  'T-002':{
    kind:'trace',title:'db.pool.acquire 耗时统计（1,284 条 Trace）',window:'13:50:00 – 14:12:00',
    query:'service:payment-service env:production span:db.pool.acquire',
    trace:{
      columns:['db.pool.acquire','部署前 13:50–14:02','部署后 14:03–14:12'],
      rows:[
        ['Trace 数','312','972'],
        ['中位耗时','4 ms','2,810 ms'],
        ['P95 耗时','11 ms','3,000 ms（达到超时上限）'],
        ['获取超时（≥3,000 ms）比例','0%','13.1%']
      ],
      warningRows:[1,2,3],
      note:'获取连接超时占 13.1%，与同期 5XX 错误率 12.8% 接近。代表链路也显示耗时集中在连接获取阶段。'
    }
  },
  'L-001':{
    kind:'log',title:'ConnectionAcquireTimeout 错误日志',window:'14:03:00 – 14:12:00',
    query:'service:payment-service env:production level:ERROR "ConnectionAcquireTimeout"',
    trend:{title:'ConnectionAcquireTimeout · 日志频次',unit:'次/分',tone:'orange',maximum:500,points:[
      [0,0],[6,0],[11,0],[12,0],[13,4],[14,42],[15,105],[16,197],[17,310],[18,391],[19,414],[20,407],[21,418],[22,415]
    ]},
    related:{code:'T-001',traceId:paymentTraceId},
    logs:[
      ['14:03:06.412','ERROR','payment-7c9d-1','ChargeHandler: charge failed — ConnectionAcquireTimeout after 3000ms'],
      ['14:09:58.214','ERROR','payment-7c9d-2','ChargeHandler: charge failed — ConnectionAcquireTimeout after 3000ms',paymentTraceId],
      ['14:09:58.377','ERROR','payment-7c9d-3','ChargeHandler: charge failed — ConnectionAcquireTimeout after 3000ms'],
      ['14:09:59.020','ERROR','payment-7c9d-1','RefundHandler: refund failed — ConnectionAcquireTimeout after 3000ms'],
      ['14:10:00.551','ERROR','payment-7c9d-2','ChargeHandler: charge failed — ConnectionAcquireTimeout after 3000ms']
    ]
  },
  'L-002':{
    kind:'log',title:'HikariPool 连接池日志',window:'14:02:41 – 14:12:00',
    query:'service:payment-service env:production logger:com.zaxxer.hikari.*',
    logs:[
      ['14:02:41.108','INFO','payment-7c9d-1','HikariPool-1 - Starting... maximumPoolSize=5'],
      ['14:02:41.236','INFO','payment-7c9d-1','HikariPool-1 - Start completed.'],
      ['14:05:12.904','WARN','payment-7c9d-2','HikariPool-1 - Pool stats (total=5, active=5, idle=0, waiting=104)'],
      ['14:08:12.660','WARN','payment-7c9d-2','HikariPool-1 - Connection is not available, request timed out after 3000ms.'],
      ['14:10:12.311','WARN','payment-7c9d-3','HikariPool-1 - Pool stats (total=5, active=5, idle=0, waiting=187)']
    ]
  }
};
