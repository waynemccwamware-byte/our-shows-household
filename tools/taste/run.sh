S=WORKDIR; W=$S/osh; cd $W
base(){ echo 'const L_=[];const process={};const console={log:(...a)=>L_.push(a.join(" "))};'; perl $S/taste/jxa.pl netlify/pick.mjs; perl $S/taste/jxa.pl netlify/movies.mjs; perl $S/taste/jxa.pl netlify/taste.mjs | sed 's/^const text = /const text_ = /; s/\([^a-z_]\)text(/\1text_(/g'; }
if [ "$1" = test ]; then (base; perl $S/taste/jxa.pl tools/test-taste.mjs; echo 'L_.join(String.fromCharCode(10))') > $S/work/t.js; else (base; cat $S/work/compare.js) > $S/work/t.js; fi
osascript -l JavaScript $S/work/t.js
