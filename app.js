(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const controls={grade:$('jenjang'),subject:$('mapel'),subjectInput:$('mapel-input'),suggestions:$('mapel-suggestions'),phase:$('fase')};
 const result=$('result');const START_HASH=location.hash;
 const quick={input:$('keyword'),form:$('keyword-form'),grade:$('keyword-grade'),phase:$('keyword-phase'),results:$('keyword-results')};
 let db,installPrompt,searchIndex=[],searchTimer=null,shown=0,subjectNames=[],suggestItems=[],activeSuggestion=-1,savedTab='favorites',reportRow=null,savedFolder='*',fullLoaded=false,fullReady=Promise.resolve(),indexReady=Promise.resolve();
 const library=window.CPExtras.createLibrary(window.localStorage);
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
   return ['020-2026','021-2026'].includes(r.source) || SMK_GENERAL.has(canon(r.subject));
  }
  if(group==='SMK')return grade==='SMK/MAK';
  if(group==='Paket')return grade.startsWith('Paket ');
  return false;
 }
 function available(grade){return (db?.records||[]).filter(r=>relevant(r,grade));}
 function options(sel,items,prompt,chosen){sel.replaceChildren();const empty=document.createElement('option');empty.value='';empty.textContent=prompt;sel.appendChild(empty);for(const item of items){const o=document.createElement('option');o.value=item.value;o.textContent=item.label;sel.appendChild(o)}if(chosen&&items.some(i=>i.value===chosen))sel.value=chosen;else if(items.length)sel.value=items[0].value;}

 function selectSubject(name){const found=window.CPExtras.exact(subjectNames,name);controls.subject.value=found;controls.subjectInput.value=found||name||'';hideSubjectSuggestions();$('submit').disabled=!found}
 function hideSubjectSuggestions(){controls.suggestions.hidden=true;controls.subjectInput.setAttribute('aria-expanded','false');controls.subjectInput.removeAttribute('aria-activedescendant');activeSuggestion=-1}
 function showSubjectSuggestions(){
  const input=controls.subjectInput;suggestItems=window.CPExtras.suggest(subjectNames,input.value,9);activeSuggestion=-1;controls.suggestions.replaceChildren();
  for(let i=0;i<suggestItems.length;i++){
   const name=suggestItems[i],opt=tag('button','subject-option',name);opt.id='subject-opt-'+i;opt.type='button';opt.setAttribute('role','option');opt.setAttribute('aria-selected','false');
   opt.addEventListener('pointerdown',e=>e.preventDefault());opt.addEventListener('click',()=>selectSubject(name));controls.suggestions.append(opt)
  }
  if(!suggestItems.length)controls.suggestions.append(tag('p','saved-empty','Tidak ada mata pelajaran yang cocok pada jenjang ini.'));
  controls.suggestions.hidden=false;input.setAttribute('aria-expanded','true')
 }
 function setSuggestionActive(idx){
  if(!suggestItems.length)return;activeSuggestion=Math.max(0,Math.min(suggestItems.length-1,idx));
  const options=[...controls.suggestions.querySelectorAll('[role="option"]')];
  for(let i=0;i<options.length;i++)options[i].setAttribute('aria-selected',String(i===activeSuggestion));
  if(options[activeSuggestion]){controls.subjectInput.setAttribute('aria-activedescendant',options[activeSuggestion].id);options[activeSuggestion].scrollIntoView({block:'nearest'})}
 }
 function initSubjectInput(){
  const input=controls.subjectInput;
  input.addEventListener('focus',showSubjectSuggestions);
  input.addEventListener('input',()=>{const found=window.CPExtras.exact(subjectNames,input.value);controls.subject.value=found;$('submit').disabled=!found;showSubjectSuggestions()});
  input.addEventListener('keydown',e=>{
   if(e.key==='Escape'){hideSubjectSuggestions();return}
   if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(controls.suggestions.hidden)showSubjectSuggestions();if(suggestItems.length)setSuggestionActive(activeSuggestion<0?(e.key==='ArrowDown'?0:suggestItems.length-1):activeSuggestion+(e.key==='ArrowDown'?1:-1))}
   if(e.key==='Enter'&&!controls.suggestions.hidden&&suggestItems.length){e.preventDefault();selectSubject(suggestItems[Math.max(0,activeSuggestion)])}
  });
  input.addEventListener('blur',()=>setTimeout(hideSubjectSuggestions,120));
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('.subject-combobox'))hideSubjectSuggestions()})
 }

 function updateGrade(keep=false){const grade=controls.grade.value,oldSubject=keep?controls.subject.value:null,oldPhase=keep?controls.phase.value:null;
  const names=[...new Set(available(grade).map(r=>subjectName(r,grade)))].sort((a,b)=>a.localeCompare(b,'id'));
  subjectNames=names;
  options(controls.subject,names.map(x=>({value:x,label:x})),'Pilih mata pelajaran',oldSubject);
  options(controls.phase,(PHASES[grade]||[]).map(x=>({value:x,label:x==='Fondasi'?'Fase Fondasi':'Fase '+x})), 'Pilih fase',oldPhase);
  if(keep&&oldSubject)selectSubject(oldSubject);else{controls.subject.value='';controls.subjectInput.value='';hideSubjectSuggestions()}
  $('submit').disabled=!controls.subject.value;result.replaceChildren();
 }
 const LAST_KEY='kumpulan-cp-last';
 function remember(v){try{localStorage.setItem(LAST_KEY,JSON.stringify(v))}catch(_){}}
 function recall(){try{const v=JSON.parse(localStorage.getItem(LAST_KEY)||'null');return v&&GRADES.includes(v.grade)&&typeof v.subject==='string'&&typeof v.phase==='string'?v:null}catch(_){return null}}
 const tag=(name,cls,text)=>{const e=document.createElement(name);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
 function linkFor(r){const base=db.sources[r.source];return r.source==='021-2026'?base:`${base}#page=${r.pageStart}`;}
 function showRecord(r,grade,keyword=''){const card=tag('article','result-card');const heading=tag('div','card-heading');const info=tag('div','');info.append(tag('span','overline',`Fase ${r.phase} · ${grade}`),tag('h2','',subjectName(r,grade)),tag('div','subline',`Lampiran ${r.annex} · Halaman ${r.pageStart}–${r.pageEnd} · ${r.source==='021-2026'?'BKPDM 021/2026':r.source==='020-2026'?'BKPDM 020/2026':r.source==='046-2025'?'BSKAP 046/H/KR/2025':r.source}`));heading.append(info);card.append(heading);
 const entry={id:r.id,grade},fav=tag('button','card-favorite');fav.type='button';
 const updateFav=()=>{const yes=library.has(entry);fav.textContent=yes?'★ Favorit':'☆ Favorit';fav.setAttribute('aria-label',yes?'Hapus dari favorit':'Tambah ke favorit');fav.setAttribute('aria-pressed',String(yes))};
 updateFav();fav.addEventListener('click',()=>{const cur=library.getFavorite(entry);if(cur&&cur.note&&!confirm('Menghapus dari favorit juga menghapus catatan Anda. Lanjutkan?'))return;library.toggle(entry);updateFav();renderSaved();const box=fav.closest('.result-card')?.querySelector('.fav-extra');if(box)box.refresh&&box.refresh()});heading.append(fav);
 const verifyStatus=r.verification?.status;
 const verified=verifyStatus==='passed'||verifyStatus==='passed_visual';
 const verifyLabel=verifyStatus==='passed'?'✓ Cocok dengan teks digital PDF sumber':verifyStatus==='passed_visual'?'✓ Ditelaah visual terhadap pindaian sumber':'Belum diverifikasi terhadap keputusan sumber';
 const state=tag('div',verified?'verification verified':'verification scan',verifyLabel);info.append(state);if(r.sourceWarning)card.append(tag('div','warning',r.sourceWarning));
 const body=tag('div','cp-content');window.CPFormatter.render(body,r.text);if(keyword)highlightTerms(body,keyword);card.append(body);
 addCopyParts(body,r.text);addToc(body);
 const actions=tag('div','actions');const copy=tag('button','outline','⧉ Salin CP');copy.type='button';copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(r.text);copy.textContent='✓ Tersalin'}catch(_){copy.textContent='Salin tidak tersedia; seleksi teks secara manual'}setTimeout(()=>copy.textContent='⧉ Salin CP',2000)});actions.append(copy);
 const cite=tag('button','outline','⧉ Salin + sumber');cite.type='button';cite.addEventListener('click',()=>copyText(cite,citation(r,grade),'⧉ Salin + sumber'));actions.append(cite);
 const share=tag('button','outline','🔗 Bagikan');share.type='button';share.addEventListener('click',async()=>{const url=shareUrl(r,grade),title=subjectName(r,grade)+' · Fase '+r.phase+' ('+grade+')';if(navigator.share){try{await navigator.share({title:'CP '+title,text:'Capaian Pembelajaran '+title,url});return}catch(e){if(e&&e.name==='AbortError')return}}copyText(share,url,'🔗 Bagikan','✓ Tautan tersalin')});actions.append(share);
 const more=tag('details','more-actions'),moreSum=tag('summary','outline','⋯ Lainnya'),moreBox=tag('div','more-box');more.append(moreSum,moreBox);
 const mk=(label,fn)=>{const b=tag('button','outline',label);b.type='button';b.addEventListener('click',fn);moreBox.append(b);return b};
 const phasesFor=availablePhases(grade,subjectName(r,grade));
 if(phasesFor.length>1)mk('⇄ Bandingkan fase',()=>openCompare(r,grade));
 mk('⇩ Word',()=>exportWord([{r,grade,fav:library.getFavorite({id:r.id,grade})}]));
 mk('⇩ PDF / Cetak',()=>printSheet([{r,grade,fav:library.getFavorite({id:r.id,grade})}]));
 mk('⚑ Lapor kesalahan',()=>openReport(r,grade));
 const source=tag('a','outline',r.source==='021-2026'?'Katalog regulasi ↗':'PDF asli ↗');source.href=linkFor(r);source.target='_blank';source.rel='noopener noreferrer';moreBox.append(source);
 actions.append(more);card.append(actions);
 card.append(favExtra(entry,()=>updateFav()));card.append(tag('p','source',`ID data: ${r.id} · Status: ${verifyStatus==='passed'?'cocok teks PDF digital':verifyStatus==='passed_visual'?'ditelaah visual dari gambar PDF':'belum diverifikasi'} · Sumber: ${r.source}`));result.append(card);
 }

 function availablePhases(grade,subject){const order=PHASES[grade]||[];return [...new Set(available(grade).filter(r=>canon(subjectName(r,grade))===canon(subject)).map(r=>r.phase))].sort((a,b)=>order.indexOf(a)-order.indexOf(b))}
 function recordFor(grade,subject,phase){return available(grade).find(r=>r.phase===phase&&canon(subjectName(r,grade))===canon(subject))}
 // ---- Folder & catatan favorit ----
 function favExtra(entry){
  const box=tag('div','fav-extra');
  const label=tag('label','','📁 Folder');const sel=document.createElement('select');sel.setAttribute('aria-label','Folder favorit');label.append(sel);
  const noteLabel=tag('label','','📝 Catatan saya');const ta=document.createElement('textarea');ta.rows=3;ta.maxLength=600;ta.placeholder='Catatan pribadi untuk CP ini (tersimpan di perangkat)…';noteLabel.append(ta);
  const status=tag('span','fav-status','');
  const fillFolders=cur=>{sel.replaceChildren();const add=(v,t)=>{const o=document.createElement('option');o.value=v;o.textContent=t;sel.append(o)};add('','Tanpa folder');for(const f of library.folders)add(f,f);if(cur&&!library.folders.includes(cur))add(cur,cur);add('\u0000new','＋ Folder baru…');sel.value=cur||''};
  box.refresh=()=>{const f=library.getFavorite(entry);box.hidden=!f;if(f){fillFolders(f.folder||'');ta.value=f.note||''}};
  sel.addEventListener('change',()=>{let v=sel.value;if(v==='\u0000new'){v=(prompt('Nama folder baru (contoh: Kelas X)')||'').trim();if(!v){box.refresh();return}}
   library.update(entry,{folder:v});box.refresh();renderSaved();status.textContent='✓ Folder tersimpan'});
  ta.addEventListener('blur',()=>{const f=library.getFavorite(entry);if(!f||(f.note||'')===ta.value.trim())return;library.update(entry,{note:ta.value});renderSaved();status.textContent='✓ Catatan tersimpan'});
  box.append(label,noteLabel,status);box.refresh();return box;
 }
 // ---- Ekspor Word / PDF ----
 function renderHtml(text){const d=document.createElement('div');window.CPFormatter.render(d,text);return d.innerHTML}
 const regName=r=>r.source==='021-2026'?'BKPDM 021/2026':r.source==='020-2026'?'BKPDM 020/2026':r.source==='046-2025'?'BSKAP 046/H/KR/2025':r.source;
 function exportWord(list){
  if(!list.length)return;
  const items=list.map(({r,grade,fav})=>({heading:`${subjectName(r,grade)} — Fase ${r.phase} (${grade})`,sub:`${regName(r)}, Lampiran ${r.annex}, hlm. ${r.pageStart}–${r.pageEnd}`,html:renderHtml(r.text),note:fav&&fav.note,folder:fav&&fav.folder}));
  const first=list[0],single=list.length===1;
  const name=window.CPExport.fileName('CP',single?subjectName(first.r,first.grade):'Favorit',single?'Fase-'+first.r.phase:'')+'.doc';
  window.CPExport.download(name,window.CPExport.wordDocument(items,{title:single?'Capaian Pembelajaran — '+items[0].heading:'Capaian Pembelajaran — Favorit Saya',date:new Date().toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'})}));
 }
 function printSheet(list){
  if(!list.length)return;const sheet=$('print-sheet');sheet.replaceChildren();
  sheet.append(tag('h1','','Kumpulan CP'),tag('p','print-date',new Date().toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'})));
  for(const {r,grade,fav} of list){
   const sec=tag('article','print-item');sec.append(tag('h2','',`${subjectName(r,grade)} — Fase ${r.phase} (${grade})`),tag('p','print-sub',`${regName(r)}, Lampiran ${r.annex}, hlm. ${r.pageStart}–${r.pageEnd}${fav&&fav.folder?' · Folder: '+fav.folder:''}`));
   const body=tag('div','cp-content');window.CPFormatter.render(body,r.text);sec.append(body);
   if(fav&&fav.note)sec.append(tag('p','print-note','Catatan saya: '+fav.note));sheet.append(sec)}
  sheet.append(tag('p','print-foot','Kumpulan CP ©2026 | totogutomo.com'));
  document.body.classList.add('printing-sheet');
  const done=()=>{document.body.classList.remove('printing-sheet');window.removeEventListener('afterprint',done)};window.addEventListener('afterprint',done);
  setTimeout(()=>window.print(),60);
 }
 // ---- Bandingkan fase ----
 function openCompare(r,grade){
  const subject=subjectName(r,grade),phases=availablePhases(grade,subject);if(phases.length<2)return;
  $('compare-context').textContent=`${subject} · ${grade}`;
  const fill=(sel,val)=>{sel.replaceChildren();for(const p of phases){const o=document.createElement('option');o.value=p;o.textContent=p==='Fondasi'?'Fase Fondasi':'Fase '+p;sel.append(o)}sel.value=val};
  const other=phases.find(p=>p!==r.phase)||phases[0];
  fill($('cmp-left'),r.phase);fill($('cmp-right'),other);
  const paint=(side)=>{const phase=$('cmp-'+side).value,rec=recordFor(grade,subject,phase),body=$('cmp-'+side+'-body');body.replaceChildren();
   $('cmp-'+side+'-title').textContent=(phase==='Fondasi'?'Fase Fondasi':'Fase '+phase);
   if(rec)window.CPFormatter.render(body,rec.text);else body.append(tag('p','saved-empty','CP tidak tersedia.'))};
  $('cmp-left').onchange=()=>paint('left');$('cmp-right').onchange=()=>paint('right');paint('left');paint('right');
  $('compare-dialog').showModal();
 }
 function shareUrl(r,grade){return location.origin+location.pathname+'#cp='+encodeURIComponent(r.id)+'&j='+encodeURIComponent(grade)}
 function citation(r,grade){const reg=r.source==='021-2026'?'BKPDM 021/2026':r.source==='020-2026'?'BKPDM 020/2026':r.source==='046-2025'?'BSKAP 046/H/KR/2025':r.source;
  return `${r.text}\n\n— Sumber: ${reg}, Lampiran ${r.annex}, hlm. ${r.pageStart}–${r.pageEnd}. ${subjectName(r,grade)}, Fase ${r.phase} (${grade}).\n${linkFor(r)}`}
 async function copyText(btn,text,label,okLabel='✓ Tersalin'){try{await navigator.clipboard.writeText(text);btn.textContent=okLabel}catch(_){btn.textContent='Salin tidak tersedia'}setTimeout(()=>btn.textContent=label,2000)}
 function addToc(body){
  const nodes=[...body.querySelectorAll('.cp-section,.cp-element')];if(nodes.length<3)return;
  const nav=tag('nav','cp-toc');nav.setAttribute('aria-label','Isi halaman');nav.append(tag('span','cp-toc-title','Isi halaman'));
  nodes.forEach((n,i)=>{const h=n.querySelector('h3'),label=(h?h.textContent:'').trim().replace(/\s+/g,' ');if(!label)return;
   n.id=n.id||('cp-bag-'+Math.random().toString(36).slice(2,7)+i);
   const b=tag('button','cp-toc-item',label.length>38?label.slice(0,36)+'…':label);b.type='button';b.title=label;
   b.addEventListener('click',()=>{n.scrollIntoView({behavior:'smooth',block:'start'})});nav.append(b)});
  if(nav.children.length>2)body.before(nav);
 }
 function addCopyParts(body,source){
  const chunks=window.CPExtras.copySegments(source),nodes=[...body.querySelectorAll('.cp-section,.cp-element')];
  if(nodes.length!==chunks.length){console.warn('Copy-part mismatch',nodes.length,chunks.length);return}
  for(let i=0;i<nodes.length;i++){const chunk=chunks[i],label=chunk.kind==='element'?'⧉ Salin elemen':'⧉ Salin bagian';const b=tag('button','cp-part-copy',label);b.type='button';b.setAttribute('aria-label','Salin '+chunk.label);
   b.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(chunk.text);b.textContent='✓ Tersalin'}catch(e){b.textContent='Gagal menyalin'}setTimeout(()=>b.textContent=label,1800)});
   nodes[i].append(b)}
 }
 function resolveSaved(e){const r=db.records.find(x=>x.id===e.id);return r&&available(e.grade).some(x=>x.id===r.id)?r:null}
 function renderSaved(){
  if(!db)return;
  $('favorite-count').textContent=library.favorites.length;$('history-count').textContent=library.history.length;
  for(const [id,active] of [['tab-favorites',savedTab==='favorites'],['tab-history',savedTab==='history']]){$(id).classList.toggle('active',active);$(id).setAttribute('aria-pressed',String(active))}
  renderResume();
  const list=$('saved-list');list.replaceChildren();let entries=savedTab==='favorites'?library.favorites:library.history;
  if(savedTab==='favorites'){
   const folders=library.folders;if(savedFolder!=='*'&&savedFolder!==''&&!folders.includes(savedFolder))savedFolder='*';
   if(folders.length){const chips=tag('div','folder-chips');
    const chip=(val,text)=>{const c=tag('button','folder-chip'+(savedFolder===val?' active':''),text);c.type='button';c.setAttribute('aria-pressed',String(savedFolder===val));c.addEventListener('click',()=>{savedFolder=val;renderSaved()});chips.append(c)};
    chip('*','Semua');for(const f of folders)chip(f,'📁 '+f);if(library.favorites.some(x=>!x.folder))chip('','Tanpa folder');list.append(chips)}
   if(savedFolder!=='*')entries=entries.filter(x=>(x.folder||'')===savedFolder);
  }
  if(!entries.length){list.append(tag('p','saved-empty',savedTab==='favorites'?'Belum ada favorit. Buka CP lalu tekan ☆ Tambah favorit.':'Belum ada riwayat pembacaan CP di perangkat ini.'));return}
  const shownEntries=entries.slice(0,savedTab==='favorites'?100:12);
  for(const e of shownEntries){
   const r=resolveSaved(e),item=tag('div','saved-item'),info=tag('div','saved-item-info');
   info.append(tag('strong','',r?subjectName(r,e.grade):'CP lama tidak lagi aktif'),tag('small','',e.grade+' · Fase '+(r?.phase||'?')+(e.folder?' · 📁 '+e.folder:'')));if(e.note)info.append(tag('small','saved-note-line','📝 '+(e.note.length>90?e.note.slice(0,90)+'…':e.note)));item.append(info);
   const b=tag('button','saved-open',r?'Buka →':'Tak tersedia');b.type='button';b.disabled=!r;
   if(r)b.addEventListener('click',()=>setSearch(e.grade,subjectName(r,e.grade),r.phase,'',true));item.append(b);list.append(item)
  }
  if(savedTab==='favorites'&&shownEntries.length){
   const pack=shownEntries.map(e=>({e,r:resolveSaved(e)})).filter(x=>x.r).map(x=>({r:x.r,grade:x.e.grade,fav:x.e}));
   if(pack.length){const row=tag('div','export-row');row.append(tag('span','export-label','Ekspor '+pack.length+' favorit:'));
    const w=tag('button','outline','⇩ Word');w.type='button';w.addEventListener('click',()=>exportWord(pack));
    const p=tag('button','outline','⇩ PDF / Cetak');p.type='button';p.addEventListener('click',()=>printSheet(pack));row.append(w,p);list.append(row)}}
  if(savedTab==='history'){const c=tag('button','saved-clear','Hapus riwayat perangkat');c.type='button';c.addEventListener('click',()=>{if(confirm('Hapus seluruh riwayat pembacaan CP di perangkat ini?')){library.clearHistory();renderSaved()}});list.append(c)}
 }
 function renderResume(){
  const box=$('resume');box.replaceChildren();
  const e=library.history.find(x=>resolveSaved(x));
  if(!e){box.hidden=true;return}
  const r=resolveSaved(e),info=tag('div','resume-info');
  info.append(tag('small','','Lanjutkan membaca'),tag('strong','',subjectName(r,e.grade)),tag('span','',e.grade+' · Fase '+r.phase));
  const b=tag('button','primary resume-open','Buka →');b.type='button';b.addEventListener('click',()=>setSearch(e.grade,subjectName(r,e.grade),r.phase,'',true));
  box.append(info,b);box.hidden=false;
 }
 function initSaved(){$('tab-favorites').addEventListener('click',()=>{savedTab='favorites';renderSaved()});$('tab-history').addEventListener('click',()=>{savedTab='history';renderSaved()})}
 function openReport(r,grade){reportRow={r,grade};$('report-context').textContent=subjectName(r,grade)+' · Fase '+r.phase+' · '+grade+' · Halaman '+r.pageStart+'–'+r.pageEnd;$('report-detail').value='';$('report-status').textContent='';$('report-dialog').showModal();$('report-detail').focus()}
 function makeReport(){if(!reportRow)return '';const {r,grade}=reportRow;return window.CPExtras.reportText({id:r.id,grade,subject:subjectName(r,grade),phase:r.phase,annex:r.annex,pageStart:r.pageStart,pageEnd:r.pageEnd,source:r.source,sourceUrl:linkFor(r),detail:$('report-detail').value})}
 function initReport(){
  $('report-close').addEventListener('click',()=>$('report-dialog').close());
  $('report-copy').addEventListener('click',async()=>{if(!$('report-detail').reportValidity())return;try{await navigator.clipboard.writeText(makeReport());$('report-status').textContent='✓ Laporan tersalin. Anda dapat mengirimkannya kepada pengelola.'}catch(e){$('report-status').textContent='Penyalinan gagal pada browser ini.'}});
  $('report-mail').addEventListener('click',()=>{if(!$('report-detail').reportValidity()||!reportRow)return;const {r,grade}=reportRow;const subj='[Koreksi CP] '+subjectName(r,grade)+' Fase '+r.phase+' ('+grade+')';window.location.href='mailto:totogutomo92@gmail.com?subject='+encodeURIComponent(subj)+'&body='+encodeURIComponent(makeReport());$('report-status').textContent='Aplikasi surel dibuka. Silakan kirim laporan.'});
 $('report-github').addEventListener('click',()=>{if(!$('report-detail').reportValidity()||!reportRow)return;const {r,grade}=reportRow;
   const title='[Koreksi CP] '+subjectName(r,grade)+' Fase '+r.phase+' ('+grade+')';
   const url='https://github.com/iwaka91/KumpulanCP/issues/new?title='+encodeURIComponent(title)+'&body='+encodeURIComponent(makeReport());
   window.open(url,'_blank','noopener,noreferrer');$('report-status').textContent='Form laporan GitHub dibuka. Silakan masuk akun GitHub dan kirim Issue.'
  })
 }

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
  setHasilHead('Hasil pencarian','Kata kunci “'+query+'”');
  if(!fullLoaded||!searchIndex.length){quick.results.append(tag('p','quick-empty','Menyiapkan pencarian…'));indexReady.then(()=>{if(quick.input.value.trim()===query)renderQuick()});return;}
  if(window.CPSearch.normalize(query).length<2){quick.results.append(tag('p','quick-empty','Masukkan setidaknya dua karakter.'));return;}
  const filters={grade:quick.grade.value,phase:quick.phase.value};let found=window.CPSearch.search(searchIndex,query,{...filters,limit:12}),note=null,effective=query;
  if(!found.total){const fix=window.CPSearch.correct(searchIndex,query);if(fix.changed){const again=window.CPSearch.search(searchIndex,fix.query,{...filters,limit:12});if(again.total){found=again;effective=fix.query;note=fix.query}}}
  shown=found.results.length;
  if(note)quick.results.append(tag('p','quick-fix','Tidak ada hasil untuk “'+query+'”. Menampilkan hasil untuk “'+note+'”.'));
  const summary=tag('p','quick-count',found.total?found.total+' hasil cocok · menampilkan '+shown+' pertama':'Belum ada CP yang cocok');quick.results.append(summary);
  const list=tag('div','quick-list');quick.results.append(list);
  const renderItem=({item,grade})=>previewItem(item.row,grade,effective,list,item.grades);
  for(const match of found.results)renderItem(match);
  if(found.total>shown){const more=tag('button','more-results','Tampilkan 12 lagi ('+(found.total-shown)+' tersisa)');more.type='button';quick.results.append(more);more.addEventListener('click',()=>{const next=window.CPSearch.search(searchIndex,effective,{...filters,limit:12,offset:shown});next.results.forEach(renderItem);shown+=next.results.length;summary.textContent=found.total+' hasil cocok · menampilkan '+shown;if(shown>=found.total)more.remove();else more.textContent='Tampilkan 12 lagi ('+(found.total-shown)+' tersisa)';});}
 }
 function initQuick(){options(quick.grade,GRADES.map(x=>({value:x,label:x})),'Semua jenjang','');quick.grade.value='';setQuickPhase();
  quick.grade.addEventListener('change',setQuickPhase);
  quick.form.addEventListener('submit',e=>{e.preventDefault();if(searchTimer)clearTimeout(searchTimer);renderQuick();nav('hasil')});
 }
 const regShort=r=>r.source==='021-2026'?'BKPDM 021/2026':r.source==='020-2026'?'BKPDM 020/2026':r.source==='046-2025'?'BSKAP 046/2025':r.source;
 function previewItem(r,grade,query,list,grades){
  const article=tag('article','quick-item'),head=tag('div','quick-item-head');
  head.append(tag('h3','',subjectName(r,grade)),tag('span','quick-phase','Fase '+r.phase));article.append(head);
  article.append(tag('p','quick-meta',(grades||[grade]).join(' · ')+' · '+regShort(r)));
  const snip=tag('p','quick-excerpt',excerpt(r,query||''));if(query)highlightTerms(snip,query);article.append(snip);
  const open=tag('button','quick-open','Lihat CP selengkapnya →');open.type='button';
  const go=()=>openRecords([r],grade,query||'');
  open.addEventListener('click',go);
  article.addEventListener('click',e=>{if(e.target.closest('button,a'))return;const sel=window.getSelection?String(window.getSelection()):'';if(sel)return;go()});
  article.append(open);list.append(article);
 }
 function setHasilHead(title,sub){$('hasil-title').textContent=title;$('hasil-sub').textContent=sub||''}
 function showTelusurHasil(){
  if(!db)return;const grade=controls.grade.value,subject=controls.subject.value,phase=controls.phase.value;if(!grade||!subject||!phase)return;
  quick.results.replaceChildren();setHasilHead(subject+' · Fase '+phase,grade);
  const matches=matchesFor(grade,subject,phase);
  if(matches.length){remember({grade,subject,phase});const list=tag('div','quick-list');quick.results.append(tag('p','quick-count',matches.length+' CP ditemukan'),list);for(const r of matches)previewItem(r,grade,'',list,[grade])}
  else quick.results.append(recommend(grade,subject,phase));
  nav('hasil');
 }
 function showHasilError(msg){quick.results.replaceChildren();setHasilHead('Terjadi kendala','');quick.results.append(tag('p','message-card error',msg));nav('hasil')}
 function alternate(label,grade,subject,phase,why){const b=tag('button','alternative');b.type='button';b.append(tag('strong','',label),tag('small','',why));b.addEventListener('click',()=>setSearch(grade,subject,phase));return b}
 function recommend(grade,subject,phase){const card=tag('section','message-card');card.append(tag('h2','empty-title','🔍 CP tidak ditemukan untuk pilihan ini'),tag('p','empty-detail',`${subject} — Fase ${phase} (${grade}). Beberapa mata pelajaran memiliki CP induk atau hanya tersedia pada fase/jenjang tertentu.`));const alts=tag('div','alt-grid');let n=0;const seen=new Set();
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
 if(n){card.append(tag('p','alt-title','Coba pilihan terdekat ini:'),alts)}else card.append(tag('p','source','Tidak tersedia alternatif yang dapat dipastikan dari database saat ini. Periksa PDF resmi.'));
 return card;
 }
function matchesFor(grade,subject,phase){return available(grade).filter(r=>r.phase===phase&&canon(subjectName(r,grade))===canon(subject))}
 function openRecords(rows,grade,keyword=''){
  result.replaceChildren();
  for(const r of rows){showRecord(r,grade,keyword);library.opened({id:r.id,grade})}
  renderSaved();const r0=rows[0];remember({grade,subject:subjectName(r0,grade),phase:r0.phase});
  $('detail-sheet').scrollTop=0;
  nav('detail',{hash:'#cp='+encodeURIComponent(r0.id)+'&j='+encodeURIComponent(grade)});
 }
 function setSearch(grade,subject,phase,keyword=''){
  const m=matchesFor(grade,subject,phase);
  if(m.length)openRecords(m,grade,keyword);
  else{quick.results.replaceChildren();setHasilHead(subject+' · Fase '+phase,grade);quick.results.append(recommend(grade,subject,phase));nav('hasil')}
 }

 function showMode(mode,focus){const cari=mode==='cari';
  $('quick-panel').hidden=!cari;$('search-panel').hidden=cari;
  for(const [id,on] of [['mode-cari',cari],['mode-telusur',!cari]]){const b=$(id);b.classList.toggle('active',on);b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1}
  try{localStorage.setItem('kumpulan-cp-mode',mode)}catch(_){}
  if(focus)(cari?quick.input:controls.subjectInput).focus({preventScroll:true});
 }
 function initTheme(){
  const KEY='kumpulan-cp-theme',order=['neo','aurora','editorial'],bar={editorial:'#fdfcfa',aurora:'#0a0f1f',neo:'#fff4d6'};let cur='neo';
  try{const t=localStorage.getItem(KEY);if(order.includes(t))cur=t;else if(t==='dark')cur='aurora'}catch(_){}
  const meta=document.querySelector('meta[name="theme-color"]');
  const apply=()=>{document.documentElement.dataset.theme=cur;
   if(meta)meta.setAttribute('content',bar[cur]);
   for(const r of document.querySelectorAll('input[name="theme"]'))r.checked=r.value===cur;
   };
  for(const r of document.querySelectorAll('input[name="theme"]'))r.addEventListener('change',()=>{if(r.checked){cur=r.value;apply();try{localStorage.setItem(KEY,cur)}catch(_){}}});
  apply();
 }
 function initDock(setd){
  $('dock-cari').addEventListener('click',()=>nav('home'));
  $('dock-fav').addEventListener('click',()=>{savedTab='favorites';renderSaved();nav('saved')});
  $('dock-riwayat').addEventListener('click',()=>{savedTab='history';renderSaved();nav('saved')});
  $('dock-atur').addEventListener('click',()=>setd.showModal());
  $('saved-open').addEventListener('click',()=>{renderSaved();nav('saved')});
 }
 function initChrome(){
  initTheme();
  const setd=$('settings-dialog');initDock(setd);$('settings-open').addEventListener('click',()=>setd.showModal());$('settings-close').addEventListener('click',()=>setd.close());setd.addEventListener('click',e=>{if(e.target===setd)setd.close()});
  const cmp=$('compare-dialog');$('compare-close').addEventListener('click',()=>cmp.close());cmp.addEventListener('click',e=>{if(e.target===cmp)cmp.close()});
  let mode='cari';try{if(localStorage.getItem('kumpulan-cp-mode')==='telusur')mode='telusur'}catch(_){}
  showMode(mode,false);
  $('mode-cari').addEventListener('click',()=>showMode('cari',true));$('mode-telusur').addEventListener('click',()=>showMode('telusur',true));
  for(const id of ['mode-cari','mode-telusur'])$(id).addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();const next=id==='mode-cari'?'telusur':'cari';showMode(next,false);$('mode-'+next).focus()}});
  const about=$('about-dialog');$('about-open').addEventListener('click',()=>about.showModal());$('about-close').addEventListener('click',()=>about.close());
  about.addEventListener('click',e=>{if(e.target===about)about.close()});
  const KEY='kumpulan-cp-fs',steps=[0.9,1,1.15,1.3,1.5];let i=1;
  try{const v=parseFloat(localStorage.getItem(KEY));const k=steps.indexOf(v);if(k>=0)i=k}catch(_){}
  const apply=()=>{document.documentElement.style.setProperty('--fs',steps[i]);$('fs-label').textContent=Math.round(steps[i]*100)+'%';$('fs-down').disabled=i===0;$('fs-up').disabled=i===steps.length-1;try{localStorage.setItem(KEY,String(steps[i]))}catch(_){}};
  $('fs-down').addEventListener('click',()=>{if(i>0){i--;apply()}});$('fs-up').addEventListener('click',()=>{if(i<steps.length-1){i++;apply()}});apply();
 }
 function handleHash(){const h=START_HASH;
  if(h.startsWith('#cp=')){const q=new URLSearchParams(h.slice(1)),id=q.get('cp'),grade=q.get('j');const r=db.records.find(x=>x.id===id);
   if(r&&GRADES.includes(grade)&&available(grade).some(x=>x.id===r.id)){openRecords([r],grade,'');return}
   showHasilError('Tautan CP tidak dikenali atau CP sudah tidak aktif.');return}
  if(h==='#favorit'||h==='#riwayat'){savedTab=h==='#favorit'?'favorites':'history';renderSaved();nav('saved')}else if(h==='#cari'){showMode('cari',true)}}
 const getJSON=async(url,opt)=>{const res=await fetch(url,opt);if(!res.ok)throw new Error(`HTTP ${res.status} (${url})`);return res.json()};
 function bodiesFor(records){return new Promise(resolve=>{
  if(!window.Worker)return resolve(null);
  try{const w=new Worker('cp-worker.js'),t=setTimeout(()=>{w.terminate();resolve(null)},20000);
   w.onmessage=e=>{clearTimeout(t);w.terminate();resolve(e.data&&e.data.bodies||null)};
   w.onerror=()=>{clearTimeout(t);w.terminate();resolve(null)};
   w.postMessage(records.map(r=>({id:r.id,text:r.text})))}catch(_){resolve(null)}
 })}
 async function buildIndex(){const bodies=await bodiesFor(db.records);searchIndex=window.CPSearch.createIndex(db.records,GRADES,relevant,subjectName,bodies)}
 // Muat shard 'umum' dulu (SD/SMP/SMA) agar layar cepat terisi; sisanya menyusul di latar belakang. Cadangan: data/cp.json.
 async function loadData(){
  try{
   const manifest=await getJSON('data/shards/manifest.json',{cache:'no-cache'});
   const shards=manifest.shards;if(!Array.isArray(shards)||!shards.length)throw new Error('Manifest kosong');
   const load=async sh=>{const d=await getJSON('data/shards/'+sh.file+'?v='+sh.hash);if(!Array.isArray(d.records)||d.records.length!==sh.count)throw new Error('Shard tidak lengkap: '+sh.name);return d.records};
   const first=await load(shards[0]);
   db={...manifest,records:first};delete db.shards;
   const rest=Promise.all(shards.slice(1).map(load)).then(parts=>{db.records=first.concat(...parts);if(db.records.length!==manifest.total)throw new Error('Jumlah entri tidak cocok')}).catch(async err=>{console.warn('Shard sisa gagal, memakai data/cp.json:',err);db=await getJSON('data/cp.json',{cache:'no-cache'})});
   return {rest};
  }catch(err){
   console.warn('Shard gagal, memakai data/cp.json:',err);
   db=await getJSON('data/cp.json',{cache:'no-cache'});if(!Array.isArray(db.records)||!db.records.length)throw new Error('Data kosong');
   return {rest:Promise.resolve()};
  }
 }
 async function init(){try{const {rest}=await loadData();
  $('data-count').textContent=fullLoaded?`${db.records.length} entri fase`:'Memuat data…';
  initQuick();initSubjectInput();initSaved();initReport();initChrome();
  const last=recall();options(controls.grade,GRADES.map(x=>({value:x,label:x})),'Pilih jenjang',last?last.grade:'SMA/MA');updateGrade();if(last){selectSubject(last.subject);if((PHASES[last.grade]||[]).includes(last.phase))controls.phase.value=last.phase}else{selectSubject('Sejarah');controls.phase.value='E'}
  fullReady=rest.then(async()=>{fullLoaded=true;$('data-count').textContent=`${db.records.length} entri fase`;
   const g=controls.grade.value;if(g)subjectNames=[...new Set(available(g).map(r=>subjectName(r,g)))].sort((x,y)=>x.localeCompare(y,'id'));
   indexReady=buildIndex();await indexReady;renderSaved();handleHash()});
  await fullReady;
 }
 catch(err){$('data-count').textContent='Database tidak terbaca';showHasilError('Data CP belum tersedia. Jika membuka dari repositori GitHub, pastikan workflow pembentukan database selesai. Untuk versi unduhan lokal, gunakan server HTTP agar data JSON dapat dimuat. '+err.message)}}
 $('search-form').addEventListener('submit',e=>{e.preventDefault();showTelusurHasil()});controls.grade.addEventListener('change',async()=>{if(!fullLoaded){$('submit').disabled=true;await fullReady}updateGrade()});
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('install').hidden=false});$('install').addEventListener('click',async()=>{if(!installPrompt)return;installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;$('install').hidden=true});
 if('serviceWorker' in navigator)window.addEventListener('load',async()=>{
  try{const hadController=!!navigator.serviceWorker.controller;const reg=await navigator.serviceWorker.register('./sw.js');
   const banner=$('update-banner');let reloading=false;
   const offer=worker=>{banner.hidden=false;$('update-now').onclick=()=>{$('update-now').disabled=true;worker.postMessage('SKIP_WAITING')};$('update-later').onclick=()=>{banner.hidden=true}};
   if(reg.waiting&&navigator.serviceWorker.controller)offer(reg.waiting);
   reg.addEventListener('updatefound',()=>{const w=reg.installing;if(w)w.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)offer(w)})});
   navigator.serviceWorker.addEventListener('controllerchange',()=>{if(reloading||!hadController)return;reloading=true;location.reload()});
  }catch(e){console.warn(e)}});

 // ===== Navigasi layar: Beranda, Hasil, Tersimpan, dan lapisan CP lengkap =====
 let armed=false,curBase='home',layerOpen=false,lastFocus=null;const scrollMem={};
 const reduceMotion=()=>window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 function setLayer(open){
  const layer=$('detail-layer');if(open===layerOpen)return;layerOpen=open;
  if(open){lastFocus=document.activeElement;layer.hidden=false;document.body.classList.add('detail-open');
   requestAnimationFrame(()=>requestAnimationFrame(()=>{layer.classList.add('open');$('detail-back').focus({preventScroll:true})}))}
  else{layer.classList.remove('open');document.body.classList.remove('detail-open');
   const done=()=>{if(!layerOpen)layer.hidden=true};if(reduceMotion())done();else setTimeout(done,240);
   if(lastFocus&&lastFocus.focus)try{lastFocus.focus({preventScroll:true})}catch(_){}}
 }
 function paint(st){
  const detail=st.s==='detail',base=detail?(st.base||'hasil'):(st.s==='guard'?'home':st.s);
  const prev=document.body.dataset.screen;
  if(!detail&&prev&&prev!==base&&!layerOpen)scrollMem[prev]=window.scrollY;
  document.body.dataset.screen=base;
  if(base==='saved')renderSaved();
  setLayer(detail);
  if(!detail&&prev!==base)requestAnimationFrame(()=>window.scrollTo(0,scrollMem[base]||0));
  curBase=base;
  const on=base==='saved'?(savedTab==='history'?'dock-riwayat':'dock-fav'):base==='home'||base==='hasil'?'dock-cari':'';
  for(const i of ['dock-cari','dock-fav','dock-riwayat'])$(i).classList.toggle('on',i===on);
 }
 function ensureArmed(){
  if(armed)return;armed=true;
  try{if((history.state||{}).s==='guard')history.pushState({s:'home'},'',location.pathname+location.search)}catch(_){}
 }
 function nav(s,extra={}){
  ensureArmed();const st={s,...extra};if(s==='detail')st.base=curBase;
  const url=s==='detail'?(extra.hash||location.hash):location.pathname+location.search;
  try{if((history.state||{}).s===s&&s!=='detail')history.replaceState(st,'',url);else history.pushState(st,'',url)}catch(_){}
  paint(st);
 }
 function initNav(){
  try{history.replaceState({s:'guard'},'',location.pathname+location.search)}catch(_){}
  document.body.dataset.screen='home';
  document.addEventListener('pointerdown',ensureArmed,{capture:true,once:true});
  document.addEventListener('keydown',ensureArmed,{capture:true,once:true});
  const dlg=$('exit-dialog');
  const stay=()=>{if(dlg.open)dlg.close();try{history.pushState({s:'home'},'',location.pathname+location.search)}catch(_){};paint({s:'home'})};
  $('exit-stay').addEventListener('click',stay);dlg.addEventListener('cancel',e=>{e.preventDefault();stay()});
  $('exit-go').addEventListener('click',()=>{dlg.close();history.back();setTimeout(()=>{try{window.close()}catch(_){}},350)});
  window.addEventListener('popstate',e=>{
   const st=e.state;
   if(!st||!st.s){paint({s:'home'});return}
   if(st.s==='guard'){
    if(!armed)return;
    if(dlg.open){dlg.close();history.back();return}
    paint({s:'home'});dlg.showModal();return}
   if(dlg.open)dlg.close();
   if(st.s==='detail'&&!result.firstElementChild){paint({s:'home'});return}
   paint(st);
  });
  $('hasil-back').addEventListener('click',()=>history.back());
  $('saved-back').addEventListener('click',()=>history.back());
  $('detail-back').addEventListener('click',()=>history.back());
  $('detail-scrim').addEventListener('click',()=>history.back());
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&layerOpen&&!document.querySelector('dialog[open]'))history.back()});
 }
 initNav();
 init();
})();
