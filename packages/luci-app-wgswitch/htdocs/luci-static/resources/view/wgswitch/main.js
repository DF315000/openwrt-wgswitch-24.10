'use strict';
'require view';
'require fs';
'require ui';
'require poll';
'require dom';
// Adapted from mateusrdp/openwrt-wgswitch, GPL-2.0-only
function run(args) {
 return fs.exec('/usr/lib/wgswitch/panel',args).then(function(r){
  if(r.code!==0) throw Error(r.stderr||'操作失败，请检查配置或权限');
  return r.stdout;
 });
}
function loadData(){return Promise.all([run(['status']).then(JSON.parse),run(['list']).then(JSON.parse)]);}
function notice(e){ui.addNotification(null,E('p',{},[document.createTextNode(String(e.message||e))]),'error');}
function btn(text,fn,kind){
 return E('button',{'type':'button','class':'cbi-button cbi-button-'+kind,click:function(){
  var b=this;b.disabled=true;
  Promise.resolve().then(fn).catch(notice).finally(function(){b.disabled=false;});
 }},text);
}
return view.extend({
 load:loadData,
 render:function(data){
  var content=E('div'),picker=E('input',{type:'file',accept:'.conf',style:'max-width:100%'});
  function refresh(){return loadData().then(draw);}
  function draw(d){
   var st=d[0],profiles=d[1],live=st.live&&st.daemon;
   var rows=profiles.map(function(p){
    var tools=[];
    if(p.valid&&!p.preferred)tools.push(btn('设为首选',function(){return run(['prefer',p.name]).then(refresh);},'apply'));
    if(p.preferred)tools.push(E('strong',{style:'margin-right:1em;color:var(--primary,#5469db)'},'首选配置'));
    if(live&&p.valid&&!p.active)tools.push(btn('连接测试',function(){return run(['connect',p.name]).then(refresh);},'apply'));
    if(!p.active)tools.push(btn('删除',function(){
     if(window.confirm('确定删除 '+p.name+'？'))return run(['remove',p.name]).then(refresh);
    },'negative'));
    return E('div',{style:'display:flex;align-items:center;flex-wrap:wrap;gap:12px;padding:16px 0;border-top:1px solid #8883'},[
     E('strong',{style:'min-width:140px'},[document.createTextNode(p.name)]),
     E('span',{style:'flex:1'},[document.createTextNode(p.valid?p.endpoint:'格式无效')]),
     E('span',{},p.active?'已选用':p.valid?'已校验':'请检查'),E('div',{},tools)]);
   });
   if(!rows.length)rows.push(E('p',{style:'padding:24px 0;text-align:center;opacity:.75'},'还没有配置，选择 .conf 文件后点击导入。'));
   dom.content(content,[E('div',{'class':'cbi-section',style:'padding:1.25rem'},[
    E('h3',{},'配置列表 · '+profiles.length),
    E('p',{},live?'隔离握手模式 · 不转发 LAN 流量':'隔离预览 · 选择首选配置不会连接，不改变当前网络和首页开关'),
    live&&st.enabled?btn('断开测试',function(){return run(['disconnect']).then(refresh);},'negative'):E('span'),
    E('div',{},rows)])]);
  }
  function upload(){
   var f=picker.files[0];
   if(!f||!f.size||f.size>32768||!/[.]conf$/i.test(f.name))throw Error('请选择 32 KiB 以内的 .conf 文件');
   var name=window.prompt('配置名称（英文、数字、下划线、点或短横线）',f.name.slice(0,-5));
   if(name===null)return;
   if(!/^[a-zA-Z0-9_][a-zA-Z0-9_.-]{0,63}$/.test(name)||name.endsWith('.conf'))throw Error('配置名称无效');
   var id=Array.from(crypto.getRandomValues(new Uint32Array(4)),function(x){return x.toString(16);}).join('');
   return f.text().then(function(text){
    if(text.indexOf(String.fromCharCode(0))!==-1)throw Error('请选择文本配置');
    return fs.write('/var/run/wgswitch/in-'+id,text,384);
   }).then(function(){return run(['import',name,id]);}).then(function(){picker.value='';return refresh();});
  }
  draw(data);poll.add(refresh,15);
  return E('div',{},[E('h2',{},'WireGuard 管理'),E('div',{'class':'cbi-section',style:'padding:1.25rem'},[
   E('h3',{},'导入客户端配置'),E('p',{},'支持单个 Peer，忽略 DNS 和脚本。配置含私钥，请通过 HTTPS 或 SSH 隧道上传。'),
   E('div',{style:'display:flex;align-items:center;gap:12px;flex-wrap:wrap'},[picker,btn('导入配置',upload,'apply')])]),content]);
 },
 handleSave:null,handleSaveApply:null,handleReset:null
});
