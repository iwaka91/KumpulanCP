/* Kumpulan CP — Web Worker: menormalkan teks CP di latar belakang agar layar tidak tersendat. */
importScripts('cp-search.js');
self.onmessage=e=>{
 const bodies={};
 for(const r of e.data)bodies[r.id]=self.CPSearch.normalize(r.text);
 self.postMessage({bodies});
};
