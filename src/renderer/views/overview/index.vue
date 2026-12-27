<template>
  <div style="overflow:auto;height:100%" @scroll="onScroll">
    <div class="xry-overview">
      <div class="xry-cover"></div>
      <div class="xry-profile">
        <img class="xry-avatar" :src="avatar" title="点击修改头像和名字" @click="editVisible=true"/>
        <div style="flex:1;padding-bottom:8px">
          <div style="font-size:24px;font-weight:800">{{ profile.name }} <span style="color:#1d9bf0">✓</span></div>
          <div style="color:var(--x-muted)">@xingruiyun · 矩阵分发 · 8 平台 · 电脑版 v1.0.0</div>
        </div>
        <el-button type="primary" @click="$router.push('/video-manager')">新建排期</el-button>
        <el-button @click="editVisible=true">编辑资料</el-button>
      </div>
      <p style="margin:16px 4px;color:var(--x-muted)">网页管看、电脑跑发、云同步。账号在本机扫码登录，数据同步到云空间；不上传 Cookie / 密码。</p>
      <div class="xry-kpis">
        <div class="xry-kpi" v-for="k in kpis" :key="k.label"><b>{{ k.value }}</b><span>{{ k.label }}</span></div>
      </div>
      <h3>八平台</h3>
      <div class="xry-platforms">
        <div class="xry-platform" v-for="p in platforms" :key="p.name" @click="openPlatform(p)">
          <div class="xry-dot" :style="{background:p.color}">{{ p.short }}</div>
          <b>{{ p.name }}</b><div style="color:var(--x-muted);font-size:12px">{{ countOf(p.name) }} 号 · {{ p.note }}</div>
        </div>
      </div>
      <el-card style="margin-top:16px">
        <div slot="header"><b>云空间互通</b> <el-tag size="mini" :type="syncStatus.ok?'success':'warning'">{{ syncStatus.text }}</el-tag></div>
        <el-form label-width="110px" size="small">
          <el-form-item label="同步地址"><el-input v-model="sync.endpoint" placeholder="https://你的云空间同步入口（未填=仅本地）"/></el-form-item>
          <el-form-item label="设备绑定码"><el-input v-model="sync.deviceToken" type="password" show-password placeholder="在云空间生成后填入，不填平台密码"/></el-form-item>
          <el-form-item>
            <el-button type="primary" :loading="syncing" @click="syncNow">立即同步到云空间</el-button>
            <el-button @click="pullPlan">拉取云端排期</el-button>
            <el-button @click="checkUpdate">检查更新</el-button>
          </el-form-item>
        </el-form>
        <div style="color:var(--x-muted);font-size:12px">同步只上报账号名、平台、粉丝/作品等元数据；排期下发后到「分发」确认。更新由你选更不更，不自动更新。</div>
        <pre v-if="syncLog" style="white-space:pre-wrap;font-size:12px">{{ syncLog }}</pre>
      </el-card>
      <p style="color:var(--x-muted);font-size:12px;margin-top:14px">星锐云基于 MatrixMedia（GPL-2.0-only）二次开发，保留原版权与许可证声明。YouTube / X / Instagram 电脑端暂未接入自动发布，云空间可先手动记录。</p>
    </div>
    <el-dialog title="编辑资料" :visible.sync="editVisible" width="420px" append-to-body>
      <el-form label-width="80px">
        <el-form-item label="名字"><el-input v-model="profile.name" placeholder="默认：星锐云"/></el-form-item>
        <el-form-item label="头像"><input type="file" accept="image/*" @change="onAvatar"/></el-form-item>
      </el-form>
      <span slot="footer"><el-button @click="resetProfile">恢复默认</el-button><el-button type="primary" @click="saveProfile">保存</el-button></span>
    </el-dialog>
    <el-dialog :title="current.name" :visible.sync="platformVisible" width="440px" append-to-body>
      <div v-if="accountsOf(current.name).length">
        <div v-for="a in accountsOf(current.name)" :key="a.key" style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--x-border)">
          <span><b>{{ a.name }}</b><br/><small style="color:var(--x-muted)">{{ a.group }} · {{ a.handle || '已登录账号' }}</small></span>
          <el-button size="small" type="primary" @click="openHome(a)">打开主页</el-button>
        </div>
      </div>
      <div v-else style="color:var(--x-muted)">还没加这个平台的账号。点右上角「添加媒体账号」，在本机扫码登录。</div>
    </el-dialog>
  </div>
</template>
<script>
import { ipcRenderer } from "electron";
const PLATFORMS=[
 {name:"抖音",short:"抖",color:"#0f1419",note:"可发布"},{name:"快手",short:"快",color:"#ff4906",note:"可发布"},
 {name:"视频号",short:"视",color:"#07c160",note:"可发布"},{name:"哔哩哔哩",short:"B",color:"#fb7299",note:"可发布"},
 {name:"小红书",short:"红",color:"#ff2442",note:"谨慎自动发"},{name:"百家号",short:"百",color:"#2563eb",note:"可发布"},
 {name:"头条",short:"头",color:"#e11d48",note:"可发布"},{name:"番茄视频",short:"番",color:"#f97316",note:"可发布"}];
export default{name:"XingRuiYunOverview",data(){return{
 platforms:PLATFORMS,editVisible:false,platformVisible:false,current:{},syncing:false,syncLog:"",
 profile:{name:"星锐云",avatar:""},sync:{endpoint:"",deviceToken:""},syncStatus:{ok:false,text:"未绑定云空间"},
 overview:{},accounts:[]}},
 computed:{avatar(){return this.profile.avatar||require("@/assets/icon.png")},
  kpis(){const o=this.overview||{};const fans=o.totalFans??o.fans??o.followerCount??"-";
   return[{label:"账号总数",value:this.accounts.length},{label:"粉丝总数",value:fans},
   {label:"作品/发布记录",value:o.totalWorks??o.works??o.publishCount??"-"},{label:"昨日新增播放",value:o.yesterdayPlays??o.plays??"-"}]}},
 created(){try{Object.assign(this.profile,JSON.parse(localStorage.getItem("xry-profile")||"{}"));
   Object.assign(this.sync,JSON.parse(localStorage.getItem("xry-sync")||"{}"));}catch(e){}
  this.loadAccounts();this.loadOverview();this.refreshSyncStatus();},
 methods:{
  onScroll(){/* 顶栏下滑隐藏由主题层/布局处理预留，电脑版无横屏按钮 */},
  loadAccounts(){let tree={};try{tree=JSON.parse(localStorage.getItem("accountTree")||"{}")}catch(e){}
   const out=[];Object.entries(tree).forEach(([group,node])=>{((node&&node.children)||[]).forEach((c,i)=>{
    const m=c.meta||{};out.push({key:group+"-"+i,group,name:m.accountName||c.name||((m.pt||c.path)+"-"+(i+1)),
     platform:m.pt||c.path,handle:m.handle||m.accountId||"",profileUrl:m.profileUrl||m.homeUrl||""})})});this.accounts=out;},
  async loadOverview(){try{const r=await ipcRenderer.invoke("stats:get-overview",{});this.overview=(r&&r.data)||r||{}}catch(e){this.overview={}}},
  countOf(n){return this.accounts.filter(a=>a.platform===n).length},
  accountsOf(n){return this.accounts.filter(a=>a.platform===n)},
  openPlatform(p){this.current=p;this.platformVisible=true},
  openHome(a){if(a.profileUrl)ipcRenderer.invoke("stats:open-link",a.profileUrl).catch(()=>window.open(a.profileUrl));
   else this.$message.warning("这个账号还没填主页链接，可在账号页补充；已登录后台可从账号页打开")},
  onAvatar(e){const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{this.profile.avatar=r.result};r.readAsDataURL(f)},
  saveProfile(){if(!this.profile.name.trim())this.profile.name="星锐云";localStorage.setItem("xry-profile",JSON.stringify(this.profile));this.editVisible=false;this.$message.success("已保存")},
  resetProfile(){this.profile={name:"星锐云",avatar:""};localStorage.removeItem("xry-profile");this.editVisible=false},
  refreshSyncStatus(){this.syncStatus=this.sync.endpoint?{ok:true,text:"已配置同步入口"}:{ok:false,text:"未绑定云空间（仅本地）"}},
  async syncNow(){localStorage.setItem("xry-sync",JSON.stringify(this.sync));this.refreshSyncStatus();this.syncing=true;
   try{const r=await ipcRenderer.invoke("xry:sync-snapshot",{endpoint:this.sync.endpoint,deviceToken:this.sync.deviceToken,accounts:this.accounts,overview:this.overview});
    this.syncLog=JSON.stringify(r,null,2);this.$message[r&&r.ok?"success":"warning"]((r&&r.message)||"同步完成");}
   catch(e){this.syncLog=String(e&&e.message||e)}finally{this.syncing=false}},
  async pullPlan(){try{const r=await ipcRenderer.invoke("xry:pull-plan",{endpoint:this.sync.endpoint,deviceToken:this.sync.deviceToken});
    this.syncLog=JSON.stringify(r,null,2);this.$message.info((r&&r.message)||"已拉取排期")}catch(e){this.syncLog=String(e&&e.message||e)}},
  async checkUpdate(){const r=await ipcRenderer.invoke("check-for-updates").catch(e=>({message:String(e)}));
   this.$message.info(r&&r.hasUpdate?("有新版 v"+r.latestVersion+"，请在弹窗选择更新或暂不更新"):"已是最新版或未配置星锐云更新源");}}};
</script>
