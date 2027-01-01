"""Refresh public profile graphics from GitHub's API, using only the standard library."""
import json
import os
from datetime import datetime, timezone, timedelta
from pathlib import Path
from urllib.request import Request, urlopen

ASSETS = Path(__file__).resolve().parents[1] / 'assets'
NAMES = ('analytics', 'matrix', 'v5/activity-dark', 'v5/activity-mobile-dark', 'v5/activity-light', 'v5/activity-mobile-light')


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


def graphics(days, commits, repos):
    import subprocess
    payload = dict(days=days, commits=commits, repos=repos,
                   repoDate=datetime.now(timezone.utc).date().isoformat())
    result = subprocess.run(
        ['node', str(Path(__file__).with_name('render-analytics.js'))],
        input=json.dumps(payload), text=True, capture_output=True, check=True, timeout=30)
    return json.loads(result.stdout)


def self_test():
    import xml.etree.ElementTree as ET
    days = [{'date':'2026-01-01','contributionCount':2}, {'date':'2026-01-02','contributionCount':0}]
    repos = [{'name':'Projects-2026','isFork':False,'stargazerCount':1,
              'languages':{'totalCount':1,'edges':[{'size':3,'node':{'name':'Python'}}]}}]
    a,b,*summary = graphics(days,2,repos)
    assert len(summary) == len(NAMES) - 2
    for svg in (a,b,*summary):
        ET.fromstring(svg)
    for svg in summary:
        assert '2 in 30 days, 2 in 90 days, through 2026-01-02' in svg
    assert 'Python' in a and '1/1' in a and 'Monthly contribution growth' in b
    for svg in graphics(days,0,[]):
        ET.fromstring(svg)


if __name__ == '__main__':
    import sys
    import xml.etree.ElementTree as ET
    self_test()
    if '--self-test' not in sys.argv:
        generated = dict(zip(NAMES, graphics(*fetch())))
        for svg in generated.values():
            ET.fromstring(svg)
        for name,svg in generated.items():
            target = ASSETS / (name+'.svg')
            temporary = target.with_suffix('.tmp')
            temporary.write_text(svg,encoding='utf-8')
            temporary.replace(target)
