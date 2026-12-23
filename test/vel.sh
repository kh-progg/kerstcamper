#!/bin/bash
# vel.sh <naam> <uit> <kolommen> <hoogte> : contactvel van schermafdrukken
cd "$(dirname "$0")/shots"; i=(); f=""; n=0; for p in ${5:-$1-[01]*.png}; do i+=(-i "$p"); f+="[$n:v]scale=-2:$4,setsar=1[v$n];"; n=$((n+1)); done
l=""; for ((k=0;k<n;k++)); do c=$((k%$3)); r=$((k/$3)); x="0"; for ((q=0;q<c;q++)); do x+="+w$q"; done; y="0"; for ((q=0;q<r;q++)); do y+="+h0"; done; l+="$x"_"$y|"; done
s=""; for ((k=0;k<n;k++)); do s+="[v$k]"; done; ffmpeg -v error -y "${i[@]}" -filter_complex "$f${s}xstack=inputs=$n:layout=${l%|}:fill=black" -frames:v 1 "$2"
