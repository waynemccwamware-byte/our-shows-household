import fs from 'node:fs';import vm from 'node:vm';
const c=vm.createContext({});vm.runInContext(fs.readFileSync(new URL('../site/parse.js', import.meta.url),'utf8')+';globalThis.S=Shows',c);const S=c.S,T='2026-12-26';
let n=0,bad=0;const perms=a=>a.length<2?[a]:a.flatMap((x,i)=>perms([...a.slice(0,i),...a.slice(i+1)]).map(p=>[x,...p]));
const ck=(s,t,v,w,today=T)=>{n++;const r=S.parse(s,today);if(r.title!==t||r.service!==v||r.when!==w){bad++;if(bad<60)console.log('MISS',JSON.stringify(s),'->',r.title,'|',r.service,'|',r.when,'|',r.note)}};
const shows=[['The Pitt','HBO','HBO'],['Slow Horses','Apple TV+','Apple'],['The Morning Show','Apple','Apple'],['Heated Rivalry','Hulu','Hulu'],['All Creatures Great and Small','PBS','PBS'],['Presumed Innocent','Prime Video','Prime']];
const F=['1/17','01/17','17jan','17Jan','17 jan','17-Jan','jan17','Jan 17','Jan. 17','January 17','january 17th','the 17th of January','january seventeenth','17 January',
"17jan2027","17JAN2027","17jan27","17jan'27","17-Jan-2027","17-Jan-27","17/Jan/2027","17 Jan 2027","17 Jan 27","17 Jan '27","17 January, 2027","1/17/'27","1/17/’27","1/17/27","1/17/2027","01/17/2027","1-17-2027","1-17-27","1.17.2027","17/1/2027","17.1.27","2027-01-17","2027/1/17","20270117","Jan 17 2027","Jan 17, 2027","January 17th, 2027","Jan 17 '27","Jan 17, '27","jan17 2027","Jan-17-2027","Sunday, January 17","Sun 17 Jan","Sunday 1/17","Sun, 17-Jan-2027"];
for(const [t,p,P] of shows)for(const d of F)for(const sep of [', ',' '])for(const o of perms([t,p,d]))ck(o.join(sep),t,P,'2027-01-17');
console.log('formats',F.length);
for(let i=0;i<800;i++){const w=S.iso(new Date(2026,0,1+i,12));for(const [t,,P] of shows){const x={title:t,service:P,when:w,note:'',out:false};ck(S.line(x),t,P,w)}}
// no year = next to come
ck('The Pitt HBO 12/1','The Pitt','HBO','2027-12-01');ck('The Pitt HBO 26dec','The Pitt','HBO','2026-12-26');ck('The Pitt HBO 12/31','The Pitt','HBO','2026-12-31');
ck('The Pitt HBO 2/10','The Pitt','HBO','2027-02-10','2027-01-05');ck('The Pitt HBO 29feb','The Pitt','HBO','2028-02-29');
// titles that look like dates
for(const [s,t,v,w] of [['9-1-1 ABC','9-1-1','ABC',''],['9-1-1, ABC, 8jan','9-1-1','ABC','2027-01-08'],['9-1-1 Nashville ABC 1/8','9-1-1 Nashville','ABC','2027-01-08'],['1/8 9-1-1 Nashville ABC','9-1-1 Nashville','ABC','2027-01-08'],
['11.22.63 Hulu','11.22.63','Hulu',''],['Hulu 11.22.63','11.22.63','Hulu',''],['9/11 One Day in America Hulu','9/11 One Day in America','Hulu',''],['24, Fox, 1/8','24','Fox','2027-01-08'],['January 7, 24, Fox','24','Fox','2027-01-07'],
['1923, Paramount+, 7jan','1923','Paramount+','2027-01-07'],['Wednesday Netflix 1/6','Wednesday','Netflix','2027-01-06'],['Station 19 ABC 7jan','Station 19','ABC','2027-01-07'],['Station 19 January 7','Station 19','','2027-01-07'],['50/50 Hulu','50/50','Hulu',''],['Open 24/7 Hulu','Open 24/7','Hulu',''],
['May December Netflix 1/6','May December','Netflix','2027-01-06'],['The Pitt HBO 2/30','The Pitt HBO 2/30','',''],['Fallout Prime January 2027','Fallout','Prime','']])ck(s,t,v,w);
for(const [s,k,v] of [['Heated Rivalry spring?','note','Spring?'],['The Pitt HBO out now','out',true],['Fallout Prime Jan 2027','note','Jan 2027'],['The Pitt HBO tomorrow','when','2026-12-27']]){n++;const r=S.parse(s,T);if(r[k]!==v){bad++;console.log('MISS',s,r)}}
// no date: watch now. A doubt about it: waiting
const pl=(s,t,v,k,note='')=>{n++;const r=S.parse(s,T),g=S.place(r,T);if(r.title!==t||r.service!==v||g!==k||r.note!==note){bad++;console.log('MISS',JSON.stringify(s),'->',r.title,'|',r.service,'|',g,'|',r.note)}};
for(const [t,p,P] of shows){pl(t,t,'','now');for(const s of [t+' '+p,t+', '+p,p+' '+t,p+', '+t])pl(s,t,P,'now');
  for(const d of ['TBA','tbd','?','??','date?','when?','no date yet','to be announced','unknown','not sure','waiting for news'])for(const s of [`${t}, ${p}, ${d}`,`${t} ${p} ${d}`])pl(s,t,P,'waiting');
  for(const [d,note] of [['spring?','Spring?'],['Spring 2027','Spring 2027'],['next season','Next season'],['in 2027','2027'],['2027?','2027?'],['January?','January?'],['early 2027','Early 2027'],['coming soon','Coming soon']])for(const s of [`${t}, ${p}, ${d}`,`${t} ${p} ${d}`])pl(s,t,P,'waiting',note);
  pl(`${t}, ${p}, 2027`,t,P,'waiting','2027');pl(`${t}, ${p}, March`,t,P,'waiting','March');
  for(const w of [{note:'',out:false},{note:'',out:true},{note:'Spring?',out:false},{note:'Next season',out:false},{note:'Early 2027',out:false},{note:'January?',out:false}])for(const v of [P,'']){const x={title:t,service:v,when:'',...w};pl(S.line(x),t,v,S.place(x,T),w.note)}}
for(const [s,t,v] of [['Who Do You Think You Are? NBC','Who Do You Think You Are?','NBC'],['1923 Paramount+','1923','Paramount+'],['9-1-1 ABC','9-1-1','ABC'],['The Waiting Hulu','The Waiting','Hulu'],['Into the Unknown Hulu','Into the Unknown','Hulu'],['Who Do You Think You Are?','Who Do You Think You Are?',''],['Reservation Dogs Hulu','Reservation Dogs','Hulu'],['The Last of Us HBO','The Last of Us','HBO']])pl(s,t,v,'now');
// the show's own page, pasted into the line
for(const s of ['Everwood, Prime, https://www.primevideo.com/detail/0G0', 'https://www.primevideo.com/detail/0G0 Everwood Prime', 'Everwood https://www.primevideo.com/detail/0G0, Prime, out now']){n++;const r=S.parse(s,T);if(r.title!=='Everwood'||r.service!=='Prime'||r.link!=='https://www.primevideo.com/detail/0G0'||!r.out){bad++;console.log('MISS',s,r)}}
for(const [w,say,url] of [[{title:'A & B',service:'Prime'},'Find on Prime','https://www.primevideo.com/search?phrase=A%20%26%20B'],[{title:'X',service:'HBO'},'Open HBO','https://play.hbomax.com/'],[{title:'X',service:'HBO',link:'https://www.hbomax.com/x'},'Watch on HBO','https://www.hbomax.com/x'],[{title:'X',service:'YouTube'},'Find on YouTube','https://www.youtube.com/results?search_query=X'],[{title:'X',service:'YouTube',link:S.tube('X & Y 2019')},'Find on YouTube','https://www.youtube.com/results?search_query=X%20%26%20Y%202019'],[{title:'X',service:'YouTube',link:'https://www.youtube.com/watch?v=abc'},'Watch on YouTube','https://www.youtube.com/watch?v=abc']]){n++;const r=S.watch(w);if(!r||r.say!==say||r.url!==url){bad++;console.log('MISS',w,r)}}
n++;if(S.watch({title:'X',service:''})!==null)bad++;
console.log(S.short('2027-01-07'),n,'cases',bad,'misses');
process.exitCode = bad ? 1 : 0;
