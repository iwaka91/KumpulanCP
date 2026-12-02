import json,sys
from pathlib import Path
j=json.loads(Path('data/cp.json').read_text(encoding='utf-8'))
r=j['records'];assert len(r)>300,len(r)
assert any(x['subject']=='Ilmu Pengetahuan Sosial' and x['phase']=='E' and x['group']=='Umum' for x in r)
assert any(x['subject']=='Sejarah' and x['phase']=='F' and x['group']=='Umum' for x in r)
assert any(x['subject'].lower().startswith('sejarah smk') and x['phase']=='E' and x['group']=='SMK' for x in r)
assert not any(x['subject']=='Sejarah' and x['phase']=='E' and x['group']=='Umum' for x in r)
assert any(x['source']=='020-2026' for x in r)
assert len(r)==583
assert {x['phase'] for x in r if x['source']=='021-2026'}==set('ABCDEF')
assert all(x['verification']['status']=='passed_visual' for x in r if x['source']=='021-2026')
assert all(x['text'].strip() and x['pageStart']>0 for x in r)
print('Pemeriksaan database OK:',len(r),'entri')
