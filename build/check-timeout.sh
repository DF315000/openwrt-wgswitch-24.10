#!/bin/sh
. ./lib.sh
n=0
while [ "$n" -lt 12 ]; do
 out=$(run_timeout 37 echo hi | cat)
 [ "$out" = hi ] || exit 1
 n=$((n+1))
done
run_timeout 1 sleep 5
r=$?
echo timeout=$r
test "$r" = 124
