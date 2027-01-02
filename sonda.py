import requests, json, os, re
os.makedirs('saida', exist_ok=True); UA={'user-agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36'}
def g(nome,u,h=None,p=None,t=60):
    try:
        r=requests.get(u,headers=dict(UA,**(h or {})),params=p,timeout=t); print(nome,r.status_code,len(r.content),r.headers.get('content-type')); return r
    except Exception as e: print(nome,'ERRO',str(e)[:160]); return None
for s in ('https://programacao.claro.com.br/robots.txt','https://www.claro.com.br/robots.txt','https://www.clarotvmais.com.br/robots.txt','https://contentapi-br.cdn.telefonica.com/robots.txt','https://tvbrasil.ebc.com.br/robots.txt','https://redeglobo.globo.com/robots.txt','https://redeminas.tv/robots.txt'):
    r=g('robots '+s,s)
    if r is not None and r.ok: print(r.text[:500])
B='https://programacao.claro.com.br/gatekeeper/'
r=g('todos canais',B+'canal/select?q=*:*&rows=60000&wt=json&fl=id_canal+st_canal+cn_canal+nome+id_cidade')
if r is not None and r.ok: open('saida/claro-canais.json','w').write(r.text)
for e in ('cidade','cidades','localidade'):
    r=g('cidades '+e,B+e+'/select?q=*:*&rows=5000&wt=json')
    if r is not None and r.ok: open(f'saida/claro-{e}.json','w').write(r.text); print(r.text[:300])
L='https://www.clarotvmais.com.br/avsclient/1.2/epg/livechannels'
for loc in ('BRASILIA,DISTRITO FEDERAL','BELO HORIZONTE,MINAS GERAIS','MANAUS,AMAZONAS','PORTO ALEGRE,RIO GRANDE DO SUL','SALVADOR,BAHIA'):
    r=g('mais '+loc,L,None,{'types':'','channelIds':'','startTime':'','endTime':'','location':loc,'channel':'PCTV'})
    if r is not None and r.ok:
        try: print([c['name'] for c in r.json()['response']['liveChannels']][:14])
        except Exception as e: print(e)
r=g('mi pagina','https://mi.tv/br/canais/rede-minas'); 
if r is not None and r.ok: open('saida/mi-pag.html','w').write(r.text)
r=g('globo df','https://redeglobo.globo.com/df/tvglobodf/programacao/'); 
if r is not None and r.ok: open('saida/globo-df.html','w').write(r.text)
