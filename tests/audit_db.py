"""Regression audit: reconstructed CP structure and recorded visual review of 2026 scan."""
import json,re,unicodedata,collections,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
db=json.loads((ROOT/'data/cp.json').read_text('utf-8'))
idx=json.loads((ROOT/'data/index_audit.json').read_text('utf-8'))
rec=db['records']; assert len(idx)==304,(len(idx),'source section count')
assert len(rec)==583
assert len(set(r['id'] for r in rec))==len(rec)
assert sum(r['source']=='020-2026' for r in rec)==72
assert sum(r['source']=='046-2025' for r in rec)==505
assert sum(r['source']=='021-2026' for r in rec)==6
assert sum(r['section'].startswith('046-2025') for r in idx)==291
assert sum(r['section'].startswith('020-2026') for r in idx)==12
P2025={'I':(7,22),'II':(23,347),'III':(348,1190),'IV':(1191,1287),'V':(1288,1691)}
P2026={'I':(4,44),'II':(45,79)}
bad=[]
for r in rec:
 lo,hi=({'Tunggal':(4,9)} if r['source']=='021-2026' else P2025 if r['source']=='046-2025' else P2026)[r['annex']]
 if not lo<=r['sectionPage']<=r['pageStart']<=r['pageEnd']<=hi:bad.append((r['id'],'page bounds'))
 if r['phase'] not in ('Fondasi','A','B','C','D','E','F'):bad.append((r['id'],'invalid phase'))
 if len(r['text'])<60:bad.append((r['id'],'short text'))
 if re.search(r'(?im)^\s*(?:D\.\s*Capaian Pembelajaran|A\.\s*Rasional|KEPALA,?|TTD\.|LAMPIRAN\s+[IVX]+)\s*$',r['text']):bad.append((r['id'],'non-CP content'))
 if re.search(r'(?im)^\s*[IVXLCDM]+(?:\.\d+)?\.?\s+CAPAIAN\s+PEMBELAJARAN\b',r['text']):bad.append((r['id'],'next title leaked'))
 if r['source']=='046-2025' and re.search(r'(?i)(Agama (Islam|Kristen|Katolik|Hindu|Buddha|Khonghucu)|Kepercayaan)',r['subject']) and 'Seni' not in r['subject']:bad.append((r['id'],'replaced 2025 religious still active'))
 if r['source']=='046-2025':
  assert r['reviewed'] is False
  assert r.get('verification',{}).get('status')=='passed'
 if r['source'] in ('020-2026','021-2026'):
  v=r.get('verification',{}).get('status')
  assert v=='passed_visual',(r['id'],v)
  assert r['reviewed'] == (v=='passed_visual')
assert not bad,bad[:25]
assert sum(r.get('verification',{}).get('status')=='passed_visual' for r in rec)==78
assert sum(r.get('verification',{}).get('status')=='table_review_pending' for r in rec)==0
assert all('[Isi tabel perlu ditinjau pada PDF asli]' not in r['text'] for r in rec)
# All original 2026 scan tables have 10 Christian subelements or 4 Catholic elements.
for r in rec:
 if r['id'].startswith(('020-2026-I-1.2-','020-2026-I-1.3-','020-2026-II-2.2-')):
  assert r['verification']['status']=='passed_visual'
  assert r['text'].count('Elemen:')==(4 if '-1.3-' in r['id'] else 10),r['id']

R={r['id']:r for r in rec}
assert 'pribadi yang bertumbuh dan berkembang' in R['020-2026-I-1.2-A']['text']
assert 'Murid memahami hidup berpola pada pribadi Yesus Kristus' in R['020-2026-I-1.3-E']['text']
assert 'me-nubuat-kan' in R['020-2026-I-1.3-C']['text']  # preserve source's odd spelling
assert 'sakramen-sakramen inisiasi yaitu aptis' in R['020-2026-I-1.3-D']['text'] # printed PDF typo, don't silently alter
assert 'Subelemen: Allah Pembaru\nCapaian Pembelajaran: –' in R['020-2026-II-2.2-B']['text']
assert 'Mensyukuri keberagaman agama, suku, budaya sebagai anugerah Allah.' in R['020-2026-II-2.2-B']['text']
assert 'ketergantungan hidup pada kedaulatan dan pemeliharaan Allah.' in R['020-2026-II-2.2-C']['text']
assert 'Mengidentifikasi talenta dirinya serta memanfaatkan bagi sesama.' in R['020-2026-II-2.2-D']['text']
assert 'Memaknai karya ciptaan Allah di keluarga, sekolah dan masyarakat.' in R['020-2026-II-2.2-D']['text']
assert R['020-2026-II-2.2-E']['pageEnd']==57
assert 'Menerapkan sikap ugahari dalam menjaga lingkungan hidup mengacu kepada teks Alkitab.' in R['020-2026-II-2.2-F']['text']

# Verify all named 2025 sections are represented or intentionally inactive.
missing=[]
for item in idx:
 if item['active'] and item['phases']:
  for ph in item['phases']:
   if not any(x['id']==item['section']+'-'+ph for x in rec):missing.append((item['section'],ph))
assert not missing,missing
no_phase=[r['subject'] for r in idx if r['active'] and not r['phases']]
assert no_phase==['Mata Pelajaran Pilihan SMK/MAK'],no_phase

# Critical regression examples from original audit.
def exists(subject,phase,group):return any(r['subject']==subject and r['phase']==phase and r['group']==group for r in rec)
for subject in ('Prakarya Dan Kewirausahaan Budi Daya','Prakarya Dan Kewirausahaan Kerajinan','Prakarya Dan Kewirausahaan Pengolahan','Prakarya Dan Kewirausahaan Rekayasa'):
 assert exists(subject,'F','Umum'),subject
assert exists('Informatika','F','Umum')
assert exists('Koding Dan Kecerdasan Artifisial','F','Umum')
assert exists('Ilmu Pengetahuan Sosial','E','Umum')
assert exists('Sejarah','F','Umum')
assert exists('Sejarah SMK/MAK','E','SMK')
assert not exists('Sejarah','E','Umum')
assert {r['phase'] for r in rec if r['source']=='021-2026'}==set('ABCDEF')
for r in rec:
 if r['source']=='021-2026':
  assert r['group']=='Umum' and len(re.findall(r'(?m)^\d+\.\d+\.?\s+.+
for section in [r for r in idx if r['section'].startswith('020-2026')]:
 assert set(section['phases'])==set('ABCDEF'),section

# Test eligibility mapping (a general SMA subject must not be shown as an SMK CP).
PHASE={'PAUD':'Fondasi','SD/MI':'ABC','SMP/MTs':'D','SMA/MA':'EF','SMK/MAK':'EF','Paket A':'ABC','Paket B':'D','Paket C':'EF','Pendidikan Khusus':'FondasiABCDEF'}
ALLOWED={'pendidikan pancasila','bahasa indonesia','matematika','pendidikan jasmaniolahraga dan kesehatan','seni musik','seni rupa','seni tari','seni teater','bahasa inggris','informatika'}
def eligible(r,grade):
 p=r['phase'];g=r['group'];s=r['subject'].lower()
 if grade=='PAUD':return g=='PAUD'
 if grade=='Pendidikan Khusus':return g=='Khusus'
 if p not in ('A','B','C') if grade in ('SD/MI','Paket A') else False:return False
 if p not in ({'SMP/MTs':'D','Paket B':'D','SMA/MA':'EF','Paket C':'EF','SMK/MAK':'EF'}.get(grade,'ABC')):return False
 if g=='Umum':
  if grade!='SMK/MAK':return True
  return r['source'] in ('020-2026','021-2026') or re.sub(r'[, ]+',' ',s).strip() in ALLOWED or s.replace(',','') in ALLOWED
 if g=='SMK':return grade=='SMK/MAK'
 if g=='Paket':return grade.startswith('Paket ')
 return False
keys=collections.defaultdict(list)
for r in rec:
 for grade in PHASE:
  if eligible(r,grade):
   subject=r['subject']
   if grade=='SMK/MAK' and subject=='Sejarah SMK/MAK':subject='Sejarah'
   if grade=='SMK/MAK' and subject in ('Seni Musik','Seni Tari','Seni Teater'): subject += ' (Konsentrasi Keahlian)' if r['group']=='SMK' else ' (Umum)'
   if grade=='Pendidikan Khusus':
    subject=re.sub('^Pendidikan Khusus\\s+','',subject,flags=re.I)
    if re.match('^Agama ',subject):subject='Pendidikan '+subject
   keys[(grade,subject.lower(),r['phase'])].append(r['id'])
conflicts={k:v for k,v in keys.items() if len(v)>1}
assert not conflicts,list(conflicts.items())[:10]
print('AUDIT PASS: records',len(rec),'headings',len(idx),'2026 OCR phase records',sum(r['source']=='020-2026' for r in rec),'unique grade-subject-phase',len(keys))

# Wording discrepancy is in the primary PDF: preserve quote but mark UI note.
assert {r["id"] for r in rec if r.get("sourceWarning")}=={"046-2025-II-XI-F", "046-2025-II-XXVIII-F"}
,r['text']))==5
for section in [r for r in idx if r['section'].startswith('020-2026')]:
 assert set(section['phases'])==set('ABCDEF'),section

# Test eligibility mapping (a general SMA subject must not be shown as an SMK CP).
PHASE={'PAUD':'Fondasi','SD/MI':'ABC','SMP/MTs':'D','SMA/MA':'EF','SMK/MAK':'EF','Paket A':'ABC','Paket B':'D','Paket C':'EF','Pendidikan Khusus':'FondasiABCDEF'}
ALLOWED={'pendidikan pancasila','bahasa indonesia','matematika','pendidikan jasmaniolahraga dan kesehatan','seni musik','seni rupa','seni tari','seni teater','bahasa inggris','informatika'}
def eligible(r,grade):
 p=r['phase'];g=r['group'];s=r['subject'].lower()
 if grade=='PAUD':return g=='PAUD'
 if grade=='Pendidikan Khusus':return g=='Khusus'
 if p not in ('A','B','C') if grade in ('SD/MI','Paket A') else False:return False
 if p not in ({'SMP/MTs':'D','Paket B':'D','SMA/MA':'EF','Paket C':'EF','SMK/MAK':'EF'}.get(grade,'ABC')):return False
 if g=='Umum':
  if grade!='SMK/MAK':return True
  return r['source']=='020-2026' or re.sub(r'[, ]+',' ',s).strip() in ALLOWED or s.replace(',','') in ALLOWED
 if g=='SMK':return grade=='SMK/MAK'
 if g=='Paket':return grade.startswith('Paket ')
 return False
keys=collections.defaultdict(list)
for r in rec:
 for grade in PHASE:
  if eligible(r,grade):
   subject=r['subject']
   if grade=='SMK/MAK' and subject=='Sejarah SMK/MAK':subject='Sejarah'
   if grade=='SMK/MAK' and subject in ('Seni Musik','Seni Tari','Seni Teater'): subject += ' (Konsentrasi Keahlian)' if r['group']=='SMK' else ' (Umum)'
   if grade=='Pendidikan Khusus':
    subject=re.sub('^Pendidikan Khusus\\s+','',subject,flags=re.I)
    if re.match('^Agama ',subject):subject='Pendidikan '+subject
   keys[(grade,subject.lower(),r['phase'])].append(r['id'])
conflicts={k:v for k,v in keys.items() if len(v)>1}
assert not conflicts,list(conflicts.items())[:10]
print('AUDIT PASS: records',len(rec),'headings',len(idx),'2026 OCR phase records',sum(r['source']=='020-2026' for r in rec),'unique grade-subject-phase',len(keys))

# Wording discrepancy is in the primary PDF: preserve quote but mark UI note.
assert {r["id"] for r in rec if r.get("sourceWarning")}=={"046-2025-II-XI-F", "046-2025-II-XXVIII-F"}
