import { useState } from "react";
import {
  Anchor, Backpack, Compass, Fish, Lock, Sailboat,
} from "lucide-react";
import { GH, type BaitId } from "../data/balance";
import { BAITS } from "../data/baits";
import {
  EXPEDITION_FISH, EXPEDITION_ROUTES, EXPEDITION_SUPPLIES,
  expeditionNodeOptions, expeditionRouteById,
  expeditionWeeklyCondition,
  type ExpeditionRouteId, type ExpeditionSupplyId,
} from "../data/expedition";
import { expeditionUnlocked } from "../engine/expedition";
import { fmt, fmtFull } from "../engine/format";
import type { ExpeditionState } from "../engine/types";
import type { GameController } from "../hooks/useGameController";
import { useGameSelector } from "../hooks/useGameStore";
import { FishShape } from "./FishShape";
import { BottomSheet } from "./Ui";

/* Ekspedisi Akhir Langit (Giliran H): endgame sesudah zona 16.
   Keputusan sebelum berangkat (rute, umpan, 2 perlengkapan)
   dan di tiap simpul bercabang (aman lawan berisiko), bekal
   terbatas, hadiah ber-cap dan menyusut sesudah perjalanan
   penuh harian. Gagal/mundur tidak mengurangi progres utama. */

const BAIT_EXPEDITION_DESC: Record<BaitId, string> = {
  dasar: "Seimbang, tanpa bonus dan tanpa kekurangan.",
  kilat: "Hasil +12%, risiko bekal sedikit naik, ikan khas lebih jarang.",
  aroma: "Ikan khas jauh lebih sering, hasil −5%.",
  tenang: "Risiko bekal jauh turun, hasil −5%. Buat perjalanan santai.",
};

/* Kartu jurnal luar hanya gambar/siluet, nama atau ???, rute,
   jumlah tertangkap, dan rekor singkat; deskripsi ikan hanya
   tampil di detail sesudah kartu diklik, sama seperti Koleksi. */
function JournalFishCard({ fish, record }: {
  fish: (typeof EXPEDITION_FISH)[number];
  record: ExpeditionState["fish"][string] | undefined;
}) {
  const [detail, setDetail] = useState(false);
  const route = expeditionRouteById(fish.routeId);
  return (
    <>
      <button type="button" onClick={() => setDetail(true)}
        aria-label={record
          ? `Detail ${fish.name}, tertangkap ${record.count} kali`
          : "Ikan khas ekspedisi belum didapat"}
        className="ph-panel-soft min-h-11 rounded-2xl p-2.5 text-center ring-1 ring-[var(--border)]">
        <span className="flex justify-center" aria-hidden="true">
          <FishShape
            color={record ? fish.color : "#334155"}
            shape={fish.shape} speciesId={fish.id} size={64} />
        </span>
        <span className="font-game block pt-1 text-sm font-bold leading-tight">
          {record ? fish.name : "???"}
        </span>
        <span className="block text-[11px] text-[var(--dim)]">
          {route?.name}
          {record
            ? ` • ×${fmtFull(record.count)} tertangkap`
            : " • belum dapat"}
        </span>
        {record && (
          <span className="block pt-0.5 text-[11px] font-semibold text-[#7ef0c1]">
            Rekor {record.bestWeightKg.toFixed(1).replace(".", ",")} kg
          </span>
        )}
      </button>
      {detail && (
        <BottomSheet title={record ? fish.name : "Ikan belum didapat"}
          onClose={() => setDetail(false)}>
          <div className="flex flex-col items-center text-center">
            <div aria-hidden="true">
              <FishShape
                color={record ? fish.color : "#334155"}
                shape={fish.shape} speciesId={fish.id} size={130} />
            </div>
            {route && (
              <p className="pt-1 text-sm font-semibold text-[var(--dim)]">
                Rute: {route.name}
              </p>
            )}
          </div>
          <div className="grid gap-2 pt-3 text-sm">
            {record ? (
              <>
                <section aria-label={`Deskripsi ${fish.name}`}
                  className="rounded-2xl bg-black/25 px-3 py-2.5">
                  <p className="leading-relaxed">{fish.desc}</p>
                </section>
                <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
                  <span className="text-[var(--dim)]">Tertangkap</span>
                  <b>×{fmtFull(record.count)}</b>
                </p>
                <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
                  <span className="text-[var(--dim)]">Rekor terberat</span>
                  <b>{record.bestWeightKg.toFixed(1).replace(".", ",")} kg</b>
                </p>
              </>
            ) : (
              <section aria-label="Petunjuk ikan ekspedisi belum tertangkap"
                className="rounded-2xl bg-black/25 px-3 py-2.5">
                <p className="leading-relaxed">
                  Selam di karang rute {route?.name ?? "ini"} buat
                  menemukannya. Nama dan deskripsinya tetap rahasia
                  sampai pertama kali tertangkap.
                </p>
              </section>
            )}
          </div>
        </BottomSheet>
      )}
    </>
  );
}

function Journal({ expedition }: { expedition: ExpeditionState }) {
  const caught = EXPEDITION_FISH.filter(
    (f) => (expedition.fish[f.id]?.count ?? 0) > 0).length;
  return (
    <div className="pt-3">
      <p className="font-game text-sm font-bold">
        Jurnal Ikan Ekspedisi • {caught}/{EXPEDITION_FISH.length}
      </p>
      <p className="pb-2 text-xs text-[var(--dim)]">
        Ikan khas ekspedisi tercatat di jurnal ini, terpisah dari
        koleksi 100 ikan zona supaya koleksi zonamu tidak bolong
        lagi. Rekor berat dan jumlah tangkapan tetap dicatat.
      </p>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
        {EXPEDITION_FISH.map((fish) => (
          <JournalFishCard key={fish.id} fish={fish}
            record={expedition.fish[fish.id]} />
        ))}
      </div>
    </div>
  );
}

export function ExpeditionPanel({ controller }: {
  controller: GameController;
}) {
  const notation = useGameSelector((s) => s.notation, "suffix");
  const unlocked = useGameSelector((s) => expeditionUnlocked(s), false);
  const weeklyKey = useGameSelector((s) => s.missions.weeklyKey, "");
  const expeditionJson = useGameSelector(
    (s) => JSON.stringify(s.expedition), "");
  const expedition = expeditionJson
    ? JSON.parse(expeditionJson) as ExpeditionState : null;
  const [routeId, setRouteId] = useState<ExpeditionRouteId>("karang");
  const [baitId, setBaitId] = useState<BaitId>("dasar");
  const [supplies, setSupplies] = useState<ExpeditionSupplyId[]>([]);
  if (!expedition) return null;
  const condition = expeditionWeeklyCondition(weeklyKey || "awal");
  const active = expedition.active;
  const options = active
    ? expeditionNodeOptions(active.seed, active.step, GH.expedition.steps)
    : null;

  const toggleSupply = (id: ExpeditionSupplyId) => {
    setSupplies((prev) => prev.includes(id)
      ? prev.filter((x) => x !== id)
      : prev.length >= GH.expedition.supplyPicks
        ? [...prev.slice(1), id]
        : [...prev, id]);
  };

  return (
    <section className="mt-5 ph-panel rounded-3xl p-4 ring-1 ring-[var(--border)]"
      aria-label="Ekspedisi Akhir Langit">
      <h3 className="font-game flex items-center gap-2 text-lg font-bold">
        <Compass size={19} className="text-[#4cc9f0]" />
        Ekspedisi Akhir Langit
      </h3>
      {!unlocked ? (
        <>
          <p className="flex items-start gap-2 pt-1 text-sm text-[var(--dim)]">
            <Lock size={16} className="mt-0.5 shrink-0" />
            <span>
              Endgame sesudah zona {GH.expedition.unlockZone} (Inti
              Samudra Semesta) pernah terbuka — bukan zona angka
              lebih besar, tetapi perjalanan {GH.expedition.steps}{" "}
              langkah bercabang dengan bekal terbatas, rute, umpan,
              dan perlengkapan pilihanmu, plus 6 ikan khas yang
              hanya ada di ekspedisi. Sekali terbuka, tidak terkunci
              lagi oleh Pindah Musim atau Pelayaran.
            </span>
          </p>
          <Journal expedition={expedition} />
        </>
      ) : active && options ? (
        <>
          <p className="pt-1 text-sm text-[var(--dim)]">
            {expeditionRouteById(active.routeId)?.name} • langkah{" "}
            {Math.min(active.step + 1, GH.expedition.steps)}/
            {GH.expedition.steps} • bekal {active.bekal} • hasil
            terkumpul {fmt(active.haulCoins, notation)} koin
            (cap perjalanan {fmt(active.capCoins, notation)}).
            Pilih satu simpul, lalu keputusannya.
          </p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/30"
            role="progressbar" aria-label="Progres langkah ekspedisi"
            aria-valuemin={0} aria-valuemax={GH.expedition.steps}
            aria-valuenow={active.step}>
            <div className="h-full rounded-full bg-[#4cc9f0]"
              style={{
                width: `${(active.step / GH.expedition.steps) * 100}%`,
              }} />
          </div>
          <div className="grid gap-2 pt-3 md:grid-cols-2">
            {options.map((node, optionIndex) => (
              <div key={`${node.id}-${optionIndex}`}
                className="ph-panel-soft rounded-2xl p-3 ring-1 ring-[var(--border)]">
                <p className="font-game font-bold">{node.name}</p>
                <p className="pb-2 text-xs leading-snug text-[var(--dim)]">
                  {node.desc}
                </p>
                <div className="grid gap-1.5">
                  {node.choices.map((choice) => (
                    <button key={choice.id} type="button"
                      onClick={() => controller.chooseExpedition(
                        optionIndex, choice.id)}
                      aria-label={`${node.name}: ${choice.label}. ${choice.desc}`}
                      className="min-h-11 ph-panel rounded-xl px-3 py-2 text-left ring-1 ring-[var(--border)]">
                      <span className="font-game block text-sm font-bold">
                        {choice.label}
                      </span>
                      <span className="block text-[11px] leading-snug text-[var(--dim)]">
                        {choice.desc}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          {active.log.length > 0 && (
            <ul className="pt-3 text-xs leading-relaxed text-[var(--dim)]">
              {active.log.slice(-4).map((line, i) => (
                <li key={`${i}-${line}`}>• {line}</li>
              ))}
            </ul>
          )}
          <button type="button" onClick={controller.abandonExpedition}
            aria-label="Mundur dari ekspedisi dan pulang membawa hasil terkumpul"
            className="font-game mt-3 flex min-h-11 items-center gap-2 ph-panel-soft ph-btn rounded-full px-4 py-2 text-sm font-bold ring-1 ring-[var(--border)]">
            <Anchor size={16} /> Mundur & pulang bawa hasil
          </button>
          <Journal expedition={expedition} />
        </>
      ) : (
        <>
          <p className="pt-1 text-sm text-[var(--dim)]">
            Perjalanan {GH.expedition.steps} langkah bercabang
            dengan bekal terbatas. Hadiah koin satu perjalanan
            dibatasi {String(GH.expedition.capFracLifetime * 100).replace(".", ",")}%
            koin seumur hidupmu; {GH.expedition.fullRunsPerDay}{" "}
            perjalanan pertama tiap hari penuh, sesudahnya
            menyusut. Gagal karena bekal habis tetap membawa
            pulang sebagian hasil dan ikan khas yang sudah
            didapat — progres utamamu tidak pernah berkurang.
          </p>
          <p className="pt-1 text-xs font-semibold text-[#4cc9f0]">
            Kondisi minggu ini — {condition.name}: {condition.desc}
          </p>
          {expedition.lastResult && (
            <p className="pt-1 text-xs text-[var(--dim)]">
              Perjalanan terakhir: {expedition.lastResult}
            </p>
          )}
          <p className="font-game pb-1.5 pt-3 text-sm font-bold">
            1. Pilih rute
          </p>
          <div className="grid gap-2 md:grid-cols-3" role="group"
            aria-label="Pilih rute ekspedisi">
            {EXPEDITION_ROUTES.map((route) => (
              <button key={route.id} type="button"
                aria-pressed={routeId === route.id}
                aria-label={`Rute ${route.name}: ${route.desc}`}
                onClick={() => setRouteId(route.id)}
                className={`min-h-11 rounded-2xl p-3 text-left ring-1 ${
                  routeId === route.id
                    ? "ph-nav-active ring-[#ffc93c]"
                    : "ph-panel-soft ring-[var(--border)]"}`}>
                <span className="font-game flex items-center gap-1.5 font-bold">
                  <Sailboat size={16} /> {route.name}
                  {condition.routeId === route.id && (
                    <span className="rounded-full bg-[#4cc9f0] px-1.5 py-0.5 text-[10px] font-bold text-[#083344]">
                      +25% minggu ini
                    </span>
                  )}
                </span>
                <span className="block pt-0.5 text-[11px] leading-snug opacity-85">
                  {route.desc}
                </span>
              </button>
            ))}
          </div>
          <p className="font-game pb-1.5 pt-3 text-sm font-bold">
            2. Pilih umpan perjalanan (terbatas satu jenis)
          </p>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4"
            role="group" aria-label="Pilih umpan ekspedisi">
            {BAITS.map((bait) => (
              <button key={bait.id} type="button"
                aria-pressed={baitId === bait.id}
                aria-label={`Umpan ekspedisi ${bait.name}: ${BAIT_EXPEDITION_DESC[bait.id]}`}
                onClick={() => setBaitId(bait.id)}
                className={`min-h-11 rounded-2xl p-2.5 text-left ring-1 ${
                  baitId === bait.id
                    ? "ph-nav-active ring-[#ffc93c]"
                    : "ph-panel-soft ring-[var(--border)]"}`}>
                <span className="font-game flex items-center gap-1.5 text-sm font-bold">
                  <Fish size={15} /> {bait.short}
                </span>
                <span className="block pt-0.5 text-[11px] leading-snug opacity-85">
                  {BAIT_EXPEDITION_DESC[bait.id]}
                </span>
              </button>
            ))}
          </div>
          <p className="font-game pb-1.5 pt-3 text-sm font-bold">
            3. Pilih {GH.expedition.supplyPicks} perlengkapan
            ({supplies.length}/{GH.expedition.supplyPicks} terpilih)
          </p>
          <div className="grid gap-2 md:grid-cols-2" role="group"
            aria-label="Pilih perlengkapan ekspedisi">
            {EXPEDITION_SUPPLIES.map((supply) => (
              <button key={supply.id} type="button"
                aria-pressed={supplies.includes(supply.id)}
                aria-label={`Perlengkapan ${supply.name}: ${supply.desc}`}
                onClick={() => toggleSupply(supply.id)}
                className={`min-h-11 rounded-2xl p-3 text-left ring-1 ${
                  supplies.includes(supply.id)
                    ? "ph-nav-active ring-[#ffc93c]"
                    : "ph-panel-soft ring-[var(--border)]"}`}>
                <span className="font-game flex items-center gap-1.5 text-sm font-bold">
                  <Backpack size={15} /> {supply.name}
                </span>
                <span className="block pt-0.5 text-[11px] leading-snug opacity-85">
                  {supply.desc}
                </span>
              </button>
            ))}
          </div>
          <button type="button"
            disabled={supplies.length !== GH.expedition.supplyPicks}
            onClick={() => controller.startExpedition(
              routeId, baitId, supplies)}
            aria-label={supplies.length === GH.expedition.supplyPicks
              ? `Berangkat ekspedisi rute ${expeditionRouteById(routeId)?.name}`
              : `Pilih ${GH.expedition.supplyPicks} perlengkapan dulu sebelum berangkat`}
            className={`font-game mt-3 flex min-h-11 items-center gap-2 rounded-full px-5 py-2.5 font-bold ${
              supplies.length === GH.expedition.supplyPicks
                ? "ph-nav-active"
                : "cursor-not-allowed bg-[var(--surface2)] text-[var(--dim)] ring-1 ring-[var(--border)]"}`}>
            <Compass size={17} />
            {supplies.length === GH.expedition.supplyPicks
              ? `Berangkat ke ${expeditionRouteById(routeId)?.name}`
              : `Pilih ${GH.expedition.supplyPicks} perlengkapan dulu`}
          </button>
          <p className="pt-2 text-xs text-[var(--dim)]">
            Statistik: {fmtFull(expedition.totalRuns)} perjalanan,{" "}
            {fmtFull(expedition.completedRuns)} selesai,{" "}
            {fmtFull(expedition.failedRuns)} kehabisan bekal.
            Perjalanan bisa diulang kapan pun dengan susunan
            simpul berbeda; tidak ada hukuman karena absen.
          </p>
          <Journal expedition={expedition} />
        </>
      )}
    </section>
  );
}
