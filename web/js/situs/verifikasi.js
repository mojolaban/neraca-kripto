// Verifikasi silang hasil Cek Wallet dengan indexer independen.
// Semua sumber di sini dapat dipanggil langsung dari peramban tanpa API key
// (kecuali Etherscan, yang memakai kunci yang sudah diisi pengguna dan hanya hidup di memori).
// Dokumentasi yang diperiksa (Desember 2026):
//   Blockscout REST v2      https://docs.blockscout.com (instans eth/polygon/arbitrum.blockscout.com)
//   mempool.space           https://mempool.space/docs/api/rest   (GET /api/address/:a)
//   Blockchain.com          https://blockchain.info/rawaddr/:a?limit=0&cors=true
//   BlockCypher             https://www.blockcypher.com/dev/bitcoin/ (tanpa token: 3/detik, 100/jam)
//   TronGrid                https://developers.tron.network (GET /v1/accounts/:a)

import { el, bilangan } from "./umum.js";

const BLOCKSCOUT = { ethereum: "eth.blockscout.com", polygon: "polygon.blockscout.com", arbitrum: "arbitrum.blockscout.com", base: "base.blockscout.com", optimism: "optimism.blockscout.com" };
const CHAINID = { ethereum: 1, polygon: 137, arbitrum: 42161, base: 8453, optimism: 10 };
const KOIN = { ethereum: "ETH", polygon: "POL", arbitrum: "ETH", base: "ETH", optimism: "ETH", bsc: "BNB", avalanche: "AVAX", solana: "SOL", tron: "TRX", bitcoin: "BTC", litecoin: "LTC", stellar: "XLM", xrpl: "XRP", algorand: "ALGO", cardano: "ADA" };

export const PENJELAJAH = {
  ethereum: (a) => [["Etherscan", `https://etherscan.io/address/${a}`], ["Blockscout", `https://eth.blockscout.com/address/${a}`], ["Arkham", `https://intel.arkm.com/explorer/address/${a}`], ["OKLink", `https://www.oklink.com/eth/address/${a}`], ["Breadcrumbs", `https://www.breadcrumbs.app/reports/${a}`]],
  polygon: (a) => [["Polygonscan", `https://polygonscan.com/address/${a}`], ["Blockscout", `https://polygon.blockscout.com/address/${a}`], ["Arkham", `https://intel.arkm.com/explorer/address/${a}`], ["OKLink", `https://www.oklink.com/polygon/address/${a}`]],
  arbitrum: (a) => [["Arbiscan", `https://arbiscan.io/address/${a}`], ["Blockscout", `https://arbitrum.blockscout.com/address/${a}`], ["Arkham", `https://intel.arkm.com/explorer/address/${a}`], ["OKLink", `https://www.oklink.com/arbitrum-one/address/${a}`]],
  base: (a) => [["Basescan", `https://basescan.org/address/${a}`], ["Blockscout", `https://base.blockscout.com/address/${a}`], ["Arkham", `https://intel.arkm.com/explorer/address/${a}`], ["OKLink", `https://www.oklink.com/base/address/${a}`]],
  optimism: (a) => [["Optimistic Etherscan", `https://optimistic.etherscan.io/address/${a}`], ["Blockscout", `https://optimism.blockscout.com/address/${a}`], ["Arkham", `https://intel.arkm.com/explorer/address/${a}`], ["OKLink", `https://www.oklink.com/optimism/address/${a}`]],
  tron: (a) => [["Tronscan", `https://tronscan.org/#/address/${a}`], ["Arkham", `https://intel.arkm.com/explorer/address/${a}`], ["OKLink", `https://www.oklink.com/tron/address/${a}`]],
  bitcoin: (a) => [["mempool.space", `https://mempool.space/address/${a}`], ["Blockchain.com", `https://www.blockchain.com/explorer/addresses/btc/${a}`], ["Blockstream", `https://blockstream.info/address/${a}`], ["Arkham", `https://intel.arkm.com/explorer/address/${a}`], ["OKLink", `https://www.oklink.com/btc/address/${a}`]],
};

async function ambilSekali(url, ms) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(new Error("waktu tunggu habis")), ms);
  try {
    const r = await fetch(url, { signal: c.signal, referrerPolicy: "no-referrer" });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.json();
  } catch (e) { throw c.signal.aborted ? new Error("waktu tunggu habis") : e; }
  finally { clearTimeout(t); }
}
/** Satu kali ulang dengan batas waktu lebih longgar; indexer publik kadang lambat menjawab permintaan pertama. */
async function ambil(url) {
  try { return await ambilSekali(url, 15000); }
  catch (e) { if (/HTTP 4\d\d/.test(e.message) && !/HTTP 429/.test(e.message)) throw e; await new Promise((r) => setTimeout(r, 1500)); return ambilSekali(url, 25000); }
}

const tgl = (s) => new Date(s * 1000).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
const angkaKoin = (x, desimal) => (Number(BigInt(x)) / 10 ** desimal).toLocaleString("id-ID", { maximumFractionDigits: 4 });
const dekat = (a, b, toleransi = 0.005) => { const A = Number(a), B = Number(b); return A === B || Math.abs(A - B) <= toleransi * Math.max(Math.abs(A), Math.abs(B)); };

const STATUS = { cocok: "Cocok", berbeda: "Berbeda", info: "Info", waspada: "Perhatikan", gagal: "Tak terjangkau" };

/** Membangun panel dan mengisi baris satu per satu saat jawaban tiba. */
export function verifikasiSilang({ rantai, alamat, kunci, transfer, labelSendiri }) {
  const daftar = el("ul", { class: "verif-daftar", "aria-live": "polite" });
  const ringkas = el("p", { class: "verif-ringkas" }, "Menghubungi sumber lain…");
  const tautan = el("div", { class: "verif-tautan" }, el("span", {}, "Buka di explorer lain:"),
    ...PENJELAJAH[rantai](alamat).map(([n, u]) => el("a", { href: u, target: "_blank", rel: "noopener noreferrer" }, n)));
  const panel = el("section", { class: "panel isi verif", "aria-labelledby": "judul-verif" },
    el("h3", { id: "judul-verif" }, "Verifikasi silang dari sumber luar"),
    el("p", { class: "bantu" }, "Hasil di atas dibaca dari satu penyedia data. Bagian ini mencocokkannya dengan indexer lain yang dikelola pihak berbeda, sehingga konsistensi datanya bisa dinilai sendiri. Semua permintaan dikirim langsung dari browser."),
    ringkas, daftar, tautan);

  const hasil = [];
  const baris = (sumber, apa, nilai, status, url, catatan) => {
    hasil.push(status);
    daftar.append(el("li", { "data-s": status },
      el("span", { class: "verif-status" }, STATUS[status]),
      el("div", { class: "verif-isi" }, el("b", {}, apa), el("span", { class: "verif-nilai" }, nilai), catatan ? el("small", {}, catatan) : null),
      url ? el("a", { class: "verif-sumber", href: url, target: "_blank", rel: "noopener noreferrer" }, sumber) : el("span", { class: "verif-sumber" }, sumber)));
  };
  const gagal = (sumber, apa, e) => baris(sumber, apa, "Tidak bisa dihubungi dari browser ini", "gagal", null, String(e?.message || e).slice(0, 80));

  const waktu = transfer.map((t) => t.waktu).filter(Boolean);
  const awalKita = waktu.length ? Math.min(...waktu) : null;

  // registri situs: daftar sanksi dan label
  if (labelSendiri?.protokol === "sanksi") baris("Registri situs (OFAC SDN)", "Daftar sanksi", "Alamat ini tercantum dalam daftar sanksi OFAC SDN", "waspada", "https://sanctionssearch.ofac.treas.gov/");
  else baris("Registri situs (OFAC SDN)", "Daftar sanksi", "Tidak tercantum dalam salinan daftar OFAC SDN yang dipakai situs ini", "info", "https://github.com/0xB10C/ofac-sanctioned-digital-currency-addresses");

  const tugas = [];
  if (BLOCKSCOUT[rantai]) {
    const bs = `https://${BLOCKSCOUT[rantai]}`;
    tugas.push((async () => {
      let info;
      try { info = await ambil(`${bs}/api/v2/addresses/${alamat}`); }
      catch (e) { gagal("Blockscout", "Profil alamat", e); return; }
      const jenis = info.is_contract ? `Smart contract${info.name ? ` (${info.name})` : ""}${info.is_verified ? ", kode terverifikasi" : ""}` : "Wallet biasa (EOA), bukan smart contract";
      baris("Blockscout", "Jenis alamat", jenis, info.is_contract ? "waspada" : "info", `${bs}/address/${alamat}`,
        info.is_contract ? "Heuristik deposit address dirancang untuk wallet biasa. Untuk smart contract, baca hasilnya dengan hati-hati." : null);
      const tag = [...(info.public_tags || []).map((t) => t.display_name || t.label), ...((info.metadata?.tags || []).map((t) => t.name))].filter(Boolean);
      if (info.ens_domain_name) tag.push(`ENS ${info.ens_domain_name}`);
      baris("Blockscout", "Label publik", tag.length ? tag.join(", ") : "Tidak ada label publik", tag.length ? "info" : "info", `${bs}/address/${alamat}`,
        labelSendiri && !tag.length ? "Registri situs memberi label, Blockscout tidak. Label kedua sumber dihimpun secara terpisah." : null);
      if (info.is_scam || (info.reputation && info.reputation !== "ok")) baris("Blockscout", "Reputasi", info.is_scam ? "Ditandai sebagai scam" : `Reputasi: ${info.reputation}`, "waspada", `${bs}/address/${alamat}`);
      // saldo: Etherscan dibandingkan dengan Blockscout
      if (kunci && info.coin_balance != null) {
        try {
          const q = new URLSearchParams({ chainid: String(CHAINID[rantai]), module: "account", action: "balance", address: alamat, tag: "latest", apikey: kunci });
          const j = await ambil(`https://api.etherscan.io/v2/api?${q}`);
          const sama = dekat(j.result, info.coin_balance);
          baris("Etherscan dan Blockscout", `Saldo ${KOIN[rantai]} saat ini`, sama ? `${angkaKoin(info.coin_balance, 18)} ${KOIN[rantai]} di kedua sumber` : `Etherscan ${angkaKoin(j.result, 18)}, Blockscout ${angkaKoin(info.coin_balance, 18)} ${KOIN[rantai]}`, sama ? "cocok" : "berbeda", `${bs}/address/${alamat}`,
            sama ? null : "Selisih kecil bisa terjadi karena kedua indexer membaca blok yang berbeda.");
        } catch (e) { gagal("Etherscan", "Saldo pembanding", e); }
      }
    })());
    tugas.push((async () => {
      try {
        const j = await ambil(`${bs}/api?module=account&action=txlist&address=${alamat}&page=1&offset=1&sort=asc`);
        const awal = Number(j.result?.[0]?.timeStamp);
        if (!awal) { baris("Blockscout", "Transaksi pertama", "Tidak ada transaksi biasa (mungkin hanya transfer token)", "info", `${bs}/address/${alamat}`); return; }
        if (!awalKita) { baris("Blockscout", "Transaksi pertama", tgl(awal), "info", `${bs}/address/${alamat}`); return; }
        const selisih = Math.abs(awal - awalKita) / 86400;
        baris("Blockscout", "Transaksi pertama", selisih <= 1 ? `${tgl(awal)}, sama dengan hasil di atas` : `Blockscout ${tgl(awal)}, hasil di atas ${tgl(awalKita)}`, selisih <= 1 ? "cocok" : awal < awalKita ? "berbeda" : "info", `${bs}/address/${alamat}`,
          selisih > 1 && awal > awalKita ? "Hasil di atas menyertakan transfer token yang bisa lebih awal dari transaksi biasa." : selisih > 1 ? "Ada riwayat lebih awal yang belum terbaca di atas. Nilai dan counterparty bisa berubah bila riwayatnya dibaca penuh." : null);
      } catch (e) { gagal("Blockscout", "Transaksi pertama", e); }
    })());
  }

  if (rantai === "bitcoin") {
    tugas.push((async () => {
      const sumber = await Promise.allSettled([
        ambil(`https://mempool.space/api/address/${alamat}`).then((j) => ({ nama: "mempool.space", url: `https://mempool.space/address/${alamat}`, n: j.chain_stats.tx_count, saldo: j.chain_stats.funded_txo_sum - j.chain_stats.spent_txo_sum })),
        ambil(`https://blockchain.info/rawaddr/${alamat}?limit=0&cors=true`).then((j) => ({ nama: "Blockchain.com", url: `https://www.blockchain.com/explorer/addresses/btc/${alamat}`, n: j.n_tx, saldo: j.final_balance })),
        ambil(`https://api.blockcypher.com/v1/btc/main/addrs/${alamat}/balance`).then((j) => ({ nama: "BlockCypher", url: `https://live.blockcypher.com/btc/address/${alamat}/`, n: j.n_tx, saldo: j.balance })),
      ]);
      const ok = sumber.filter((s) => s.status === "fulfilled").map((s) => s.value);
      sumber.forEach((s, i) => { if (s.status === "rejected") gagal(["mempool.space", "Blockchain.com", "BlockCypher"][i], "Ringkasan alamat", s.reason); });
      if (!ok.length) return;
      const nSama = ok.every((s) => s.n === ok[0].n), saldoSama = ok.every((s) => s.saldo === ok[0].saldo);
      baris(ok.map((s) => s.nama).join(", "), "Jumlah transaksi", nSama ? `${bilangan(ok[0].n)} transaksi menurut ${ok.length} sumber` : ok.map((s) => `${s.nama} ${bilangan(s.n)}`).join(" · "), ok.length > 1 ? (nSama ? "cocok" : "berbeda") : "info", ok[0].url,
        transfer.length < ok[0].n ? `Hasil di atas membaca ${bilangan(transfer.length)} transfer karena dibatasi jumlah halaman.` : null);
      baris(ok.map((s) => s.nama).join(", "), "Saldo saat ini", saldoSama ? `${(ok[0].saldo / 1e8).toLocaleString("id-ID", { maximumFractionDigits: 8 })} BTC di semua sumber` : ok.map((s) => `${s.nama} ${(s.saldo / 1e8).toLocaleString("id-ID", { maximumFractionDigits: 8 })}`).join(" · "), ok.length > 1 ? (saldoSama ? "cocok" : "berbeda") : "info", ok[0].url);
    })());
  }

  if (rantai === "tron") {
    tugas.push((async () => {
      try {
        const j = await ambil(`https://api.trongrid.io/v1/accounts/${alamat}`);
        const a = j.data?.[0];
        if (!a) { baris("TronGrid", "Status akun", "Akun belum aktif di jaringan TRON", "info", `https://tronscan.org/#/address/${alamat}`); return; }
        baris("TronGrid (endpoint akun)", "Akun dibuat", a.create_time ? tgl(a.create_time / 1000) : "–", "info", `https://tronscan.org/#/address/${alamat}`,
          "Penyedia sama dengan sumber riwayat di atas, tetapi data akun dibaca dari endpoint terpisah.");
        baris("TronGrid (endpoint akun)", "Saldo TRX saat ini", `${((a.balance || 0) / 1e6).toLocaleString("id-ID", { maximumFractionDigits: 2 })} TRX`, "info", `https://tronscan.org/#/address/${alamat}`);
        if (awalKita && a.create_time) {
          const dibuat = a.create_time / 1000;
          const ok = awalKita >= dibuat - 86400;
          baris("TronGrid (endpoint akun)", "Konsistensi waktu", ok ? "Transfer pertama yang terbaca terjadi setelah akun dibuat" : "Ada transfer yang tercatat sebelum tanggal pembuatan akun", ok ? "cocok" : "berbeda", `https://tronscan.org/#/address/${alamat}`);
        }
      } catch (e) { gagal("TronGrid", "Data akun", e); }
    })());
    baris("Tronscan", "Label publik", "Tronscan tidak mengizinkan pemanggilan langsung dari browser. Buka tautan Tronscan di bawah untuk melihat labelnya.", "info", `https://tronscan.org/#/address/${alamat}`);
  }

  Promise.allSettled(tugas).then(() => {
    const c = (s) => hasil.filter((x) => x === s).length;
    ringkas.replaceChildren(
      c("berbeda") ? el("b", { class: "beda" }, `${c("berbeda")} pemeriksaan berbeda. `) : c("cocok") ? el("b", { class: "sama" }, `${c("cocok")} pemeriksaan cocok. `) : el("b", {}, "Pemeriksaan selesai. "),
      c("waspada") ? `${c("waspada")} hal perlu diperhatikan. ` : "",
      c("gagal") ? `${c("gagal")} sumber tidak bisa dihubungi; coba lagi nanti atau buka explorer-nya langsung.` : "Hasil verifikasi tidak disimpan.");
  });
  return panel;
}
