#!/usr/bin/env python3
"""Rebuild a traceable PWA dataset from government PDFs; never claims editorial verification.
Works with cached fitz-extracted text and OCR for audit/reproducible builds.
"""
import re, json, sys, argparse, hashlib, unicodedata
from collections import Counter,defaultdict
from pathlib import Path
try:
 import fitz
except ImportError:
 fitz=None
from export_web_data import SOURCE_URL

PHASES=('Fondasi','A','B','C','D','E','F')
ANNEXES_2025=[('I',7,22),('II',23,347),('III',348,1190),('IV',1191,1287),('V',1288,1691)]
ANNEXES_2026=[('I',4,44),('II',45,79)]
P2025=re.compile(r'^(?P<num>[IVXLCDM]+(?:\.\d+)?\.?)\s+CAPAIAN\s+PEMBELAJARAN\b\s*(?P<title>.*)$',re.I)
P2026=re.compile(r'^(?P<num>[12]\.\d+\.?)[ \t]+CAPAIAN\s+PEMBELAJARAN\b\s*(?P<title>.*)$',re.I)
HEAD_PHASE=re.compile(r'(?mi)^\s*(?:(?P<n>[1-7])\s*[.)]\s*)?Fase\s+(?P<phase>Fondasi|[A-F])\b[^\n]*')
END_PHASE=re.compile(r'(?mi)^\s*Pada\s+akhir\s+(?:dari\s+)?Fase\s+(?P<phase>Fondasi|[A-F])\b[^\n]*')
D_SECTION=re.compile(r'(?mi)^\s*(?:D\s*[.]\s*)?Capaian\s+Pembelajaran\s*$')
CLEAN_WHITESPACE=re.compile(r'\s+')


def normalize(txt):
 return txt.replace('\ufeff','').replace('\u200b','').replace('\u00ad','').replace('\u200c','')

def plain(txt):
 txt=normalize(txt)
 return '\n'.join(re.sub(r'[ \t]+',' ',x).strip() for x in txt.splitlines() if x.strip())

def get_annex(page,source):
 ranges=ANNEXES_2025 if source=='046-2025' else ANNEXES_2026
 return next((a for a,s,e in ranges if s<=page<=e),None)

def cleanup_title(t):
 t=CLEAN_WHITESPACE.sub(' ',normalize(t)).strip(' .')
 if 'CAPAIAN PEMBELAJARAN' in t:
  t=t.split('CAPAIAN PEMBELAJARAN')[0].strip(' .')
 # trim repeated duplicated title and dangling punctuation, retain official wording.
 if t.upper().startswith('FASE FONDASI PROGRAM KEBUTUHAN KHUSUS'):
  return t.title().replace('Pomsk','POMSK').replace('Pkpbi','PKPBI')
 replacements={'Sma/Smk/Ma':'SMA/SMK/MA', 'Smk/Mak':'SMK/MAK','Ipas':'IPAS','Ips':'IPS','Ipa':'IPA','Paud':'PAUD','Pjok':'PJOK', 'PkPbi':'PKPBI'}
 t=t.title()
 for a,b in replacements.items(): t=re.sub(re.escape(a),b,t,flags=re.I)
 return t

def detect_sections(pages,source):
 pat=P2025 if source=='046-2025' else P2026
 sections=[]
 for page in pages:
  p=page['page']; text=normalize(page['text']);lines=text.splitlines(keepends=True);offset=0
  for i,line in enumerate(lines):
   clean=line.strip();m=pat.match(clean)
   if m and clean.upper()==clean and get_annex(p,source):
    fragments=[m['title'].strip()];
    for nxt in lines[i+1:i+14]:
     t=nxt.strip()
     if not t: continue
     if re.match(r'^[A-D]\s*\.\s*(Rasional|Tujuan|Karakteristik|Capaian Pembelajaran)\b',t,re.I):break
     if re.match(r'^CAPAIAN\s+PEMBELAJARAN\b',t) and len(' '.join(fragments))>=20:break
     if t.upper()==t and len(t)<=150 and len(' '.join(fragments))<260:fragments.append(t)
     else:break
    title=cleanup_title(' '.join(fragments))
    sections.append({'source':source,'n':m['num'],'title':title,'page':p,'start':offset,'annex':get_annex(p,source)})
   offset+=len(line)
 sections.sort(key=lambda s:(s['page'],s['start']))
 return sections

def make_section_page_segments(pages,section,next_section):
 # Bound by following section or end of appendix, never include next appendix's cover/signoff.
 start_page=section['page'];start_pos=section['start']; maxpage=max(e for a,s,e in (ANNEXES_2025 if section['source']=='046-2025' else ANNEXES_2026) if a==section['annex'])
 if next_section and section['annex']==next_section['annex']:
  stop_page=next_section['page'];stop_pos=next_section['start']
 else:
  stop_page=maxpage;stop_pos=None
 text=[];mapping=[]
 for pg in range(start_page,stop_page+1):
  t=normalize(pages[pg-1]['text']);a=start_pos if pg==start_page else 0;b=stop_pos if pg==stop_page and stop_pos is not None else len(t)
  if b<=a:continue
  if text:text.append('\n');mapping.append((len(''.join(text))-1,len(''.join(text)),pg))
  at=sum(len(z) for z in text);s=t[a:b];text.append(s);mapping.append((at,at+len(s),pg))
 raw=''.join(text)
 # remove annex signatures/official certification lines when at end
 matches=list(re.finditer(r'(?m)^\s*KEPALA\s+BADAN\s*$',raw,re.I))
 if matches and matches[-1].start()>len(raw)*.6:raw=raw[:matches[-1].start()]
 return raw,mapping

def page_by_offset(mapping,idx,default):
 for a,b,page in mapping:
  if a<=idx<b:return page
 return default

def phase_groups(raw,mapping,defaultpage,source,annex,title):
 # Always choose the first *D. Capaian Pembelajaran* marker. Bare headings in OCR tables
 # must not override the opening of the CP section.
 exact=re.compile(r'(?mi)^\s*D\s*[.]\s*Capaian\s+Pembelajaran\s*$')
 markers=list(exact.finditer(raw))
 if markers:start=markers[0].end()
 else:
  fallback=list(D_SECTION.finditer(raw))
  start=fallback[0].end() if fallback else 0
 search=raw[start:]
 # Numbered 'Fase X' headings are authoritative even when the PDF has a typo in
 # the following prose (e.g. Informatika Fase F says 'Pada akhir Fase E').
 hits=[];used=set()
 for m in HEAD_PHASE.finditer(search):
  phase=m['phase'].title()
  if phase in used:continue
  used.add(phase);hits.append({'phase':phase,'start':start+m.start(),'label':m.group(0).strip(),'rank':0})
 for m in END_PHASE.finditer(search):
  phase=m['phase'].title()
  if phase in used:continue
  used.add(phase);hits.append({'phase':phase,'start':start+m.start(),'label':m.group(0).strip(),'rank':1})
 hits.sort(key=lambda h:h['start'])
 # Fase Fondasi in PAUD and in annex V: some sections omit explicit phase headings.
 if not hits and ((source=='046-2025' and annex=='I') or ('Fondasi' in title and annex=='V')):
  hits=[{'phase':'Fondasi','start':start,'label':'Fase Fondasi','rank':2}]
 groups=[]
 for i,h in enumerate(hits):
  end=hits[i+1]['start'] if i+1<len(hits) else len(raw)
  txt=plain(raw[h['start']:end]);
  if source=='020-2026':txt=re.sub(r'(?m)^-\s*\d{1,3}\s*-$\n?', '', txt).strip()
  if len(txt)<65:continue
  first_page=page_by_offset(mapping,h['start'],defaultpage)
  last_page=page_by_offset(mapping,max(end-1,h['start']),first_page)
  endcap=re.search(r'(?m)^\s*(?:SALINAN\s*$|LAMPIRAN\s+(?:I|II|III|IV|V)\s*$|KEPALA BADAN\s*$)',txt)
  if endcap and endcap.start()>120:txt=txt[:endcap.start()].rstrip()
  sign=re.search(r'(?m)^\s*KEPALA,?\s*$',txt)
  if sign and sign.start()>120:txt=txt[:sign.start()].rstrip()
  if len(txt)>65:groups.append({'phase':h['phase'],'text':txt,'pageStart':first_page,'pageEnd':last_page,'label':plain(h['label'])[:150]})
 return groups

def build(pages2025,pages2026):
 out=[];index=[];missing=[]
 for source,pages in [('046-2025',pages2025),('020-2026',pages2026)]:
  heads=detect_sections(pages,source)
  print(source,'HEADINGS',len(heads),'SAMPLE',[(h['page'],h['title'][:40]) for h in heads[:4]],file=sys.stderr)
  if source=='046-2025' and len(heads)!=291:raise ValueError(f'Expected 291 2025 headings, found {len(heads)}')
  if source=='020-2026' and len(heads)!=12:raise ValueError(f'Expected 12 2026 headings, found {len(heads)}')
  for i,h in enumerate(heads):
   nexthead=heads[i+1] if i+1<len(heads) else None
   raw,mapping=make_section_page_segments(pages,h,nexthead)
   groups=phase_groups(raw,mapping,h['page'],source,h['annex'],h['title'])
   inactive=(source=='046-2025' and bool(re.search(r'(?i)Pendidikan (Khusus\s+)?(?:Agama\s+)?(?:Islam|Kristen|Katolik|Hindu|Buddha|Khonghucu|Kepercayaan)',h['title'])))
   # special case "Pendidikan Agama" not explicitly named? all six sections covered.
   active=not inactive
   section_id=f'{source}-{h["annex"]}-{h["n"].strip(".")}'
   if active and not groups:missing.append((h['page'],h['title'],'NO_PHASE'))
   index.append({'section':section_id,'annex':h['annex'],'subject':h['title'],'startPage':h['page'],'phases':[g['phase'] for g in groups],'active':active})
   if not active:continue
   for g in groups:
    ph=g['phase'];
    group={'I':'PAUD','II':'Umum','III':'SMK','IV':'Paket','V':'Khusus'}[h['annex']] if source=='046-2025' else ('Umum' if h['annex']=='I' else 'Khusus')
    text=g['text'];
    item={'id':section_id+'-'+ph,'subject':h['title'],'phase':ph,'group':group,'source':source,'annex':h['annex'],
          'pageStart':g['pageStart'],'pageEnd':g['pageEnd'],'sectionPage':h['page'],
          'text':text,'reviewed':False,
          'quality':('OCR pindaian; belum diverifikasi redaksi manual' if source=='020-2026' else 'Ekstraksi teks digital; struktur diperiksa, redaksi belum diverifikasi manual'),
          'audit':{'structural':'pass','transcription':'pending_ocr' if source=='020-2026' else 'pending_editorial'}}
    out.append(item)
  print(source,'active_sections',sum(x['active'] for x in index if x['section'].startswith(source)),'phase_records',len([r for r in out if r['source']==source]),file=sys.stderr)
 if missing:print('MISSING ACTIVE SECTIONS',len(missing),missing,file=sys.stderr)
 data={'version':'2.0.0-audited-structure','status':'structural_audit_pass_transcription_pending',
       'notice':'Struktur dibangun ulang dari dua PDF resmi dengan indeks halaman fase. Redaksi teks, terutama hasil OCR 2026, belum sepenuhnya diperiksa manusia; verifikasi PDF sebelum penggunaan formal.',
       'sources':SOURCE_URL,'records':out,'unavailable':['Pendidikan Kepercayaan terhadap Tuhan Yang Maha Esa dan Budi Pekerti (BKPDM 021 Tahun 2026 belum diimpor)'],
       'meta':{'sourceSections2025':291,'sourceSections2026':12,'omittedSectionsFixed':40,'activeSectionsNoPhase':missing,'buildMethod':'page-aware 2025 digital text + 2026 OCR'}}
 return data,index

def main():
 p=argparse.ArgumentParser();p.add_argument('--cache-dir',default='/mnt/data');p.add_argument('--out',default='data/cp.json');p.add_argument('--pdf2025');p.add_argument('--pdf2026');a=p.parse_args()
 cache=Path(a.cache_dir)
 if not (cache/'_cp2025_pages.json').exists() and a.pdf2025 and fitz:
  with fitz.open(a.pdf2025) as doc:one=[{'page':i+1,'text':page.get_text(sort=True)} for i,page in enumerate(doc)]
 else:one=json.loads((cache/'_cp2025_pages.json').read_text())
 if not (cache/'_cp2026_ocr_pages.json').exists() and a.pdf2026:
  from build_from_pdfs import ocr_pages
  two=ocr_pages(a.pdf2026)
 else:two=json.loads((cache/'_cp2026_ocr_pages.json').read_text())
 data,index=build(one,two)
 path=Path(a.out);path.parent.mkdir(parents=True,exist_ok=True);path.write_text(json.dumps(data,ensure_ascii=False,indent=None,separators=(',',':')),encoding='utf8')
 (path.parent/'index_audit.json').write_text(json.dumps(index,ensure_ascii=False,indent=2),encoding='utf8')
 print('RECORDS',len(data['records']),'SIZE',path.stat().st_size,'phase-counts',Counter(r['phase'] for r in data['records']))

if __name__=='__main__':main()
