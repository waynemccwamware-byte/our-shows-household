const S='WORKDIR/';const rd=p=>{const s=$.NSString.stringWithContentsOfFileEncodingError(S+p,4,null);return s.isNil()?null:ObjC.unwrap(s)};
const js=p=>{try{return JSON.parse(rd(p))}catch(e){return null}},lines=p=>rd(p).split('\n').filter(Boolean);
const hit=(a,t)=>{const m=(a||[]).map(x=>x.show).find(x=>plain(x.name)===plain(t));return m?m.genres:[]};
const kindOf={};lines('work/want.txt').forEach((t,i)=>kindOf[t]=hit(js('work/kk/'+(i+1)+'.json'),t));
const MAP=[[/roman/i,'Romance'],[/comed/i,'Comedy'],[/drama/i,'Drama'],[/crime|gangster/i,'Crime'],[/thriller/i,'Thriller'],[/myster/i,'Mystery'],[/histor|period/i,'History'],[/family/i,'Family'],[/sport/i,'Sports'],[/music/i,'Music'],[/documentary/i,'Documentary']];
const J=lines('work/judged.tsv').map(l=>l.split('\t'));const likes=[],watched=[];let miss=0;
for(const [st,k,t,last,m,len,e,v,g] of J){if(+m>=20||+v>0)watched.push(t);
 const age=(Date.parse('2026-12-26')-Date.parse(last))/31557600000,r=Math.pow(.5,age/3);let w=0;
 const ok=st==='yes'||(st==='length?'&&+m>=70);
 if(+v===1)w=ok&&+e>4?0:-.6;else if(+v===3)w=1.4;else if(+v===2)w=1;else if(ok)w=k==='movie'?.4:.7;else if(k==='series'&&+e>=1&&+e<=2&&last>='2022'&&last<'2026-10')w=-.2;
 w*=r;if(Math.abs(w)<.02)continue;
 const genres=k==='movie'?MAP.filter(([x])=>x.test(g||'')).map(x=>x[1]):(kindOf[t]||[]);if(!genres.length){miss++;continue}
 likes.push({title:t,weight:Math.round(w*100)/100,genres})}
const good={};for(const [st,,t,,,,,v] of J)if(st==='yes'&&+v!==1)good[t]=1;const upto={};lines('work/upto.tsv').forEach(l=>{const [t,n]=l.split('\t');if(good[t])upto[t]=+n});
const taste=clean({likes,watched,upto});
const file=JSON.stringify({likes:taste.likes,watched:taste.watched,upto:taste.upto});$(file).writeToFileAtomicallyEncodingError(S+'work/taste.json',true,4,null);
const fresh=[0,1,2,3].flatMap(k=>js('work/fresh'+k+'.json'));const days=0;
const list=lines('taste/list.tsv').map(l=>{const [title,service]=l.split('\t');return{title,service}}),kinds={};list.forEach((w,i)=>{const a=js('taste/q/'+(i+1)+'.json')||[],t=plain(w.title);const h=a.map(x=>x.show).find(x=>plain(x.name)===t||plain(x.name).startsWith(t+' '));kinds[t]=h?h.genres:[]});
const show=p=>p.map(s=>'  '+s.title+' | '+s.service+' | s'+s.season+' | '+s.since+' | r'+s.rating+' | '+s.genres.join(', ')+' | '+s.score.toFixed(2)).join('\n');
const sum={};taste.likes.forEach(l=>l.genres.forEach(g=>sum[g]=(sum[g]||0)+l.weight));
['likes '+taste.likes.length+' watched '+taste.watched.length+' no kind '+miss+' files '+days+' fresh '+fresh.length+' list kinds '+Object.values(kinds).filter(k=>k.length).length,'kinds '+Object.entries(sum).sort((a,b)=>b[1]-a[1]).map(x=>x[0]+' '+x[1].toFixed(1)).join(', '),'BEFORE',show(pick(fresh,list,kinds,[])),'AFTER',show(pick(fresh,list,kinds,[],[],taste)),'dropped as watched: '+[...new Set(fresh.filter(s=>taste.watched.includes(plain(s.title))).map(s=>s.title))].join('; ')].join('\n')
