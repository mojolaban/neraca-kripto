import { test } from "node:test";
import assert from "node:assert/strict";
import { riwayatPihak } from "../web/js/inti/riwayat.js";
import { GalatSumber } from "../web/js/inti/sumber.js";

test("riwayat Solana: jatah Helius habis, beralih ke Alchemy tanpa menggandakan transfer", async () => {
  let dipanggil = 0, beralih = null;
  const klien = {
    sol: { halaman: async () => { throw new GalatSumber("Kuota helius habis (30).", { status: "kuota" }); } },
    solAl: { tanda: async () => { dipanggil++; return []; }, transaksi: async () => null },
    saatBeralih: (e, ke) => { beralih = ke; },
  };
  const out = await riwayatPihak({ rantai: "solana", alamat: "X", aset: { rantai: { solana: { jenis: "solana" } } }, klien, halaman: 2 });
  assert.deepEqual(out, []);
  assert.equal(dipanggil, 1);
  assert.equal(beralih, "Alchemy Solana");
});

test("riwayat Solana: galat lain dari Helius tetap dilempar", async () => {
  const klien = { sol: { halaman: async () => { throw new Error("format jawaban tidak dikenal"); } }, solAl: { tanda: async () => [] } };
  await assert.rejects(riwayatPihak({ rantai: "solana", alamat: "X", aset: { rantai: { solana: { jenis: "solana" } } }, klien, halaman: 1 }), /format/);
});
