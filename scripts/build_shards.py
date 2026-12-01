#!/usr/bin/env python3
"""Pecah data/cp.json (hasil kompilasi) menjadi shard per kelompok untuk muat cepat.
data/cp.json tetap sumber utama; shard hanya turunan. Gunakan --check untuk CI."""
import argparse, hashlib, json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FIRST = 'umum'  # dimuat pertama: SD, SMP, SMA

def dump(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(',', ':')) + '\n'

def build():
    db = json.loads((ROOT / 'data/cp.json').read_text('utf-8'))
    groups = {}
    for r in db['records']:
        groups.setdefault(r['group'].lower(), []).append(r)
    files, shards = {}, []
    for name in sorted(groups, key=lambda n: (n != FIRST, n)):
        body = dump({'group': name, 'records': groups[name]})
        digest = hashlib.sha256(body.encode('utf-8')).hexdigest()[:10]
        files[f'data/shards/{name}.json'] = body
        shards.append({'name': name, 'file': f'{name}.json', 'count': len(groups[name]), 'hash': digest})
    manifest = {k: v for k, v in db.items() if k != 'records'}
    manifest['total'] = len(db['records'])
    manifest['shards'] = shards
    files['data/shards/manifest.json'] = dump(manifest)
    return files

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--check', action='store_true')
    args = ap.parse_args(); files = build(); bad = 0
    for rel, body in files.items():
        path = ROOT / rel
        if args.check:
            if not path.exists() or path.read_text('utf-8') != body:
                print('TIDAK SINKRON:', rel, file=sys.stderr); bad += 1
        else:
            path.parent.mkdir(parents=True, exist_ok=True); path.write_text(body, 'utf-8')
    if args.check:
        sys.exit(1 if bad else 0)
    print('Shard dibuat:', ', '.join(Path(r).name for r in files))

if __name__ == '__main__':
    main()
