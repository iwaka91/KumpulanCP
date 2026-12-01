#!/usr/bin/env python3
"""Build Kumpulan CP data from government source PDFs.

Requires pymupdf, Tesseract OCR with Indonesian language data.
Example: python scripts/build_from_pdfs.py --pdf2025 /tmp/a.pdf --pdf2026 /tmp/b.pdf
"""
import argparse, json, re, sys, subprocess, tempfile
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import fitz
from export_web_data import export


def read_pages(pdf):
    with fitz.open(pdf) as doc:
        return [{'page':i+1,'text':page.get_text(sort=True)} for i,page in enumerate(doc)]

def ocr_one(job):
    path,i=job
    with fitz.open(path) as doc:
        pix=doc[i].get_pixmap(matrix=fitz.Matrix(2.4 if i+1 in list(range(38,45))+list(range(75,80)) else 1.75, 2.4 if i+1 in list(range(38,45))+list(range(75,80)) else 1.75),colorspace=fitz.csGRAY,alpha=False)
    with tempfile.NamedTemporaryFile(suffix='.png') as temp:
        pix.save(temp.name)
        result=subprocess.run(['tesseract',temp.name,'stdout','-l',('ind+chi_sim' if i+1 in list(range(38,45))+list(range(75,80)) else 'ind'),'--psm','3'],capture_output=True,text=True,timeout=80)
    if result.returncode or len(result.stdout.strip())<30:
        raise RuntimeError(f'OCR gagal pada halaman {i+1}: {result.stderr[-160:]}')
    return {'page':i+1,'text':result.stdout}

def ocr_pages(pdf):
    with fitz.open(pdf) as doc: n=len(doc)
    with ThreadPoolExecutor(max_workers=3) as pool:
        pages=list(pool.map(ocr_one,[(str(pdf),i) for i in range(n)]))
    return pages

def norm(t): return t.replace('\u200b','').replace('\ufeff','').replace('\u00ad','')

def find_headings(pages,year):
    out=[]
    roman=r'[IVXLCDM]+(?:\.\d+)?\.?'
    for page_idx,page in enumerate(pages):
        lines=norm(page['text']).splitlines(keepends=True); pos=0
        for k,line in enumerate(lines):
            t=line.strip(); pat=(r'^(?:'+roman+r')\s+CAPAIAN PEMBELAJARAN\s+(.+)$' if year==2025 else r'^[12]\.\d+\s+CAPAIAN PEMBELAJARAN\s+(.+)$')
            match=re.match(pat,t,re.I)
            if match and t.upper()==t:
                title=match.group(1).strip()
                for extra in lines[k+1:k+10]:
                    x=norm(extra).strip()
                    if not x:continue
                    if re.match(r'^(?:[A-F]\s*\.|Rasional|Tujuan|Karakteristik|Capaian Pembelajaran)',x,re.I):break
                    if x.isupper() and len(x)<130 and len(title)<170:title+=' '+x
                    else:break
                title=re.sub(r'\s+',' ',title).strip(' .')
                if not title.startswith(('PADA PENDIDIKAN','UNTUK SD/MI','FASE FONDASI')):
                    out.append({'page_idx':page_idx,'pos':pos,'title':title})
            pos+=len(line)
    return out

def slice_text(pages,start,end):
    out=[]
    for i in range(start['page_idx'],end['page_idx']+1):
        s=norm(pages[i]['text']);a=start['pos'] if i==start['page_idx'] else 0
        b=end['pos'] if i==end['page_idx'] else len(s)
        if a<b:out.append(s[a:b].strip('\n'))
    return '\n'.join(out).strip()

def phases(s):
    markers=list(re.finditer(r'(?mi)^\s*D\s*[.]\s*Capaian Pembelajaran\s*$',s))
    if markers:beg=markers[-1].end()
    else:
        markers=list(re.finditer(r'(?mi)^\s*Capaian Pembelajaran\s*$',s))
        beg=markers[-1].end() if markers else 0
    hits=[]
    for m in re.finditer(r'(?mi)^\s*(?:[1-7]\s*[.)]\s*)?(?:(?:Pada\s+akhir)\s+)?Fase\s+(Fondasi|[A-F])\b[^\n]*',s[beg:]):
        idx=beg+m.start()
        if hits and hits[-1][0]==m.group(1).title() and idx-hits[-1][1]<170:continue
        hits.append((m.group(1).title(),idx,m.group(0).strip()))
    groups={}
    for i,(phase,start,label) in enumerate(hits):
        end=hits[i+1][1] if i+1<len(hits) else len(s)
        if end-start>80:groups.setdefault(phase,[]).append({'label':label,'teks':s[start:end].strip()})
    return groups

def annex(source,page):
    if source=='020-2026':return 'I' if page<45 else 'II'
    if page<23:return 'I'
    if page<348:return 'II'
    if page<1191:return 'III'
    if page<1288:return 'IV'
    return 'V'

def build(pages2025,pages2026):
    records=[]
    for source,pages,year in [('046-2025',pages2025,2025),('020-2026',pages2026,2026)]:
        heads=find_headings(pages,year)
        if len(heads)<(100 if year==2025 else 10):raise RuntimeError(f'Jumlah bagian terbaca terlalu sedikit: {year} {len(heads)}')
        for i,start in enumerate(heads):
            end=heads[i+1] if i+1<len(heads) else {'page_idx':len(pages)-1,'pos':len(norm(pages[-1]['text']))}
            raw=slice_text(pages,start,end)
            if len(raw)<25:continue
            title=start['title'].title();page=start['page_idx']+1;lam=annex(source,page)
            religious=bool(re.search(r'(AGAMA (ISLAM|KRISTEN|KATOLIK|HINDU|BUDDHA|KHONGHUCU)|KEPERCAYAAN)',title,re.I))
            current=source=='020-2026' or not religious
            if 'KEPERCAYAAN' in title.upper():current=False
            parts=phases(raw)
            if source=='046-2025' and lam=='I' and title.upper()=='PAUD':parts={'Fondasi':[{'label':'Fase Fondasi','teks':raw}]}
            r={'id':source+'-'+str(len(records)+1).zfill(4),'sumber':source,'lampiran':lam,'mata_pelajaran':title,
               'halaman_mulai':page,'halaman_akhir':end['page_idx']+1,'teks_fase':parts,'saat_ini':current}
            records.append(r)
    return export(records)

def main():
    p=argparse.ArgumentParser();p.add_argument('--pdf2025',required=True);p.add_argument('--pdf2026',required=True);p.add_argument('--out',default='data/cp.json');p.add_argument('--cache-dir',default='')
    a=p.parse_args();cache=Path(a.cache_dir) if a.cache_dir else None
    if cache and (cache/'_cp2025_pages.json').exists():one=json.loads((cache/'_cp2025_pages.json').read_text())
    else:one=read_pages(a.pdf2025)
    if cache and (cache/'_cp2026_ocr_pages.json').exists():two=json.loads((cache/'_cp2026_ocr_pages.json').read_text())
    else:two=ocr_pages(a.pdf2026)
    data=build(one,two)
    path=Path(a.out);path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    if len(data['records'])<300:raise RuntimeError('Jumlah entri terlalu kecil; periksa OCR dan PDF sumber.')
    print(f"Berhasil: {len(data['records'])} data fase, {path.stat().st_size} bytes")

if __name__=='__main__':
    # Only the v2 parser applies audited section/page boundaries.
    from rebuild_v2 import main as rebuilt_main
    rebuilt_main()
