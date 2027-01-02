import requests, json, base64, zlib, time, os, re
os.makedirs('saida', exist_ok=True); UA={'user-agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36'}
def g(nome,u,h=None,p=None,t=40):
    try:
        r=requests.get(u,headers=dict(UA,**(h or {})),params=p,timeout=t); print(nome,r.status_code,len(r.content),r.headers.get('content-type')); return r
    except Exception as e: print(nome,'ERRO',str(e)[:160]); return None
# LG
h={'x-device-country':'BR','x-device-language':'pt','accept':'application/json, text/plain, */*','referer':'https://channel-lineup.lgchannels.com/','origin':'https://channel-lineup.lgchannels.com'}
r=g('lg','https://api.lgchannels.com/api/v1.0/schedulelist',h)
if r is not None and r.ok:
    try: d=r.json()
    except Exception:
        try: d=json.loads(zlib.decompress(base64.b64decode(r.text)))
        except Exception as e: d=None; print(r.text[:300],e)
    if d: json.dump(d,open('saida/lg.json','w'),ensure_ascii=False); print('lg chaves',list(d)[:10])
# TCL, o site tcltv.plus
p={'device_type':'web','device_model':'web','app_version':'1.0','country_code':'BR','state_code':'SP','userId':'zapeia','device_id':'zapeia'}
r=g('tcl livetab','https://gateway-prod.ideonow.com/api/metadata/v2/livetab',{'origin':'https://tcltv.plus','referer':'https://tcltv.plus/'},p)
if r is not None: print(r.text[:400])
if r is not None and r.ok:
    from datetime import datetime,timedelta,timezone
    n=datetime.now(timezone.utc); out=[]
    for e in (r.json().get('lines') or []):
        q=g('tcl '+str(e.get('name')),'https://gateway-prod.ideonow.com/api/metadata/v1/epg/programlist/by/category',{'origin':'https://tcltv.plus','referer':'https://tcltv.plus/'},dict(p,category_id=e['id'],start=(n-timedelta(hours=4)).strftime('%Y-%m-%dT%H:%M:%SZ'),end=(n+timedelta(hours=30)).strftime('%Y-%m-%dT%H:%M:%SZ')))
        if q is not None and q.ok: out.append(q.json())
    json.dump(out,open('saida/tcl.json','w'),ensure_ascii=False)
# imagens
for s in ('420_236','640_360','1280_720','1920_1080','854_480'):
    g('img '+s,f'https://www.clarotvmais.com.br/images_epg/{s}/00000000116239_epg.jpg')
g('wsrv claro','https://wsrv.nl/?url=www.clarotvmais.com.br/images_epg/420_236/00000000116239_epg.jpg&w=400&output=webp')
# claro e vivo direto
q='id_cidade:1&rows=5'
g('claro api','https://programacao.claro.com.br/gatekeeper/exibicao/select?q='+q+'&wt=json')
r=g('clarotv+','https://www.clarotvmais.com.br/avsclient/1.2/epg/livechannels?types=&channelIds=&startTime=&endTime=&location=SAO%20PAULO,AMAZONAS&channel=PCTV'); 
if r is not None and r.ok: open('saida/claromais.json','w').write(r.text)
r=g('vivo canais','https://contentapi-br.cdn.telefonica.com/25/default/pt-BR/contents/all?ca_deviceTypes=401&contentTypes=LCH&ca_active=true&ca_requiresPin=false&fields=Pid,Name,ChannelNumber,CallLetter&orderBy=contentOrder&offset=0&limit=1000')
if r is not None and r.ok: open('saida/vivo.json','w').write(r.text)
# mi.tv
dia=time.strftime('%Y-%m-%d')
for c in ('rede-minas','tve-rs','tv-a-critica','rbatv','sic-tv','globo-brasilia','amazon-sat'):
    r=g('mi.tv '+c,f'https://mi.tv/br/async/channel/{c}/{dia}/0')
    if r is not None and r.ok: open(f'saida/mi-{c}.html','w').write(r.text); print(re.findall(r'<h2>\s*(.*?)\s*</h2>',r.text,re.S)[:3])
r=g('mi.tv robots','https://mi.tv/robots.txt'); print(r.text[:600] if r is not None else '')
r=g('mi.tv mapa','https://mi.tv/br/sitemap'); 
if r is not None and r.ok: open('saida/mi-mapa.html','w').write(r.text)
g('ufop','https://app.tvufop.com.br/'); g('tvbrasil','https://tvbrasil.ebc.com.br/programacao')
r=g('epgshare BR','https://epgshare01.online/epgshare01/epg_ripper_BR1.xml.gz',t=90)
if r is not None and r.ok: open('saida/epgshare-br.xml.gz','wb').write(r.content)
r=g('epgontv','http://epgontvhdbr.com/',t=90)
