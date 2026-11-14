import sys, time, json, re, random
sys.path.insert(0, sys.argv[1]); from steam import *
D=86400; A=1363080; random.seed(7)
news=json.load(open(sys.argv[1]+'/news_1363080.json'))
targets=['Major Update #6','Major Update #7','Major Update #8']
pick={}
for n in news:
    for t in targets:
        if n['title'].startswith(t): pick[t]=n
def clean(s):
    s=re.sub(r'\[/?(b|i|u|h\d|list|olist|\*|p|table|tr|td|th|strike|spoiler|quote|code|hr|noparse)[^\]]*\]','\n',s)
    s=re.sub(r'\[url=[^\]]*\]|\[/url\]|\[img[^\]]*\].*?\[/img\]|\{STEAM_CLAN_IMAGE\}[^\s]*','',s)
    return re.sub(r'\n\s*\n+','\n',s).strip()
patches=[]; items=[]; key=[]
for t in targets:
    n=pick[t]; P=n['date']
    patches.append({'version':t,'title':n['title'],'released':time.strftime('%Y-%m-%d',time.gmtime(P)),'notes':clean(n['contents'])})
    post=[r for r in reviews(A,P,P+14*D,review_type=2,maxn=500) if len(r['review'].split())>=5]
    pre=[r for r in reviews(A,P-14*D,P-1,review_type=2,maxn=500) if len(r['review'].split())>=5]
    print(t, 'post',len(post),'pre',len(pre), flush=True)
    for grp,src,k,shift in (('post',post,35,0),('control',pre,15,14*D)):
        for r in random.sample(src,min(k,len(src))):
            rid=r['recommendationid']; shown=r['timestamp_created']+shift
            items.append({'id':rid,'date':time.strftime('%Y-%m-%d',time.gmtime(shown)),'playtime_h':round(r['author']['playtime_at_review']/60,1),'review':r['review'][:2500]})
            key.append({'id':rid,'group':grp,'window_patch':t,'true_date':time.strftime('%Y-%m-%d',time.gmtime(r['timestamp_created']))})
random.shuffle(items)
json.dump(patches,open(sys.argv[1]+'/ml_patches.json','w'),indent=1)
json.dump(items,open(sys.argv[1]+'/ml_reviews_blind.json','w'),indent=1)
json.dump(key,open(sys.argv[1]+'/ml_answer_key.json','w'),indent=1)
print(len(items),'reviews;', [ (p['version'],len(p['notes'])) for p in patches])
