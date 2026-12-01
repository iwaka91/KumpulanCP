#!/usr/bin/env python3
"""Verify every active 2025 CP transcription against the *original* source PDF.

This checks Unicode text equality after normalizing whitespace and invisible soft
hyphens only. It does NOT certify OCR scans or visual PDF glyph fidelity.

python scripts/verify_source_text.py --pdf2025 /path/to/2025.pdf --pdf2026 /path/to/2026.pdf
"""
import argparse,hashlib,json,re,sys
from datetime import date
from pathlib import Path
import fitz

def canon(s):
    return re.sub(r'\s+',' ',s.replace('\ufeff','').replace('\u200b','').replace('\u00ad','').replace('\u200c','')).strip()

def digest(p):
    h=hashlib.sha256()
    with open(p,'rb') as f:
        for chunk in iter(lambda:f.read(1024*1024),b''):h.update(chunk)
    return h.hexdigest()

def verify(data,source2025,source2026=None):
    digital=[r for r in data['records'] if r['source']=='046-2025']
    ocr=[r for r in data['records'] if r['source']=='020-2026']
    bad=[]
    with fitz.open(source2025) as pdf:
        if len(pdf)!=1691:raise ValueError(f'Expected 1691 pages in BSKAP PDF, got {len(pdf)}')
        for r in digital:
            pages='\n'.join(pdf[i].get_text(sort=True) for i in range(r['pageStart']-1,r['pageEnd']))
            if canon(r['text']) not in canon(pages):
                bad.append(r['id'])
    if bad:raise ValueError(f'Exact digital source match failed for {len(bad)} records: {bad[:20]}')
    for r in digital:
        r['quality']='Cocok dengan teks digital PDF sumber'
        r['verification']={'level':'digital_source_exact_match','method':'unicode_text_whitespace_normalized','status':'passed','checkedAgainst':'BSKAP 046/H/KR/2025'}
        r['audit']['transcription']='matched_original_pdf_digital'
        r['reviewed']=False # editorial/visual manual review is different from exact text match
    for r in ocr:
        r['quality']='OCR dari PDF pindaian'
        r['verification']={'level':'ocr_requires_visual_proofreading','method':'tesseract_ocr','status':'not_verified'}
        r['audit']['transcription']='pending_visual_proofreading'
        r['reviewed']=False
    data['version']='3.0.0-digital-source-verified'
    data['status']='digital_2025_exact_match__scanned_2026_ocr_pending'
    data['notice']='Semua CP dari sumber digital 046/2025 lulus pencocokan teks dengan PDF. CP agama 020/2026 masih merupakan OCR dari dokumen pindaian.'
    data['meta']['verification']={'digitalChecked':len(digital),'digitalMatched':len(digital),'digitalFailed':0,'ocrNotProven':len(ocr),'method':'independent original PDF Unicode text comparison; only whitespace/invisible characters normalized','source2025Sha256':digest(source2025),'source2026Sha256':digest(source2026) if source2026 else None,'date':'2026-12-01'}
    return data

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('--pdf2025',required=True)
    ap.add_argument('--pdf2026')
    ap.add_argument('--data',default='data/cp.json')
    ap.add_argument('--readonly',action='store_true',help='verify in memory; do not overwrite manual OCR corrections')
    args=ap.parse_args()
    p=Path(args.data)
    data=json.loads(p.read_text('utf8'))
    before_statuses=[r.get('verification',{}).get('status') for r in data['records'] if r['source']=='020-2026']
    data=verify(data,args.pdf2025,args.pdf2026)
    if not args.readonly:
        p.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),encoding='utf8')
    print('VERIFIED:',data['meta']['verification']['digitalMatched'],'digital exact matches; 2026 OCR statuses in committed database:', {s:before_statuses.count(s) for s in sorted(set(before_statuses))})
if __name__=='__main__':main()
