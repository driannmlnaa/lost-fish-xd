import { useMemo, useState, type CSSProperties } from "react";
import { Lock } from "lucide-react";
import { FishShape } from "../components/FishShape";
import { BottomSheet, EmptyState, FilterChips } from "../components/Ui";
import { rarityFrameClass } from "../data/art";
import {
  ALL_FISH, MUTATIONS, RARITIES, SECRET_FISH, ZONES, rarityById,
  rarityIndex, type FishSpecies, type RarityId, type Zone,
} from "../data/gameData";
import { FISH_STORIES } from "../data/fishStories";
import { collectionCount, secretProgress } from "../engine/economy";
import { appearanceLines, silhouetteHint, zoneOfFish } from "../engine/fishGuide";
import { fmt, fmtFull } from "../engine/format";
import { useGameSelector } from "../hooks/useGameStore";

/* Koleksi ikan berdasarkan ID ikan tetap: 100 spesies =
   16 zona x 6 + 4 rahasia berpetunjuk. Ketuk kartu membuka
   halaman detail trofi (Giliran G): gambar besar di panggung
   air zonanya, cerita pendek unik 100/100 ikan, di mana/kapan
   muncul menurut mesin sebenarnya, rekor pemain, dan keempat
   mutasi (yang pernah didapat maupun belum). Ikan belum
   tertangkap tampil siluet + petunjuk bertingkat yang makin
   jelas seiring koleksi zonanya; ikan rahasia tetap hanya
   petunjuk syarat + progres. Tick koin tidak mengubah koleksi. */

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
    return `${prog.current}/${prog.target}|${prog.ready ? 1 : 0}`;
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
  return (
    <>
    <button type="button" onClick={() => setDetail(true)}
      aria-label={caught
        ? `Detail ${fish.name}, ${rarity.symbol} ${rarity.name}, tertangkap ${count} kali`
        : `Ikan belum didapat, ${rarity.symbol} ${rarity.name}`}
      className={`${rarityFrameClass(fish.rarityId)} flex min-h-11 flex-col items-center ph-panel rounded-3xl px-1.5 py-2.5 text-center`}
      style={{ "--rarity-color": rarity.color } as CSSProperties}>
      <div style={caught ? undefined : { filter: "brightness(0) opacity(0.35)" }}>
        <FishShape
          color={fish.color}
          size={52}
          shape={fish.shape}
          speciesId={fish.id}
          mutation={caught
            ? (MUTATIONS.find((m) => m.id === bestMutation)?.id ?? null)
            : null}
        />
      </div>
      <div className="font-game mt-1 text-[13px] font-semibold leading-tight">
        {caught ? fish.name : "???"}
        {fish.sixth && (
          <span className="ml-1 rounded-full bg-[#ffc93c] px-1.5 py-px text-[9px] font-bold text-[#5c3d00]">
            KHAS
          </span>
        )}
        {fish.secret && (
          <span className="ml-1 rounded-full bg-[#c77dff] px-1.5 py-px text-[9px] font-bold text-white">
            RAHASIA
          </span>
        )}
      </div>
      <div className="text-[11px] font-bold" style={{ color: rarity.color }}>
        {rarity.symbol} {rarity.name}
      </div>
      <div className="text-[11px] text-[var(--dim)]">
        {caught ? `×${fmtFull(count)} tertangkap` : "belum dapat"}
      </div>
      {fish.secret && !caught && (
        <p className="pt-1 text-[11px] leading-snug text-[#e0aaff]">
          Petunjuk: {fish.secret.clue}
          {secretKey && (
            <b className="block pt-0.5 text-[#ffc93c]">
              Progres {secretKey.split("|")[0]}
              {secretKey.split("|")[1] === "1" ? " • SIAP ditangkap!" : ""}
            </b>
          )}
        </p>
      )}
      {!caught && !fish.secret && (
        <p className="line-clamp-4 pt-1 text-[11px] leading-snug text-[#a9d6e5]">
          {hint.lines[0]}
          <span className="block pt-0.5 font-bold text-[#ffc93c]">
            Petunjuk tingkat {hint.level}/3 — ketuk buat lengkapnya
          </span>
        </p>
      )}
      {caught && (
        <>
          <p className="pt-1 text-[11px] leading-snug text-[var(--dim)]">{fish.desc}</p>
          {bestWeight > 0 ? (
            <p className="pt-1 text-[11px] font-semibold text-[#7ef0c1]">
              Rekor {bestWeight.toFixed(1).replace(".", ",")} kg • {Math.round(bestLength)} cm
            </p>
          ) : (
            <p className="pt-1 text-[11px] text-[var(--dim)]">
              Rekor belum tercatat — tangkap lagi buat mulai mencatat.
            </p>
          )}
          <div className="flex flex-wrap justify-center gap-1 pt-1">
            {MUTATIONS.filter((m) => (mutationCounts.get(m.id) ?? 0) > 0).map((m) => (
              <span key={m.id}
                className="rounded-full bg-black/25 px-1.5 py-px text-[10px] font-bold"
                style={{ color: m.color }}
                aria-label={`Mutasi ${m.name} didapat ${mutationCounts.get(m.id)} kali`}>
                {m.symbol} {m.name} ×{mutationCounts.get(m.id)}
              </span>
            ))}
          </div>
        </>
      )}
    </button>
    {detail && (
      <BottomSheet title={caught ? fish.name : "Ikan belum didapat"}
        onClose={() => setDetail(false)}>
        {(() => {
          const zone = zoneOfFish(fish);
          const stage = zone
            ? `linear-gradient(180deg, ${zone.sky[1]} 0%, ${zone.water[0]} 38%, ${zone.water[1]} 100%)`
            : "linear-gradient(180deg, #3b1d5e 0%, #1b0640 55%, #000000 100%)";
          return (
            <div className="relative overflow-hidden rounded-3xl px-3 pb-3 pt-4 ring-1 ring-white/25"
              style={{ background: stage }}>
              <div className="pointer-events-none absolute inset-x-6 top-3 h-10 rounded-full bg-white/25 blur-xl" aria-hidden="true" />
              <div className="relative flex flex-col items-center text-center">
                <div className={caught ? "anim-bob" : undefined}
                  style={caught ? undefined : { filter: "brightness(0) opacity(0.45)" }}>
                  <FishShape color={fish.color} size={150} shape={fish.shape}
                    speciesId={fish.id}
                    mutation={caught
                      ? (MUTATIONS.find((m) => m.id === bestMutation)?.id ?? null)
                      : null} />
                </div>
                <p className="font-game pt-1 text-lg font-bold text-white drop-shadow">
                  <span style={{ color: rarity.color }}>{rarity.symbol} {rarity.name}</span>
                  {fish.sixth ? " • KHAS zona" : ""}{fish.secret ? " • RAHASIA" : ""}
                </p>
                {zoneName && (
                  <p className="text-sm font-semibold text-white/85">
                    Habitat: {zoneName}
                  </p>
                )}
                {caught && bestWeight > 0 && (
                  <p className="mt-1 rounded-full bg-black/45 px-3 py-1 text-sm font-bold text-[#ffc93c]">
                    Rekormu {bestWeight.toFixed(1).replace(".", ",")} kg • {Math.round(bestLength)} cm
                  </p>
                )}
              </div>
            </div>
          );
        })()}
        {caught ? (
          <div className="grid gap-2 pt-3 text-sm">
            <section aria-label={`Cerita ${fish.name}`}
              className="rounded-2xl bg-black/25 px-3 py-2.5">
              <h4 className="font-game font-bold text-[#ffc93c]">Cerita {fish.name}</h4>
              <p className="pt-1 leading-relaxed">{FISH_STORIES[fish.id] ?? fish.desc}</p>
            </section>
            <section aria-label="Di mana dan kapan muncul"
              className="rounded-2xl bg-black/25 px-3 py-2.5">
              <h4 className="font-game font-bold text-[#90e0ef]">Di mana &amp; kapan muncul</h4>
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
              <span className="text-[var(--dim)]">Tertangkap</span>
              <b>×{fmtFull(count)}</b>
            </p>
            <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
              <span className="text-[var(--dim)]">Rekor terberat / terpanjang</span>
              <b>{bestWeight > 0
                ? `${bestWeight.toFixed(1).replace(".", ",")} kg • ${Math.round(bestLength)} cm`
                : "belum tercatat — tangkap lagi buat mulai mencatat"}</b>
            </p>
            <section aria-label="Mutasi yang pernah didapat"
              className="rounded-2xl bg-black/25 px-3 py-2.5">
              <h4 className="font-game font-bold">Mutasi spesies ini</h4>
              <div className="grid grid-cols-2 gap-1.5 pt-1.5">
                {MUTATIONS.map((m) => {
                  const n = mutationCounts.get(m.id) ?? 0;
                  return (
                    <p key={m.id}
                      className={`rounded-xl px-2.5 py-1.5 text-xs font-bold ring-1 ${
                        n > 0 ? "bg-black/30 ring-white/25" : "bg-black/15 opacity-60 ring-white/10"}`}
                      style={{ color: m.color }}>
                      {m.symbol} {m.name}
                      <span className="block font-semibold text-white/85">
                        {n > 0 ? `pernah didapat ×${n} • nilai ×${m.valueMult}` : "belum pernah didapat"}
                      </span>
                    </p>
                  );
                })}
              </div>
              <p className="pt-1.5 text-xs text-[var(--dim)]">
                Satu mutasi per ikan, tidak menumpuk. Badai, senja,
                Umpan Aroma, Jejak Kabut zona 12, dan Pantulan
                Mutasi zona 14 menaikkan peluangnya.
              </p>
            </section>
          </div>
        ) : (
          <div className="grid gap-2 pt-3 text-sm">
            <section aria-label="Petunjuk ikan belum tertangkap"
              className="rounded-2xl bg-black/25 px-3 py-2.5">
              <h4 className="font-game font-bold text-[#a9d6e5]">
                {fish.secret
                  ? "Ikan rahasia — petunjuk syaratnya"
                  : `Petunjuk tingkat ${hint.level} dari 3`}
              </h4>
              <ul className="grid gap-1 pt-1 leading-relaxed">
                {hint.lines.map((line) => (
                  <li key={line} className="flex gap-1.5">
                    <span aria-hidden="true" className="text-[#ffc93c]">▸</span>
                    <span>{line}</span>
                  </li>
                ))}
                {fish.secret && secretKey && (
                  <li className="flex gap-1.5 font-bold text-[#ffc93c]">
                    <span aria-hidden="true">▸</span>
                    <span>
                      Progres {secretKey.split("|")[0]}
                      {secretKey.split("|")[1] === "1"
                        ? " — SIAP ditangkap pada lemparan penjamin berikutnya!"
                        : ""}
                    </span>
                  </li>
                )}
              </ul>
              <p className="pt-1.5 text-xs text-[var(--dim)]">
                Nama, warna, dan ceritanya tetap rahasia sampai
                pertama kali tertangkap. Siluet dan rarity di atas
                adalah petunjuk yang jujur, bukan bocoran.
              </p>
            </section>
          </div>
        )}
      </BottomSheet>
    )}
    </>
  );
}

function ZoneCollection({ zone }: { zone: Zone }) {
  const notation = useGameSelector((s) => s.notation, "suffix");
  const locked = useGameSelector((s) => !s.unlockedZoneIds.includes(zone.id), false);
  const zoneCaught = useGameSelector(
    (s) => zone.fish.filter((f) => (s.collection[f.id] ?? 0) > 0).length, 0);
  return (
    <section className="pb-4">
      <h3 className="font-game flex flex-wrap items-center gap-2 pb-2 font-bold">
        {zone.name}
        {locked && <Lock size={15} className="text-[var(--dim)]" />}
        <span className="text-xs font-semibold text-[var(--dim)]">ikan ×{fmt(zone.mult, notation)}</span>
        <span className="rounded-full bg-black/25 px-2 py-0.5 text-[11px] font-bold text-[#a9d6e5]">
          koleksi zona {zoneCaught}/{zone.fish.length}
        </span>
        {zone.mechanic && (
          <span className="rounded-full bg-[#7ef0c1]/15 px-2 py-0.5 text-[11px] font-bold text-[#7ef0c1] ring-1 ring-[#7ef0c1]/40">
            {zone.mechanic.name}
          </span>
        )}
      </h3>
      <div className="grid grid-cols-3 gap-2 md:grid-cols-6">
        {zone.fish.map((fish) => <FishCard key={fish.id} fish={fish} zoneName={zone.name} />)}
      </div>
    </section>
  );
}

function RarityMutationLegend() {
  return (
    <section className="mb-4 ph-panel rounded-3xl p-3 ring-1 ring-[var(--border)]"
      aria-label="Legenda rarity dan mutasi">
      <h3 className="font-game font-bold">Rarity</h3>
      <div className="flex flex-wrap gap-1.5 pt-1.5">
        {RARITIES.map((r) => (
          <span key={r.id} className="rounded-full bg-white px-2.5 py-1 text-xs font-bold text-[#1b2250] ring-2"
            style={{ ["--tw-ring-color" as string]: r.color }}>
            <span style={{ color: r.color }}>{r.symbol}</span> {r.name}
            {r.zoneGate > 12 ? ` • mulai zona ${r.zoneGate}` : ""}
          </span>
        ))}
      </div>
      <details className="pt-1.5">
        <summary className="font-game cursor-pointer text-xs font-bold text-[#1d6fd1]">
          Info peluang rarity
        </summary>
      <p className="pt-1 text-xs leading-relaxed text-[var(--dim)]">
        Peluang dasar: Biasa 70%, Langka 20%, Epik 7,5%, Legendaris 2%,
        Mitos 0,5%. Ilahi hidup di zona 13-14 (bobot 0,8), Kosmik di
        zona 15-16 (bobot 0,2); satu spesies tiap rarity itu adalah
        ikan rahasia. Ikan khas berbagi bobot rarity-nya
        (35% dari rarity itu). Umpan Wangi, peralatan, cuaca, skill
        Aroma Langka, dan gaya Kolektor menaikkan peluang rarity atas.
        Distribusi 100 ikan: Biasa 16, Langka 20, Epik 20,
        Legendaris 20, Mitos 18, Ilahi 3, Kosmik 3.
      </p>
      </details>
      <h3 className="font-game pt-3 font-bold">Mutasi</h3>
      <div className="grid gap-1.5 pt-1.5 sm:grid-cols-2">
        {MUTATIONS.map((m) => (
          <p key={m.id} className="rounded-2xl bg-black/20 px-2.5 py-1.5 text-xs">
            <b style={{ color: m.color }}>{m.symbol} {m.name}</b>{" "}
            <span className="text-[var(--dim)]">
              peluang dasar {String(m.chance * 100).replace(".", ",")}% • nilai ×{m.valueMult}
              {m.weightMult > 1 ? ` • berat ×${String(m.weightMult).replace(".", ",")}` : ""}
              {" — "}{m.desc}
            </span>
          </p>
        ))}
      </div>
      <details className="pt-1.5">
        <summary className="font-game cursor-pointer text-xs font-bold text-[#1d6fd1]">
          Info peluang mutasi
        </summary>
      <p className="pt-1 text-xs leading-relaxed text-[var(--dim)]">
        Satu mutasi per ikan, tidak menumpuk. Gaya Kolektor, Jejak
        Kabut (zona 12), Pantulan Mutasi (zona 14), cuaca badai/senja,
        umpan berkilau, dan event kabut menaikkan peluangnya; setelah
        200 tangkapan tanpa mutasi, peluangnya naik bertahap sampai
        dapat (pity). Ikan besar yang lepas tidak memberi mutasi
        maupun rekor.
      </p>
      </details>
    </section>
  );
}

type CollectionFilter = "semua" | "dapat" | "belum" | RarityId;
type CollectionSort = "zona" | "rarity" | "tertangkap" | "rekor";

export function CollectionScreen() {
  const count = useGameSelector((s) => collectionCount(s), 0);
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
        <h2 className="sr-only">Koleksi Ikan</h2>
        <div className="flex items-center gap-3 pb-3">
          <div className="h-3 flex-1 overflow-hidden rounded-full bg-black/30"
            role="progressbar" aria-label="Progress koleksi ikan"
            aria-valuemin={0} aria-valuemax={total} aria-valuenow={count}>
            <div className="h-full rounded-full bg-[#ffc93c] transition-all" style={{ width: `${(count / total) * 100}%` }} />
          </div>
          <span className="font-game font-bold">{count}/{total}</span>
        </div>
        <p className="pb-3 text-xs text-[var(--dim)]">
          Koleksi dan rekor adalah riwayat tangkapan: tetap tercatat
          walau ikannya dijual, disimpan di keranjang Dermaga,
          dipajang di akuarium, atau dimasak. Spesimen fisik yang
          masih kamu pegang dikelola di tab Dermaga. Ketuk kartu ikan
          buat detailnya; bingkai dan simbol tiap rarity berbeda.
        </p>
        <details className="ph-panel mb-3 rounded-2xl px-3 py-1 ring-1 ring-[var(--border)]">
          <summary className="font-game flex min-h-11 cursor-pointer items-center text-sm font-bold">
            Saring &amp; urutkan koleksi
          </summary>
          <div className="flex flex-col gap-2 pb-3">
          <FilterChips label="Saring koleksi" value={filter} onPick={setFilter}
            options={[
              { value: "semua", text: "Semua" },
              { value: "dapat", text: "Sudah dapat" },
              { value: "belum", text: "Belum dapat" },
              ...RARITIES.map((r) => ({
                value: r.id as CollectionFilter,
                text: `${r.symbol} ${r.name}`,
              })),
            ]} />
          <FilterChips label="Urutkan koleksi" value={sort} onPick={setSort}
            options={[
              { value: "zona", text: "Per zona" },
              { value: "rarity", text: "Rarity tertinggi" },
              { value: "tertangkap", text: "Paling sering tertangkap" },
              { value: "rekor", text: "Rekor terberat" },
            ]} />
          </div>
        </details>
        {browsing ? (
          filtered.length === 0 ? (
            <EmptyState title="Tidak ada ikan di saringan ini"
              body="Belum ada ikan yang cocok. Mancing di zona yang tepat buat mengisi koleksi, atau tampilkan semua ikan."
              actionLabel="Tampilkan semua ikan"
              onAction={() => { setFilter("semua"); setSort("zona"); }} />
          ) : (
            <section aria-label="Hasil saring koleksi">
              <p className="pb-2 text-sm font-semibold text-[var(--dim)]">
                {filtered.length} ikan ditampilkan
              </p>
              <div className="grid grid-cols-3 gap-2 md:grid-cols-5">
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
            <section className="pb-4" aria-label="Ikan rahasia">
              <h3 className="font-game pb-1 font-bold">Ikan Rahasia Legenda</h3>
              <p className="pb-2 text-xs text-[var(--dim)]">
                Empat ikan ini tidak masuk peluang biasa. Penuhi syarat
                petunjuknya dan lemparan penjamin berikutnya di zona syarat
                pasti ikan itu — minigame tetap dimainkan, dan kalau lepas
                kesempatannya tidak hangus.
              </p>
              <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
                {SECRET_FISH.map((fish) => <FishCard key={fish.id} fish={fish} />)}
              </div>
            </section>
            {ZONES.map((zone) => <ZoneCollection key={zone.id} zone={zone} />)}
          </>
        )}
      </div>
    </div>
  );
}
