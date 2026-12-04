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
    if not days:
        raise ValueError('No contribution calendar returned')
    days = sorted(days, key=lambda d: d['date'])
    counts = [d['contributionCount'] for d in days]
    languages = Counter()
    for repo in repos:
        if not repo['isFork']:
            entries = repo['languages']
            if entries['totalCount'] > len(entries['edges']):
                raise ValueError('Language pagination required for ' + repo['name'])
            for edge in entries['edges']:
                languages[edge['node']['name']] += edge['size']
    period = days[0]['date'] + ' to ' + days[-1]['date'] + ' (UTC)'
    body = text(32,114,'Share of code by bytes in owned public non-fork repositories',15)
    body += text(32,139,'Repository data, not coding hours or proficiency',14,'#a1b1d0')
    total = sum(languages.values())
    y = 179
    colors = [CYAN,VIOLET,GREEN,'#f0b86a','#63a9f2','#f18dba']
    if total:
        for i,(name,size) in enumerate(languages.most_common()):
            share = size / total
            body += text(32,y,name,16)
            body += f'<rect x="235" y="{y-12}" width="460" height="10" rx="4" fill="#203348"/><rect x="235" y="{y-12}" width="{460*share:.2f}" height="10" rx="4" fill="{colors[i%len(colors)]}"/>'
            body += text(716,y,f'{share:.1%}',16)
            y += 30
    else:
        body += text(32,y,'No language bytes reported.',16)
        y += 30
    body += text(32,y+12,'Languages not detected in published code are not measured.',14,'#a1b1d0')
    body += text(32,y+36,'Snapshot: '+days[-1]['date']+' UTC',13,'#a1b1d0')
    analytics = panel(y+58,'07  /  LANGUAGE.USAGE','Repository Language Mix',body)

    active = sum(n>0 for n in counts)
    best = run = 0
    for n in counts:
        run = run+1 if n else 0
        best = max(best,run)
    body = text(32,114,period,15,'#a1b1d0')
    for i,(value,label) in enumerate([(f'{active} / {len(days)}','Active days'),(sum(counts),'Contributions'),(best,'Longest streak (days)')]):
        x = 32 + i*268
        body += text(x,161,value,30,CYAN)+text(x,187,label,16)
    body += text(32,226,f'{active/len(days):.1%} of days with recorded GitHub contributions',16,GREEN)
    body += text(32,263,'Daily contribution calendar',19)
    first = datetime.fromisoformat(days[0]['date']).date()
    offset = (first.weekday()+1)%7
    palette = ['#203348','#235d55','#2a8b78','#42bca0','#68f6c0']
    peak = max(1,max(counts))
    month_seen = set()
    for i,d in enumerate(days):
        date = datetime.fromisoformat(d['date']).date()
        week,weekday = divmod((date-first).days+offset,7)
        x,y = 56+week*14,305+weekday*13
        n = d['contributionCount']
        level = 0 if not n else min(4,1+int(3*n/peak))
        body += f'<rect x="{x}" y="{y}" width="11" height="10" rx="2" fill="{palette[level]}"><title>{d["date"]}: {n} contributions</title></rect>'
        if date.day == 1 and date.month not in month_seen:
            month_seen.add(date.month)
            body += text(x,294,date.strftime('%b'),10,'#a1b1d0')
    for weekday,label in [(1,'Mon'),(3,'Wed'),(5,'Fri')]:
        body += text(22,314+weekday*13,label,10,'#a1b1d0')
    body += text(32,422,'Less',12,'#a1b1d0')
    for i,color in enumerate(palette):
        body += f'<rect x="{74+i*16}" y="411" width="12" height="12" rx="2" fill="{color}"/>'
    body += text(160,422,'More',12,'#a1b1d0')
    body += text(32,456,f'Commit contributions: {commits}',16)
    body += text(32,480,'Active day = at least one contribution recorded by GitHub.',14,'#a1b1d0')
    body += text(32,503,'Includes eligible activity, not just uploads. Private or local work may be absent.',13,'#a1b1d0')
    return analytics,panel(528,'08  /  CONTRIBUTION.ACTIVITY','365-Day GitHub Activity',body)


if __name__=='__main__':
    for name,svg in zip(('analytics','matrix'),graphics(*fetch())):
        (ASSETS/(name+'.svg')).write_text(svg)
