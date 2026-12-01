import re,sys,json,subprocess,collections
src=open('/home/user/philongmng/versions/R73-lich-su/Index.html',encoding='utf-8').read()
scripts=re.findall(r'<script(?![^>]*src)[^>]*>(.*?)</script>',src,re.S)
open('client.js','w').write('\n;\n'.join(scripts))
print('script blocks',len(scripts),'js chars',sum(map(len,scripts)))
r=subprocess.run(['node','--check','client.js'],capture_output=True,text=True);print('client syntax:',r.returncode,r.stderr[:300])
r=subprocess.run(['node','--check','--input-type=commonjs','-'],input=open('/home/user/philongmng/versions/R73-lich-su/Code.gs').read(),capture_output=True,text=True);print('Code.gs syntax:',r.returncode,r.stderr[:300])
js='\n'.join(scripts)
names=re.findall(r'(?<![\w.$])function\s+([A-Za-z_$][\w$]*)\s*\(',js)
c=collections.Counter(names);d={k:v for k,v in c.items() if v>1}
print('client functions',len(names),'duplicate names:',d)
gs=open('/home/user/philongmng/versions/R73-lich-su/Code.gs').read()
gn=re.findall(r'^function\s+([\w$]+)',gs,re.M);gc=collections.Counter(gn);print('server functions',len(gn),'dup:',{k:v for k,v in gc.items() if v>1})
# unused server private fns
for n in sorted(set(gn)):
    if gs.count(n)==1: print('  server fn never referenced:',n)
# unused client fns
un=[n for n in set(names) if len(re.findall(r'\b'+re.escape(n)+r'\b',js))==1]
print('client fns defined but never referenced:',len(un),sorted(un)[:60])
html=re.sub(r'<script.*?</script>','',src,flags=re.S);html=re.sub(r'<style.*?</style>','',html,flags=re.S)
ids=re.findall(r'\bid="([^"]+)"',html);ic=collections.Counter(ids);print('static ids',len(ids),'dup ids:',{k:v for k,v in ic.items() if v>1})
css='\n'.join(re.findall(r'<style[^>]*>(.*?)</style>',src,re.S));print('css chars',len(css),'style blocks',len(re.findall(r'<style',src)))
rules=re.findall(r'([^{}@]+)\{([^{}]*)\}',css);sel=collections.Counter(s.strip() for s,_ in rules)
print('css rules',len(rules),'selectors repeated >=3:',sum(1 for k,v in sel.items() if v>=3),'top:',sel.most_common(8))
print('!important count',css.count('!important'))
print('z-index values',sorted(set(int(x) for x in re.findall(r'z-index:\s*(\d+)',css)))[-12:])
print('inline style attrs in markup',len(re.findall(r'style="',html)))
print('console.log in client',js.count('console.log'))
print('alert(/confirm( in client',len(re.findall(r'\balert\(',js)),len(re.findall(r'\bconfirm\(',js)))
print('setTimeout/setInterval',js.count('setTimeout('),js.count('setInterval('))
print('img without alt',len(re.findall(r'<img(?![^>]*\balt=)[^>]*>',src)))
print('button without type in markup',len(re.findall(r'<button(?![^>]*\btype=)[^>]*>',html)))
print('inputs w/o label/aria (approx)',len(re.findall(r'<input(?![^>]*(aria-label|type="hidden"|type="file"|hidden))[^>]*>',html)))
print('largest single lines',sorted((len(l),i+1) for i,l in enumerate(src.split('\n')))[-5:])
print('data: URI bytes',sum(len(m) for m in re.findall(r'data:image/[^"\')]+',src)))
# Tách hàm formFreeClean cho ffc-test.js
i=js.index('function formFreeClean(');k=js.index('{',i);depth=0
while True:
    depth+=js[k]=='{';depth-=js[k]=='}'
    if js[k]=='}' and depth==0:break
    k+=1
open('ffc.js','w').write(js[i:k+1])
