const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createIndex,search}=require('../cp-search.js');
const db=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../data/cp.json'),'utf8'));
const phases={'PAUD':['Fondasi'],'SD/MI':['A','B','C'],'SMP/MTs':['D'],'SMA/MA':['E','F'],'SMK/MAK':['E','F'],'Paket A':['A','B','C'],'Paket B':['D'],'Paket C':['E','F'],'Pendidikan Khusus':['Fondasi','A','B','C','D','E','F']};
const grades=Object.keys(phases);
const canon=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
const smkGeneral=new Set(['pendidikanpancasila','bahasaindonesia','matematika','pendidikanjasmaniolahragadankesehatan','senimusik','senirupa','senitari','seniteater','bahasainggris','informatika']);
function relevant(row,grade){
 if(row.group==='PAUD')return grade==='PAUD';if(row.group==='Khusus')return grade==='Pendidikan Khusus';
 if(['PAUD','Pendidikan Khusus'].includes(grade)||!phases[grade]?.includes(row.phase))return false;
 if(row.group==='Umum')return grade!=='SMK/MAK'||['020-2026','021-2026'].includes(row.source)||smkGeneral.has(canon(row.subject));
 return row.group==='SMK'?grade==='SMK/MAK':row.group==='Paket'&&grade.startsWith('Paket ');
}
function name(row,grade){if(row.group==='SMK'&&row.subject==='Sejarah SMK/MAK')return 'Sejarah';return row.subject;}
const index=createIndex(db.records,grades,relevant,name);
assert.equal(db.records.length,583);
assert.equal(index.length,583);
function has(query,grade,phase,subject){return search(index,query,{grade,phase,limit:2000}).results.some(x=>x.item.row.subject===subject)}
assert.ok(has('sejarah','SMA/MA','F','Sejarah'));
assert.ok(has('IPS','SMA/MA','E','Ilmu Pengetahuan Sosial'));
assert.equal(search(index,'IPA',{grade:'SMA/MA',phase:'E',limit:1}).results[0]?.item.row.subject,'Ilmu Pengetahuan Alam (IPA)');
assert.equal(search(index,'IPA',{grade:'SMA/MA',phase:'F'}).total,0);
assert.equal(search(index,'IPS',{grade:'SMA/MA',phase:'E',limit:1}).results[0]?.item.row.subject,'Ilmu Pengetahuan Sosial');
assert.ok(has('fisika','SMA/MA','F','Fisika'));
assert.ok(has('kimia','SMA/MA','F','Kimia'));
assert.ok(has('literasi sejarah','SMA/MA','F','Sejarah'));
assert.ok(!has('Fisika','SMA/MA','E','Fisika'));
assert.ok(!has('Sejarah','SMK/MAK','F','Sejarah'));
assert.equal(search(index,'a').total,0);
assert.equal(search(index,'   ').total,0);
for(const grade of grades){let x=search(index,'pembelajaran',{grade,limit:10});assert.ok(x.total>=0);assert.ok(x.results.length<=10);}
assert.equal(index.find(x=>x.row.subject==='Sejarah').row.text,db.records.find(x=>x.subject==='Sejarah').text);
const a=search(index,'sejarah',{limit:8}),b=search(index,'sejarah',{limit:8});assert.deepEqual(a.results.map(x=>x.item.row.id),b.results.map(x=>x.item.row.id));

// Toleransi salah ketik
const {correct}=require('../cp-search.js');
assert.equal(correct(index,'sejrah').query,'sejarah');
assert.equal(correct(index,'sejarah').changed,false);
assert.equal(correct(index,'perubahn iklim').query,'perubahan iklim');
assert.ok(search(index,correct(index,'litersi').query).total>0);
const extras=require('../cp-extras.js');
assert.deepEqual(extras.suggest(['Sejarah','Matematika'],'sejrah'),['Sejarah']);
assert.deepEqual(extras.suggest(['Sejarah','Matematika'],'zzzz'),[]);
for(const grade of ['SMA/MA','SMK/MAK','Paket C'])assert.ok(has('kepercayaan',grade,'E',"Pendidikan Kepercayaan terhadap Tuhan Yang Maha Esa dan Budi Pekerti"));
console.log('PASS: pencarian nama mapel dan isi CP, batas hasil, filter jenjang/fase, sumber utuh');
