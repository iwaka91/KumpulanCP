/* Kumpulan CP — ekspor Word (.doc berbasis HTML, dibuka Word/WPS/LibreOffice). Tanpa pustaka luar. */
(function(root){
 'use strict';
 const esc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
 const fileName=(...parts)=>parts.filter(Boolean).join('-').normalize('NFKD').replace(/[̀-ͯ]/g,'').replace(/[^A-Za-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,80)||'CP';
 const CSS='body{font-family:Calibri,Arial,sans-serif;font-size:11pt;line-height:1.45;color:#000}h1{font-size:18pt;margin:0 0 4pt}h2{font-size:14pt;margin:18pt 0 2pt;border-bottom:1.5pt solid #285a8c;padding-bottom:2pt}.sub{color:#444;font-size:9.5pt;margin:0 0 6pt}.cp-phase-banner{background:#eaf2fa;padding:4pt 6pt;font-weight:bold}.cp-section-title{font-size:12pt;font-weight:bold;margin:10pt 0 3pt}.cp-element{border:0.75pt solid #999;margin:6pt 0;padding:4pt 6pt}.cp-field-label{font-size:8pt;font-weight:bold;color:#555;text-transform:uppercase;display:block}.cp-field-value{margin:0 0 4pt}.cp-bullet-list{list-style:none;margin:2pt 0 6pt 0;padding:0}.cp-bullet-list li{margin:0 0 3pt 0}.note{background:#fff8e9;border-left:3pt solid #c98a2b;padding:4pt 6pt;margin:6pt 0;font-size:10pt}.foot{color:#555;font-size:9pt;margin-top:22pt;border-top:0.75pt solid #999;padding-top:4pt}';
 // items: [{heading, sub, html, note, folder}]
 function wordDocument(items,{title='Kumpulan CP',date=''}={}){
  const body=items.map(it=>`<h2>${esc(it.heading)}</h2><p class="sub">${esc(it.sub)}${it.folder?' · Folder: '+esc(it.folder):''}</p>${it.html}${it.note?`<p class="note"><b>Catatan saya:</b> ${esc(it.note).replace(/\n/g,'<br>')}</p>`:''}`).join('\n');
  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>${esc(title)}</title><!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]--><style>${CSS}</style></head><body><h1>${esc(title)}</h1><p class="sub">${esc(date)}</p>${body}<p class="foot">Kumpulan CP ©2026 | totogutomo.com · Teks CP bersumber dari regulasi resmi; periksa PDF primer saat mengutip untuk keperluan formal.</p></body></html>`;
 }
 function download(name,content,mime){
  const blob=new Blob(['﻿',content],{type:mime||'application/msword'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);
 }
 const api=Object.freeze({esc,fileName,wordDocument,download});
 root.CPExport=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
