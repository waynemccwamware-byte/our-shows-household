undef $/; for my $f (@ARGV){open F,"<",$f;my $s=<F>;$s=~s/^import .*?;\n//mg;$s=~s/^export //mg;$s=~s/\basync //g;$s=~s/\bawait //g;print "{0}\n$s\n";}
