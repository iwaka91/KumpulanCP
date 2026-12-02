"""Tes reproduksi regulasi saat ini dan simulasi pergantian keputusan."""
import copy
import json
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from compile_active_db import compile_db

def write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding='utf-8')

def test():
    current = json.loads((ROOT / 'data/cp.json').read_text('utf-8'))
    assert compile_db(ROOT) == current, 'CP yang diterbitkan tidak sama dengan hasil kompilasi'
    baseline = {'schemaVersion':1,'active': [
        {'id':'046-2025','file':'regulasi/046-2025.json','enabled':True,'exclude':[]},
        {'id':'020-2026','file':'regulasi/020-2026.json','enabled':True,'exclude':[]},
        {'id':'021-2026','file':'regulasi/021-2026.json','enabled':True,'exclude':[]}]}
    original = compile_db(ROOT, baseline)
    assert len(original['records']) == 583
    assert sum(r['source']=='046-2025' for r in original['records']) == 505
    assert sum(r['source']=='020-2026' for r in original['records']) == 72
    assert all(r.get('verification',{}).get('status') in ('passed','passed_visual') for r in original['records'])
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        src = ROOT / 'data'
        write(root/'data/build-metadata.json', json.loads((src/'build-metadata.json').read_text('utf-8')))
        for name in ('046-2025','020-2026','021-2026'):
            write(root/'data/regulasi'/f'{name}.json', json.loads((src/'regulasi'/f'{name}.json').read_text('utf-8')))
        only_agama = copy.deepcopy(baseline)
        only_agama['active'][0]['enabled'] = False
        out = compile_db(root, only_agama)
        assert len(out['records']) == 78 and {r['source'] for r in out['records']}=={'020-2026','021-2026'}
        assert out['status'] == 'regulation_selection_changed_requires_audit'
        assert 'verification' not in out['meta']
        sample = next(r for r in original['records'] if r['group']=='Umum' and r['subject']=='Sejarah' and r['phase']=='F')
        replacement = copy.deepcopy(sample)
        replacement.update({'source':'cp-umum-2026-UJI', 'id':'contoh-2026-sejarah-F',
                            'text':'CONTOH UJI — bukan CP resmi', 'reviewed':False,
                            'verification':{'status':'not_verified'}})
        write(root/'data/regulasi/contoh-2026.json', {'schemaVersion':1, 'id':'cp-umum-2026-UJI',
             'sourceUrl':'https://example.org/contoh-uji-tidak-resmi', 'records':[replacement]})
        partial = copy.deepcopy(baseline)
        partial['active'].append({'id':'cp-umum-2026-UJI','file':'regulasi/contoh-2026.json','enabled':True,'exclude':[]})
        try:
            compile_db(root, partial)
        except ValueError as exc:
            assert 'ganda' in str(exc)
        else:
            raise AssertionError('CP duplikat harus ditolak')
        partial['active'][0]['exclude'] = [{'group':'Umum','subject':'Sejarah','phase':'F'}]
        updated = compile_db(root, partial)
        assert len(updated['records']) == 583
        assert sum(r['source']=='020-2026' for r in updated['records']) == 72
        assert sum(r['source']=='021-2026' for r in updated['records']) == 6
        assert any(r['id']=='contoh-2026-sejarah-F' for r in updated['records'])
        assert not any(r['id']==sample['id'] for r in updated['records'])
        assert updated['status'] == 'regulation_selection_changed_requires_audit'
        partial['active'][0]['exclude'] = [{'subject':'Nama Mapel yang Tidak Ada'}]
        try:
            compile_db(root, partial)
        except ValueError as exc:
            assert 'tidak cocok' in str(exc)
        else:
            raise AssertionError('Selector salah harus ditolak')
    print('PASS: baseline 583, disable 2025 keeps 78 agama dan kepercayaan, partial switch, duplicates and audit metadata')

if __name__ == '__main__':
    test()
