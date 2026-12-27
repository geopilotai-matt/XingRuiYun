const assert=require("assert");
const {buildSnapshot,checkClientUpdate,syncSnapshot}=require("../src/main/services/xingruiyun/cloudSync");
(async()=>{
 const s=buildSnapshot({accounts:[{platform:"快手",name:"测试号",cookie:"SECRET",password:"SECRET"}]});
 assert(!JSON.stringify(s).includes("SECRET"),"不得上报 Cookie/密码");
 assert.equal(s.version,"1.0.0");
 assert.equal(checkClientUpdate("1.0.1").hasUpdate,true);
 assert.equal(checkClientUpdate("1.0.0").hasUpdate,false);
 const r=await syncSnapshot({accounts:[]}); assert.equal(r.ok,false); assert(r.offline);
 console.log("xingruiyun sync tests ok");
})();
