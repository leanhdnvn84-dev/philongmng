// Giả lập tối thiểu các dịch vụ Apps Script để chạy Code.gs trong Node (chỉ phục vụ kiểm thử).
const crypto=require('crypto'),vm=require('vm'),fs=require('fs');
function pad(n){return String(n).padStart(2,'0');}
function fmtDate(d,f){if(Object.prototype.toString.call(d)!=="[object Date]")return String(d);f=f||'dd/MM/yyyy HH:mm:ss';
 return f.replace('yyyy',d.getFullYear()).replace('MM',pad(d.getMonth()+1)).replace('dd',pad(d.getDate())).replace('HH',pad(d.getHours())).replace('mm',pad(d.getMinutes())).replace('ss',pad(d.getSeconds()));}
const isD=v=>Object.prototype.toString.call(v)==="[object Date]";
function display(v,f){if(v==null)return '';if(isD(v))return fmtDate(v,f&&f!=='@'?f:'dd/MM/yyyy HH:mm:ss');if(typeof v==='string'&&/^[=+]/.test(v)&&f!=='@')return '#FORMULA:'+v;return String(v);}
class Sheet{constructor(name){this.name=name;this.cells=[];this.fmt={};this.formulaHits=[];}
 getName(){return this.name;} getLastRow(){let n=this.cells.length;while(n>0&&!(this.cells[n-1]||[]).some(v=>v!==''&&v!=null))n--;return n;}
 getLastColumn(){return Math.max(0,...this.cells.map(r=>{let n=(r||[]).length;while(n>0&&(r[n-1]===''||r[n-1]==null))n--;return n;}));}
 getMaxRows(){return Math.max(1000,this.cells.length);} getMaxColumns(){return Math.max(26,this.getLastColumn());}
 getRange(r,c,nr,nc){return new Range(this,r,c,nr||1,nc||1);} getDataRange(){return new Range(this,1,1,Math.max(1,this.getLastRow()),Math.max(1,this.getLastColumn()));}
 getRangeList(list){const self=this;const rs=list.map(a=>{const m=a.match(/^([A-Z]+)(\d+)$/);let c=0;for(const ch of m[1])c=c*26+ch.charCodeAt(0)-64;return new Range(self,+m[2],c,1,1);});return {setNumberFormat(f){rs.forEach(r=>r.setNumberFormat(f));return this;}};}
 appendRow(vals){const r=this.getLastRow()+1;new Range(this,r,1,1,vals.length).setValues([vals]);return this;}
 deleteRow(n){this.cells.splice(n-1,1);} deleteRows(s,c){this.cells.splice(s-1,c);}
 setFrozenRows(){return this;} insertColumnsAfter(){return this;} setColumnWidth(){return this;} autoResizeColumns(){return this;} hideColumns(){return this;}
 createTextFinder(text){const self=this;let entire=false;return {matchEntireCell(b){entire=b;return this;},findAll(){const out=[];self.cells.forEach((row,i)=>(row||[]).forEach((v,j)=>{const s=display(v);if(entire?s===String(text):s.indexOf(text)!==-1)out.push(new Range(self,i+1,j+1,1,1));}));return out;},findNext(){return this.findAll()[0]||null;}};}
 sort(){return this;} getSheetId(){return 1;} getParent(){return null;}
}
class Range{constructor(s,r,c,nr,nc){if(r<1||c<1||nr<1||nc<1)throw new Error('Range invalid '+[r,c,nr,nc]);Object.assign(this,{s,r,c,nr,nc});}
 _each(fn){for(let i=0;i<this.nr;i++)for(let j=0;j<this.nc;j++)fn(this.r+i-1,this.c+j-1,i,j);}
 getValues(){const out=[];for(let i=0;i<this.nr;i++){const row=[];for(let j=0;j<this.nc;j++){const v=(this.s.cells[this.r+i-1]||[])[this.c+j-1];row.push(v==null?'':v);}out.push(row);}return out;}
 getDisplayValues(){const out=[];for(let i=0;i<this.nr;i++){const row=[];for(let j=0;j<this.nc;j++){const R=this.r+i-1,C=this.c+j-1;row.push(display((this.s.cells[R]||[])[C],this.s.fmt[R+','+C]));}out.push(row);}return out;}
 getValue(){return this.getValues()[0][0];} getDisplayValue(){return this.getDisplayValues()[0][0];}
 setValues(v){if(v.length!==this.nr||v[0].length!==this.nc)throw new Error('setValues dims '+v.length+'x'+v[0].length+' vs '+this.nr+'x'+this.nc);this._each((R,C,i,j)=>{this.s.cells[R]=this.s.cells[R]||[];const val=v[i][j];if(typeof val==='string'&&/^[=+]/.test(val)&&this.s.fmt[R+','+C]!=='@')this.s.formulaHits.push(val);this.s.cells[R][C]=val;});return this;}
 setValue(v){return this.setValues([[v]]);} setNumberFormat(f){this._each((R,C)=>{this.s.fmt[R+','+C]=f;});return this;} setNumberFormats(){return this;}
 getFormulas(){return this.getValues().map(r=>r.map(v=>typeof v==="string"&&v[0]==="="?v:""));} getRow(){return this.r;} getColumn(){return this.c;} getNumRows(){return this.nr;} getNumColumns(){return this.nc;} getA1Notation(){return 'X';}
 setDataValidation(){return this;} clearContent(){this._each((R,C)=>{if(this.s.cells[R])this.s.cells[R][C]='';});return this;} setFontWeight(){return this;} setBackground(){return this;} setWrap(){return this;}
}
class Spreadsheet{constructor(){this.sheets={};} getSheetByName(n){return this.sheets[n]||null;} insertSheet(n){if(this.sheets[n])throw new Error('exists');return this.sheets[n]=new Sheet(n);} getSheets(){return Object.values(this.sheets);} getName(){return 'MOCK';} getId(){return 'SSID';}}
function makeEnv(opts){opts=opts||{};
 const ss=new Spreadsheet(),props={},cache={},drive={files:{},folders:{}},mails=[],logs=[];let uuid=0,active=opts.active||'',effective='owner@x';
 const props$={getProperty:k=>k in props?props[k]:null,setProperty:(k,v)=>{props[k]=String(v);return props$;},deleteProperty:k=>{delete props[k];return props$;},getProperties:()=>Object.assign({},props),setProperties:o=>{Object.assign(props,o);return props$;}};
 function blob(data,type,name){let bytes=Array.isArray(data)?data:Buffer.from(String(data==null?'':data),'utf8');bytes=Array.from(bytes).map(b=>b>127?b-256:b);const B={_b:bytes,_t:type||'',_n:name||'',getBytes:()=>B._b,getDataAsString:()=>Buffer.from(B._b.map(b=>b&255)).toString('utf8'),getContentType:()=>B._t,getName:()=>B._n,setName(n){B._n=n;return B;},getAs(t){return blob(B._b,t,B._n);}};return B;}
 function file(b,folder){const id='F'+(++uuid)+'xxxxxxxxxxxxxxxxxx';const f={id,b,folder,sharing:null,getId:()=>id,getUrl:()=>'https://drive/'+id,getName:()=>b.getName(),getBlob:()=>b,getMimeType:()=>b.getContentType(),getSize:()=>b.getBytes().length,getThumbnail:()=>b,setSharing(a,p){f.sharing=a;return f;}};drive.files[id]=f;return f;}
 function folder(name){const id='D'+(++uuid)+'xxxxxxxxxxxxxxxxxx',sub={};const fo={id,getId:()=>id,getName:()=>name,createFile:b=>file(b,fo),createFolder:n=>{return sub[n]=folder(n);},getFoldersByName:n=>{let used=false;return {hasNext:()=>!used&&!!sub[n],next:()=>{used=true;return sub[n];}};}};drive.folders[id]=fo;return fo;}
 const G={
  SpreadsheetApp:{openById:()=>ss,flush(){},newDataValidation:()=>{const b={requireValueInList:()=>b,setAllowInvalid:()=>b,build:()=>({})};return b;},DataValidationCriteria:{}},
  PropertiesService:{getScriptProperties:()=>props$},
  CacheService:{getScriptCache:()=>({get:k=>cache[k]||null,getAll:ks=>{const o={};ks.forEach(k=>{if(k in cache)o[k]=cache[k];});return o;},put:(k,v)=>{cache[k]=v;},putAll:o=>Object.assign(cache,o),remove:k=>{delete cache[k];},removeAll:ks=>ks.forEach(k=>delete cache[k])})},
  LockService:{getScriptLock:()=>({waitLock(){},tryLock:()=>true,releaseLock(){}})},
  Utilities:{getUuid:()=>crypto.randomUUID(),computeHmacSha256Signature:(v,k)=>Array.from(crypto.createHmac('sha256',Buffer.from(k.map(b=>b&255))).update(Buffer.from(v.map(b=>b&255))).digest()).map(b=>b>127?b-256:b),
   base64Encode:b=>Buffer.from(b.map(x=>x&255)).toString('base64'),base64Decode:s=>Array.from(Buffer.from(s,'base64')).map(b=>b>127?b-256:b),newBlob:blob,formatDate:(d,tz,f)=>fmtDate(d,f)},
  Session:{getActiveUser:()=>({getEmail:()=>active}),getEffectiveUser:()=>({getEmail:()=>effective}),getScriptTimeZone:()=>'Asia/Ho_Chi_Minh'},
  Logger:{log:m=>logs.push(String(m))}, console:{log:m=>logs.push(String(m)),warn(){},error(){}},
  MailApp:{sendEmail:o=>mails.push(o)},
  ScriptApp:{getProjectTriggers:()=>[],newTrigger:()=>{const t={timeBased:()=>t,everyDays:()=>t,atHour:()=>t,onMonthDay:()=>t,create:()=>t};return t;},deleteTrigger(){}},
  DriveApp:{Access:{ANYONE_WITH_LINK:'ANYONE_WITH_LINK'},Permission:{VIEW:'VIEW'},createFolder:n=>folder(n),getFolderById:id=>{if(!drive.folders[id])throw new Error('no folder');return drive.folders[id];},getFileById:id=>{if(!drive.files[id])throw new Error('no file');return drive.files[id];}},
  HtmlService:{XFrameOptionsMode:{ALLOWALL:1},createTemplateFromFile:()=>({evaluate:()=>({setTitle(){return this;},setXFrameOptionsMode(){return this;}})})}
 };
 const ctx=vm.createContext(Object.assign({},G));
 vm.runInContext(fs.readFileSync(opts.code||'/home/user/philongmng/versions/R73-lich-su/Code.gs','utf8')+'\n;this.__exports={};',ctx,{filename:'Code.gs'});
 return {ctx,ss,props,drive,mails,logs,setActive:v=>{active=v;},addFile:(name,type,content)=>file(blob(content,type,name),null),
  run:(fn,...a)=>{const r=ctx[fn](...a);return JSON.parse(JSON.stringify(r===undefined?null:r));}};
}
module.exports={makeEnv,fmtDate};
