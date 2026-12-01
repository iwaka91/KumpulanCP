/* Kumpulan CP — mesin pencarian lokal/offline. Tidak mengubah teks sumber. */
(function(root){
 'use strict';
 const normalize=text=>String(text??'').toLocaleLowerCase('id').normalize('NFKD').replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/\s+/g,' ');
 const tokens=text=>[...new Set(normalize(text).split(' ').filter(Boolean))];
 const aliases={
  'ilmupengetahuansosial':'ips',
  'ilmupengetahuanalamipa':'ipa',
  'pendidikanjasmaniolahragadankesehatan':'pjok'
 };
 const slug=text=>normalize(text).replace(/\s/g,'');
 const containsWord=(haystack,word)=>word.length<=3?(' '+haystack+' ').includes(' '+word+' '):haystack.includes(word);
 function createIndex(records, grades, relevant, displayName, bodies){
  return records.map(row=>{
   const allowed=grades.filter(grade=>relevant(row,grade));
   if(!allowed.length)return null;
   const subject=displayName(row,allowed[0]);
   const short=aliases[slug(subject)]||'';
   return {row,grades:allowed,subject,short,subjectSearch:normalize(subject+' '+short),bodySearch:(bodies&&typeof bodies[row.id]==='string')?bodies[row.id]:normalize(row.text)};
  }).filter(Boolean);
 }
 function search(index,query,{grade='',phase='',limit=12,offset=0}={}){
  const needle=normalize(query),parts=tokens(query);
  if(needle.length<2||!parts.length)return {total:0,results:[]};
  const matches=[];
  for(const item of index){
   if(grade&&!item.grades.includes(grade))continue;
   if(phase&&item.row.phase!==phase)continue;
   const subject=item.subjectSearch,body=item.bodySearch;
   if(!parts.every(word=>containsWord(subject,word)||containsWord(body,word)))continue;
   const subjectExact=subject===needle||normalize(item.subject)===needle;
   const subjectStarts=subject.startsWith(needle);
   const subjectPhrase=containsWord(subject,needle);
   const allSubject=parts.every(word=>containsWord(subject,word));
   const bodyPhrase=containsWord(body,needle);
   const titleWords=parts.filter(word=>containsWord(subject,word)).length;
   const score=(subjectExact?500:0)+(subjectStarts?260:0)+(subjectPhrase?180:0)+(allSubject?100:0)+titleWords*24+(bodyPhrase?15:0);
   matches.push({item,score,grade:grade||item.grades[0]});
  }
  matches.sort((a,b)=>b.score-a.score||a.item.subject.localeCompare(b.item.subject,'id')||String(a.item.row.phase).localeCompare(String(b.item.row.phase))||a.item.row.id.localeCompare(b.item.row.id));
  return {total:matches.length,results:matches.slice(offset,offset+limit)};
 }
 const api=Object.freeze({normalize,tokens,createIndex,search});
 root.CPSearch=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
