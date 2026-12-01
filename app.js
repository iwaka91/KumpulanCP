(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const controls={grade:$('jenjang'),subject:$('mapel'),phase:$('fase')};
 const result=$('result');
 const quick={input:$('keyword'),form:$('keyword-form'),grade:$('keyword-grade'),phase:$('keyword-phase'),results:$('keyword-results')};
 let db,installPrompt,searchIndex=[],searchTimer=null,shown=0;
 const GRADES=['PAUD','SD/MI','SMP/MTs','SMA/MA','SMK/MAK','Paket A','Paket B','Paket C','Pendidikan Khusus'];
 const PHASES={'PAUD':['Fondasi'],'SD/MI':['A','B','C'],'SMP/MTs':['D'],'SMA/MA':['E','F'],'SMK/MAK':['E','F'],'Paket A':['A','B','C'],'Paket B':['D'],'Paket C':['E','F'],'Pendidikan Khusus':['Fondasi','A','B','C','D','E','F']};
 const ALIASES=[[/\bSmk\s*\/\s*Mak\b/ig,'SMK/MAK'],[/\bIpas\b/ig,'IPAS'],[/\bIpa\b/ig,'IPA'],[/\bIps\b/ig,'IPS']];
 const canon=x=>String(x||'').toLocaleLowerCase('id').normalize('NFKD').replace(/\p{M}/gu,'').replace(/[^a-z0-9]/g,'');
 const SMK_GENERAL=new Set(['pendidikanpancasila','bahasaindonesia','matematika','pendidikanjasmaniolahragadankesehatan','senimusik','senirupa','senitari','seniteater','bahasainggris','informatika']);
 const SMK_ART=new Set(['senimusik','senitari','seniteater']);
 function subjectName(row,grade){
  let s=row.subject;for(const [a,b] of ALIASES)s=s.replace(a,b);
  if(row.group==='SMK' && /^Sejarah SMK\/MAK$/i.test(s))return 'Sejarah';
  if(row.group==='Khusus'){
   s=s.replace(/^Pendidikan Khusus\s+/i,'');
   if(/^Agama\s+/i.test(s))s='Pendidikan '+s;
  }
  if(grade==='SMK/MAK'&&SMK_ART.has(canon(s))){
   s+=' '+(row.group==='SMK'?'(Konsentrasi Keahlian)':'(Umum)');
  }
  return s;
 }
 function relevant(r,grade){
  const group=r.group,phase=r.phase;
  if(group==='PAUD')return grade==='PAUD';
  if(group==='Khusus')return grade==='Pendidikan Khusus';
  if(grade==='Pendidikan Khusus'||grade==='PAUD')return false;
  if(!(PHASES[grade]||[]).includes(phase))return false;
  if(group==='Umum'){
   if(grade!=='SMK/MAK')return true;
   // Lampiran III lists exactly which general subjects refer to Lampiran II.
   return r.source==='020-2026' || SMK_GENERAL.has(canon(r.subject));
  }
  if(group==='SMK')return grade==='SMK/MAK';
  if(group==='Paket')return grade.startsWith('Paket ');
  return false;
 }
 function available(grade){return (db?.records||[]).filter(r=>relevant(r,grade));}
 function options(sel,items,prompt,chosen){sel.replaceChildren();const empty=document.createElement('option');empty.value='';empty.textContent=prompt;sel.appendChild(empty);for(const item of items){const o=document.createElement('option');o.value=item.value;o.textContent=item.label;sel.appendChild(o)}if(chosen&&items.some(i=>i.value===chosen))sel.value=chosen;else if(items.length)sel.value=items[0].value;}
 function updateGrade(keep=false){const grade=controls.grade.value,oldSubject=keep?controls.subject.value:null,oldPhase=keep?controls.phase.value:null;
  const names=[...new Set(available(grade).map(r=>subjectName(r,grade)))].sort((a,b)=>a.localeCompare(b,'id'));
  options(controls.subject,names.map(x=>({value:x,label:x})),'Pilih mata pelajaran',oldSubject);
  options(controls.phase,(PHASES[grade]||[]).map(x=>({value:x,label:x==='Fondasi'?'Fase Fondasi':'Fase '+x})), 'Pilih fase',oldPhase);
  $('submit').disabled=!names.length;result.replaceChildren();
 }
 const tag=(name,cls,text)=>{const e=document.createElement(name);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
 function linkFor(r){const base=db.sources[r.source];return `${base}#page=${r.pageStart}`;}
 function showRecord(r,grade,keyword=''){const card=tag('article','result-card');const heading=tag('div','card-heading');const info=tag('div','');info.append(tag('span','overline',`Fase ${r.phase} · ${grade}`),tag('h2','',subjectName(r,grade)),tag('div','subline',`Lampiran ${r.annex} · Halaman ${r.pageStart}–${r.pageEnd} · ${r.source==='020-2026'?'BKPDM 020/2026':r.source==='046-2025'?'BSKAP 046/H/KR/2025':r.source}`));heading.append(info,tag('span','tag','Sumber regulasi'));card.append(heading);
 const verifyStatus=r.verification?.status;
 const verified=verifyStatus==='passed'||verifyStatus==='passed_visual';
 const verifyLabel=verifyStatus==='passed'?'✓ Cocok dengan teks digital PDF sumber':verifyStatus==='passed_visual'?'✓ Ditelaah visual terhadap pindaian sumber':'Belum diverifikasi terhadap keputusan sumber';
 const state=tag('div',verified?'verification verified':'verification scan',verifyLabel);card.append(state);if(r.sourceWarning)card.append(tag('div','warning',r.sourceWarning));
 const body=tag('div','cp-content');window.CPFormatter.render(body,r.text);if(keyword)highlightTerms(body,keyword);card.append(body);
 const actions=tag('div','actions');const copy=tag('button','outline','⧉ Salin teks CP');copy.type='button';copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(r.text);copy.textContent='✓ Tersalin'}catch(_){copy.textContent='Salin tidak tersedia; seleksi teks secara manual'}setTimeout(()=>copy.textContent='⧉ Salin teks CP',2000)});actions.append(copy);
 const source=tag('a','outline','Lihat PDF asli ↗');source.href=linkFor(r);source.target='_blank';source.rel='noopener noreferrer';actions.append(source);card.append(actions);card.append(tag('p','source',`ID data: ${r.id} · Status: ${verifyStatus==='passed'?'cocok teks PDF digital':verifyStatus==='passed_visual'?'ditelaah visual dari gambar PDF':'belum diverifikasi'} · Sumber: ${r.source}`));result.append(card);
 }
 function setSearch(grade,subject,phase,keyword=''){controls.grade.value=grade;updateGrade();controls.subject.value=subject;controls.phase.value=phase;runSearch(keyword);}
 function highlightTerms(container,query){
  const words=window.CPSearch.tokens(query).filter(x=>x.length>=2);
  if(!words.length)return;
  const rx=new RegExp('('+words.join('|')+')','gi');
  const walker=document.createTreeWalker(container,NodeFilter.SHOW_TEXT);const nodes=[];
  while(walker.nextNode())nodes.push(walker.currentNode);
  for(const node of nodes){const value=node.nodeValue;if(!rx.test(value)){rx.lastIndex=0;continue}rx.lastIndex=0;
   const frag=document.createDocumentFragment();let start=0;for(const m of value.matchAll(rx)){const i=m.index;if(i>start)frag.append(document.createTextNode(value.slice(start,i)));const mark=tag('mark','keyword-mark',m[0]);frag.append(mark);start=i+m[0].length;}if(start<value.length)frag.append(document.createTextNode(value.slice(start)));node.replaceWith(frag);
  }
 }
 function setQuickPhase(){const previous=quick.phase.value;const opts=[...new Set((PHASES[quick.grade.value]||['Fondasi','A','B','C','D','E','F']))];options(quick.phase,opts.map(x=>({value:x,label:x==='Fondasi'?'Fase Fondasi':'Fase '+x})),'Semua fase',previous);if(!previous||!opts.includes(previous))quick.phase.value='';}
 function excerpt(row,query){const text=String(row.text||'').replace(/\s+/g,' ').trim();if(!text)return '';
  const low=text.toLocaleLowerCase('id'),parts=window.CPSearch.tokens(query);
  let pos=low.indexOf(query.toLocaleLowerCase('id'));
  if(pos<0)for(const word of parts){pos=low.indexOf(word);if(pos>=0)break;}
  if(pos<0)pos=0;const start=Math.max(0,pos-48),end=Math.min(text.length,Math.max(pos+110,start+205));
  return (start?'…':'')+text.slice(start,end).trim()+(end<text.length?'…':'');
 }
 function renderQuick(){if(!db)return;const query=quick.input.value.trim();quick.results.replaceChildren();shown=0;
  if(!query)return;
  if(window.CPSearch.normalize(query).length<2){quick.results.append(tag('p','quick-empty','Masukkan setidaknya dua karakter.'));return;}
  const filters={grade:quick.grade.value,phase:quick.phase.value};const found=window.CPSearch.search(searchIndex,query,{...filters,limit:12});shown=found.results.length;
  const summary=tag('p','quick-count',found.total?found.total+' hasil cocok · menampilkan '+shown+' pertama':'Belum ada CP yang cocok');quick.results.append(summary);
  const list=tag('div','quick-list');quick.results.append(list);
  const renderItem=({item,grade})=>{const r=item.row;const article=tag('article','quick-item');const head=tag('div','quick-item-head');const h=tag('h3','',subjectName(r,grade));head.append(h,tag('span','quick-phase','Fase '+r.phase));article.append(head);
   article.append(tag('p','quick-meta',item.grades.join(' · ')+' · '+(r.source==='020-2026'?'BKPDM 020/2026':r.source==='046-2025'?'BSKAP 046/2025':r.source)));
   const snip=tag('p','quick-excerpt',excerpt(r,query));highlightTerms(snip,query);article.append(snip);
   const open=tag('button','quick-open','Buka CP lengkap →');open.type='button';open.addEventListener('click',()=>setSearch(grade,subjectName(r,grade),r.phase,query));article.append(open);list.append(article);
  };
  for(const match of found.results)renderItem(match);
  if(found.total>shown){const more=tag('button','more-results','Tampilkan 12 lagi ('+(found.total-shown)+' tersisa)');more.type='button';quick.results.append(more);more.addEventListener('click',()=>{const next=window.CPSearch.search(searchIndex,query,{...filters,limit:12,offset:shown});next.results.forEach(renderItem);shown+=next.results.length;summary.textContent=found.total+' hasil cocok · menampilkan '+shown;if(shown>=found.total)more.remove();else more.textContent='Tampilkan 12 lagi ('+(found.total-shown)+' tersisa)';});}
 }
 function initQuick(){options(quick.grade,GRADES.map(x=>({value:x,label:x})),'Semua jenjang','');quick.grade.value='';setQuickPhase();searchIndex=window.CPSearch.createIndex(db.records,GRADES,relevant,subjectName);
  quick.form.addEventListener('submit',e=>{e.preventDefault();if(searchTimer)clearTimeout(searchTimer);renderQuick();});
  quick.input.addEventListener('input',()=>{clearTimeout(searchTimer);searchTimer=setTimeout(renderQuick,180);});
  quick.grade.addEventListener('change',()=>{setQuickPhase();renderQuick();});quick.phase.addEventListener('change',renderQuick);
 }

 function alternate(label,grade,subject,phase,why){const b=tag('button','alternative');b.type='button';b.append(tag('strong','',label),tag('small','',why));b.addEventListener('click',()=>{setSearch(grade,subject,phase);window.scrollTo({top:500,behavior:'smooth'})});return b}
 function recommend(grade,subject,phase){const card=tag('section','message-card');card.append(tag('h2','empty-title','CP tidak ditemukan untuk pilihan tersebut'),tag('p','empty-detail',`${subject} — Fase ${phase} (${grade}). Beberapa mata pelajaran memiliki CP induk atau hanya tersedia pada fase/jenjang tertentu.`));const alts=tag('div','alt-grid');let n=0;const seen=new Set();
 const add=(label,g,s,p,why)=>{const key=[g,s,p].join('|');if(seen.has(key)||n>=5)return;seen.add(key);alts.append(alternate(label,g,s,p,why));n++};
 // Relasi CP induk berasal dari BSKAP 046/H/KR/2025; tidak menyarankan data yang tidak tersedia.
 const relation=window.CPRelations?.parentFor(grade,subject,phase);
 if(relation && available(grade).some(r=>r.phase===phase&&r.source===relation.source&&canon(subjectName(r,grade))===canon(relation.parent))){
  add(`Tampilkan CP ${relation.code} · Fase ${phase}`,grade,relation.parent,phase,`Dalam CP ${relation.code} Fase ${phase} ${grade}, materi ${subject} termasuk dalam cakupan mata pelajaran induk.`);
 }
 if(grade==='SMA/MA'&&canon(subject)==='sejarah'&&phase==='E'){
  if(available('SMK/MAK').some(r=>r.phase==='E'&&canon(subjectName(r,'SMK/MAK'))==='sejarah'))
   add('Lihat Sejarah · Fase E (SMK)','SMK/MAK','Sejarah','E','Untuk SMK/MAK tersedia CP Sejarah Fase E tersendiri.');
 }
 const related=available(grade).filter(r=>canon(subjectName(r,grade))===canon(subject));
 for(const r of related){if(r.phase===phase)continue;add(`${subjectName(r,grade)} · Fase ${r.phase}`,grade,subjectName(r,grade),r.phase,'Mata pelajaran yang sama pada fase lain.');}
 for(const r of (db.records||[])){
  if(!PHASES[grade]?.includes(r.phase)||r.phase!==phase)continue;
  const same=canon(subjectName(r,grade))===canon(subject);if(!same||relevant(r,grade))continue;
  const g=r.group==='SMK'?'SMK/MAK':r.group==='Khusus'?'Pendidikan Khusus':r.group==='Paket'?'Paket C':'SMA/MA';if(available(g).some(x=>x.id===r.id))add(`${subjectName(r,g)} · ${g} · Fase ${r.phase}`,g,subjectName(r,g),r.phase,'Mata pelajaran dan fase sama pada satuan pendidikan berbeda.');
 }
 if(n){card.append(tag('p','source','Pilihan yang mungkin relevan:'),alts)}else card.append(tag('p','source','Tidak tersedia alternatif yang dapat dipastikan dari database saat ini. Periksa PDF resmi.'));
 result.append(card);
 }
 function runSearch(keyword=''){result.replaceChildren();if(!db)return;const grade=controls.grade.value,subject=controls.subject.value,phase=controls.phase.value;if(!grade||!subject||!phase)return;
 const matches=available(grade).filter(r=>r.phase===phase&&canon(subjectName(r,grade))===canon(subject));
 if(matches.length){for(const r of matches)showRecord(r,grade,keyword)}else recommend(grade,subject,phase);
 result.scrollIntoView({block:'start',behavior:'smooth'});
 }
 async function init(){try{const response=await fetch('data/cp.json',{cache:'no-cache'});if(!response.ok)throw new Error(`HTTP ${response.status}`);db=await response.json();if(!Array.isArray(db.records)||!db.records.length)throw new Error('Data kosong');$('data-count').textContent=`${db.records.length} entri fase`;initQuick();options(controls.grade,GRADES.map(x=>({value:x,label:x})),'Pilih jenjang','SMA/MA');updateGrade();controls.subject.value='Sejarah';controls.phase.value='E';}
 catch(err){$('data-count').textContent='Database tidak terbaca';result.append(tag('p','message-card error','Data CP belum tersedia. Jika membuka dari repositori GitHub, pastikan workflow pembentukan database selesai. Untuk versi unduhan lokal, gunakan server HTTP agar data JSON dapat dimuat. '+err.message))}}
 $('search-form').addEventListener('submit',e=>{e.preventDefault();runSearch()});controls.grade.addEventListener('change',()=>updateGrade());
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('install').hidden=false});$('install').addEventListener('click',async()=>{if(!installPrompt)return;installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;$('install').hidden=true});
 if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(console.warn));
 init();
})();
