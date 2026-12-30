#!/usr/bin/env python3
# Makes public/play/FrutigerAeroVR-PC.zip, the Windows download. Needs Go and Pillow.
# Run from anywhere:  python3 desktop/build.py
import io, os, shutil, struct, subprocess, zipfile
from PIL import Image

here = os.path.dirname(os.path.abspath(__file__))
play = os.path.join(here, '..', 'public', 'play')
www = os.path.join(here, 'www')

# 1. copy the game in
shutil.rmtree(www, ignore_errors=True)
skip = shutil.ignore_patterns('*.apk', '*.zip', 'sw.js', 'install.html', 'temp.txt')
shutil.copytree(play, www, ignore=skip)
shutil.copytree(os.path.join(here, 'lib'), os.path.join(www, 'lib'))

# 2. the .exe icon, written as a Windows resource object that Go links in
def image(size):
    im = Image.open(os.path.join(play, 'icon-512.png')).convert('RGBA').resize((size, size), Image.LANCZOS)
    if size == 256:
        out = io.BytesIO(); im.save(out, 'PNG'); return out.getvalue()
    flip = im.transpose(Image.FLIP_TOP_BOTTOM)
    head = struct.pack('<IiiHHIIiiII', 40, size, size * 2, 1, 32, 0, 0, 0, 0, 0, 0)
    mask = bytes(((size + 31) // 32) * 4 * size)
    return head + flip.tobytes('raw', 'BGRA') + mask

sizes = [16, 24, 32, 48, 64, 128, 256]
icons = [image(s) for s in sizes]
group = struct.pack('<HHH', 0, 1, len(sizes)) + b''.join(
    struct.pack('<BBBBHHIH', s % 256, s % 256, 0, 0, 1, 32, len(d), n + 1) for n, (s, d) in enumerate(zip(sizes, icons)))
tree = {3: {n + 1: d for n, d in enumerate(icons)}, 14: {1: group}}   # 3 = icons, 14 = the icon group

def head(count): return struct.pack('<IIHHHH', 0, 0, 0, 0, 0, count)
leaves = [(t, i, d) for t, ids in tree.items() for i, d in ids.items()]
at = 16 + 8 * len(tree)                       # after the root folder
type_at = {}
for t, ids in tree.items():
    type_at[t] = at; at += 16 + 8 * len(ids)
lang_at = {}
for t, i, _ in leaves:
    lang_at[t, i] = at; at += 24
entry_at = {}
for t, i, _ in leaves:
    entry_at[t, i] = at; at += 16
data_at = {}
for t, i, d in leaves:
    at = (at + 7) & ~7; data_at[t, i] = at; at += len(d)

rsrc = bytearray(at)
def put(o, b): rsrc[o:o + len(b)] = b
put(0, head(len(tree)) + b''.join(struct.pack('<II', t, 0x80000000 | type_at[t]) for t in tree))
for t, ids in tree.items():
    put(type_at[t], head(len(ids)) + b''.join(struct.pack('<II', i, 0x80000000 | lang_at[t, i]) for i in ids))
for t, i, d in leaves:
    put(lang_at[t, i], head(1) + struct.pack('<II', 0x409, entry_at[t, i]))
    put(entry_at[t, i], struct.pack('<IIII', data_at[t, i], len(d), 0, 0))
    put(data_at[t, i], d)

reloc = b''.join(struct.pack('<IIH', entry_at[t, i], 0, 3) for t, i, _ in leaves)
raw_at = 20 + 40
coff = struct.pack('<HHIIIHH', 0x8664, 1, 0, raw_at + len(rsrc) + len(reloc), 1, 0, 0)
coff += struct.pack('<8sIIIIIIHHI', b'.rsrc', 0, 0, len(rsrc), raw_at, raw_at + len(rsrc), 0, len(leaves), 0, 0x40000040)
coff += bytes(rsrc) + reloc
coff += struct.pack('<8sIhHBB', b'.rsrc', 0, 1, 0, 3, 0) + struct.pack('<I', 4)
open(os.path.join(here, 'icon_windows_amd64.syso'), 'wb').write(coff)

# 3. build the .exe and zip it
exe = os.path.join(here, 'FrutigerAeroVR.exe')
env = dict(os.environ, GOOS='windows', GOARCH='amd64', CGO_ENABLED='0', GOTOOLCHAIN='local', GOPROXY='off')
env['PATH'] += os.pathsep + '/usr/local/go/bin'
subprocess.run(['go', 'build', '-trimpath', '-ldflags', '-H windowsgui -s -w', '-o', exe, '.'], cwd=here, env=env, check=True)
readme = ('Frutiger Aero VR for Windows\r\n\r\n'
          '1. Double-click FrutigerAeroVR.exe\r\n'
          '2. If Windows says "Windows protected your PC", click "More info", then "Run anyway".\r\n'
          '   (It says that because the app is not signed.)\r\n'
          '3. The game opens in its own window. It uses Chrome or Edge.\r\n\r\n'
          'It plays without internet. Playing with friends needs internet.\r\n'
          'When you have internet it gets the newest version by itself.\r\n')
out = os.path.join(play, 'FrutigerAeroVR-PC.zip')
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    z.write(exe, 'FrutigerAeroVR.exe')
    z.writestr('READ ME.txt', readme)
print('exe', os.path.getsize(exe), 'zip', os.path.getsize(out))
