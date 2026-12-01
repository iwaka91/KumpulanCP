/* node tests/relations.test.cjs */
const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');
const {RULES,parentFor}=require('../cp-relations.js');
const db=JSON.parse(fs.readFileSync(path.join(__dirname,'../data/cp.json'),'utf8'));
const canon=s=>String(s||'').toLowerCase().normalize('NFKD').replace(/\p{M}/gu,'').replace(/[^a-z0-9]/g,'');
for(const rule of RULES){
 assert.ok(db.records.some(r=>r.phase==='E'&&r.group==='Umum'&&canon(r.subject)===canon(rule.parent)), 'CP induk harus ada: '+rule.code);
 for(const grade of rule.grades)for(const child of rule.children){
  assert.equal(parentFor(grade,child,'E'),rule,grade+' '+child);
  assert.equal(parentFor(grade,child,'F'),null,'Fase F tidak dialihkan');
  assert.equal(parentFor('SMK/MAK',child,'E'),null,'SMK tidak dialihkan');
 }
}
for(const other of ['Matematika','Bahasa Inggris','Sejarah Tingkat Lanjut','Pendidikan Agama Islam dan Budi Pekerti'])
 assert.equal(parentFor('SMA/MA',other,'E'),null,'false positive '+other);
console.log('PASS: 16 relasi CP induk dan pembatasan fase/jenjang');
