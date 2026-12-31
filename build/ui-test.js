const fs=require('fs'), assert=require('node:assert/strict');
const code=fs.readFileSync('packages/luci-app-wgswitch/htdocs/luci-static/resources/view/wgswitch/main.js','utf8');
const E=(tag,attrs={},children=[])=>({tag,attrs,children});
let list=[],temp='',draw,errors=[];
const rpc={
 async write(path,text,mode){assert.equal(mode,384);assert.match(path,/^\/var\/run\/wgswitch\/in-[a-f0-9]+$/);temp=text},
 async exec(path,[cmd,name]){
  assert.equal(path,'/usr/lib/wgswitch/panel');
  if(cmd==='import'){assert.equal(temp,'UI mock');list.push({valid:true,name,endpoint:'example.invalid:51820'});}
  if(cmd==='prefer')list.forEach(x=>x.preferred=x.name===name);
  if(cmd==='remove')list=list.filter(x=>x.name!==name);
  return {code:0,stdout:JSON.stringify(cmd==='list'?list:{live:false})};
 }
};
const page=Function('view','fs','ui','poll','dom','E','document','window',code)(
 {extend:o=>o},rpc,{addNotification:(...args)=>errors.push(args)},{add:f=>draw=f},{content:(e,c)=>e.children=c},E,{createTextNode:v=>v},{prompt:()=> 'test',confirm:()=>true});
(async()=>{
 const root=page.render(await page.load());
 const tick=()=>new Promise(r=>setImmediate(r));
 function find(e,key){if(e.tag===key||e.children===key)return e;for(const child of [].concat(e.children||[])){let f=find(child,key);if(f)return f;}}
 const click=async key=>{let b=find(root,key);b.attrs.click.call(b);await tick();assert.deepEqual(errors,[])};
 find(root,'input').files=[{size:7,name:'test.conf',text:async()=> 'UI mock'}];
 await click('导入配置');await draw();assert.equal(list.length,1);assert(!find(root,'连接测试'));
 await click('设为首选');assert(find(root,'首选配置'));assert(!find(root,'连接测试'));
 await click('删除');assert.equal(list.length,0);console.log('UI mock PASS');
})()
