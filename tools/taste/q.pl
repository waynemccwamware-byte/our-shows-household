use strict; my %w; for my $f(glob "wd.*.csv"){open F,"<",$f;<F>;while(<F>){s/\r?\n//;my @c;push @c, defined $1?$1:$2 while /\G(?:"((?:[^"]|"")*)"|([^,]*))(?:,|$)/g&&@c<4;s/""/"/g for grep{defined}@c;$w{$c[0]}=[$c[1],$c[2]]}}
open F,"<","all.tsv"; open O,">","judged.tsv"; my %n; while(<F>){chomp;my($k,$t,$last,$m,$far,$e,$v)=split/\t/; my @why; my($len,$g)=('','');
 if($k eq 'movie'&&$w{$t}){my @r=sort{$a<=>$b}grep{$_>30&&$_<300}split/\|/,$w{$t}[0]; my @ok=grep{$_>=$far*0.95}@r; $len=@ok?$ok[0]:$r[-1]; $g=$w{$t}[1]}
 push @why,$v==3?'two thumbs up':'thumbs up' if $v>1; push @why,"$e episodes" if $e>4; push @why,'watched over 90%' if $k eq 'movie'&&$len&&$m>=0.9*$len;
 my $st=@why?'yes':($k eq 'movie'&&!$len&&$m>=35)?'length?':'no'; $n{"$k $st"}++; print O join("\t",$st,$k,$t,$last,$m,$len,$e,$v,$g,join(', ',@why)),"\n"}
print "$_: $n{$_}\n" for sort keys %n;
