"use strict";
/* 星锐云云同步模块（2026-12-27 新增，基于 MatrixMedia GPL-2.0-only 二次开发）
   只上报账号元数据/统计，不上传 Cookie、session、平台密码。
   Space 暂无桌面可达 HTTPS 入口时返回明确缺口，不假装已打通。 */
const https = require("https"); const http = require("http");
const VERSION = require("../../../../package.json").version;
function cleanAccount(a){return{platform:String(a.platform||""),name:String(a.name||""),group:String(a.group||""),
 handle:String(a.handle||""),profileUrl:String(a.profileUrl||"")}}
function buildSnapshot({accounts=[],overview={},deviceId="desktop"}={}){
 return{type:"syncSnapshot",client:"XingRuiYun",version:VERSION,upstream:"MatrixMedia 0.16.5",
  deviceId:String(deviceId),capturedAt:new Date().toISOString(),
  accounts:accounts.map(cleanAccount),overview:overview||{}}}
function postJson(endpoint,token,payload){
 return new Promise((resolve)=>{
  let u;try{u=new URL(endpoint)}catch(e){return resolve({ok:false,message:"同步地址无效"})}
  if(u.protocol!=="https:"&&u.hostname!=="127.0.0.1"&&u.hostname!=="localhost")
   return resolve({ok:false,message:"同步地址必须是 HTTPS（本地测试可用 127.0.0.1）"});
  const body=JSON.stringify(payload);const lib=u.protocol==="https:"?https:http;
  const req=lib.request(u,{method:"POST",headers:{"Content-Type":"application/json",
   "Content-Length":Buffer.byteLength(body),"X-XingRuiYun-Device":token||"",
   "User-Agent":"XingRuiYun/"+VERSION}},res=>{let d="";res.on("data",c=>d+=c);
   res.on("end",()=>resolve({ok:res.statusCode>=200&&res.statusCode<300,status:res.statusCode,
    message:res.statusCode<300?"已同步到云空间":"云空间返回 "+res.statusCode,body:d.slice(0,500)}))});
  req.on("error",e=>resolve({ok:false,message:"同步失败："+e.message}));
  req.setTimeout(15000,()=>{req.destroy();resolve({ok:false,message:"同步超时"})});
  req.end(body)})}
async function syncSnapshot(args={}){
 const snapshot=buildSnapshot(args);
 if(!args.endpoint)return{ok:false,offline:true,message:"未绑定云空间：已生成本地快照，未上传。请在云空间生成同步入口和设备绑定码后填入。",snapshot};
 return{...(await postJson(args.endpoint,args.deviceToken,snapshot)),snapshot}}
async function pullPlan(args={}){
 if(!args.endpoint)return{ok:false,offline:true,message:"未绑定云空间：无法拉取排期。绑定后云端排期会下发到本机分发队列。",plans:[]};
 const r=await postJson(args.endpoint.replace(/syncSnapshot\/?$/,"pullPlan"),args.deviceToken,
  {type:"pullPlan",client:"XingRuiYun",version:VERSION,requestedAt:new Date().toISOString()});
 let plans=[];try{plans=JSON.parse(r.body||"{}").plans||[]}catch(e){}
 return{...r,plans,message:r.ok?("已拉取 "+plans.length+" 条排期，请到分发页确认"):r.message}}
function checkClientUpdate(remote,local=VERSION){
 const n=s=>String(s||"").replace(/^v/i,"").split(".").map(x=>parseInt(x,10)||0);
 const a=n(remote),b=n(local);for(let i=0;i<3;i++){if(a[i]!==b[i])return{hasUpdate:a[i]>b[i],currentVersion:local,latestVersion:remote}}
 return{hasUpdate:false,currentVersion:local,latestVersion:remote}}
module.exports={buildSnapshot,syncSnapshot,pullPlan,checkClientUpdate,cleanAccount};
