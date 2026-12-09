"use strict";
function render(days,commits,repos,repoDate){
  const navy="#0c1829",card="#13243a",line="#263c53",white="#eff5ff",muted="#a1b1d0",cyan="#39e5ff",violet="#a083ff",mint="#68f6c0";
  const e=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  const t=(x,y,s,z=16,c=white,w=400,anchor="start")=>`<text x="${x}" y="${y}" fill="${c}" font-family="system-ui,Segoe UI,Arial,sans-serif" font-size="${z}" font-weight="${w}" text-anchor="${anchor}">${e(s)}</text>`;
  const rect=(x,y,w,h,c,r=8)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
  const panel=(h,title,sub,body)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 78 840 ${h-78}" role="img"><title>${e(title)}</title>${rect(0,0,840,h,navy,18)}${t(32,100,sub,14,muted)}${body}</svg>`;
  if(!days.length)throw Error("Missing contribution calendar");
  days=[...days].sort((a,b)=>a.date.localeCompare(b.date));const count=days.map(d=>d.contributionCount),total=count.reduce((a,b)=>a+b,0),active=count.filter(n=>n>0).length;
  let best=0,run=0;for(const n of count){run=n?run+1:0;best=Math.max(best,run)}
  const recent=n=>count.slice(-n).reduce((a,b)=>a+b,0), orig=repos.filter(r=>!r.isFork),stars=repos.reduce((a,r)=>a+r.stargazerCount,0);
  const tile=(i,value,label,sub,color)=>{const x=32+(i%3)*260,y=120+Math.floor(i/3)*102;return rect(x,y,246,90,card,12)+t(x+15,y+33,value,28,color,700)+t(x+15,y+55,label,15,white,600)+t(x+15,y+74,sub,11,muted)};
  let a=tile(0,total,"Contributions","Rolling 365 days",cyan)+tile(1,commits,"Commit contributions","Rolling 365 days",cyan)+tile(2,orig.length,"Original public repos","Owned, non-fork",violet)+tile(3,repos.length,"Public repositories","Includes forks",violet)+tile(4,stars,"Repository stars","Owned public repos",mint)+tile(5,active,"Active days","Rolling 365 days",mint);
  a+=t(32,341,"Language footprint",22,white,700)+t(32,366,"Number of original public repositories using each detected language",14,muted);
  const available=orig.every(r=>r.languages!==null);let y=405;
  if(available){const langs=new Map();let measured=0;for(const r of orig){if(r.languages.totalCount>r.languages.edges.length)throw Error("Incomplete languages: "+r.name);const ls=r.languages.edges.filter(x=>x.size>0);if(ls.length)measured++;for(const x of ls)langs.set(x.node.name,(langs.get(x.node.name)||0)+1);}
    const list=[...langs].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));a+=t(32,389,`${measured} repositories with detected code | counts can overlap`,12,muted);
    for(const [name,n] of list){a+=t(32,y,name,15)+rect(250,y-13,450,12,line,5)+rect(250,y-13,450*n/Math.max(1,measured),12,mint,5)+t(808,y,`${n}/${measured}`,15,white,600,"end");y+=28}
    if(!list.length){a+=t(32,y,"No language data reported by GitHub.",15,muted);y+=30}
  }else{a+=t(32,y,"Awaiting the next GitHub API language refresh.",15,muted);y+=30}
  y+=14;a+=t(32,y,"Public repository portfolio",22,white,700);y+=27;
  const categories={"Software & web":["Projects-2026","Personal-Portfolio"],"Academic work":["University-Academic-Works"],"AI & creator resources":["Prompts-Created-by-me","Video-Created-by-claude-free-version-"],"Profile & other":[]};
  const cat=Object.entries(categories).map(([label,names])=>[label,names.length?orig.filter(r=>names.includes(r.name)).length:orig.filter(r=>!Object.values(categories).flat().includes(r.name)).length]);
  cat.forEach(([name,n],i)=>{a+=t(32,y,name,15)+rect(250,y-13,450,12,line,5)+(n?rect(250,y-13,450*n/Math.max(1,orig.length),12,[cyan,violet,mint,"#f0b86a"][i],5):"")+t(808,y,n,15,white,600,"end");y+=30});
  a+=t(32,y+6,"Categories are curated by repository purpose, not a count of individual projects.",12,muted)+t(32,y+26,"Languages measure code presence, not skill or coding time.",12,muted)+t(32,y+46,`Activity: ${days.at(-1).date} | Repositories: ${repoDate} (UTC)`,12,muted);
  const analytics=panel(y+65,"Developer overview","Public repository metrics and GitHub-recorded contributions",a);
  let b="";const kpis=[[recent(30),"Last 30 days"],[recent(90),"Last 90 days"],[best+" days","Longest streak"]];
  kpis.forEach(([v,l],i)=>{let x=32+i*260;b+=rect(x,120,246,78,card,12)+t(x+15,154,v,27,i===2?mint:cyan,700)+t(x+15,178,l,15,muted)});
  b+=t(32,234,"Monthly contribution growth",22,white,700)+t(32,257,"Contributions by calendar month within the rolling window",13,muted);
  const monthly=new Map();for(const d of days){const key=d.date.slice(0,7);monthly.set(key,(monthly.get(key)||0)+d.contributionCount)}
  const entries=[...monthly],max=Math.max(1,...monthly.values()),step=770/entries.length,base=398;
  b+=rect(32,base,776,1,line,0);
  entries.forEach(([m,n],i)=>{const x=35+i*step,w=Math.min(36,step-8),h=n?Math.max(3,n/max*108):1;b+=`<g><title>${e(m)}: ${n} contributions</title>${rect(x,base-h,w,h,n?cyan:line,3)}${n?t(x+w/2,base-h-5,n,12,white,600,"middle"):""}${t(x+w/2,base+17,m.slice(5),11,muted,400,"middle")}</g>`});
  b+=t(32,439,`Month numbers | ${entries[0][0]} to ${entries.at(-1)[0]} | boundary months may be partial`,12,muted);
  b+=t(32,477,"Contribution consistency",22,white,700)+t(32,500,"Last 90 days | daily activity",14,muted);
  const last=days.slice(-90),start=new Date(last[0].date+"T00:00:00Z"),offset=start.getUTCDay(),peak=Math.max(1,...last.map(d=>d.contributionCount)),palette=[line,"#245d56","#2b8e7a","#42bca0",mint];
  const seen=new Set();last.forEach(d=>{const dt=new Date(d.date+"T00:00:00Z"),idx=Math.round((dt-start)/86400000)+offset,w=Math.floor(idx/7),dow=idx%7,n=d.contributionCount,level=n?Math.min(4,1+Math.floor(3*n/peak)):0,x=91+w*48,y=535+dow*19;b+=`<g><title>${e(d.date)}: ${n} contributions</title>${rect(x,y,39,15,palette[level],3)}</g>`;const key=d.date.slice(0,7);if(!seen.has(key)){seen.add(key);b+=t(x,528,dt.toLocaleString("en",{month:"short",timeZone:"UTC"}),12,muted)}});
  ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].forEach((d,i)=>b+=t(32,547+i*19,d,11,muted));
  b+=t(32,693,"Less",12,muted);palette.forEach((c,i)=>b+=rect(76+i*21,682,16,13,c,3));b+=t(190,693,"More",12,muted)+t(808,693,`${active} active days in the full ${days.length}-day window`,13,muted,400,"end");
  b+=t(32,719,`${days[0].date} to ${days.at(-1).date} (UTC) | Local or undisclosed work may be absent.`,12,muted);
  const endDate=days.at(-1).date;
  const summaryTitle=`GitHub contributions: ${recent(30)} in 30 days, ${recent(90)} in 90 days, through ${endDate} UTC`;
  const summary=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 84" role="img"><title>${e(summaryTitle)}</title>${rect(0,0,600,84,navy,12)}${t(16,30,"30 days",16,muted)}${t(16,60,recent(30),23,cyan,700)}${t(178,30,"90 days",16,muted)}${t(178,60,recent(90),23,cyan,700)}${t(346,30,"Through (UTC)",16,muted)}${t(346,60,endDate,22,white,700)}</svg>`;
  return [analytics,panel(742,"Development growth & consistency","GitHub contribution calendar | rolling activity",b),summary];
}
const fs = require("node:fs");
const input = JSON.parse(fs.readFileSync(0,"utf8"));
process.stdout.write(JSON.stringify(render(input.days,input.commits,input.repos,input.repoDate)));
