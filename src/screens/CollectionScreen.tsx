import { useMemo, useState, type CSSProperties } from "react";
import { Lock } from "lucide-react";
import { FishShape } from "../components/FishShape";
import { ZoneMiniScene, hasZoneMini } from "../components/ZoneMiniScene";
import { BottomSheet, EmptyState, FilterChips } from "../components/Ui";
import { rarityFrameClass } from "../data/art";
import {
  ALL_FISH, MUTATIONS, RARITIES, SECRET_FISH, ZONES, rarityById,
  rarityIndex, type FishSpecies, type RarityId, type Zone,
} from "../data/gameData";
import { FISH_STORIES } from "../data/fishStories";
import { collectionCount } from "../engine/economy";
import { secretProgress } from "../engine/forgotten";
import {
  appearanceLines, fmtOneIn, silhouetteHint, zoneOfFish,
} from "../engine/fishGuide";
import { fmt, fmtFull } from "../engine/format";
import { useGameSelector } from "../hooks/useGameStore";
/* PNG Forgotten kiriman Andrian
   (Forgotten_Fish_Icons_Simple_HD_41_nvv4.zip): gambarnya
   dipakai langsung sebagai <img> index, TIDAK digambar
   ulang jadi SVG/kode. File di assets/forgotten/ hanya
   diperkecil 1024 -> 512 px (tetap PNG transparan) supaya
   index tidak berat; artwork-nya utuh apa adanya. */
import aetherialRelicPng from "../assets/forgotten/Aetherial_Relic.png";
import chronoLeviathanPng from "../assets/forgotten/Chrono_Leviathan.png";
import solarisSovereignPng from "../assets/forgotten/Solaris_Sovereign.png";
import singularityRemnantPng from "../assets/forgotten/Singularity_Remnant.png";

const FORGOTTEN_PNG: Record<string, string> = {
  "saksi-aurora-terakhir": aetherialRelicPng,
  "penjaga-empat-gerbang": chronoLeviathanPng,
  "ratu-empat-mutasi": solarisSovereignPng,
  "anak-pelayaran-kedua": singularityRemnantPng,
};

/* Koleksi ikan berdasarkan ID ikan tetap: 121 spesies =
   117 ikan zona (Secret di semua zona, Lost Iconic di
   zona 10-16) + 4 Forgotten hitam-abu bersyarat berlapis.
   Ketuk kartu membuka
   halaman detail trofi (Giliran G): gambar besar di panggung
   air zonanya, cerita pendek unik 130/130 ikan, di mana/kapan
   muncul menurut mesin sebenarnya, rekor pemain, dan keempat
   mutasi (yang pernah didapat maupun belum). Preview index
   (kartu luar) hanya gambar/siluet dan nama atau ??? saja,
   warna kartunya sama dengan warna rarity-nya; deskripsi,
   cerita, petunjuk bertingkat
   ikan belum tertangkap, serta petunjuk syarat + progres per
   bagian ikan Forgotten hanya tampil di detail sesudah kartu
   diklik.
   Tick koin tidak mengubah koleksi. */

/* Popup index biru kayak menu (ph-index-card gradasi tile
   .ph-menu-tile), permukaan section biru dalam tembus
   pandang seragam (.ph-index-section), sudut dan jarak
   seragam; rarity tidak ditulis di preview, kebaca dari
   warna outline + nama card-nya. */
/* Card Fish Index kayak tombol menu bawah (tile glossy
   .ph-menu-tile: sudut 12/8, kilau putih di atas, bayangan
   dalam navy di bawah, titik kilau), dasarnya gradasi tile
   menu aktif yang lebih terang, dilapis warna zona ikan
   itu sendiri di 20% opacity (alpha hex 33), jadi tiap
   zona tint-nya beda di atas biru menu. Outline 2px + nama
   warna rarity terang yang sama (accent) dengan bayangan
   teks navy supaya kebaca di biru, Secret hijau menyala,
   Divine emas pucat; Lost outline gradasi
   .rarity-frame-iconic nama ungu terang, Forgotten
   hitam-abu (dalamnya hitam-abu, bukan biru menu). top/bottom = gradasi chip
   legenda rarity, keluarga biru menu dicampur warna
   rarity-nya. */
const RARITY_CARD: Record<RarityId, { top: string; bottom: string; accent: string }> = {
  biasa: { top: "#8fd8ff", bottom: "#35a9f2", accent: "#ffffff" },
  langka: { top: "#67e8f9", bottom: "#0ea5d8", accent: "#a5f3fc" },
  epik: { top: "#c4b5fd", bottom: "#7c5ce0", accent: "#e9d5ff" },
  legendaris: { top: "#ffe082", bottom: "#f2b63c", accent: "#ffd23c" },
  mitos: { top: "#fda4af", bottom: "#ec5f8f", accent: "#ffb3c9" },
  kosmik: { top: "#6ee7b7", bottom: "#10b981", accent: "#3dffb0" },
  ilahi: { top: "#fff3b0", bottom: "#ffd970", accent: "#fff7cc" },
  iconic: { top: "#a855f7", bottom: "#4c1d95", accent: "#e9d5ff" },
};

function FishCard({ fish, zoneName }: { fish: FishSpecies; zoneName?: string }) {
  const [detail, setDetail] = useState(false);
  const count = useGameSelector((s) => s.collection[fish.id] ?? 0, 0);
  const recordKey = useGameSelector((s) => {
    const r = s.records[fish.id];
    if (!r) return "";
    const muts = MUTATIONS
      .map((m) => `${m.id}:${r.mutations[m.id] ?? 0}`)
      .join(",");
    return `${r.bestWeightKg}|${r.bestLengthCm}|${r.bestMutationId ?? ""}|${muts}`;
  }, "");
  const caught = count > 0;
  const rarity = rarityById(fish.rarityId);
  const secretKey = useGameSelector((s) => {
    if (!fish.secret) return "";
    const prog = secretProgress(s, fish.id);
    return `${prog.ready ? 1 : 0}~${prog.lines.join("~")}`;
  }, "");
  const hintKey = useGameSelector((s) => {
    const zone = zoneOfFish(fish);
    if (!zone) return "0|0|0";
    const caughtInZone = zone.fish
      .filter((f) => (s.collection[f.id] ?? 0) > 0).length;
    return `${s.unlockedZoneIds.includes(zone.id) ? 1 : 0}|${caughtInZone}|${zone.fish.length}`;
  }, "0|0|0");
  const [hintUnlocked = "0", hintCaught = "0", hintTotal = "0"] =
    hintKey.split("|");
  const hint = silhouetteHint(fish, {
    zoneUnlocked: hintUnlocked === "1",
    zoneSpeciesCaught: Number(hintCaught),
    zoneSpeciesTotal: Number(hintTotal),
  });
  const [weightText = "", lengthText = "", bestMutation = "", mutsText = ""] =
    recordKey.split("|");
  const bestWeight = Number(weightText) || 0;
  const bestLength = Number(lengthText) || 0;
  const mutationCounts = new Map(
    mutsText.split(",").filter(Boolean).map((pair) => {
      const [id, n] = pair.split(":");
      return [id ?? "", Number(n) || 0] as const;
    }),
  );
  /* Forgotten: hitam-abu apa pun rarity dasarnya — dalam
     card hitam-abu (.ph-fish-card.forgotten-frame, bukan
     biru menu), outline gradasi abu netral, nama abu sangat
     terang. Beda dari Lost ungu-indigo dan Secret hijau. */
  const forgotten = !!fish.secret;
  /* 4 Forgotten: PNG kiriman Andrian langsung, bukan
     FishShape hasil gambar ulang kode. */
  const forgottenPng = FORGOTTEN_PNG[fish.id];
  /* Warna zona ikan ini buat latar card 20% opacity. */
  const fishZone = zoneOfFish(fish);
  return (
    <>
    <button type="button" onClick={() => setDetail(true)}
      aria-label={caught
        ? `Details for ${fish.name}${forgotten ? ", Forgotten fish" : ""}, ${rarity.symbol} ${rarity.name}, caught ${count} times`
        : `${forgotten ? "Forgotten fish" : "Fish"} not caught yet, ${rarity.symbol} ${rarity.name}`}
      className={`${forgotten ? "forgotten-frame" : fish.rarityId === "iconic" ? rarityFrameClass(fish.rarityId) : ""} ph-fish-card relative flex h-full min-h-11 w-full flex-col items-center border-2 px-1.5 pb-2.5 pt-2 text-center transition hover:brightness-[1.08]`}
      style={{
        "--rarity-color": rarity.color,
        /* Latar tile kayak tombol menu: gradasi langit->air
           zona ikan ini, semuanya 20% opacity (alpha 33). */
        "--zone-top": fishZone ? `${fishZone.sky[0]}33` : "rgba(82,82,91,0.2)",
        "--zone-mid": fishZone ? `${fishZone.water[0]}33` : "rgba(63,63,70,0.2)",
        "--zone-bottom": fishZone ? `${fishZone.water[1]}33` : "rgba(24,24,27,0.2)",
        /* Outline + nama satu warna rarity (accent).
           Forgotten abu terang, Lost ungu terang. */
        borderColor: forgotten ? "#d4d4d8" : RARITY_CARD[fish.rarityId].accent,
        color: forgotten ? "#f4f4f5" : RARITY_CARD[fish.rarityId].accent,
        textShadow: forgotten
          ? "0 1.5px 0 rgba(0,0,0,0.9)"
          : "0 1.5px 0 rgba(8,48,110,0.85)",
      } as CSSProperties}>
      {/* Preview index hanya gambar dan nama ikan saja
          (permintaan Andrian): tanpa tulisan rarity, jumlah
          tertangkap, rekor, atau badge — rarity kebaca dari
          warna kartunya. Semua kartu sama tinggi: panggung
          gambar dan slot nama berukuran tetap. Detail lengkap
          tetap ada sesudah kartu diklik. */}
      {/* Tanpa kotak panggung di dalam card: ikan langsung
          di permukaan card, bersih dan nyambung antar-card. */}
      {/* Panggung Forgotten lebih tinggi: PNG-nya persegi
          (ikan + halo/ekor menjulang), di 58px ikan-nya
          jadi kekecilan dibanding card zona. */}
      <div className={`relative flex w-full items-center justify-center ${forgottenPng ? "h-[84px]" : "h-[58px]"}`}>
        {/* Bayangan oval navy di bawah ikan. */}
        <span aria-hidden="true"
          className={`absolute bottom-0.5 h-3.5 w-3/4 rounded-[50%] blur-[2px] ${forgotten ? "bg-[rgba(0,0,0,0.55)]" : "bg-[rgba(8,48,110,0.35)]"}`} />
        <span className="relative flex items-center justify-center"
          style={caught ? undefined : {
            /* Siluet: Forgotten abu terang di card hitam-abu,
               Lost ungu terang, rarity lain abu-biru tua
               supaya kontras di biru terang. */
            filter: forgotten
              ? "brightness(0) invert(0.88) opacity(0.55)"
              : fish.rarityId === "iconic"
                ? "brightness(0) invert(0.78) sepia(1) saturate(5) hue-rotate(232deg) opacity(0.5)"
                : "brightness(0) invert(0.22) opacity(0.45)",
          }}>
        {forgottenPng ? (
          /* alt kosong: nama ikan sudah di aria-label tombol
             card, dan ikan belum tertangkap namanya memang
             rahasia (???). Siluet belum tertangkap tetap
             dari filter span pembungkus di atas. */
          <img src={forgottenPng} alt="" aria-hidden="true"
            width={512} height={512} loading="lazy" decoding="async"
            draggable={false}
            className="h-[84px] w-[84px] max-w-full select-none object-contain drop-shadow-[0_3px_5px_rgba(0,0,0,0.55)]" />
        ) : (
          <FishShape
            color={fish.color}
            size={86}
            shape={fish.shape}
            speciesId={fish.id}
            mutation={caught
              ? (MUTATIONS.find((m) => m.id === bestMutation)?.id ?? null)
              : null}
          />
        )}
        </span>
      </div>
      <div className="font-game mt-1 flex h-[30px] w-full items-center justify-center text-[12.5px] font-bold leading-[15px]">
        <span className="line-clamp-2 break-words">
          {caught ? fish.name : "???"}
        </span>
      </div>
    </button>
    {detail && (
      <BottomSheet title={caught ? fish.name : "Fish not caught yet"}
        onClose={() => setDetail(false)} blueGlass>
        {(() => {
          const zone = zoneOfFish(fish);
          /* Panggung detail ikut palet biru menu: zona
             dilapis biru menu tembus pandang (bukan hitam),
             Lost ungu-indigo, Forgotten hitam-abu. */
          const stage = forgotten
            ? "radial-gradient(circle at 50% 38%, rgba(113,113,122,0.9) 0%, rgba(63,63,70,0.85) 34%, rgba(39,39,42,0.95) 62%, #131315 100%)"
            : fish.rarityId === "iconic"
              ? "radial-gradient(circle at 50% 38%, rgba(216,180,254,0.9) 0%, rgba(147,51,234,0.55) 34%, rgba(76,29,149,0.85) 62%, #312e81 100%)"
              : zone
                ? `linear-gradient(180deg, rgba(53,169,242,0.28) 0%, rgba(22,115,216,0.45) 100%), linear-gradient(180deg, ${zone.sky[1]} 0%, ${zone.water[0]} 38%, ${zone.water[1]} 100%)`
                : "linear-gradient(180deg, #54c4ff 0%, #1673d8 55%, #0b4f9e 100%)";
          return (
            <div className="relative overflow-hidden rounded-3xl px-3 pb-3 pt-4 ring-1 ring-white/25"
              style={{ background: stage }}>
              <div className="pointer-events-none absolute inset-x-6 top-3 h-10 rounded-full bg-white/25 blur-xl" aria-hidden="true" />
              <div className="relative flex flex-col items-center text-center">
                <div className={caught ? "anim-bob" : undefined}
                  style={caught ? undefined : {
                    /* Forgotten di panggung hitam-abu: siluet
                       abu terang (sama kayak preview card),
                       bukan hitam yang tenggelam di latarnya. */
                    filter: forgottenPng
                      ? "brightness(0) invert(0.88) opacity(0.55)"
                      : "brightness(0) opacity(0.45)",
                  }}>
                  {forgottenPng ? (
                    /* Detail index juga PNG aslinya langsung,
                       ukuran besar; alt kosong karena judul
                       sheet + teks di bawahnya sudah menamai
                       ikannya (atau merahasiakannya). */
                    <img src={forgottenPng} alt="" aria-hidden="true"
                      width={512} height={512} decoding="async"
                      draggable={false}
                      className="h-[190px] w-[190px] max-w-full select-none object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.55)]" />
                  ) : (
                    <FishShape color={fish.color}
                      size={fish.rarityId === "iconic" ? 190 : 150}
                      shape={fish.shape}
                      speciesId={fish.id}
                      mutation={caught
                        ? (MUTATIONS.find((m) => m.id === bestMutation)?.id ?? null)
                        : null} />
                  )}
                </div>
                <p className="font-game pt-1 text-lg font-bold text-white drop-shadow">
                  <span style={{ color: RARITY_CARD[fish.rarityId].accent }}>{rarity.symbol} {rarity.name}</span>
                  {fish.sixth ? " • Zone signature" : ""}{fish.secret ? <span className="text-[#d1d5db]"> • FORGOTTEN</span> : ""}
                </p>
                {zoneName && (
                  <p className="text-sm font-semibold text-white/85">
                    Habitat: {zoneName}
                  </p>
                )}
                {caught && bestWeight > 0 && (
                  <p className="mt-1 rounded-full bg-[rgba(8,48,110,0.55)] px-3 py-1 text-sm font-bold text-[#ffd23c]">
                    Your record {bestWeight.toFixed(1)} kg • {Math.round(bestLength)} cm
                  </p>
                )}
              </div>
            </div>
          );
        })()}
        {caught ? (
          <div className="grid gap-2 pt-3 text-sm">
            <section aria-label={`Story of ${fish.name}`}
              className="rounded-2xl bg-black/25 px-3 py-2.5">
              <h4 className="font-game font-bold text-[#ffc93c]">Story of {fish.name}</h4>
              <p className="pt-1 italic leading-relaxed text-white/85">{fish.desc}</p>
              {FISH_STORIES[fish.id] && (
                <p className="pt-1 leading-relaxed">{FISH_STORIES[fish.id]}</p>
              )}
            </section>
            <section aria-label="Where and when it appears"
              className="rounded-2xl bg-black/25 px-3 py-2.5">
              <h4 className="font-game font-bold text-[#90e0ef]">Where &amp; when it appears</h4>
              <ul className="grid gap-1 pt-1 leading-relaxed">
                {appearanceLines(fish).map((line) => (
                  <li key={line} className="flex gap-1.5">
                    <span aria-hidden="true" className="text-[#7ef0c1]">▸</span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </section>
            <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
              <span className="text-[var(--dim)]">Caught</span>
              <b>×{fmtFull(count)}</b>
            </p>
            <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
              <span className="text-[var(--dim)]">Heaviest / longest record</span>
              <b>{bestWeight > 0
                ? `${bestWeight.toFixed(1)} kg • ${Math.round(bestLength)} cm`
                : "none yet"}</b>
            </p>
            <section aria-label="Mutations caught"
              className="rounded-2xl bg-black/25 px-3 py-2.5">
              <h4 className="font-game font-bold">Mutations of this species</h4>
              <div className="grid grid-cols-2 gap-1.5 pt-1.5">
                {MUTATIONS.map((m) => {
                  const n = mutationCounts.get(m.id) ?? 0;
                  return (
                    <p key={m.id}
                      className={`rounded-xl px-2.5 py-1.5 text-xs font-bold ring-1 ${
                        n > 0 ? "bg-black/30 ring-white/35" : "bg-black/15 opacity-70 ring-white/25"}`}
                      style={{ color: m.color }}>
                      {m.symbol} {m.name}
                      <span className="block font-semibold text-white/85">
                        {n > 0 ? `×${n} • value ×${m.valueMult}` : "not caught yet"}
                      </span>
                    </p>
                  );
                })}
              </div>
              <p className="pt-1.5 text-xs font-semibold text-[var(--dim)]">
                1 mutation per fish • Storm/Dusk/Aroma raise the odds
              </p>
            </section>
          </div>
        ) : (
          <div className="grid gap-2 pt-3 text-sm">
            <section aria-label="Hint for uncaught fish"
              className="rounded-2xl bg-black/25 px-3 py-2.5">
              <h4 className="font-game font-bold text-[#a9d6e5]">
                {fish.secret
                  ? "The Forgotten Mission"
                  : `Hint level ${hint.level} of 3`}
              </h4>
              <ul className="grid gap-1 pt-1 leading-relaxed">
                {hint.lines.map((line) => (
                  <li key={line} className="flex gap-1.5">
                    <span aria-hidden="true" className="text-[#ffc93c]">▸</span>
                    <span>{line}</span>
                  </li>
                ))}
                {fish.secret && secretKey && secretKey.split("~").slice(1).map((line) => (
                  <li key={line} className="flex gap-1.5 font-bold text-[#d1d5db]">
                    <span aria-hidden="true">▸</span>
                    <span>Progress — {line}</span>
                  </li>
                ))}
                {fish.secret && secretKey.split("~")[0] === "1" && (
                  <li className="flex gap-1.5 font-bold text-[#ffc93c]">
                    <span aria-hidden="true">▸</span>
                    <span>
                      Requirements complete — claim the special bait
                      from the NPC in Missions → Forgotten, then make
                      the decisive cast in its zone.
                    </span>
                  </li>
                )}
              </ul>
              <p className="pt-1.5 text-xs font-semibold text-[var(--dim)]">
                {fish.secret ? "Its name is revealed only once it is caught." : "Secret until caught."}
              </p>
            </section>
          </div>
        )}
      </BottomSheet>
    )}
    </>
  );
}

/* Semua zona punya card-nya sendiri (permintaan Andrian):
   permukaan biru dalam tembus pandang seragam di popup
   index, tepi putih tipis. Kepala tiap zona banner
   pemandangan zona itu sendiri (ZoneMiniScene, sama
   dengan peta) selebar card dengan nama zona besar putih
   beroutline gelap di tengahnya, kayak daftar Locations
   contoh Andrian; di bawah banner baru teksnya: meta satu
   baris (nomor zona, pengali, mekanik/terkunci/lengkap)
   + hitungan, deskripsi singkat, bar progres tipis, lalu
   grid kartu ikan 3 kolom. Tanpa filter/transform di
   section: popup detail ikan (fixed) di dalam kartu tidak
   boleh kehilangan patokan layarnya. */
function ZoneCollection({ zone, index }: { zone: Zone; index: number }) {
  const notation = useGameSelector((s) => s.notation, "suffix");
  const locked = useGameSelector((s) => !s.unlockedZoneIds.includes(zone.id), false);
  const zoneCaught = useGameSelector(
    (s) => zone.fish.filter((f) => (s.collection[f.id] ?? 0) > 0).length, 0);
  const complete = zoneCaught >= zone.fish.length;
  return (
    <section aria-label={`Zone ${index + 1} ${zone.name}`}
      className="ph-index-section mb-3 rounded-[20px] p-3.5"
      style={complete ? { borderColor: "rgba(232,201,106,0.65)" } : undefined}>
      {/* Banner zona kayak Locations: pemandangan zona
          selebar card, nama zona besar di tengahnya. */}
      <div className="relative h-[84px] overflow-hidden rounded-[14px] ring-1 ring-white/40"
        style={{
          background: `linear-gradient(180deg, ${zone.sky[0]} 0%, ${zone.sky[1]} 55%, ${zone.water[0]} 100%)`,
        }}>
        {hasZoneMini(zone.id) && (
          <ZoneMiniScene zoneId={zone.id}
            className="absolute inset-0 h-full w-full" />
        )}
        <div aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/25" />
        <h3 className="ph-zone-banner-title font-game absolute inset-0 flex items-center justify-center px-3 text-center text-[clamp(20px,6vw,28px)] font-bold leading-tight text-white">
          {zone.name}
        </h3>
      </div>
      <div className="flex items-start gap-2.5 pt-2.5">
        <p className="min-w-0 flex-1 text-[11px] font-semibold leading-snug text-white/85">
          Zone {index + 1} • fish ×{fmt(zone.mult, notation)}
          {zone.mechanic && (
            <> • <span className="text-[#7ef0c1]">{zone.mechanic.name}</span></>
          )}
          {locked && (
            <> • <span className="inline-flex items-center gap-0.5">
              <Lock size={11} aria-hidden="true" /> Locked
            </span></>
          )}
          {complete && (
            <> • <span className="text-[#ffc93c]">★ Complete</span></>
          )}
        </p>
        <span className="font-game shrink-0 text-sm font-bold tabular-nums text-white">
          {zoneCaught}<span className="text-white/70">/{zone.fish.length}</span>
        </span>
      </div>
      <p className="pt-2 text-xs leading-snug text-white/90">{zone.desc}</p>
      <div className="mt-2.5 h-1.5 rounded-full bg-white/25"
        role="progressbar" aria-label={`Collection progress for ${zone.name}`}
        aria-valuemin={0} aria-valuemax={zone.fish.length} aria-valuenow={zoneCaught}>
        <div className="ph-index-progress-fill h-full rounded-full transition-all"
          style={{ width: `${(zoneCaught / zone.fish.length) * 100}%` }} />
      </div>
      <div className="grid auto-rows-fr grid-cols-3 gap-2 pt-3">
        {zone.fish.map((fish) => <FishCard key={fish.id} fish={fish} zoneName={zone.name} />)}
      </div>
    </section>
  );
}

function RarityMutationLegend() {
  return (
    <section className="ph-index-section mb-3 rounded-[20px] p-3.5"
      aria-label="Rarity and mutation legend">
      <h3 className="font-game text-sm font-bold text-white">Rarity</h3>
      <div className="flex flex-wrap gap-1.5 pt-2">
        {RARITIES.map((r) => (
          <span key={r.id} className="rounded-full border px-2.5 py-0.5 text-[11px] font-bold"
            style={{
              background: `linear-gradient(180deg, ${RARITY_CARD[r.id].top} 0%, ${RARITY_CARD[r.id].bottom} 100%)`,
              /* Chip terang: teks navy, kecuali Lost ungu
                 teks ungu sangat terang. */
              color: r.id === "iconic" ? RARITY_CARD[r.id].accent : "#08306e",
              borderColor: r.id === "iconic" ? "#a855f7" : "#102a52",
              textShadow: r.id === "iconic"
                ? "0 1.5px 0 rgba(49,46,129,0.9)" : undefined,
            }}>
            {r.symbol} {r.name}
            {r.zoneGate > 1 ? ` • from Zone ${r.zoneGate}` : ""}
          </span>
        ))}
        {/* Forgotten bukan rarity: kategori 4 ikan hitam-abu
            bersyarat berlapis, di bawah bagian ini. */}
        <span className="rounded-full border px-2.5 py-0.5 text-[11px] font-bold"
          style={{
            background: "linear-gradient(180deg, #3f3f46 0%, #27272a 55%, #131315 100%)",
            color: "#f4f4f5",
            borderColor: "#a1a1aa",
          }}>
          Forgotten • 4 mission fish
        </span>
      </div>
      <details className="pt-1.5">
        <summary className="font-game cursor-pointer text-xs font-bold text-[#bdefff]">
          Rarity odds info
        </summary>
      <ul className="grid gap-0.5 pt-1 text-xs leading-relaxed text-white/85">
        {RARITIES.map((r) => (
          <li key={r.id}>
            <b style={r.id === "iconic"
              ? {
                  background: "linear-gradient(180deg, #a855f7 0%, #6d28d9 45%, #312e81 100%)",
                  color: "#e9d5ff", borderRadius: 6, padding: "0 5px",
                  textShadow: "0 1px 2px rgba(49,46,129,0.9)",
                }
              : { color: RARITY_CARD[r.id].accent }}>{r.symbol} {r.name}</b>
            {" — base chance "}
            {fmtOneIn(r.chanceOneIn[0])} – {fmtOneIn(r.chanceOneIn[1])}
            {r.id === "ilahi" ? " (Zone 10–16)" : ""}
            {r.id === "kosmik" ? " (Zone 10–16)" : ""}
            {r.id === "iconic" ? " — Lost fish, Zone 10–16" : ""}
          </li>
        ))}
      </ul>
      <p className="pt-1 text-xs leading-relaxed text-white/85">
        Every fish has its own base chance inside its rarity range; deeper zones carry rarer numbers. Luck raises higher-rarity weight from that base. Forgotten fish stand apart from chance altogether: no base rate governs them. Complete a Forgotten NPC mission (Missions → Forgotten), claim its special bait, and your next manual cast in its home zone (10, 12, 14 or 16) hooks it for an extreme reel — fail and the mission resets.
      </p>
      </details>
      <h3 className="font-game pt-3 text-sm font-bold text-white">Mutations</h3>
      <div className="grid gap-x-3 gap-y-1 pt-1.5 sm:grid-cols-2">
        {MUTATIONS.map((m) => (
          <p key={m.id} className="text-xs">
            <b><span style={{ color: m.color }}>{m.symbol}</span> {m.name}</b>{" "}
            <span className="text-white/85">
              {String(m.chance * 100)}% • value ×{m.valueMult}
              {m.weightMult > 1 ? ` • weight ×${String(m.weightMult)}` : ""}
            </span>
          </p>
        ))}
      </div>
      <details className="pt-1.5">
        <summary className="font-game cursor-pointer text-xs font-bold text-[#bdefff]">
          Mutation odds info
        </summary>
      <ul className="grid gap-1 pt-1 text-xs leading-relaxed text-white/85">
        {MUTATIONS.map((m) => (
          <li key={m.id}>
            <b style={{ color: m.color }}>{m.symbol} {m.name}</b> — {m.desc}
          </li>
        ))}
      </ul>
      <p className="pt-1 text-xs leading-relaxed text-white/85">
        1 mutation per fish. Collector style, Mist Trail, Mutation Reflection and Storm/Dusk raise the odds. 200 catches without a mutation raise pity.
      </p>
      </details>
    </section>
  );
}

type CollectionFilter = "semua" | "dapat" | "belum" | RarityId;
type CollectionSort = "zona" | "rarity" | "tertangkap" | "rekor";

export function CollectionScreen() {
  const count = useGameSelector((s) => collectionCount(s), 0);
  const forgottenCaught = useGameSelector(
    (s) => SECRET_FISH.filter((f) => (s.collection[f.id] ?? 0) > 0).length, 0);
  const total = ALL_FISH.length;
  const [filter, setFilter] = useState<CollectionFilter>("semua");
  const [sort, setSort] = useState<CollectionSort>("zona");
  /* Kunci jumlah tangkapan + rekor per ikan buat filter/sortir;
     berubah hanya saat tangkapan baru, bukan tiap tick koin. */
  const dataKey = useGameSelector((s) => ALL_FISH.map((f) =>
    `${s.collection[f.id] ?? 0}:${s.records[f.id]?.bestWeightKg ?? 0}`).join("|"), "");
  const zoneNameOfFish = useMemo(() => {
    const map = new Map<string, string>();
    for (const zone of ZONES) {
      for (const fish of zone.fish) map.set(fish.id, zone.name);
    }
    for (const fish of SECRET_FISH) {
      if (fish.secret) {
        map.set(fish.id, `Zone ${fish.secret.zoneNumber} ${fish.secret.zoneName}`);
      }
    }
    return map;
  }, []);
  const filtered = useMemo(() => {
    const rows = ALL_FISH.map((fish, index) => {
      const [caught = "0", weight = "0"] =
        (dataKey.split("|")[index] ?? "").split(":");
      return {
        fish, index, caught: Number(caught), weight: Number(weight),
      };
    });
    const list = rows.filter((r) =>
      filter === "semua" ? true
      : filter === "dapat" ? r.caught > 0
      : filter === "belum" ? r.caught === 0
      : r.fish.rarityId === filter);
    return [...list].sort((a, b) =>
      sort === "rarity"
        ? rarityIndex(b.fish.rarityId) - rarityIndex(a.fish.rarityId) || a.index - b.index
        : sort === "tertangkap" ? b.caught - a.caught || a.index - b.index
        : sort === "rekor" ? b.weight - a.weight || a.index - b.index
        : a.index - b.index);
  }, [dataKey, filter, sort]);
  const browsing = filter !== "semua" || sort !== "zona";
  return (
    <div className="ph-panel-scroll h-full overflow-y-auto px-3 pb-4">
      <div className="mx-auto max-w-3xl">
        <h2 className="sr-only">Fish Collection</h2>
        {/* pr-12: hitungan tidak tertutup tombol X popup. */}
        <div className="flex items-center gap-3 pb-3 pr-12">
          <div className="h-1.5 flex-1 rounded-full bg-white/25"
            role="progressbar" aria-label="Fish collection progress"
            aria-valuemin={0} aria-valuemax={total} aria-valuenow={count}>
            <div className="ph-index-progress-fill h-full rounded-full transition-all" style={{ width: `${(count / total) * 100}%` }} />
          </div>
          <span className="font-game text-sm font-bold tabular-nums text-white">{count}/{total}</span>
        </div>
        <details className="ph-index-section mb-3 rounded-[20px] px-3.5 py-1">
          <summary className="font-game flex min-h-11 cursor-pointer items-center text-sm font-bold text-white">
            Filter &amp; sort collection
          </summary>
          <div className="flex flex-col gap-2 pb-3">
          <FilterChips label="Filter collection" value={filter} onPick={setFilter}
            options={[
              { value: "semua", text: "All" },
              { value: "dapat", text: "Caught" },
              { value: "belum", text: "Not caught" },
              ...RARITIES.map((r) => ({
                value: r.id as CollectionFilter,
                text: `${r.symbol} ${r.name}`,
              })),
            ]} />
          <FilterChips label="Sort collection" value={sort} onPick={setSort}
            options={[
              { value: "zona", text: "By zone" },
              { value: "rarity", text: "Highest rarity" },
              { value: "tertangkap", text: "Most caught" },
              { value: "rekor", text: "Heaviest record" },
            ]} />
          </div>
        </details>
        {browsing ? (
          filtered.length === 0 ? (
            <EmptyState title="No fish in this filter"
              body="Nothing matches yet."
              actionLabel="Show all fish"
              onAction={() => { setFilter("semua"); setSort("zona"); }} />
          ) : (
            <section aria-label="Filtered collection results">
              <p className="pb-2 text-sm font-semibold text-white/85">
                {filtered.length} fish shown
              </p>
              <div className="grid auto-rows-fr grid-cols-3 gap-2">
                {filtered.map((row) => (
                  <FishCard key={row.fish.id} fish={row.fish}
                    zoneName={zoneNameOfFish.get(row.fish.id)} />
                ))}
              </div>
            </section>
          )
        ) : (
          <>
            <RarityMutationLegend />
            {ZONES.map((zone, i) => <ZoneCollection key={zone.id} zone={zone} index={i} />)}
            {/* Forgotten paling bawah Koleksi, sesudah zona 16
                (permintaan Andrian): susunan card yang sama
                persis dengan card zona — aksen kiri, judul +
                meta, hitungan, deskripsi, progres tipis, grid
                3 kolom — permukaan section-nya sama biru dalam
                tembus pandang, card ikannya hitam-abu. */}
            <section aria-label="Forgotten Fish"
              className="ph-index-section mb-3 rounded-[20px] p-3.5">
              <div className="flex items-start gap-2.5">
                <span aria-hidden="true"
                  className="mt-0.5 h-9 w-1 shrink-0 rounded-full bg-[#d4d4d8]" />
                <div className="min-w-0 flex-1">
                  <h3 className="font-game text-[16px] font-bold leading-tight text-[#f3f4f6]">
                    Forgotten Fish
                  </h3>
                  <p className="pt-0.5 text-[11px] font-semibold leading-snug text-[#d4d4d8]">
                    Four legendary encounters, earned — never rolled
                  </p>
                </div>
                <span className="font-game shrink-0 text-sm font-bold tabular-nums text-[#f3f4f6]">
                  {forgottenCaught}<span className="text-[#a1a1aa]">/{SECRET_FISH.length}</span>
                </span>
              </div>
              <p className="pt-2 text-xs leading-snug text-[#e4e4e7]">
                The Forgotten are not drawn by luck. Each answers only to its NPC mission: complete every requirement, claim the special bait, then win the decisive cast in its home waters.
              </p>
              <div className="mt-2.5 h-1.5 rounded-full bg-white/25"
                role="progressbar" aria-label="Forgotten fish collection progress"
                aria-valuemin={0} aria-valuemax={SECRET_FISH.length}
                aria-valuenow={forgottenCaught}>
                <div className="ph-index-progress-fill h-full rounded-full transition-all"
                  style={{ width: `${(forgottenCaught / SECRET_FISH.length) * 100}%` }} />
              </div>
              <div className="grid auto-rows-fr grid-cols-3 gap-2 pt-3">
                {SECRET_FISH.map((fish) => (
                  <FishCard key={fish.id} fish={fish}
                    zoneName={fish.secret ? `Zone ${fish.secret.zoneNumber} ${fish.secret.zoneName}` : undefined} />
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
