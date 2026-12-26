// Mesin suara. Berjalan di latar belakang peramban supaya halaman tidak macet.
// Alur inferensi mengikuti contoh web resmi Supertonic (MIT, (c) Supertone Inc.).
import * as ort from './mesin/ort.wasm.min.mjs';
ort.env.wasm.wasmPaths = new URL('./mesin/', import.meta.url).href;
ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 2) : 1;

const M = {};
const BERKAS = ['duration_predictor.int8.onnx', 'text_encoder.int8.onnx', 'vector_estimator.int8.onnx', 'vocoder.int8.onnx', 'tts.json', 'unicode_indexer.bin', 'voice.bin'];
const TOTAL = 145_300_000;

async function muat() {
  let terunduh = 0;
  const data = [];
  for (const b of BERKAS) {
    const r = await fetch(new URL('./model/' + b, import.meta.url));
    if (!r.ok) throw new Error(`Berkas model ${b} gagal diunduh (${r.status}).`);
    const baca = r.body.getReader(), bagian = []; let n = 0;
    for (;;) {
      const { done, value } = await baca.read();
      if (done) break;
      bagian.push(value); n += value.length; terunduh += value.length;
      postMessage({ jenis: 'unduh', persen: Math.min(99, Math.round(terunduh / TOTAL * 100)) });
    }
    const u = new Uint8Array(n); let o = 0;
    for (const p of bagian) { u.set(p, o); o += p.length; }
    data.push(u);
  }
  postMessage({ jenis: 'siapkan' });
  for (const [i, k] of ['durasi', 'teks', 'vektor', 'vokoder'].entries()) {
    M[k] = await ort.InferenceSession.create(data[i], { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
    data[i] = null;
  }
  M.cfg = JSON.parse(new TextDecoder().decode(data[4]));
  M.indeks = new Int32Array(data[5].buffer);
  const kepala = new BigInt64Array(data[6].buffer, 0, 6);           // [10,50,256,10,8,16]
  const [n, a, b, , c, d] = [...kepala].map(Number);
  const f = new Float32Array(data[6].buffer, 48);
  M.gaya = i => ({
    ttl: new ort.Tensor('float32', f.slice(i * a * b, (i + 1) * a * b), [1, a, b]),
    dp: new ort.Tensor('float32', f.slice(n * a * b + i * c * d, n * a * b + (i + 1) * c * d), [1, c, d]),
  });
}

function acak(benih) { // pembangkit acak berbenih, supaya hasil yang sama dapat diulang
  return () => { benih |= 0; benih = benih + 0x6D2B79F5 | 0; let t = Math.imul(benih ^ benih >>> 15, 1 | benih); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

async function ucapkan(teks, suara, langkah, tempo, benih) {
  teks = teks.normalize('NFKD').replace(/[–—‑]/g, '-').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[_[\]|/#\\]/g, ' ').replace(/\p{Extended_Pictographic}/gu, '').replace(/\s+/g, ' ').trim();
  if (!/[.!?;:,'")]$/.test(teks)) teks += '.';
  teks = `<id>${teks}</id>`;
  const L = teks.length, F = (d, s) => new ort.Tensor('float32', d, s);
  const ids = new ort.Tensor('int64', BigInt64Array.from(teks, c => BigInt(M.indeks[c.codePointAt(0)] ?? -1)), [1, L]);
  const topengTeks = F(new Float32Array(L).fill(1), [1, 1, L]);
  const g = M.gaya(suara);
  const { duration } = await M.durasi.run({ text_ids: ids, style_dp: g.dp, text_mask: topengTeks });
  const detik = duration.data[0] / tempo;
  const { text_emb } = await M.teks.run({ text_ids: ids, style_ttl: g.ttl, text_mask: topengTeks });
  const sr = M.cfg.ae.sample_rate, blok = M.cfg.ae.base_chunk_size * M.cfg.ttl.chunk_compress_factor;
  const dim = M.cfg.ttl.latent_dim * M.cfg.ttl.chunk_compress_factor, T = Math.ceil(Math.floor(detik * sr) / blok);
  const r = acak(benih);
  let x = F(Float32Array.from({ length: dim * T }, () => Math.sqrt(-2 * Math.log(Math.max(1e-4, r()))) * Math.cos(2 * Math.PI * r())), [1, dim, T]);
  const topeng = F(new Float32Array(T).fill(1), [1, 1, T]);
  for (let i = 0; i < langkah; i++)
    x = (await M.vektor.run({ noisy_latent: x, text_emb, style_ttl: g.ttl, latent_mask: topeng, text_mask: topengTeks, current_step: F(new Float32Array([i]), [1]), total_step: F(new Float32Array([langkah]), [1]) })).denoised_latent;
  const { wav_tts } = await M.vokoder.run({ latent: x });
  return wav_tts.data.slice(0, Math.floor(detik * sr));
}

let siap, batal = 0;
onmessage = async ({ data: p }) => {
  if (p.jenis === 'batal') { batal = p.id; return; }
  try {
    await (siap ??= muat());
    if (p.jenis === 'muat') return postMessage({ jenis: 'siap', utas: ort.env.wasm.numThreads });
    for (const [i, teks] of p.kalimat.entries()) {
      await new Promise(r => setTimeout(r));   // beri kesempatan pesan "batal" masuk
      if (batal === p.id) return postMessage({ jenis: 'dibatalkan', id: p.id });
      const wav = await ucapkan(teks, p.suara, p.langkah, p.tempo, p.benih + i);
      postMessage({ jenis: 'kalimat', id: p.id, i, wav, sr: M.cfg.ae.sample_rate }, [wav.buffer]);
    }
    postMessage({ jenis: 'selesai', id: p.id });
  } catch (e) { if (!M.gaya) siap = null; postMessage({ jenis: 'galat', id: p.id, pesan: String(e.message || e) }); }
};
