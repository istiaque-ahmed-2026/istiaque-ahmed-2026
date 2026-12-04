"""Refresh public profile graphics from GitHub's API, using only the standard library."""
import json
import os
from collections import Counter
from datetime import datetime, timezone, timedelta
from html import escape
from pathlib import Path
from urllib.request import Request, urlopen

ASSETS = Path(__file__).resolve().parents[1] / 'assets'
CYAN, GREEN, VIOLET = '#39e5ff', '#68f6c0', '#a083ff'


def query(document, variables):
    body = json.dumps({'query': document, 'variables': variables}).encode()
    request = Request('https://api.github.com/graphql', data=body, headers={
        'Authorization': 'Bearer ' + os.environ['GH_TOKEN'], 'Content-Type': 'application/json'})
    with urlopen(request, timeout=45) as response:
        result = json.load(response)
    if result.get('errors'):
        raise RuntimeError(result['errors'])
    return result['data']['user']


def fetch():
    now = datetime.now(timezone.utc)
    start = (now - timedelta(days=364)).replace(hour=0, minute=0, second=0, microsecond=0)
    owner = os.environ['GITHUB_REPOSITORY_OWNER']
    info = query('''query($owner:String!,$start:DateTime!,$end:DateTime!){
      user(login:$owner){contributionsCollection(from:$start,to:$end){
        totalCommitContributions contributionCalendar{weeks{contributionDays{date contributionCount weekday}}}
      }}}''', {'owner':owner,'start':start.isoformat(),'end':now.isoformat()})['contributionsCollection']
    days = [d for w in info['contributionCalendar']['weeks'] for d in w['contributionDays']
            if start.date().isoformat() <= d['date'] <= now.date().isoformat()]
    repos = []
    cursor = None
    while True:
        page = query('''query($owner:String!,$after:String){user(login:$owner){
          repositories(first:25,after:$after,ownerAffiliations:[OWNER],privacy:PUBLIC){
            nodes{name isFork stargazerCount languages(first:100){totalCount edges{size node{name}}}}
            pageInfo{hasNextPage endCursor}}}}''', {'owner':owner,'after':cursor})['repositories']
        repos.extend(page['nodes'])
        if not page['pageInfo']['hasNextPage']:
            break
        cursor = page['pageInfo']['endCursor']
    return days, info['totalCommitContributions'], repos


def text(x,y,value,size=17,color='#eff5ff'):
    return f'<text x="{x}" y="{y}" fill="{color}" font-size="{size}" font-family="DejaVu Sans,sans-serif">{escape(str(value))}</text>'


def panel(height, heading, title, body):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 {height}" role="img"><title>{title}</title>'
            f'<rect width="840" height="{height}" rx="16" fill="#0c1829"/>'
            + text(32,38,heading,14,CYAN)+text(32,80,title,32)+body+'</svg>')


def graphics(days, commits, repos):
    counts = [d['contributionCount'] for d in days]
    current = best = previous = 0
    for count in counts:
        previous, current = current, current+1 if count else 0
        best = max(best,current)
    if counts[-1] == 0:
        current = previous
    metrics = [(commits,'Commit contributions'),(len(repos),'Public repositories'),(sum(counts),'Contributions'),
               (current,'Current streak · days'),(best,'Longest streak · days'),(sum(r['stargazerCount'] for r in repos),'Public repository stars')]
    body = text(32,114,days[0]['date']+' to '+days[-1]['date']+' UTC • Streaks within this window',15)
    for i,(value,label) in enumerate(metrics):
        x,y=32+(i%3)*268,158+(i//3)*69
        body+=text(x,y,value,29,CYAN)+text(x,y+23,label,16)
    body+=text(32,286,'Language bytes • public, non-fork repositories',19)
    languages=Counter()
    for repo in repos:
        if not repo['isFork']:
            entries=repo['languages']
            if entries['totalCount']>len(entries['edges']):
                raise ValueError('Language pagination required for '+repo['name'])
            for edge in entries['edges']:
                languages[edge['node']['name']]+=edge['size']
    y=318
    for name,size in languages.most_common(5):
        share=size/sum(languages.values())
        body+=text(32,y,name,16)+f'<rect x="250" y="{y-12}" width="{430*share:.2f}" height="10" rx="4" fill="{VIOLET}"/>'+text(714,y,f'{share:.1%}',16)
        y+=28
    if not languages:
        body+=text(32,y,'No language bytes reported.',16)
        y+=28
    analytics=panel(y+20,'07  /  DEVELOPER.ANALYTICS','Engineering Activity',body)
    body=text(32,118,'Daily contributions • height shows relative activity',17)
    peak=max(1,max(counts))
    points=[]
    weekly=[]
    for i,d in enumerate(days):
        week,day=divmod(i+days[0]['weekday'],7)
        x,y=105+week*12-day*10,155+week*1.05+day*7
        n=d['contributionCount']
        h=2+30*(n/peak)**0.55
        body+=f'<path d="M{x} {y-h}l11 2 -9 5 -11 -2z" fill="{(GREEN if n else "#264056")}"/><path d="M{x-9} {y-h+7}l11 -5v{h}l-11 5z" fill="{("#249585" if n else "#182e41")}"/>'
        if week==len(weekly):
            weekly.append(0)
        weekly[week]+=n
        gx,gy=35+week*14.4,324+day*10
        body+=f'<rect x="{gx:.1f}" y="{gy}" width="11" height="8" rx="2" fill="{(GREEN if n else "#203348")}"/>'
        if n:
            points.append(f'{gx+5:.1f},{gy+4}')
    body+=text(32,304,'Contribution snake • visits active dates in order',17)
    if len(points)>1:
        route='M'+' L'.join(points)
        body+=f'<style>@media(prefers-reduced-motion:no-preference){{.snake{{animation:travel 22s linear infinite}}@keyframes travel{{to{{stroke-dashoffset:-100}}}}}}</style><path class="snake" d="{route}" pathLength="100" stroke-dasharray="2 98" stroke="{VIOLET}" stroke-width="4" fill="none" stroke-linecap="round"/>'
    body+=text(32,432,'Weekly contribution totals',17)
    top=max(1,max(weekly))
    pts=' '.join(f'{35+i*14.4:.1f},{505-55*n/top:.1f}' for i,n in enumerate(weekly))
    body+=f'<polyline points="{pts}" fill="none" stroke="{CYAN}" stroke-width="3"/>'
    body+=text(32,538,days[0]['date'],14)+text(700,538,days[-1]['date'],14)
    return analytics,panel(558,'08  /  CONTRIBUTION.MATRIX','Building in Three Dimensions',body)


if __name__=='__main__':
    for name,svg in zip(('analytics','matrix'),graphics(*fetch())):
        (ASSETS/(name+'.svg')).write_text(svg)
