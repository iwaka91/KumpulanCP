#!/usr/bin/env python3
"""Gabungkan CP modular sesuai data/active.json; tolak duplikasi & perubahan tak disengaja."""
import argparse
import json
import re
import sys
import unicodedata
from copy import deepcopy
from pathlib import Path

FIELDS = {'group', 'subject', 'phase'}

def load(path):
    with Path(path).open('r', encoding='utf-8') as stream:
        return json.load(stream)

def norm(value):
    value = unicodedata.normalize('NFKD', str(value)).casefold()
    return re.sub(r'[^a-z0-9]+', '', ''.join(c for c in value if not unicodedata.combining(c)))

def identity(record):
    return (norm(record['group']), norm(record['subject']), norm(record['phase']))

def selector_matches(record, selector):
    if not isinstance(selector, dict) or not selector or set(selector) - FIELDS:
        raise ValueError('Selektor tidak valid; gunakan group, subject, phase')
    return all(norm(record[field]) in {norm(x) for x in (value if isinstance(value, list) else [value])}
               for field, value in selector.items())

def compile_db(root, config=None):
    root = Path(root).resolve()
    data_dir = root / 'data'
    config = config or load(data_dir / 'active.json')
    if config.get('schemaVersion') != 1 or not isinstance(config.get('active'), list):
        raise ValueError('Skema data/active.json tidak valid')
    meta = load(data_dir / 'build-metadata.json')
    records, sources, seen, active_ids = [], {}, {}, set()
    for entry in config['active']:
        if not isinstance(entry.get('enabled'), bool):
            raise ValueError(f"{entry.get('id')}: enabled wajib true/false")
        if not entry['enabled']:
            continue
        source_id = entry['id']
        if source_id in active_ids:
            raise ValueError(f'Sumber terdaftar ganda: {source_id}')
        active_ids.add(source_id)
        path = (data_dir / entry['file']).resolve()
        if not path.is_relative_to((data_dir / 'regulasi').resolve()):
            raise ValueError(f'Arsip harus berada dalam data/regulasi: {entry["file"]}')
        payload = load(path)
        if payload.get('schemaVersion') != 1 or payload.get('id') != source_id or not isinstance(payload.get('records'), list):
            raise ValueError(f'Arsip regulasi tidak valid: {path}')
        if not isinstance(payload.get('sourceUrl'), str) or not payload['sourceUrl'].startswith('https://'):
            raise ValueError(f'URL regulasi tidak valid: {source_id}')
        exclusions = entry.get('exclude', [])
        if not isinstance(exclusions, list):
            raise ValueError(f'exclude harus berupa daftar: {source_id}')
        for selector in exclusions:
            if not any(selector_matches(rec, selector) for rec in payload['records']):
                raise ValueError(f'Aturan exclude tidak cocok dengan CP {source_id}: {selector}')
        sources[source_id] = payload['sourceUrl']
        for rec in payload['records']:
            if rec.get('source') != source_id:
                raise ValueError(f'Sumber tercampur: {rec.get("id")}')
            if not rec.get('id') or not rec.get('text') or not rec.get('phase'):
                raise ValueError(f'Entri tidak lengkap: {rec.get("id")}')
            if any(selector_matches(rec, sel) for sel in exclusions):
                continue
            key = identity(rec)
            if key in seen:
                raise ValueError(f'CP ganda untuk {key}: {seen[key]} dan {rec["id"]}. Atur exclude.')
            seen[key] = rec['id']
            records.append(rec)
    if not records:
        raise ValueError('Tidak ada CP aktif')
    active_counts = {source: sum(r['source'] == source for r in records) for source in sources}
    out_meta = deepcopy(meta['meta'])
    version, status, notice = meta['version'], meta['status'], meta['notice']
    if active_counts != meta['baselineSourceCounts']:
        version = 'modular-draft-pending-review'
        status = 'regulation_selection_changed_requires_audit'
        notice = 'Susunan CP aktif berubah; audit kembali semua CP pengganti sebelum menjadi rujukan resmi.'
        for field in ('verification', 'verification2026', 'verification0212026', 'sourceSections2025', 'sourceSections2026', 'sourceSections0212026',
                      'omittedSectionsFixed', 'activeSectionsNoPhase', 'buildMethod'):
            out_meta.pop(field, None)
        out_meta['activeSourceCounts'] = active_counts
        out_meta['auditPendingForChangedSources'] = True
    return {'version': version, 'status': status, 'notice': notice,
            'sources': sources, 'records': records, 'unavailable': meta['unavailable'], 'meta': out_meta}

def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--root', default=Path(__file__).resolve().parents[1])
    group = ap.add_mutually_exclusive_group()
    group.add_argument('--check', action='store_true')
    group.add_argument('--dry-run', action='store_true')
    args = ap.parse_args()
    root = Path(args.root).resolve()
    result = compile_db(root)
    path = root / 'data' / 'cp.json'
    if args.check:
        if not path.exists() or load(path) != result:
            print('ERROR: cp.json tidak cocok dengan active.json dan arsip regulasi.', file=sys.stderr)
            sys.exit(1)
    elif not args.dry_run:
        path.write_text(json.dumps(result, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print('OK:', len(result['records']), 'CP aktif;', {key:sum(r['source']==key for r in result['records']) for key in result['sources']})

if __name__ == '__main__':
    main()
