import json, urllib.request
req=urllib.request.Request('http://127.0.0.1:8000/api/v1/auth/login/', data=json.dumps({'email':'smokemember@example.com','password':'Passw0rd!123'}).encode(), headers={'Content-Type':'application/json'})
r=urllib.request.urlopen(req); tok=json.loads(r.read())['access']
h={'Authorization':'Bearer '+tok,'Content-Type':'application/json'}
def get(path):
    req=urllib.request.Request('http://127.0.0.1:8000'+path, headers=h)
    try:
        r=urllib.request.urlopen(req); return r.status, r.read().decode()[:800]
    except Exception as e:
        return getattr(e,'code',None), e.read().decode()[:800] if hasattr(e,'read') else str(e)
def post(path, body):
    req=urllib.request.Request('http://127.0.0.1:8000'+path, data=json.dumps(body).encode(), headers=h)
    try:
        r=urllib.request.urlopen(req); return r.status, r.read().decode()[:1000]
    except Exception as e:
        return getattr(e,'code',None), e.read().decode()[:1000] if hasattr(e,'read') else str(e)
for p in ['/api/v1/games/puzzles/','/api/v1/games/word-search/','/api/v1/games/leaderboard/','/api/v1/attendance/sessions/my-history/']:
    st,body=get(p); print('GET',p,st); print(body[:400])
print('CHECKIN', post('/api/v1/attendance/sessions/check-in/', {'qr_token':'9Q8vAQ-nDbiYoOrePuLX_pTBIx_Q5P9e9Cuk_6KSqIk'}))
# also try with /check_in
print('CHECKIN2', post('/api/v1/attendance/sessions/check_in/', {'qr_token':'9Q8vAQ-nDbiYoOrePuLX_pTBIx_Q5P9e9Cuk_6KSqIk'}))
