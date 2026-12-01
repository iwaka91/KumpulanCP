#!/usr/bin/env python3
"""Generate Kumpulan CP JSON directly from the official 2025 and 2026 PDF files.
The 2026 source is scanned: OCR is explicitly marked unverified.
Requires PyMuPDF and Indonesian Tesseract language data.
"""
import argparse,json,re,subprocess,tempfile
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import fitz
from export_web_data import export
def read_pdf(path):
 with fitz.open(path) as doc:
  return [{'page':i+1,'text':p.get_text(sort=True)} for i,p in enumerate(doc)]
def ocr_one(job):
 path,i=job
 with fitz.open(path) as doc:pix=doc[i].get_pixmap(matrix=fitz.Matrix(1.75,1.75),colorspace=fitz.csGRAY,alpha=False)
 with tempfile.NamedTemporaryFile(suffix='.png') as f:
  pix.save(f.name)
  p=subprocess.run(['tesseract',f.name,'stdout','-l','ind','--psm','3'],capture_output=True,text=True,timeout=80)
 if p.returncode or len(p.stdout.strip())<30:raise RuntimeError('OCR failed page '+str(i+1))
 return {'page':i+1,'text':p.stdout}
def ocr_pdf(path):
 with fitz.open(path) as doc:n=len(doc)
 with ThreadPoolExecutor(max_workers=3) as pool:return list(pool.map(ocr_one,[(str(path),i) for i in range(n)]))
def norm(s):return s.replace('\u200b','').replace('\ufeff','').replace('\u00ad','')
def headings(pages,year):
 found=[];roman=r'[IVXLCDM]+(?:\.\d+)?\.?'
 for i,p in enumerate(pages):
  pos=0;lines=norm(p['text']).splitlines(keepends=True)
  for k,line in enumerate(lines):
   t=line.strip();pat=(r'^(?:'+roman+r')\s+CAPAIAN PEMBELAJARAN\s+(.+)$' if year==2025 else r'^[12]\.\d+\s+CAPAIAN PEMBELAJARAN\s+(.+)$')
   m=re.match(pat,t,re.I)
   if m and t.upper()==t:
    title=m.group(1).strip()
    for extra in lines[k+1:k+10]:
     x=norm(extra).strip()
     if not x:continue
     if re.match(r'^(?:[A-F]\s*\.|Rasional|Tujuan|Karakteristik|Capaian Pembelajaran)',x,re.I):break
     if x.isupper() and len(x)<130 and len(title)<170:title+=' '+x
     else:break
    title=re.sub(r'\s+',' ',title).strip(' .')
    if not title.startswith(('PADA PENDIDIKAN','UNTUK SD/MI','FASE FONDASI')):
     found.append({'page_idx':i,'pos':pos,'title':title})
   pos+=len(line)
 return found
def section(pages,first,last):
 spans=[]
 for i in range(first['page_idx'],last['page_idx']+1):
  s=norm(pages[i]['text']);a=first['pos'] if i==first['page_idx'] else 0
  b=last['pos'] if i==last['page_idx'] else len(s)
  if a<b:spans.append(s[a:b].strip('\n'))
 return '\n'.join(spans).strip()
def phase_groups(s):
 markers=list(re.finditer(r'(?mi)^\s*D\s*[.]\s*Capaian Pembelajaran\s*$',s))
 if markers:beg=markers[-1].end()
 else:
  markers=list(re.finditer(r'(?mi)^\s*Capaian Pembelajaran\s*$',s))
  beg=markers[-1].end() if markers else 0
 hits=[]
 for m in re.finditer(r'(?mi)^\s*(?:[1-7]\s*[.)]\s*)?(?:(?:Pada\s+akhir)\s+)?Fase\s+(Fondasi|[A-F])\b[^\n]*',s[beg:]):
  idx=beg+m.start();ph=m.group(1).title()
  if hits and hits[-1][0]==ph and idx-hits[-1][1]<170:continue
  hits.append((ph,idx,m.group(0).strip()))
 result={}
 for i,(ph,pos,label) in enumerate(hits):
  end=hits[i+1][1] if i+1<len(hits) else len(s)
  if end-pos>80:result.setdefault(ph,[]).append({'label':label,'teks':s[pos:end].strip()})
 return result
def annex(year,page):
 if year==2026:return 'I' if page<45 else 'II'
 if page<23:return 'I'
 if page<348:return 'II'
 if page<1191:return 'III'
 if page<1288:return 'IV'
 return 'V'
def build(one,two):
 records=[]
 for sid,pages,year in [('046-2025',one,2025),('020-2026',two,2026)]:
  heads=headings(pages,year)
  if len(heads)<(100 if year==2025 else 10):raise RuntimeError('Too few headings for '+str(year)+': '+str(len(heads)))
  for i,h in enumerate(heads):
   nxt=heads[i+1] if i+1<len(heads) else {'page_idx':len(pages)-1,'pos':len(norm(pages[-1]['text']))}
   raw=section(pages,h,nxt)
   if len(raw)<25:continue
   title=h['title'].title();page=h['page_idx']+1;ann=annex(year,page)
   religious=bool(re.search(r'(AGAMA (ISLAM|KRISTEN|KATOLIK|HINDU|BUDDHA|KHONGHUCU)|KEPERCAYAAN)',title,re.I))
   active=(year==2026 or not religious) and 'KEPERCAYAAN' not in title.upper()
   groups=phase_groups(raw)
   if year==2025 and ann=='I' and title.upper()=='PAUD':groups={'Fondasi':[{'label':'Fase Fondasi','teks':raw}]}
   records.append({'id':sid+'-'+str(len(records)+1).zfill(4),'sumber':sid,'lampiran':ann,
    'mata_pelajaran':title,'halaman_mulai':page,'halaman_akhir':nxt['page_idx']+1,
    'teks_fase':groups,'saat_ini':active})
 return export(records)
def main():
 p=argparse.ArgumentParser();p.add_argument('--pdf2025',required=True);p.add_argument('--pdf2026',required=True);p.add_argument('--out',default='data/cp.json');p.add_argument('--cache-dir',default='')
 a=p.parse_args();cache=Path(a.cache_dir) if a.cache_dir else None
 one=json.loads((cache/'_cp2025_pages.json').read_text()) if cache and (cache/'_cp2025_pages.json').exists() else read_pdf(a.pdf2025)
 two=json.loads((cache/'_cp2026_ocr_pages.json').read_text()) if cache and (cache/'_cp2026_ocr_pages.json').exists() else ocr_pdf(a.pdf2026)
 data=build(one,two);dest=Path(a.out);dest.parent.mkdir(parents=True,exist_ok=True)
 dest.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
 if len(data['records'])<300:raise RuntimeError('Unexpectedly low record count '+str(len(data['records'])))
 print('Created',len(data['records']),'phase entries in',dest)
if __name__=='__main__':main()
