"""Export extracted CP sections to a browser JSON dataset. Source text is NOT editorially verified."""
import json,re,sys
from pathlib import Path
SOURCE_URL={
'046-2025':'https://kurikulum.kemendikdasmen.go.id/file/1753929861_manage_file.pdf',
'020-2026':'https://kurikulum.kemendikdasmen.go.id/file/Salinan%20Kepka%20BKPDM%20No.%20020%20Tahun%202026%20tentang%20Perubahan%20atas%20Keputusan%20Kepala%20BSKAP%20Kemendikdasmen%20No.%20046_H_KR_2025.pdf'}
def cleanup(s):
 s=re.sub(r'[\u200b\ufeff\u00ad]','',s)
 lines=[re.sub(r'[ \t]+',' ',x).strip() for x in s.splitlines()]
 return '\n'.join(x for x in lines if x).strip()
def export(records):
 result=[]
 for r in records:
  if not r.get('saat_ini'):continue
  sid=r['sumber']; title=re.sub(r'\s+',' ',r['mata_pelajaran']).strip();annex=r['lampiran']
  if annex=='I' and sid=='046-2025':group='PAUD'
  elif sid=='020-2026':group='Umum' if annex=='I' else 'Khusus'
  else:group={'II':'Umum','III':'SMK','IV':'Paket','V':'Khusus'}.get(annex,'Umum')
  for phase,parts in r.get('teks_fase',{}).items():
   if phase not in ('Fondasi','A','B','C','D','E','F'):continue
   body=cleanup('\n\n'.join(x.get('teks','') for x in parts))
   if len(body)<70:continue
   result.append({'id':r['id']+'-'+phase,'subject':title,'phase':phase,'group':group,
    'source':sid,'annex':annex,'pageStart':r['halaman_mulai'],'pageEnd':r['halaman_akhir'],
    'text':body,'reviewed':False,'quality':'OCR - perlu verifikasi ke PDF asli' if sid=='020-2026' else 'Ekstraksi otomatis - perlu pemeriksaan redaksi'})
 return {'version':'1.0.0-beta','status':'draft_extraction',
 'notice':'Hasil ekstraksi otomatis, bukan transkripsi resmi yang telah diaudit kata per kata. Cocokkan sumber PDF sebelum dipakai sebagai acuan formal.',
 'sources':SOURCE_URL,'records':result,'unavailable':['Pendidikan Kepercayaan terhadap Tuhan Yang Maha Esa dan Budi Pekerti (BKPDM 021 Tahun 2026 belum diimpor)']}
if __name__=='__main__':
 src=Path(sys.argv[1]);dst=Path(sys.argv[2] if len(sys.argv)>2 else 'data/cp.json')
 data=export(json.loads(src.read_text(encoding='utf8')))
 dst.parent.mkdir(parents=True,exist_ok=True)
 dst.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),encoding='utf8')
 print('Created',dst,'records',len(data['records']))
