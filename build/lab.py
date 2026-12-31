# Generate a mock-only harness based on the pinned upstream suite.
import sys, tarfile,io
from pathlib import Path
s=Path('upstream/tests/run.sh').read_text().split('t "validation:')[0]
s=s.replace('"interface": "vpn"', '"interface":"wg_test","live":"1","route_mode":"none"').replace('{"vpn": {".type"','{"wg_home": {".type"')
s+="""
t "lab"
setup
reach 10.0.0.1; reach 10.0.0.2
for p in A B DEAD; do
 case $p in A) n=1;; B) n=2;; DEAD) n=3;; esac
 W add "$(mkconf "$p" "10.0.0.$n")" "$p"; rc 0
done
for p in A B; do
 W connect "$p"; rc 0
 eq "$(U get wgswitch.state.profile)" "$p"
 eq "$(U get network.wg_test_peer.route_allowed_ips)" 0
 eq "$(U get network.wg_test.auto)" 0
done
W connect DEAD; rc 1
eq "$(U get wgswitch.state.profile)" B
eq "$(U get network.wg_test_peer.endpoint_host)" 10.0.0.2
W disconnect; rc 0
eq "$(U get wgswitch.state.enabled)" 0
eq "$(U get network.wg_home.metric)" 7
echo "adapted: $PASS passed, $FAIL failed"
test "$FAIL" = 0
"""
fake=Path('upstream/tests/shims/fake.py').read_text().replace('    if argv[:2] == ["link", "add"]:', '    if argv[:2] == ["link", "show"]: return 1\n    if argv[:2] == ["link", "add"]:')
lib=Path('packages/wgswitch/files/lib.sh').read_text().replace('= /etc/wgswitch/profiles ]','= "$FAKE/wireguard" ]')
with tarfile.open(fileobj=sys.stdout.buffer,mode='w|') as t:
 for name,txt in [('tests/run.sh',s),('tests/shims/fake.py',fake),('wgswitch/files/lib.sh',lib),('wgswitch/files/wgswitch',Path('packages/wgswitch/files/wgswitch').read_text())]:
  i=tarfile.TarInfo(name);i.mode=0o755;b=txt.encode();i.size=len(b);t.addfile(i,io.BytesIO(b))
