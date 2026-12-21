# Inserisce src/pagina/v8.css in index.html (tra i due segnaposto): si rilancia ogni volta che il foglio cambia.
import re,os
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'); P=os.path.join(R,'index.html')
s=open(P,encoding='utf8',newline='').read(); css=open(os.path.join(R,'src','pagina','v8.css'),encoding='utf8').read().replace('@R','#fg-senato-44#fg-senato-44')
css=re.sub(r'/\*.*?\*/\n?','',css,flags=re.S); css='\r\n'.join(l.strip() for l in css.splitlines() if l.strip())
a,b='<style id="fg-v8">','</style><!--/fg-v8-->'
if a in s: i=s.index(a); j=s.index(b)+len(b)
else: i=j=s.index('<svg class="fg-defs"')
s=s[:i]+a+'\r\n'+css+'\r\n'+b+('\r\n' if i==j else '')+s[j:]
open(P,'w',encoding='utf8',newline='').write(s); print('foglio v8',len(css),'byte')
