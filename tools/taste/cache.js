const S='WORKDIR/';const rd=p=>{const s=$.NSString.stringWithContentsOfFileEncodingError(S+p,4,null);return s.isNil()?null:ObjC.unwrap(s)};
function part(k){const out=[];for(let n=k;n<184;n+=4)for(const c of 'wu'){const d=new Date(Date.now()-8*36e5-n*864e5).toISOString().slice(0,10),t=rd('taste/d/'+c+d+'.json');if(t)try{JSON.parse(t).map(slim).filter(Boolean).forEach(x=>out.push(x))}catch(e){}}
$(JSON.stringify(out)).writeToFileAtomicallyEncodingError(S+'work/fresh'+k+'.json',true,4,null);return out.length}
function run(a){return part(+a[0])}
