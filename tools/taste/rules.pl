use strict; my($dir,$out)=@ARGV; my(%t,%th);
sub row{my $l=shift;$l=~s/\r?\n//;my @c;push @c, defined $1?$1:$2 while $l=~/\G(?:"((?:[^"]|"")*)"|([^,]*))(?:,|$)/g && @c<12; s/""/"/g for grep{defined}@c; @c}
sub min{my($h,$m,$s)=split/:/,shift;$h*60+$m+$s/60}
open F,"<","$dir/ViewingActivity.csv";<F>;
while(<F>){my($dur,$st,$bm,$sup,$title)=(row($_))[0,1,2,6,9]; next if $sup=~/\w/; my $m=min($dur);
 my $tv=($title=~/\(Episode|: (?:Season|Series|Limited Series|Part|Volume|Chapter|Book|Collection) ?[\dA-Z]*:/)?1:0; my $s=$title; if($tv){$s=~s/: (?:Season|Series|Limited Series|Part|Volume|Chapter|Book|Collection)\b.*//;$s=~s/: [^:]*\(Episode.*//}
 my $x=$t{$s}||={m=>0,tv=>0,last=>$st,far=>0}; $x->{m}+=$m;$x->{tv}||=$tv;$x->{last}=$st if $st gt $x->{last}; my $b=min($bm); $x->{far}=$b if $b>$x->{far}; $x->{ep}{$title}+=$m if $tv}
open F,"<","$dir/Ratings.csv";<F>; while(<F>){my @c=row($_); next unless $c[3] eq 'thumb'&&$c[5]>0; $th{$c[4]}=[$c[5],$c[6]] if !$th{$c[4]}||$c[6] gt $th{$c[4]}[1]}
open O,">",$out; my %n; for my $s(sort keys %t){my $x=$t{$s}; my $e=grep{$_>=5}values %{$x->{ep}||{}}; print O join("\t",$x->{tv}?'series':'movie',$s,substr($x->{last},0,10),int($x->{m}),int($x->{far}),$e,$th{$s}?$th{$s}[0]:0),"\n"; $n{$x->{tv}}++; $n{"5+"}++ if $e>4}
for(sort keys %th){ if(!$t{$_}){print O join("\t",'rated',$_,substr($th{$_}[1],0,10),0,0,0,$th{$_}[0]),"\n";$n{rated}++}}
print "$_: $n{$_}\n" for sort keys %n;
