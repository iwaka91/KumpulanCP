/* Kumpulan CP v10: autocomplete, storage, copy sections, correction reports */
(function(root){
'use strict';
const norm=s=>String(s||'').toLocaleLowerCase('id').normalize('NFKD').replace(/\p{M}/gu,'').replace(/[^a-z0-9]+/g,' ').trim();
const flat=s=>norm(s).replace(/\s/g,'');
function suggestStrict(names,query,limit=9){const q=norm(query),c=flat(query);return [...new Set(names)].filter(Boolean).map(name=>{const n=norm(name),v=flat(name);let score=!q?0:n===q||v===c?1000:n.startsWith(q)||v.startsWith(c)?800:n.split(' ').some(x=>x.startsWith(q))?600:n.includes(q)||v.includes(c)?300:-1;return{name,score}}).filter(x=>x.score>=0).sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name,'id')).slice(0,limit).map(x=>x.name)||[]}
function suggest(names,query,limit=9){const r=suggestStrict(names,query,limit);return r.length||!norm(query)?r:fuzzy(names,query,limit)}
function lev(a,b,max){if(Math.abs(a.length-b.length)>max)return max+1;let p2=null,prev=[],cur=[];for(let j=0;j<=b.length;j++)prev[j]=j;for(let i=1;i<=a.length;i++){cur=[i];for(let j=1;j<=b.length;j++){let v=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));if(p2&&i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])v=Math.min(v,p2[j-2]+1);cur[j]=v}p2=prev;prev=cur}return prev[b.length]}
function fuzzy(names,query,limit){const q=norm(query);if(q.length<3)return[];const max=q.length<=4?1:2;
 return [...new Set(names)].filter(Boolean).map(name=>{let best=max+1;for(const w of norm(name).split(' ')){const d=Math.min(lev(q,w.slice(0,q.length),max),lev(q,w,max));if(d<best)best=d}return{name,best}}).filter(x=>x.best<=max).sort((a,b)=>a.best-b.best||a.name.localeCompare(b.name,'id')).slice(0,limit).map(x=>x.name)}
function exact(names,query){return names.find(s=>flat(s)===flat(query))||''}
function createLibrary(storage){
 const key='kumpulan-cp-library-v1';let v={favorites:[],history:[]},working=true;
 try{const s=storage.getItem(key);if(s){const x=JSON.parse(s);if(Array.isArray(x.favorites)&&Array.isArray(x.history))v=x}}catch(e){working=false}
 const valid=e=>e&&typeof e.id==='string'&&typeof e.grade==='string';
 v.favorites=v.favorites.filter(valid).slice(0,100);v.history=v.history.filter(valid).slice(0,40);
 const persist=()=>{try{storage.setItem(key,JSON.stringify(v))}catch(e){working=false}};
 const k=e=>e.id+'|'+e.grade;
 return {get available(){return working},get favorites(){return v.favorites.slice()},get history(){return v.history.slice()},has:e=>v.favorites.some(x=>k(x)===k(e)),
 toggle(e){if(!valid(e))return false;const i=v.favorites.findIndex(x=>k(x)===k(e));if(i>=0)v.favorites.splice(i,1);else v.favorites.unshift({...e,at:Date.now()});v.favorites=v.favorites.slice(0,100);persist();return i<0},
 opened(e){if(!valid(e))return;v.history=[{...e,at:Date.now()},...v.history.filter(x=>k(x)!==k(e))].slice(0,40);persist()},
 clearHistory(){v.history=[];persist()},
 get folders(){return [...new Set(v.favorites.map(x=>x.folder).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'id'))},
 getFavorite(e){return v.favorites.find(x=>k(x)===k(e))||null},
 update(e,patch){const f=v.favorites.find(x=>k(x)===k(e));if(!f||!patch)return false;
  if('folder' in patch){const t=String(patch.folder||'').trim().slice(0,40);if(t)f.folder=t;else delete f.folder}
  if('note' in patch){const t=String(patch.note||'').trim().slice(0,600);if(t)f.note=t;else delete f.note}
  persist();return true}}
}
const heading=/^(\d+(?:\.\d+)+\.?|\d+\.)\s+(.+)$/;
function isHeading(s){const m=s.match(heading);return !!(m&&!/^(?:\d+\.\s*)?Fase\s+/i.test(s)&&m[2].trim().length<=105&&!/[.!?;:]$/.test(m[2].trim()))}
function copySegments(source){const lines=String(source||'').replace(/\r\n?/g,'\n').split('\n'),out=[];let cur=null;
const flush=()=>{if(cur){cur.text=cur.lines.join('\n').trim();delete cur.lines;if(cur.text)out.push(cur)}cur=null};
for(const line of lines){const s=line.trim();if(isHeading(s)||/^Elemen:\s*/i.test(s)){flush();cur={kind:/^Elemen:\s*/i.test(s)?'element':'section',label:s,lines:[line]}}else if(cur)cur.lines.push(line)}flush();return out}
function reportText({id,grade,subject,phase,annex,pageStart,pageEnd,source,sourceUrl,detail}){return 'Laporan koreksi CP\n\nID data: '+id+'\nJenjang: '+grade+'\nMata pelajaran: '+subject+'\nFase: '+phase+'\nRegulasi: '+source+'\nLampiran: '+annex+'\nHalaman PDF: '+pageStart+'–'+pageEnd+'\nPDF: '+sourceUrl+'\n\nBagian yang perlu diperiksa:\n'+String(detail||'').trim()+'\n\nMohon cocokkan dengan PDF primer sebelum memperbarui database.'}
const api=Object.freeze({norm,suggest,exact,createLibrary,copySegments,reportText});root.CPExtras=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
