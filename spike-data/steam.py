import ssl, json, urllib.request, urllib.parse, time, re, sys
CTX=ssl.create_default_context(cafile="/etc/ssl/cert.pem")
API="https://api.steampowered.com/IUserReviewsService/GetAppReviews/v1/"
def get(url):
    for i in range(5):
        try:
            with urllib.request.urlopen(url, timeout=30, context=CTX) as r: return json.load(r)
        except Exception as e:
            time.sleep(2*(i+1))
    raise RuntimeError(url)
def reviews(appid, start, end, review_type=0, maxn=400):
    out, cur = [], "*"
    while len(out) < maxn:
        q = dict(appid=appid, filter=1, num_per_page=100, review_type=review_type, purchase_type=1,
                 date_range_start=int(start), date_range_end=int(end), cursor=cur, languages=["english"])
        d = get(API+"?"+urllib.parse.urlencode({"input_json": json.dumps(q)}))["response"]
        rs = d.get("reviews", [])
        if not rs: break
        out += rs; nc = d.get("cursor")
        if not nc or nc == cur: break
        cur = nc; time.sleep(0.5)
    return out
def summary(appid, start, end):
    q = dict(appid=appid, filter=1, num_per_page=1, purchase_type=1, date_range_start=int(start), date_range_end=int(end), languages=["english"])
    return get(API+"?"+urllib.parse.urlencode({"input_json": json.dumps(q)}))["response"]["query_summary"]
def news(appid, n=40):
    u=f"https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid={appid}&count={n}&feeds=steam_community_announcements&maxlength=0"
    return get(u)["appnews"]["newsitems"]
