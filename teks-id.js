// Mengubah naskah Indonesia menjadi teks yang siap dibaca mesin suara:
// angka, rupiah, tanggal, jam, RT/RW, singkatan, dan satuan ditulis sebagai kata.
const SATUAN = ['nol','satu','dua','tiga','empat','lima','enam','tujuh','delapan','sembilan','sepuluh','sebelas'];
const BULAN = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const ROMAWI = {I:1,II:2,III:3,IV:4,V:5,VI:6,VII:7,VIII:8,IX:9,X:10,XI:11,XII:12};

export function terbilang(n) {
  n = Math.floor(n);
  if (n < 12) return SATUAN[n];
  if (n < 20) return SATUAN[n - 10] + ' belas';
  const sisa = (m, kata) => kata + (m ? ' ' + terbilang(m) : '');
  if (n < 100) return sisa(n % 10, SATUAN[Math.floor(n / 10)] + ' puluh');
  if (n < 200) return sisa(n - 100, 'seratus');
  if (n < 1000) return sisa(n % 100, SATUAN[Math.floor(n / 100)] + ' ratus');
  if (n < 2000) return sisa(n - 1000, 'seribu');
  for (const [besar, kata] of [[1e12, 'triliun'], [1e9, 'miliar'], [1e6, 'juta'], [1e3, 'ribu']])
    if (n >= besar) return sisa(n % besar, terbilang(Math.floor(n / besar)) + ' ' + kata);
}
const perAngka = s => [...s].map(c => SATUAN[+c]).join(' ');

// "1.500.000" -> satu juta lima ratus ribu; "3,5" -> tiga koma lima; "0812..." -> per angka
function angka(s) {
  const [bulat, pecahan] = s.split(',');
  const polos = bulat.replace(/\./g, '');
  if ((polos.length > 1 && polos[0] === '0') || polos.length > 15) return perAngka(polos);
  return terbilang(+polos) + (pecahan ? ' koma ' + perAngka(pecahan) : '');
}
const ANGKA = '\\d{1,3}(?:\\.\\d{3})+(?:,\\d+)?|\\d+(?:,\\d+)?';

// Singkatan yang tidak ada di sini (RT, KTP, BPJS, UMKM) dibiarkan kapital karena mesin sudah membacanya per huruf.
// Kamus bawaan. Bapak dapat menambah sendiri pada kolom "Kamus pengucapan".
export const KAMUS = {
  'S.STP':'es es te pe','S.Sos':'es sos','S.AP':'es a pe','M.AP':'em a pe','M.Si':'em si','S.Pd':'es pe de','S.H.':'es ha',
  'Kec.':'Kecamatan','Kab.':'Kabupaten','Kel.':'Kelurahan','Prov.':'Provinsi','Jl.':'Jalan','No.':'nomor','Bpk.':'Bapak','Sdr.':'Saudara',
  'dll.':'dan lain-lain','dsb.':'dan sebagainya','dst.':'dan seterusnya','s.d.':'sampai dengan','s/d':'sampai dengan','a.n.':'atas nama','d.a.':'dengan alamat','yg':'yang',
  'WITA':'waktu Indonesia tengah','WIB':'waktu Indonesia barat','WIT':'waktu Indonesia timur','Wita':'waktu Indonesia tengah',
  'ASN':'a es en','APBD':'a pe be de','APBN':'a pe be en','KUA':'ka u a','PAUD':'paud','SPJ':'es pe je','HST':'ha es te','PHB':'pe ha be',
};
const aman = s => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

export function normalkan(teks, kamusTambahan = {}) {
  let t = ' ' + teks.replace(/\s+/g, ' ').trim() + ' ';
  const kamus = { ...KAMUS, ...kamusTambahan };
  for (const k of Object.keys(kamus).sort((a, b) => b.length - a.length))
    // Titik pada singkatan di akhir kalimat dipertahankan sebagai akhir kalimat.
    t = t.replace(new RegExp(`(?<![\\p{L}\\d])${aman(k)}(?![\\p{L}\\d])`, 'gu'), (m, i, asal) =>
      kamus[k] + (k.endsWith('.') && !asal.slice(i + m.length).trim() ? '.' : ''));

  t = t.replace(new RegExp(`Rp\\.?\\s?(${ANGKA})(?:,-|,00)?(\\s(?:ribu|juta|miliar|triliun))?`, 'g'),
    (_, n, skala) => angka(n.replace(/,00$/, '')) + (skala || '') + ' rupiah');
  t = t.replace(/\b(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})\b/g, (m, h, b, th) =>
    BULAN[b - 1] ? `${terbilang(+h)} ${BULAN[b - 1]} ${terbilang(+th)}` : m);
  t = t.replace(/\b(pukul|jam)\s(\d{1,2})[.:](\d{2})\b/gi, (_, p, j, m) =>
    `${p} ${terbilang(+j)}${+m ? ' lewat ' + terbilang(+m) + ' menit' : ''}`);
  t = t.replace(/(menit|pukul \p{L}+(?: \p{L}+)?)\s?[-–]\s?(\d{1,2})[.:](\d{2})\b/gu, (_, a, j, m) =>
    `${a} sampai ${terbilang(+j)}${+m ? ' lewat ' + terbilang(+m) + ' menit' : ''}`);
  t = t.replace(/\b(RT|RW)\.?\s?0*(\d+)\b/g, (_, r, n) => `${r} ${terbilang(+n)}`).replace(/\/(?=RW )/g, ', ');
  t = t.replace(/\b(Triwulan|Semester|Bab|Tingkat|Golongan|Tahap|Kelas|Tk\.)\s([IVX]+)\b/gi, (m, k, r) =>
    ROMAWI[r] ? `${k} ${terbilang(ROMAWI[r])}` : m);
  t = t.replace(/\bke-(\d+)\b/gi, (_, n) => 'ke' + terbilang(+n));
  t = t.replace(/(\d)\s?[-–]\s?(?=\d)/g, '$1 sampai ');
  for (const [s, k] of [['m²|m2','meter persegi'],['km²|km2','kilometer persegi'],['m³|m3','meter kubik'],['km','kilometer'],['cm','sentimeter'],['kg','kilogram'],['ha','hektare'],['m','meter'],['%','persen'],['°C','derajat Celsius']])
    t = t.replace(new RegExp(`(\\d)\\s?(?:${s})(?![\\p{L}\\d²³])`, 'gu'), `$1 ${k}`);
  t = t.replace(new RegExp(ANGKA, 'g'), (n, i) => (/[\p{L}]/u.test(t[i - 1] || '') ? ' ' : '') + angka(n));
  return t.replace(/&/g, ' dan ').replace(/\s+/g, ' ').replace(/ ([.,!?;:])/g, '$1').trim();
}

const SINGKAT = /(?:^|\s)(?:No|Kec|Kab|Kel|Jl|Bpk|Sdr|Prov|Dr|Drs|Dra|Ir|Hj?|Tk|Prof|[A-Z])\.$/;
// Memecah naskah menjadi kalimat. Setiap potongan menjadi satu baris subtitel.
export function pecah(naskah, maks = 220) {
  const hasil = [];
  for (const par of naskah.split(/\n+/).map(p => p.trim()).filter(Boolean)) {
    const kal = []; let kini = '';
    for (const bag of par.split(/(?<=[.!?…]["”)]?)\s+(?=["“(]?[\p{Lu}\d])/u)) {
      kini = kini ? kini + ' ' + bag : bag;
      if (SINGKAT.test(kini)) continue;
      kal.push(kini); kini = '';
    }
    if (kini) kal.push(kini);
    const pot = [];
    for (let k of kal) {
      while (k.length > maks) {
        const batas = Math.max(k.lastIndexOf(', ', maks), k.lastIndexOf('; ', maks));
        const i = batas > 60 ? batas + 1 : Math.max(k.lastIndexOf(' ', maks), 1);
        pot.push(k.slice(0, i).trim()); k = k.slice(i).trim();
      }
      if (k) pot.push(k);
    }
    pot.forEach((teks, i) => hasil.push({ teks, akhirParagraf: i === pot.length - 1 }));
  }
  return hasil;
}
