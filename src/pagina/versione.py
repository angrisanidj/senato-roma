# Ultimo passo prima di pubblicare (dopo build.py e monta.py): firma ogni file con la sua impronta e scrive il numero di versione.
# - immagini e dati citati in index.html prendono ?v=<impronta>: cambiano indirizzo solo se cambiano davvero
# - il numero della pagina va in index.html e in versione.json: chi ha in memoria una copia vecchia si ricarica da solo
import re,os,json,hashlib
R=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')); P=os.path.join(R,'index.html')
def imp(*f):
    h=hashlib.sha256()
    for x in f: h.update(open(os.path.join(R,x),'rb').read())
    return h.hexdigest()[:8]
s=open(P,encoding='utf8',newline='').read(); n=0
def firma(m):
    global n
    if not os.path.isfile(os.path.join(R,m.group(1))): raise SystemExit('manca '+m.group(1))
    n+=1; return m.group(1)+'?v='+imp(m.group(1))
s=re.sub(r'''(?<=["'(])((?:img|data)/[\w/-]+\.(?:jpg|webp|png|svg|js))(?:\?v=\w+)?(?=["')])''',firma,s)
s,k=re.subn(r"(data/viz-'\+key\+'\.js\?v=)\w+",lambda m:m.group(1)+imp('data/viz-d.js','data/viz-m.js'),s); assert k==1
s,k=re.subn(r"var V='\w+',K='agg'","var V='0',K='agg'",s); assert k==1
v=hashlib.sha256(s.encode()).hexdigest()[:10]
s=s.replace("var V='0',K='agg'","var V='"+v+"',K='agg'")
open(P,'w',encoding='utf8',newline='').write(s); open(os.path.join(R,'versione.json'),'w',newline='').write(json.dumps({'v':v})+'\n')
print('versione',v,'-',n,'file firmati')
