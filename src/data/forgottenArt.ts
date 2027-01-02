/* PNG Forgotten kiriman Andrian
   (Forgotten_Fish_Icons_Simple_HD_41_nvv4.zip): gambarnya
   dipakai langsung sebagai <img> di Fish Index DAN tab
   Forgotten menu Misi, TIDAK digambar ulang jadi
   SVG/kode. File di assets/forgotten/ hanya diperkecil
   1024 -> 512 px (tetap PNG transparan) supaya tidak
   berat; artwork-nya utuh apa adanya. Satu pemetaan di
   sini supaya Index dan Misi tidak pernah beda gambar. */
import aetherialRelicPng from "../assets/forgotten/Aetherial_Relic.png";
import chronoLeviathanPng from "../assets/forgotten/Chrono_Leviathan.png";
import solarisSovereignPng from "../assets/forgotten/Solaris_Sovereign.png";
import singularityRemnantPng from "../assets/forgotten/Singularity_Remnant.png";

export const FORGOTTEN_PNG: Record<string, string> = {
  "saksi-aurora-terakhir": aetherialRelicPng,
  "penjaga-empat-gerbang": chronoLeviathanPng,
  "ratu-empat-mutasi": solarisSovereignPng,
  "anak-pelayaran-kedua": singularityRemnantPng,
};
