const {open,uiLogin}=require('./harness');const fs=require('fs');
const OUT=process.argv[2]||'shots';fs.mkdirSync(OUT,{recursive:true});global.SHOT_DIR=OUT;
const XSS='<img src=x onerror="window.__xss=(window.__xss||[]).concat(location.hash||1)">';
(async()=>{
 const VP=process.argv[3]?{width:+process.argv[3].split('x')[0],height:+process.argv[3].split('x')[1]}:null;const h=await open({xss:XSS,viewport:VP||undefined});const p=h.page;
 await p.screenshot({path:OUT+'/00-login.png'});
 await uiLogin(h,'admin',h.setup.temporaryPassword,'Mk-Moi-2026!x');
 await p.waitForTimeout(1500);
 console.log('birthday over password modal:',!!global.BD_OVER);console.log('logged in view:',await p.evaluate(()=>document.body.dataset.view),'errors so far',h.errors.length);
 const items=await p.evaluate(()=>Array.from(document.querySelectorAll('.nav [data-view]')).map(b=>({v:b.dataset.view,l:b.dataset.pageLabel||''})));
 const seen=new Set(),res=[];
 for(const it of items){const k=it.v+'|'+it.l;if(seen.has(k))continue;seen.add(k);
  const before=h.errors.length;
  await p.evaluate(({v,l})=>{const b=Array.from(document.querySelectorAll('.nav [data-view]')).find(x=>x.dataset.view===v&&(x.dataset.pageLabel||'')===l);try{b.click();}catch(e){window.__navErr=(window.__navErr||[]).concat(v+':'+e.message);}document.body.click();},it);await p.waitForTimeout(900);
  const m=await p.evaluate(()=>({over:Array.from(document.querySelectorAll('.view.active *')).filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.right>innerWidth+2&&getComputedStyle(e).position!=='fixed'&&!e.closest('[style*=overflow],.scroll,table,.table-wrap')}).slice(0,3).map(e=>e.tagName+'.'+String(e.className).slice(0,30)+':'+Math.round(e.getBoundingClientRect().right)),sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,title:(document.querySelector('#pageTitle')||{}).textContent,empty:!!document.querySelector('.view.active .empty, .view.active [data-empty]'),loading:!!document.querySelector('.view.active .loading:not([hidden])')}));
  res.push({k,...m,newErr:h.errors.slice(before)});
  await p.screenshot({path:OUT+'/'+String(res.length).padStart(2,'0')+'-'+(it.v+'-'+it.l).replace(/[^a-zA-Z0-9]+/g,'_').slice(0,40)+'.png'});
 }
 const x=await p.evaluate(()=>({xss:window.__xss||null,nav:window.__navErr||null}));
 console.log(JSON.stringify(res.map(r=>[r.k,r.title,r.sw>r.cw+1?'TRÀN '+r.sw:'',(r.over||[]).join('|'),r.newErr.join(';').slice(0,160)].filter(Boolean)),null,0));
 console.log('XSS fired:',JSON.stringify(x));console.log('ERRORS:',h.errors.length);h.errors.slice(0,30).forEach(e=>console.log('  ',e.slice(0,220)));
 console.log('server calls:',[...new Set(h.calls)].join(','));
 await h.browser.close();
})();
