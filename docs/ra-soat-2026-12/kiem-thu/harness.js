// Nối Index.html (trình duyệt) với Code.gs (Node, dịch vụ giả lập) qua google.script.run.
const fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const {makeEnv,seed,login,makeUsers}=require('./boot');
const L=path.join(__dirname,'libs/node_modules');
function page_html(){return fs.readFileSync('/home/user/philongmng/versions/R73-lich-su/Index.html','utf8')
 .replace('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js','file://'+L+'/html2canvas/dist/html2canvas.min.js')
 .replace('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js','file://'+L+'/jspdf/dist/jspdf.umd.min.js');}
async function open(opts){opts=opts||{};
 const env=opts.env||makeEnv();env.xss=opts.xss||'';const s=opts.setup||seed(env);
 const file=path.join(__dirname,'app.html');fs.writeFileSync(file,page_html());
 const browser=opts.browser||await chromium.launch();const ctx=await browser.newContext({viewport:opts.viewport||{width:1600,height:900},deviceScaleFactor:1});
 const calls=[];
 await ctx.exposeFunction('__gas',(fn,argsJson)=>{const args=JSON.parse(argsJson);calls.push(fn);try{if(typeof env.ctx[fn]!=='function')throw new Error('Script function not found: '+fn);return JSON.stringify({ok:env.run(fn,...args)});}catch(e){return JSON.stringify({err:String(e&&e.message||e)});}});
 await ctx.addInitScript(()=>{function runner(s,f){return new Proxy({},{get(_,k){if(k==='withSuccessHandler')return h=>runner(h,f);if(k==='withFailureHandler')return h=>runner(s,h);if(k==='withUserObject')return ()=>runner(s,f);
   return (...a)=>{setTimeout(async()=>{const r=JSON.parse(await window.__gas(k,JSON.stringify(a)));if('err' in r){f&&f(new Error(r.err));}else{s&&s(r.ok);}},5);};}});}
  window.google={script:{run:runner(null,null),host:{close(){}},history:{push(){}}}};});
 const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push('pageerror: '+e.message));p.on('console',m=>{if(m.type()==='error')errors.push('console: '+m.text());});
 p.on('requestfailed',r=>{if(!/^data:|^file:/.test(r.url()))errors.push('net: '+r.url());});
 await p.goto('file://'+file);await p.waitForTimeout(800);
 return {env,setup:s,browser,ctx,page:p,errors,calls};
}
async function uiLogin(h,user,pass,newPass){const p=h.page;await p.fill('#loginForm [name=username], #loginUser, input[autocomplete=username]',user).catch(()=>{});
 const u=await p.$('#loginForm input[type=text], #loginForm input:not([type])');const pw=await p.$('#loginForm input[type=password]');
 if(u)await u.fill(user);if(pw)await pw.fill(pass);await p.click('#loginForm [type=submit]');await p.waitForTimeout(1500);
 if(newPass&&await p.$('#passwordForm')){if(await p.$('#birthdayPopup.open')){await p.screenshot({path:(global.SHOT_DIR||'.')+'/bug-birthday-over-password.png'});global.BD_OVER=true;await p.keyboard.press('Escape');await p.waitForTimeout(300);if(await p.$('#birthdayPopup.open'))await p.evaluate(()=>{const b=document.querySelector('#birthdayPopup [data-bd-close], #birthdayPopup .bd-close, #birthdayPopup button');b&&b.click();});await p.waitForTimeout(300);}await p.fill('#passwordForm [name=currentPassword]',pass);await p.fill('#passwordForm [name=newPassword]',newPass);await p.fill('#passwordForm [name=confirmPassword]',newPass);await p.click('#passwordForm [type=submit]');await p.waitForTimeout(1200);}
 if(await p.$('#birthdayPopup.open')){await p.keyboard.press('Escape');await p.waitForTimeout(300);}
}
module.exports={open,uiLogin};
