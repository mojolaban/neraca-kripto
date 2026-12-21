import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ekstrakFitur, bangunProfil, skorDeposit, nilaiSemua, jensenShannon, kunciJumlah, temukanPoros, sidikTiruan, porosTiruan } from "../web/js/inti/sidik.js";

const konf = JSON.parse(readFileSync(new URL("../web/data/konfigurasi/deteksi.json", import.meta.url)));
// Semua alamat di bawah sintetis.
const HOT = { a: "0xhot0000000000000000000000000000000000a1", b: "0xhot0000000000000000000000000000000000b1" };
const GAS_A = "0xgas0000000000000000000000000000000000a1";
const LUAR = "0xluar000000000000000000000000000000000c1";
const kelas = (rantai, x) => {
  const a = String(x).toLowerCase();
  if (a === HOT.a || a === GAS_A) return { kelas: "id", entitas: { id: "exa" } };
  if (a === HOT.b) return { kelas: "id", entitas: { id: "exb" } };
  if (a === LUAR) return { kelas: "asing", entitas: { id: "luar" } };
  return { kelas: "tak-berlabel" };
};
const nilai = (t) => ({ usd: t.aset === "asli" ? t.jumlah * 3000 : t.jumlah });

/** Riwayat deposit address sintetis: n nasabah menyetor USDT, exchange mengisi gas, lalu menyapu. */
function depositSintetis(alamat, { hot = HOT.a, gasDari = GAS_A, gas = 0.00105, n = 4, jam = 10, jeda = 1800, mulai = 1_700_000_000 } = {}) {
  const t = [];
  let w = mulai;
  for (let i = 0; i < n; i++) {
    t.push({ rantai: "ethereum", tx: `0xin${alamat.slice(-4)}${i}`, waktu: w, dari: `0xnasabah${i}${alamat.slice(-4)}`, ke: alamat, aset: "0xusdt", jumlah: 500 + i });
    if (gasDari) t.push({ rantai: "ethereum", tx: `0xgs${alamat.slice(-4)}${i}`, waktu: w + jeda - 120, dari: gasDari, ke: alamat, aset: "asli", jumlah: gas });
    // sapuan pada jam tertentu WIB
    // sapuan pada kemunculan berikutnya jam tertentu WIB setelah jeda
    let sapu = Math.floor((w + jeda) / 86400) * 86400 + ((jam - 7 + 24) % 24) * 3600 + 600;
    while (sapu < w + jeda) sapu += 86400;
    t.push({ rantai: "ethereum", tx: `0xsw${alamat.slice(-4)}${i}`, waktu: sapu, dari: alamat, ke: hot, aset: "0xusdt", jumlah: 500 + i });
    w += 86400 * 2;
  }
  return t;
}

test("sidik: kunci jumlah gas dan jarak Jensen–Shannon", () => {
  assert.equal(kunciJumlah(0.001050000001), "0.00105");
  assert.equal(jensenShannon([1, 0], [1, 0]), 0);
  assert.equal(jensenShannon([1, 0], [0, 1]), 1);
  assert.equal(jensenShannon([0, 0], [1, 0]), null);
});

test("sidik: fitur deposit address mencatat gas lalu sapu, kolektor, jeda, dan jam", () => {
  const alamat = "0xdep00000000000000000000000000000000001";
  const f = ekstrakFitur({ alamat, rantai: "ethereum", transfer: depositSintetis(alamat), kelas, nilai, entitas: "exa" });
  assert.equal(f.sapuan, 4);
  assert.equal(f.gas_lalu_sapu, 4);
  assert.deepEqual([...new Set(f.gas)], ["0.00105"]);
  assert.deepEqual(Object.keys(f.kolektor), [HOT.a]);
  assert.equal(f.pengirim, 4);
  assert.equal(f.jam[10], 4, "jam sapuan dihitung dalam WIB");
  assert.ok(f.jeda.every((x) => x >= 1800));
  assert.ok(f.keluar_ke_usd > 1900 && f.keluar_lain_usd === 0);
});

test("sidik: deposit address yang khas mendapat keyakinan tinggi, wallet nasabah ditolak", () => {
  const acuan = Array.from({ length: 6 }, (_, i) => `0xdep0000000000000000000000000000000000${10 + i}`);
  const daftar = acuan.map((a) => ({ kunci: a, fitur: ekstrakFitur({ alamat: a, rantai: "ethereum", transfer: depositSintetis(a), kelas, nilai, entitas: "exa" }) }));
  const profil = bangunProfil(daftar, { minGas: konf.ambang.min_gas_khas });
  assert.deepEqual(profil.gas_khas, ["0.00105"]);
  assert.deepEqual(profil.kolektor, [HOT.a]);
  // kandidat tanpa gas tetapi kolektor, irama, dan jam sama: tetap lolos lewat bukti lain
  const tanpaGas = "0xdep00000000000000000000000000000000099";
  const f1 = ekstrakFitur({ alamat: tanpaGas, rantai: "ethereum", transfer: depositSintetis(tanpaGas, { gasDari: null }), kelas, nilai, entitas: "exa" });
  const s1 = skorDeposit(f1, profil, konf);
  assert.ok(s1.p >= konf.ambang.sedang, `peluang ${s1.p}`);
  assert.ok(s1.bukti.some((b) => b.heuristik.includes("wallet penampung")));
  // deposit address khas dengan gas: tinggi
  const f2 = ekstrakFitur({ alamat: "0xdepx", rantai: "ethereum", transfer: depositSintetis("0xdepx"), kelas, nilai, entitas: "exa" });
  assert.equal(skorDeposit(f2, profil, konf).keyakinan, "tinggi");
  // wallet nasabah: menyetor ke exchange, tetapi juga menerima penarikan besar dan mengirim ke exchange luar negeri
  const nas = "0xnas00000000000000000000000000000000001";
  const tr = [
    { rantai: "ethereum", tx: "0x1", waktu: 1, dari: nas, ke: HOT.a, aset: "0xusdt", jumlah: 5000 },
    { rantai: "ethereum", tx: "0x2", waktu: 2, dari: HOT.a, ke: nas, aset: "0xusdt", jumlah: 4000 },
    { rantai: "ethereum", tx: "0x3", waktu: 3, dari: nas, ke: LUAR, aset: "0xusdt", jumlah: 3900 },
  ];
  const s3 = skorDeposit(ekstrakFitur({ alamat: nas, rantai: "ethereum", transfer: tr, kelas, nilai, entitas: "exa" }), profil, konf);
  assert.equal(s3.keyakinan, null);
  assert.ok(s3.bukti.some((b) => b.heuristik === "menerima penarikan dari exchange" && b.llr < 0));
});

test("sidik: uji silang melaporkan recall leave-one-out dan salah pasang terhadap exchange lain", () => {
  const fitur = {}, acuan = new Set();
  for (let i = 0; i < 6; i++) {
    const a = `0xdepa000000000000000000000000000000000${10 + i}`;
    fitur[`ethereum:${a}`] = ekstrakFitur({ alamat: a, rantai: "ethereum", transfer: depositSintetis(a), kelas, nilai, entitas: "exa" });
    acuan.add(`ethereum:${a}`);
    const b = `0xdepb000000000000000000000000000000000${10 + i}`;
    fitur[`ethereum:${b}`] = ekstrakFitur({ alamat: b, rantai: "ethereum", transfer: depositSintetis(b, { hot: HOT.b, gasDari: null, jam: 22, jeda: 40000 }), kelas, nilai, entitas: "exb" });
  }
  const { hasil, evaluasi } = nilaiSemua(fitur, acuan, konf);
  assert.equal(evaluasi.exa.acuan, 6);
  assert.equal(evaluasi.exa.recall, 1);
  assert.equal(evaluasi.exa.salah_pasang, 0, "deposit address exchange lain tidak dipasangkan ke exa");
  assert.ok(Object.values(hasil).every((s) => typeof s.p === "number"));
  assert.equal(evaluasi.exb, undefined, "exchange tanpa acuan bergas tidak diuji silang");
});

test("sidik: poros menemukan pengisi gas lalu kolektor tanpa label secara bertahap", () => {
  const GF = "0xgf00000000000000000000000000000000000f1"; // pengisi gas tanpa label
  const COL = "0xcol0000000000000000000000000000000000c1"; // kolektor tanpa label
  const fitur = {}, acuan = new Set();
  // enam deposit address: gas dari pengisi tanpa label, disapu ke hot wallet berlabel
  for (let i = 0; i < 6; i++) {
    const a = `0xdepp000000000000000000000000000000000${10 + i}`;
    fitur[`ethereum:${a}`] = ekstrakFitur({ alamat: a, rantai: "ethereum", transfer: depositSintetis(a, { gasDari: GF }), kelas, nilai, entitas: "exa" });
    acuan.add(`ethereum:${a}`);
  }
  // empat deposit address lain: gas dari pengisi yang sama, tetapi disapu ke kolektor tanpa label
  for (let i = 0; i < 4; i++) {
    const a = `0xdepq000000000000000000000000000000000${10 + i}`;
    fitur[`ethereum:${a}`] = ekstrakFitur({ alamat: a, rantai: "ethereum", transfer: depositSintetis(a, { gasDari: GF, hot: COL }), kelas, nilai, entitas: "exa" });
  }
  const f0 = fitur["ethereum:0xdepq00000000000000000000000000000000010"];
  assert.equal(f0.gas_lalu_sapu_tl, 4);
  // tanpa poros: deposit address ke kolektor tanpa label ditolak
  const tanpa = nilaiSemua(fitur, acuan, { ...konf, poros: { ...konf.poros, aktif: false } });
  assert.equal(tanpa.hasil["ethereum:0xdepq00000000000000000000000000000000010"].keyakinan, null);
  // dengan poros: pengisi gas dikenali, lalu kolektornya, lalu keempat deposit address
  const { hasil, poros } = nilaiSemua(fitur, acuan, konf);
  assert.ok(poros.some((l) => l.alamat === GF && l.peran === "pengisi" && l.entitas === "exa"));
  assert.ok(poros.some((l) => l.alamat === COL && l.peran === "kolektor"));
  for (let i = 0; i < 4; i++) assert.ok(hasil[`ethereum:0xdepq000000000000000000000000000000000${10 + i}`].keyakinan, `depq ${i}`);
  // alamat yang melayani dua exchange tidak dijadikan poros
  const campur = { "ethereum:0x1": { entitas: "exa", pengisi: { [GF]: 1 }, bukti: [] }, "ethereum:0x2": { entitas: "exb", pengisi: { [GF]: 1 }, bukti: [] }, "ethereum:0x3": { entitas: "exa", pengisi: { [GF]: 1 }, bukti: [] }, "ethereum:0x4": { entitas: "exa", pengisi: { [GF]: 1 }, bukti: [] } };
  assert.equal(temukanPoros(campur, new Set(Object.keys(campur))).label.length, 0);
});

test("sidik: alamat tiruan (address poisoning) tidak dijadikan poros dan label poros lamanya dicabut", () => {
  // Alamat sintetis: ASLI berlabel; TIRUAN berawalan dan berakhiran sama; LAIN tidak mirip.
  const ASLI = "0x91dc000000000000000000000000000000aadc92";
  const TIRUAN = "0x91dc111111111111111111111111111111bbdc92";
  const LAIN = "0x5ae0222222222222222222222222222222cc0001";
  assert.equal(sidikTiruan(ASLI), sidikTiruan(TIRUAN));
  assert.notEqual(sidikTiruan(ASLI), sidikTiruan(LAIN));
  assert.equal(sidikTiruan("TGZHZ4fzKfvyKDt77d2KBRJEJARZBPdpuL"), null);
  const fitur = {};
  for (let i = 0; i < 5; i++) fitur[`ethereum:0xdep${i}`] = { entitas: "exa", pengisi: { [ASLI]: 1, [TIRUAN]: 1, [LAIN]: 1 }, bukti: [`0xbukti${i}`] };
  const yakin = new Set(Object.keys(fitur));
  // tanpa daftar alamat berlabel: kedua alamat mirip dibuang karena tidak dapat dibedakan
  const a = temukanPoros(fitur, yakin, { min_deposit: 3 });
  assert.deepEqual(a.label.map((l) => l.alamat).sort(), [LAIN]);
  assert.equal(a.tiruan.length, 2);
  // dengan daftar berlabel: yang asli tetap boleh (perluas menyaringnya karena sudah berlabel), tiruannya dibuang
  const b = temukanPoros(fitur, yakin, { min_deposit: 3 }, [ASLI]);
  assert.deepEqual(b.label.map((l) => l.alamat).sort(), [ASLI, LAIN].sort());
  assert.deepEqual(b.tiruan, [`ethereum:${TIRUAN}`]);
  // label poros lama yang ternyata tiruan dicabut; label dari sumber lain tidak disentuh
  const cabut = porosTiruan([
    { rantai: "arbitrum", alamat: TIRUAN, sumber: "heuristik:poros-pengisi-gas" },
    { rantai: "ethereum", alamat: LAIN, sumber: "heuristik:poros-pengisi-gas" },
    { rantai: "ethereum", alamat: TIRUAN, sumber: "blockscout-metadata" },
  ], [ASLI]);
  assert.deepEqual([...cabut], [`arbitrum:${TIRUAN}`]);
});
