import sys, time, json, re
sys.path.insert(0, sys.argv[1]); from steam import *
def clean(s):
    s=re.sub(r'\[/?(b|i|u|h\d|list|olist|\*|p|table|tr|td|th|strike|spoiler|quote|code|hr|noparse)[^\]]*\]','\n',s)
    s=re.sub(r'\[url=[^\]]*\]|\[/url\]|\[img[^\]]*\].*?\[/img\]|\{STEAM_CLAN_IMAGE\}[^\s]*|\[video[^\]]*\].*?\[/video\]|\[previewyoutube[^\]]*\].*?\[/previewyoutube\]','',s)
    return s
for appid,pref in ((2868840,'ST'),(1363080,'ML')):
    ns=news(appid,200)
    lo,hi=time.mktime((2026,1,1,0,0,0,0,0,0)),time.mktime((2026,10,1,0,0,0,0,0,0))
    ns=[n for n in ns if lo<=n['date']<hi]
    tickets=[]; seen=set()
    for n in sorted(ns,key=lambda n:n['date']):
        t=n['title']; d=time.strftime('%Y-%m-%d',time.gmtime(n['date']))
        planned=bool(re.search(r'preview|development news|roadmap|upcoming|coming|known issue',t,re.I))
        patch=bool(re.search(r'patch|update|hotfix|v\d',t,re.I)) and not planned
        if not (planned or patch): continue
        beta=bool(re.search(r'beta',t,re.I))
        # join wrapped fragments: lines produced by tags; merge lines that don't end in punctuation with short next lines
        lines=[l.strip(' -•\t') for l in clean(n['contents']).split('\n')]
        buf=[]; out=[]
        for l in lines:
            if not l: 
                if buf: out.append(' '.join(buf)); buf=[]
                continue
            buf.append(l)
            if re.search(r'[.!?:)]$',l) or len(' '.join(buf).split())>25: out.append(' '.join(buf)); buf=[]
        if buf: out.append(' '.join(buf))
        for l in out:
            w=len(l.split())
            if w<4 or w>60: continue
            k=l.lower()
            if k in seen: continue
            seen.add(k)
            tickets.append({'key':f'{pref}-{len(tickets)+1}','summary':l,'status':'Planned' if planned else 'Done','source':t[:80],'date':d,'branch':'beta' if beta else ('announcement' if planned else 'main')})
    json.dump(tickets,open(f'{sys.argv[1]}/backlog_{pref}.json','w'),indent=0)
    print(pref,len(ns),'posts',len(tickets),'tickets', sum(len(x['summary']) for x in tickets),'chars', sum(x['status']=='Planned' for x in tickets),'planned')
