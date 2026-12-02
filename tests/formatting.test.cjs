/* node tests/formatting.test.cjs */
const fs=require('node:fs');
const assert=require('node:assert/strict');
const path=require('node:path');
global.window=global;
require('../cp-formatter.js');
const db=JSON.parse(fs.readFileSync(path.join(__dirname,'../data/cp.json'),'utf8'));
const norm=s=>String(s).replace(/\s+/g,' ').trim();
const failures=[];
for(const r of db.records){
 const blocks=CPFormatter.parse(r.text);
 if(norm(r.text)!==norm(CPFormatter.plainText(blocks)))failures.push(r.id);
}
assert.deepEqual(failures,[],'Tata letak tidak boleh mengubah redaksi CP');
const sejarah=db.records.find(r=>r.subject==='Sejarah'&&r.phase==='F'&&r.group==='Umum');
const s=CPFormatter.parse(sejarah.text);
assert(s.some(x=>x.type==='phase')&&s.filter(x=>x.type==='section').length>=2&&s.filter(x=>x.type==='bullet').length>=6);
const kristen=db.records.find(r=>r.source==='020-2026'&&r.phase==='E'&&/Kristen/.test(r.subject)&&r.group==='Umum');
assert(CPFormatter.parse(kristen.text).some(x=>x.type==='element'));
console.log('LULUS: '+db.records.length+' entri, tanpa perubahan redaksi');

for(const r of db.records.filter(r=>r.source==='021-2026'))assert.equal(CPFormatter.parse(r.text).filter(b=>b.type==='section').length,5,r.id);
