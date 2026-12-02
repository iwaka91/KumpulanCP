const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {suggest,exact,createLibrary,copySegments,reportText}=require('../cp-extras.js');
const names=['Sejarah','Sejarah Tingkat Lanjut','Sosiologi','Ekonomi','Ilmu Pengetahuan Sosial'];
assert.equal(suggest(names,'sej')[0],'Sejarah');assert.equal(suggest(names,'sos')[0],'Sosiologi');assert.equal(exact(names,'SEJARAH'),'Sejarah');assert.equal(exact(names,'sej'),'');
const m=new Map(),storage={getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v)},lib=createLibrary(storage),entry={id:'id-1',grade:'SMA/MA'};
assert.equal(lib.toggle(entry),true);assert.equal(createLibrary(storage).favorites.length,1);lib.opened(entry);lib.opened(entry);assert.equal(lib.history.length,1);assert.equal(lib.toggle(entry),false);lib.clearHistory();assert.equal(lib.history.length,0);
const e='Fase F\n1. Pemahaman Konsep\nMenjelaskan sejarah.\n2. Keterampilan Proses\n● Mengamati.\n';
assert.equal(copySegments(e).length,2);
assert.equal(copySegments('Elemen: Allah Berkarya\nCapaian Pembelajaran: Murid memahami.\nElemen: Gereja\nCapaian Pembelajaran: Murid mengenal.').length,2);
const d=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../data/cp.json'),'utf8'));
assert.equal(d.records.length,583);
let sections=0;for(const r of d.records)sections+=copySegments(r.text).length;assert.ok(sections>100);
const txt=reportText({id:'id-1',grade:'SMA/MA',subject:'Sejarah',phase:'F',annex:'II',pageStart:200,pageEnd:210,source:'046-2025',sourceUrl:'https://example.org',detail:'Salah eja'});
assert.ok(txt.includes('Salah eja')&&txt.includes('Fase: F'));console.log('PASS v10',sections,'copy sections; autocomplete, favorites/history, error reports, database intact');

const belief=d.records.filter(r=>r.source==='021-2026');assert.equal(belief.length,6);for(const r of belief)assert.equal(copySegments(r.text).length,5,r.id);
// Folder dan catatan favorit (bundle 5)
{const mem={};const st={getItem:k=>mem[k]??null,setItem:(k,v)=>{mem[k]=v}};
 const lib=createLibrary(st);const e={id:'x-1',grade:'SMA/MA'};
 assert.equal(lib.update(e,{folder:'Kelas X'}),false);
 lib.toggle(e);assert.ok(lib.update(e,{folder:'  Kelas X  ',note:' catatan '}));
 assert.deepEqual(lib.folders,['Kelas X']);assert.equal(lib.getFavorite(e).note,'catatan');
 const lib2=createLibrary(st);assert.equal(lib2.getFavorite(e).folder,'Kelas X');
 lib2.update(e,{folder:'',note:''});assert.deepEqual(lib2.folders,[]);assert.equal(lib2.getFavorite(e).note,undefined);}
