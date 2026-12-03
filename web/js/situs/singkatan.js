// Kepanjangan singkatan bahasa Inggris. Pada kemunculan pertama di setiap halaman, kepanjangannya
// ditampilkan di dalam kurung; kemunculan berikutnya diberi keterangan saat kursor diarahkan.

export const SINGKATAN = {
  UTXO: "Unspent Transaction Output",
  KYC: "Know Your Customer",
  NFT: "Non-Fungible Token",
  DeFi: "Decentralized Finance",
  DEX: "Decentralized Exchange",
  CEX: "Centralized Exchange",
  API: "Application Programming Interface",
  CARF: "Crypto-Asset Reporting Framework",
  CRS: "Common Reporting Standard",
  OFAC: "Office of Foreign Assets Control",
  SDN: "Specially Designated Nationals",
  EVM: "Ethereum Virtual Machine",
  HHI: "Herfindahl–Hirschman Index",
  UTC: "Coordinated Universal Time",
  CSV: "Comma-Separated Values",
  JSON: "JavaScript Object Notation",
  OSINT: "Open-Source Intelligence",
  IMF: "International Monetary Fund",
  BIS: "Bank for International Settlements",
  OECD: "Organisation for Economic Co-operation and Development",
  FATF: "Financial Action Task Force",
  VASP: "Virtual Asset Service Provider",
  MiCA: "Markets in Crypto-Assets",
  ICO: "Initial Coin Offering",
  IEO: "Initial Exchange Offering",
  IDO: "Initial DEX Offering",
  OTC: "Over-the-Counter",
  CBDC: "Central Bank Digital Currency",
  ETF: "Exchange-Traded Fund",
  PoR: "Proof of Reserves",
  IPFS: "InterPlanetary File System",
  P2P: "Peer-to-Peer",
  ICEX: "International Crypto Exchange",
  ICC: "Indonesia Coin Custodian",
  WBTC: "Wrapped Bitcoin",
  USDT: "Tether USD",
  USDC: "USD Coin",
};

const LEWATI = new Set(["SCRIPT", "STYLE", "CODE", "PRE", "BUTTON", "SVG", "CANVAS", "TEXTAREA", "INPUT", "SELECT", "ABBR", "H1", "H2", "H3", "H4", "TITLE", "NAV", "SUMMARY", "TABLE", "LABEL", "OPTION", "LEGEND"]);
const pola = new RegExp(`(?<![\\w-])(${Object.keys(SINGKATAN).join("|")})(?![\\w-])`, "g");
const sudah = new Set();

const SEBARIS = new Set(["A", "EM", "STRONG", "B", "I", "SPAN"]);
const BLOK_KALIMAT = new Set(["P", "LI", "DD", "BLOCKQUOTE", "FIGCAPTION"]);

/** Hanya di dalam kalimat utuh: induk blok berupa paragraf atau butir daftar yang cukup panjang,
 *  bukan lencana, label KPI, judul kartu, atau sel tabel. */
function dalamKalimat(node) {
  let p = node.parentElement;
  while (p && SEBARIS.has(p.tagName) && !(p.tagName === "SPAN" && p.className)) p = p.parentElement;
  if (!p || !BLOK_KALIMAT.has(p.tagName)) return false;
  return (p.textContent || "").trim().length >= 60;
}

function bolehDiproses(node) {
  if (!dalamKalimat(node)) return false;
  for (let p = node.parentElement; p; p = p.parentElement) {
    if (LEWATI.has(p.tagName.toUpperCase()) || p.matches?.(".peraga, header, footer, .navigasi, [data-tanpa-singkatan], .lambang")) return false;
  }
  return true;
}

/** Tampilkan kepanjangan pada kemunculan pertama setiap singkatan di dalam akar. Aman dipanggil berulang. */
export function pasangSingkatan(akar = document.querySelector("main") || document.body) {
  if (!akar) return;
  const jalan = document.createTreeWalker(akar, NodeFilter.SHOW_TEXT);
  const simpul = [];
  for (let n = jalan.nextNode(); n; n = jalan.nextNode()) if (pola.test(n.nodeValue)) { simpul.push(n); pola.lastIndex = 0; }
  for (const n of simpul) {
    if (!bolehDiproses(n)) continue;
    const teks = n.nodeValue;
    const frag = document.createDocumentFragment();
    let akhir = 0, ubah = false;
    teks.replace(pola, (cocok, kata, posisi) => {
      const sesudah = teks.slice(posisi + kata.length, posisi + kata.length + 90);
      const panjang = SINGKATAN[kata];
      const sebelum = teks.slice(Math.max(0, posisi - 90), posisi);
      const kunciPanjang = panjang.toLowerCase().slice(0, 12);
      const sudahAda = /^\s*\(/.test(sesudah) || /\(\s*$/.test(sebelum) || sesudah.toLowerCase().includes(kunciPanjang) || sebelum.toLowerCase().includes(kunciPanjang);
      frag.append(teks.slice(akhir, posisi));
      const abbr = document.createElement("abbr");
      abbr.title = panjang;
      abbr.textContent = kata;
      frag.append(abbr);
      if (!sudah.has(kata) && !sudahAda) frag.append(` (${panjang})`);
      sudah.add(kata);
      akhir = posisi + kata.length;
      ubah = true;
      return cocok;
    });
    if (!ubah) continue;
    frag.append(teks.slice(akhir));
    n.replaceWith(frag);
  }
}
