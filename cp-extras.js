/* Kumpulan CP v10: autocomplete, storage, copy sections, correction reports */
(function(root){
'use strict';
const norm=s=>String(s||'').toLocaleLowerCase('id').normalize('NFKD').replace(/\p{M}/gu,'').replace(/[^a-z0-9]+/g,' ').trim();
const flat=s=>norm(s).replace(/\s/g,'');
function suggest(names,query,limit=9){const q=norm(query),c=flat(query);return [...new Set(names)].filter(Boolean).map(name=>{const n=norm(name),v=flat(name);let score=!q?0:n===q||v===c?1000:n.startsWith(q)||v.startsWith(c)?800:n.split(' ').some(x=>x.startsWith(q))?600:n.includes(q)||v.includes(c)?300:-1;return{name,score}}).filter(x=>x.score>=0).sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name,'id')).slice(0,limit).map(x=>x.name)}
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
 clearHistory(){v.history=[];persist()}}
}
const heading=/^(\d+(?:\.\d+)+\.?|\d+\.)\s+(.+)$/;
function isHeading(s){const m=s.match(heading);return !!(m&&!/^(?:\d+\.\s*)?Fase\s+/i.test(s)&&m[2].trim().length<=105&&!/[.!?;:]$/.test(m[2].trim()))}
function copySegments(source){const lines=String(source||'').replace(/\r\n?/g,'\n').split('\n'),out=[];let cur=null;
const flush=()=>{if(cur){cur.text=cur.lines.join('\n').trim();delete cur.lines;if(cur.text)out.push(cur)}cur=null};
for(const line of lines){const s=line.trim();if(isHeading(s)||/^Elemen:\s*/i.test(s)){flush();cur={kind:/^Elemen:\s*/i.test(s)?'element':'section',label:s,lines:[line]}}else if(cur)cur.lines.push(line)}flush();return out}
function reportText({id,grade,subject,phase,annex,pageStart,pageEnd,source,sourceUrl,detail}){return 'Laporan koreksi CP\n\nID data: '+id+'\nJenjang: '+grade+'\nMata pelajaran: '+subject+'\nFase: '+phase+'\nRegulasi: '+source+'\nLampiran: '+annex+'\nHalaman PDF: '+pageStart+'–'+pageEnd+'\nPDF: '+sourceUrl+'\n\nBagian yang perlu diperiksa:\n'+String(detail||'').trim()+'\n\nMohon cocokkan dengan PDF primer sebelum memperbarui database.'}
const api=Object.freeze({norm,suggest,exact,createLibrary,copySegments,reportText});root.CPExtras=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
