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
 // Toleransi salah ketik: jarak edit Damerau-Levenshtein terbatas terhadap kosakata mapel dan isi CP.
 function distance(a,b,max){
  if(Math.abs(a.length-b.length)>max)return max+1;
  const prev2=[],prev=[],cur=[];
  for(let j=0;j<=b.length;j++)prev[j]=j;
  for(let i=1;i<=a.length;i++){
   cur[0]=i;let low=cur[0];
   for(let j=1;j<=b.length;j++){
    const cost=a[i-1]===b[j-1]?0:1;
    let v=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+cost);
    if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])v=Math.min(v,prev2[j-2]+1);
    cur[j]=v;if(v<low)low=v;
   }
   if(low>max)return max+1;
   for(let j=0;j<=b.length;j++){prev2[j]=prev[j];prev[j]=cur[j]}
  }
  return prev[b.length];
 }
 const vocabCache=new WeakMap();
 function vocabulary(index){
  let v=vocabCache.get(index);if(v)return v;
  v=new Map();
  for(const item of index)for(const w of (item.subjectSearch+' '+item.bodySearch).split(' '))if(w.length>=3)v.set(w,(v.get(w)||0)+1);
  vocabCache.set(index,v);return v;
 }
 function correct(index,query){
  const parts=normalize(query).split(' ').filter(Boolean),vocab=vocabulary(index);let changed=false;
  const fixed=parts.map(word=>{
   if(word.length<4||vocab.has(word))return word;
   for(const w of vocab.keys())if(w.startsWith(word))return word; // awalan kata yang sah
   const max=word.length<=5?1:2;let best=null,bestD=max+1,bestN=0;
   for(const [w,n] of vocab){
    const d=distance(word,w,max);
    if(d<bestD||(d===bestD&&n>bestN)){best=w;bestD=d;bestN=n}
   }
   if(best&&bestD<=max){changed=true;return best}
   return word;
  });
  return {query:fixed.join(' '),changed};
 }
 const api=Object.freeze({normalize,tokens,createIndex,search,correct,distance});
 root.CPSearch=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
