"""Reproducible OpenWrt 24.10 opkg archives for two architecture-independent packages."""
from pathlib import Path
import gzip, hashlib, io, tarfile, json, os
os.chdir(Path(__file__).resolve().parents[1])
Path('releases').mkdir(exist_ok=True)
version='0.1.0-r2'
def archive(items):
 buf=io.BytesIO()
 with tarfile.open(fileobj=buf,mode='w',format=tarfile.GNU_FORMAT) as tar:
  for directory in sorted({str(d) for f in items for d in Path(f).parents if str(d)!='.'}):
   info=tarfile.TarInfo('./'+directory+'/')
   info.type=tarfile.DIRTYPE; info.mode=0o755
   tar.addfile(info)
  for name,(data,mode) in sorted(items.items()):
   info=tarfile.TarInfo('./'+name)
   info.size=len(data);info.mode=mode
   tar.addfile(info,io.BytesIO(data))
 return gzip.compress(buf.getvalue(),mtime=0)
def pack(name,deps,files,conf=''):
 meta=f'Package: {name}\nVersion: {version}\nArchitecture: all\nDepends: {deps}\nSection: net\nLicense: GPL-2.0-only\nMaintainer: TR3000 local build\nDescription: WGSWITCH 24.10 isolated preview\nInstalled-Size: {sum(len(b) for b,m in files.values())}\n'
 ctrl={'control':(meta.encode(),0o644)}
 if conf:ctrl['conffiles']=(conf.encode(),0o644)
 out=Path('releases',f'{name}_{version}_all.ipk')
 out.write_bytes(archive({'debian-binary':(b'2.0\n',0o644),'control.tar.gz':(archive(ctrl),0o644),'data.tar.gz':(archive(files),0o644)}))
 return hashlib.sha256(out.read_bytes()).hexdigest()+'  '+out.name
root=Path('packages/wgswitch/files')
items={}
for src,dst,mode in [('wgswitch','usr/sbin/wgswitch',0o755),('panel','usr/lib/wgswitch/panel',0o755),('lib.sh','usr/lib/wgswitch/lib.sh',0o644),('wgswitch.init','etc/init.d/wgswitch',0o755),('wgswitch.config','etc/config/wgswitch',0o600),('wgswitch.keep','lib/upgrade/keep.d/wgswitch',0o644)]:
 items[dst]=((root/src).read_bytes().replace(b'@VERSION@',version.encode()),mode)
hashes=[pack('wgswitch','wireguard-tools, kmod-wireguard, ip-full',items,'/etc/config/wgswitch\n')]
items={}
for sub,prefix in [('root',''),('htdocs','www/')]:
 root=Path('packages/luci-app-wgswitch',sub)
 for p in root.rglob('*'):
  if p.is_file() and not p.name.startswith('.'):
   if p.suffix=='.json':json.loads(p.read_bytes())
   items[prefix+str(p.relative_to(root))]=(p.read_bytes(),0o644)
hashes.append(pack('luci-app-wgswitch','luci-base, wgswitch',items))
Path('releases/SHA256SUMS').write_text('\n'.join(hashes)+'\n')
