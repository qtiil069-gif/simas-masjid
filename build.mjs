import fs from 'node:fs';
import crypto from 'node:crypto';
const url=(process.env.SUPABASE_URL||'').trim().replace(/\/$/,'');
const key=(process.env.SUPABASE_PUBLISHABLE_KEY||'').trim();
if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) {
  console.error('Konfigurasi belum lengkap: isi SUPABASE_URL (tanpa /rest/v1/) dan SUPABASE_PUBLISHABLE_KEY (sb_publishable_) di Environment Variables Vercel, lalu deploy ulang. Jangan gunakan secret key atau service_role.');
  process.exit(1);
}
const files=['core','modules','input-updates','dashboard','fund-information','ui','distribution-profile','distribution-packages','zakat-flow','table-tools','ramadhan','kegiatan-notulensi','officers','qurban-import','distribution-recipients','hijri-years','qurban-cash','visual','login'];
const source=files.map(name=>fs.readFileSync(`src/${name}.js`,'utf8')).join('\n');
const marker=/\/\* SIMAS_DEPLOYMENT \*\/\s*null/;
if(!marker.test(source))throw Error('Penanda konfigurasi build tidak ditemukan.');
fs.writeFileSync('dist/app.js',source.replace(marker,()=>JSON.stringify({url,key}).replace(/</g,'\\u003c')));
const version=crypto.createHash('sha256').update(source).update(fs.readFileSync('dist/app.css')).update(fs.readFileSync('dist/export.js')).digest('hex').slice(0,10);
const indexPath='dist/index.html';
const index=fs.readFileSync(indexPath,'utf8')
  .replace(/(href|src)="([\w./-]+\.(?:css|js))(?:\?v=[^"]*)?"/g,`$1="$2?v=${version}"`);
fs.writeFileSync(indexPath,index);
console.log('SIMAS production build selesai. Versi aset:',version);
