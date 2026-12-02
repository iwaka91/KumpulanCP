/* Kumpulan CP — tata letak dinamis tanpa mengubah redaksi sumber */
(function (root) {
 'use strict';
 const phaseRx=/^(?:\d+\.\s*)?Fase\s+(?:Fondasi|[A-F])\b/i;
 const headingRx=/^(\d+(?:\.\d+)+\.?|\d+\.)\s+(.+)$/;
 const bulletRx=/^([●•▪◦])\s*(.+)$/;
 const fieldRx=/^(Elemen|Subelemen|Capaian Pembelajaran):\s*(.*)$/i;
 const cleanLines=source=>String(source||'').replace(/\r\n?/g,'\n').split('\n').map(x=>x.trim());
 function isHeading(line) {
  const m=line.match(headingRx);
  if(!m||phaseRx.test(line))return false;
  const s=m[2].trim();return s.length<=105&&!/[.!?;:]$/.test(s);
 }
 function readElement(lines,start) {
  const fields=[];let cursor=start;
  for(;cursor<lines.length;cursor++){
   const line=lines[cursor];if(!line)continue;
   if(cursor>start&&(phaseRx.test(line)||isHeading(line)||bulletRx.test(line)))break;
   const match=line.match(fieldRx);
   if(match){
    if(/^Elemen$/i.test(match[1])&&fields.some(f=>/^Elemen$/i.test(f.name)))break;
    fields.push({name:match[1],text:match[2]});
   }else if(fields.length)fields[fields.length-1].text+=' '+line;
   else break;
  }
  return {fields,next:cursor};
 }
 function parse(source){
  const lines=cleanLines(source),blocks=[];let paragraph=[],continuingBullet=false;
  const flush=()=>{if(paragraph.length)blocks.push({type:'paragraph',text:paragraph.join(' ')});paragraph=[];};
  for(let i=0;i<lines.length;i++){
   const line=lines[i];
   if(!line){flush();continuingBullet=false;continue;}
   if(phaseRx.test(line)){
    flush();continuingBullet=false;
    let heading=line;let depth=(line.match(/\(/g)||[]).length-(line.match(/\)/g)||[]).length;
    while(depth>0&&i+1<lines.length&&lines[i+1]&&!/^Pada akhir\b/i.test(lines[i+1])){
     const next=lines[++i];heading+=' '+next;
     depth+=(next.match(/\(/g)||[]).length-(next.match(/\)/g)||[]).length;
    }
    blocks.push({type:'phase',text:heading});continue;
   }
   if(isHeading(line)){
    flush();continuingBullet=false;blocks.push({type:'section',text:line});continue;
   }
   if(/^Elemen:\s*/i.test(line)){
    flush();continuingBullet=false;const data=readElement(lines,i);
    if(data.fields.length){blocks.push({type:'element',fields:data.fields});i=data.next-1;continue;}
   }
   const bullet=line.match(bulletRx);
   if(bullet){flush();blocks.push({type:'bullet',marker:bullet[1],text:bullet[2]});continuingBullet=true;continue;}
   const last=blocks[blocks.length-1];
   if(continuingBullet&&last?.type==='bullet'&&!paragraph.length){last.text+=' '+line;}
   else{
    if(paragraph.length&&/^(?:Secara (?:umum|khusus|spesifik)|Keterampilan proses pembelajaran|Keterampilan proses belajar)\b/i.test(line))flush();
    paragraph.push(line);
   }
  }
  flush();return blocks;
 }
 function text(name,cls,value){const e=document.createElement(name);if(cls)e.className=cls;e.textContent=value;return e;}
 function render(target,source){
  target.replaceChildren();const blocks=parse(source);
  let section=null,list=null,lastWasIntroduction=true;
  const parent=()=>section||target;
  for(const b of blocks){
   if(b.type==='phase'){
    section=null;list=null;target.append(text('p','cp-phase-banner',b.text));lastWasIntroduction=true;
   }else if(b.type==='section'){
    section=document.createElement('section');section.className='cp-section';
    section.append(text('h3','cp-section-title',b.text));target.append(section);list=null;lastWasIntroduction=false;
   }else if(b.type==='element'){
    section=null;list=null;const card=document.createElement('section');card.className='cp-element';
    for(const field of b.fields){
     const row=document.createElement('div'),name=field.name.toLocaleLowerCase('id');
     row.className=name==='elemen'?'cp-element-head':name==='subelemen'?'cp-element-sub':'cp-element-outcome';
     row.append(text('span','cp-field-label',field.name));
     row.append(text(name==='elemen'?'h3':'p','cp-field-value',field.text));
     card.append(row);
    }
    target.append(card);lastWasIntroduction=false;
   }else if(b.type==='bullet'){
    if(!list){list=document.createElement('ul');list.className='cp-bullet-list';parent().append(list);}
    const li=document.createElement('li');
    li.append(text('span','cp-bullet-mark',b.marker),text('span','cp-bullet-text',b.text));list.append(li);
   }else{
    list=null;parent().append(text('p',section?'cp-paragraph':lastWasIntroduction?'cp-introduction':'cp-paragraph',b.text));
   }
  }
  return blocks;
 }
 function plainText(blocks){
  return blocks.map(b=>b.type==='element'?b.fields.map(f=>f.name+': '+f.text).join(' '):b.type==='bullet'?b.marker+' '+b.text:b.text).join(' ');
 }
 root.CPFormatter={parse,render,plainText};
})(window);
