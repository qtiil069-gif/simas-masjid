const {app}=require('./production.cjs');const assert=require('assert/strict');
(async()=>{const a=app();await a.login();const api=a.w.testApi,doc=a.w.document,year=new Date().getFullYear();
// Menu Ramadhan tepat di kiri Zakat
const nav=[...doc.querySelectorAll('#nav button')].map(b=>b.textContent.trim());
assert.deepEqual(nav,['Beranda','Keuangan','Kegiatan','Notulensi Rapat','Ramadhan','Zakat','Qurban','Inventaris','Pengurus','Laporan'],nav.join('|'));
api.state.db.ramadhan_records.push(
 {id:'r1',year,record_type:'jadwal',category:'Tarawih',occurred_on:year+'-03-01',person_name:'Ust. Ahmad',title:'',quantity:0,amount:0,kind:null,notes:''},
 {id:'r2',year,record_type:'takjil',category:'',occurred_on:year+'-03-01',person_name:'Hamba Allah',title:'Nasi kotak',quantity:100,amount:1500000,kind:null,notes:''},
 {id:'r3',year,record_type:'infaq',category:'',occurred_on:year+'-03-02',person_name:'',title:'Infaq Jumat Ramadhan',quantity:0,amount:2000000,kind:'income',notes:''},
 {id:'r4',year,record_type:'infaq',category:'',occurred_on:year+'-03-03',person_name:'',title:'Konsumsi tadarus',quantity:0,amount:500000,kind:'expense',notes:''},
 {id:'r5',year,record_type:'itikaf',category:"I'tikaf",occurred_on:year+'-03-20',person_name:'Jamaah RT 01',title:'',quantity:25,amount:300000,kind:null,notes:''});
api.setPage('ramadhan');
assert.deepEqual([...doc.querySelectorAll('[data-tab]')].map(b=>b.textContent),
 ['Jadwal & Petugas','Takjil & Buka Bersama','Infaq Ramadhan',"I'tikaf & Sahur",'Laporan Ramadhan']);
assert(doc.querySelector('#main').textContent.includes('Ust. Ahmad'));
assert(doc.querySelector('#main').textContent.includes('1.500.000')||doc.querySelector('#main').textContent.includes('Rp1.500.000'));
// Tab takjil + laporan
api.setSection('ramadhan_takjil');
const takjilHtml=doc.querySelector('#module-list').innerHTML;assert(!takjilHtml.includes("TA'MIR")&&takjilHtml.includes('Hamba Allah')&&takjilHtml.includes("NAMA PEMBERI TA'JIL"),takjilHtml.slice(0,400));assert(!takjilHtml.includes('Nasi kotak'),'menu tidak ditampilkan di jadwal takjil');
api.setSection('ramadhan_laporan');
const lap=doc.querySelector('#module-list').textContent;
assert(lap.includes('Saldo infaq Ramadhan'));assert(lap.includes('1.500.000'));
// reportRows semua catatan (menu Laporan)
const all=api.reportRows('ramadhan_records');
assert.equal(all.length,6);assert.equal(all[0][1],'Bagian');
// Form tambah infaq mengirim payload yang benar
api.setSection('ramadhan_infaq');api.fillModuleForm('ramadhan_records');
const f=doc.querySelector('#form');
f.elements.title.value='Donasi takjil';f.elements.amount.value='750000';f.elements.kind.value='income';
await f.onsubmit({preventDefault(){}});
const call=a.calls.find(c=>c.url.includes('/rest/v1/ramadhan_records')&&c.opts.method==='POST');
assert(call,'POST ramadhan_records tidak ditemukan');
const body=JSON.parse(call.opts.body);
assert.equal(body.record_type,'infaq');assert.equal(body.kind,'income');assert.equal(body.amount,750000);assert.equal(body.year,year);
// Template + import di tiap tab (selain laporan), dropdown template infaq
for(const tab of ['ramadhan_jadwal','ramadhan_takjil','ramadhan_infaq','ramadhan_itikaf']){
 api.setSection(tab);
 assert(doc.querySelector('#ramadhan-template'),tab+' tanpa tombol template');
 assert(doc.querySelector('#ramadhan-import'),tab+' tanpa tombol import');
}
api.setSection('ramadhan_laporan');
assert(!doc.querySelector('#ramadhan-template')&&!doc.querySelector('#ramadhan-import'));
let specs;a.w.SimasExport.xlsx=s=>{specs=JSON.parse(JSON.stringify(s));return null};
a.w.URL.createObjectURL=()=>'blob:test';a.w.URL.revokeObjectURL=()=>{};a.w.HTMLAnchorElement.prototype.click=()=>{};
api.setSection('ramadhan_infaq');api.downloadRamadhanTemplate();
assert.deepEqual(specs[0].rows[0],['Tahun','Tanggal','Jenis','Sumber / Keperluan','Nominal (Rp)','Catatan']);
assert.deepEqual(specs[0].validations[0].values,['Pemasukan','Pengeluaran']);
assert.equal(specs[0].validations[0].range,'C2:C1001');
const parsed=api.parseRamadhanRows([specs[0].rows[0],[year,year+'-03-01','Pemasukan','Infaq Jumat',100000,''],[year,year+'-03-01','Pemasukan','Infaq Jumat',100000,'']],'infaq');
assert.equal(parsed.errors.length,0,parsed.errors.join(';'));assert.equal(parsed.records[0].kind,'income');assert.equal(parsed.duplicates.length,1);
assert(api.parseRamadhanRows([specs[0].rows[0],[year,year+'-03-01','Lainnya','X',1000,'']],'infaq').errors.length);
// Ekspor pivot Ramadhan memakai data tab aktif
api.setPage('ramadhan');api.setSection('ramadhan_takjil');api.openPivotExport();
assert.match(doc.querySelector('#ui-dialog').textContent,/Kelompok: Donatur/);
assert.doesNotMatch(doc.querySelector('#ui-dialog').textContent,/Kelompok: Data/);
doc.querySelector('#ui-dialog').close();
// Menu lain tidak rusak
api.setPage('zakat');
assert.deepEqual([...doc.querySelectorAll('[data-tab]')].map(b=>b.textContent),['Muzakki & Mustahik','Penerimaan','Penyaluran']);
a.close();console.log('PASS: menu Ramadhan di kiri Zakat, 5 tab, statistik, laporan, payload form infaq, menu zakat utuh.');})().catch(e=>{console.error(e);process.exitCode=1});
