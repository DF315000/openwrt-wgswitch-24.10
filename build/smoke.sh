#!/bin/sh
set -eu
umask 077
p=/usr/lib/wgswitch/panel
id=$(date +%s)
name=smoke_$id
f=/var/run/wgswitch/in-$id
dst=/etc/wgswitch/profiles/$name.conf
[ ! -e "$dst" ] && [ ! -e "$f" ] || exit 1
second=/etc/wgswitch/profiles/${name}_B.conf
test ! -e "$second"
trap 'rm -f "$f" "$dst" "$second"' EXIT
$p status | grep -q '"live":false'
echo '[Peer]' > "$f"
if $p import "$name" "$id" >/dev/null 2>&1; then exit 1; fi
[ ! -e "$f" ]
{
 echo '[Interface]'
 printf 'PrivateKey = '; wg genkey
 echo 'Address = 192.0.2.20/32'
 echo '[Peer]'
 printf 'PublicKey = '; wg genkey | wg pubkey
 echo 'Endpoint = example.invalid:51820'
 echo 'AllowedIPs = 192.0.2.0/24'
} > "$f"
$p import "$name" "$id"
ls -l "$dst" | grep -q "^.rw-------"
$p list | grep -q "\"name\":\"$name\".*\"valid\":true"
cp "$dst" "$f"
if $p import "$name" "$id" >/dev/null 2>&1; then exit 1; fi
cp "$dst" "$f"
$p import "${name}_B" "$id"
items=$($p list)
echo "$items" | grep -Fq '"name":"'"$name"'"'
echo "$items" | grep -Fq '"name":"'"${name}_B"'"'
if [ -z "$(uci -q get wgswitch.state.preferred || true)" ]; then
 if $p prefer "${name}_missing" 2>/dev/null; then exit 1; fi
 $p prefer "$name"
 $p prefer "${name}_B"
 test "$(uci get wgswitch.state.preferred)" = "${name}_B"
 $p list | grep -Fq '"preferred":true'
fi
$p remove "${name}_B"
test ! -e "$second"
if $p connect "$name" >/dev/null 2>&1; then exit 1; fi
$p remove "$name"
test ! -e "$dst"
echo PASS
