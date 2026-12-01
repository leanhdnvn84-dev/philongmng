const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
(async()=>{const [dir,out,a,b,w]=process.argv.slice(2);const files=fs.readdirSync(dir).filter(f=>/^\d/.test(f)).sort().slice(+a,+b);
const html='<body style="margin:0;font:12px sans-serif;display:grid;grid-template-columns:repeat(3,1fr);gap:4px;background:#888">'+files.map(f=>'<div style="background:#fff"><div>'+f+'</div><img style="width:100%" src="file://'+path.resolve(dir,f)+'"></div>').join('')+'</body>';
fs.writeFileSync('m.html',html);const br=await chromium.launch();const p=await br.newPage({viewport:{width:+(w||1800),height:600}});await p.goto('file://'+path.resolve('m.html'));await p.waitForTimeout(500);await p.screenshot({path:out,fullPage:true});await br.close();})();
