"""Keep only the clips the street uses, to shrink the Quaternius people GLBs."""
import json, struct, sys
src, dst = sys.argv[1:3]
raw = open(src, 'rb').read()
n = struct.unpack('<I', raw[12:16])[0]
g = json.loads(raw[20:20 + n]); blob = raw[20 + n + 8:]
g['animations'] = [a for a in g['animations'] if a['name'].split('|')[-1] in ('Walk', 'Idle_Neutral')]
used = set()
for m in g['meshes']:
    for p in m['primitives']:
        used.update(p['attributes'].values()); used.add(p['indices'])
for s in g['skins']: used.add(s['inverseBindMatrices'])
for a in g['animations']:
    a['name'] = a['name'].split('|')[-1]
    for s in a['samplers']: used.update((s['input'], s['output']))
amap, acc, views, out, vmap = {}, [], [], bytearray(), {}
for i in sorted(used):
    x = dict(g['accessors'][i]); v = x['bufferView']
    if v not in vmap:
        bv = dict(g['bufferViews'][v]); o = bv.get('byteOffset', 0)
        while len(out) % 4: out.append(0)
        bv['byteOffset'] = len(out); out += blob[o:o + bv['byteLength']]; vmap[v] = len(views); views.append(bv)
    x['bufferView'] = vmap[v]; amap[i] = len(acc); acc.append(x)
for m in g['meshes']:
    for p in m['primitives']:
        p['attributes'] = {k: amap[v] for k, v in p['attributes'].items()}; p['indices'] = amap[p['indices']]
for s in g['skins']: s['inverseBindMatrices'] = amap[s['inverseBindMatrices']]
for a in g['animations']:
    for s in a['samplers']: s['input'] = amap[s['input']]; s['output'] = amap[s['output']]
while len(out) % 4: out.append(0)
g['accessors'], g['bufferViews'], g['buffers'] = acc, views, [{'byteLength': len(out)}]
for k in ('images', 'textures', 'samplers'): g.pop(k, None)
j = json.dumps(g, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
open(dst, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(out)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(out), 0x004E4942) + out)
print(dst, len(raw), '->', 28 + len(j) + len(out), [a['name'] for a in g['animations']], 'joint lists equal', all(s['joints'] == g['skins'][0]['joints'] for s in g['skins']))
