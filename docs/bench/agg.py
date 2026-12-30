import json,glob,re,statistics as st
rows={}
for t in ['playwright','e2e']:
  for c in ['label','field']:
    for n in (1,2,3):
      p=f'out/{t}-{c}-{n}'; first=None; r=None; calls=0
      for l in open(p+'.jsonl'):
        d=json.loads(l)
        if d['type']=='user' and isinstance(d['message']['content'],list):
          for x in d['message']['content']:
            if isinstance(x,dict) and x.get('type')=='tool_result':
              s=x.get('content'); s=s if isinstance(s,str) else ' '.join(y.get('text','') for y in s)
              m=re.findall(r'(?:Tests\s+.*(?:passed|failed).*|^\s*\d+ (?:passed|failed).*)',s,re.M)
              if m and first is None and re.search(r'npm|playwright|e2e|passed|failed',s): first=' / '.join(a.strip() for a in m)
        if d['type']=='result': r=d
      u=r['modelUsage'].values()
      tok=sum(v[k] for v in u for k in ('inputTokens','cacheCreationInputTokens','cacheReadInputTokens','outputTokens'))
      ai=[json.load(open(f))['run']['usage'] for f in sorted(glob.glob(p+'-report-*.json'))]
      at=sum(a.get('modelTokens',0) for a in ai); ac=sum(a.get('estimatedCostUsd',0) for a in ai)
      diff=open(p+'.diff').read(); files=re.findall(r'^\+\+\+ b/(.*)',diff,re.M)
      print(f"{t:10} {c:5} {n} claude {tok:7} ${r['total_cost_usd']:.3f} {r['duration_ms']/1000:4.0f}s turns {r['num_turns']:2} {r['subtype']} | ai {at:7} ${ac:.3f} runs {len(ai)} | total {tok+at:7} ${r['total_cost_usd']+ac:.3f} | first: {first} | {files} | emg={'緊急' in diff} {open(p+'.check').read().split()[0]}")
      rows.setdefault((t,c),[]).append((tok,at,tok+at,r['total_cost_usd']+ac,r['duration_ms']/1000,r['total_cost_usd']))
for k,v in rows.items():
  print(k,'mean claude %d ai %d total %d (min %d max %d) cost %.3f time %.0f'%(*(st.mean(a[i] for a in v) for i in (0,1,2)),min(a[2] for a in v),max(a[2] for a in v),st.mean(a[3] for a in v),st.mean(a[4] for a in v)))
