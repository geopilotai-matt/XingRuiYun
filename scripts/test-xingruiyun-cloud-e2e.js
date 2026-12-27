// 模拟云空间 HTTPS 入口（本地 http 127.0.0.1），实测电脑端上报/下发/回写/版本
const http=require('http');
const sync=require('../src/main/services/xingruiyun/cloudSync');
let received=null;
const srv=http.createServer((req,res)=>{let d='';req.on('data',c=>d+=c);req.on('end',()=>{
 const body=JSON.parse(d||'{}'); received={url:req.url,token:req.headers['x-xingruiyun-device'],body};
 res.setHeader('Content-Type','application/json');
 if(req.url.includes('pullPlan')) return res.end(JSON.stringify({ok:true,plans:[{id:'plan-1',platform:'快手',title:'测试排期',mode:'draft'}]}));
 res.end(JSON.stringify({ok:true,stored:body.type}))})});
srv.listen(0,'127.0.0.1',async()=>{
 const base=`http://127.0.0.1:${srv.address().port}`;
 const up=await sync.syncSnapshot({endpoint:base+'/syncSnapshot',deviceToken:'test-device',
  accounts:[{platform:'快手',name:'测试号',handle:'3563',cookie:'SECRET'}],overview:{totalFans:48}});
 console.log('上报:',up.ok,up.message,'云端收到账号:',JSON.stringify(received.body.accounts),'含SECRET:',JSON.stringify(received).includes('SECRET'));
 const down=await sync.pullPlan({endpoint:base+'/syncSnapshot',deviceToken:'test-device'});
 console.log('下发:',down.ok,down.message,JSON.stringify(down.plans));
 // 结果回写：用 syncSnapshot 通道回写任务结果
 const back=await sync.syncSnapshot({endpoint:base+'/syncSnapshot',deviceToken:'test-device',
  accounts:[],overview:{taskResults:[{planId:'plan-1',status:'draft_saved',url:''}]}});
 console.log('回写:',back.ok,JSON.stringify(received.body.overview));
 console.log('版本:',JSON.stringify(sync.checkClientUpdate('1.0.1')),JSON.stringify(sync.checkClientUpdate('1.0.0')));
 srv.close()});
