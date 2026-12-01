/* Relasi CP induk Fase E BSKAP 046/H/KR/2025 Lampiran II */
(function(root){
 'use strict';
 const RULES=Object.freeze([
  {grades:['SMA/MA','Paket C'],phase:'E',code:'IPS',source:'046-2025',parent:'Ilmu Pengetahuan Sosial',children:['Sejarah','Geografi','Ekonomi','Sosiologi','Antropologi']},
  {grades:['SMA/MA','Paket C'],phase:'E',code:'IPA',source:'046-2025',parent:'Ilmu Pengetahuan Alam (IPA)',children:['Fisika','Kimia','Biologi']}
 ]);
 const canon=s=>String(s||'').toLocaleLowerCase('id').normalize('NFKD').replace(/\p{M}/gu,'').replace(/[^a-z0-9]/g,'');
 function parentFor(grade,subject,phase){
  return RULES.find(rule=>rule.grades.includes(grade)&&rule.phase===phase&&rule.children.some(name=>canon(name)===canon(subject)))||null;
 }
 const api=Object.freeze({RULES,parentFor});
 root.CPRelations=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
