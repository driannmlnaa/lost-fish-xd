import {
  useCallback, useEffect, useMemo, useRef, useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { Check, ChevronRight, Gem, Lock, RotateCcw, Sparkles } from "lucide-react";
import {
  SKILL_BRANCHES, SKILLS, skillPrereq, type SkillLayer,
} from "../data/skills";
import {
  PELAYARAN_MIN_RUN, PELAYARAN_MIN_ZONES, respecRefund, skillSpent,
  skillStatus, unlockedCount, type SkillStatus,
} from "../engine/economy";
import { fmt, fmtFull } from "../engine/format";
import {
  SKILL_MAP, clampSkillPan, clampSkillScale, pelayaranTreeUnlocked,
  skillFitScale, skillInitialScale, skillNodePos,
} from "../engine/ux";
import type { GameController } from "../hooks/useGameController";
import { useGameSelector } from "../hooks/useGameStore";
import { GameIcon } from "./GameIcon";
import { PopupCard } from "./PopupCard";
import { BottomSheet, ConfirmDialog } from "./Ui";

/* Pohon skill visual (nomor 82): peta node ikon per cabang
   dihubungkan garis prasyarat, bisa digeser (pan) dan zoom
   (cubit/tombol/roda mouse), ketuk node membuka detail
   efek/biaya/syarat + tombol ambil. Mekanik, biaya, syarat,
   dan efek tidak berubah — hanya tampilannya. Respec 80%
   tetap ada dengan konfirmasi. */

const SKILL_ICONS: Record<string, string> = {
  "tangan-ringan": "hand",
  "senar-lentur": "line",
  "umpan-berani": "bug",
  "raja-tarik": "crown",
  "jadwal-dermaga": "calendar",
  "lempar-otomatis": "bot",
  "mandor-dermaga": "gauge",
  "musim-otomatis": "sparkles",
  "mata-emas": "eye",
  "aroma-langka": "nose",
  "gudang-dingin": "snow",
  "koleksi-hidup": "home",
  "peta-lama": "map",
  "bekal-musim": "gift",
  "dermaga-siap": "dock",
  "pelayaran-cepat": "compass",
  "klaim-otomatis": "check",
  "mandor-abadi": "shield",
  "musim-sendiri": "moon",
  "armada-sendiri": "fleet",
  "mutiara-berat": "pearl",
  "pasang-panjang": "hourglass",
  "arus-emas": "flame",
  "inti-samudra": "atom",
};

/* Warna cabang yang terbaca di tema krem menu lain
   (bukan neon di atas navy lagi). */
const BRANCH_COLORS: Record<SkillLayer, string[]> = {
  musim: ["#0284c7", "#059669", "#d97706"],
  pelayaran: ["#c026d3", "#7c3aed", "#0284c7"],
};

const STATUS_LABEL: Record<SkillStatus, string> = {
  owned: "Sudah dimiliki",
  available: "Tersedia — bisa diambil",
  unaffordable: "Saldo belum cukup",
  "locked-prereq": "Terkunci — ambil node sebelumnya dulu",
  "locked-capstone": "Capstone terkunci cabang lain",
};

type View = { tx: number; ty: number; scale: number };

export function SkillTreeMap({ layer, controller, embedded = false,
  fullscreen = false }: {
  layer: SkillLayer;
  controller: GameController;
  /* true bila di dalam PopupCard "Skill Musim" dari menu
     Talenta: judul popup sudah menyebut namanya, jadi
     judul pohon disembunyikan. */
  embedded?: boolean;
  /* true: layar penuh khusus pohon ini (Skill Musim):
     peta mengisi sisa tinggi layar, teks panjang dan
     deskripsi cabang disembunyikan supaya petanya penuh. */
  fullscreen?: boolean;
}) {
  const currency = layer === "musim" ? "permata" : "mutiara";
  const branches = SKILL_BRANCHES.filter((b) => b.layer === layer);
  const defs = useMemo(
    () => SKILLS.filter((s) => s.layer === layer), [layer]);
  const balance = useGameSelector(
    (s) => (layer === "musim" ? s.gems : s.pearls), 0);
  const spent = useGameSelector((s) => skillSpent(s, layer), 0);
  const ownedCount = useGameSelector(
    (s) => (layer === "musim" ? s.musimSkills : s.pelayaranSkills).length, 0);
  /* Status semua node sebagai satu string: tick koin tidak
     me-render ulang peta, hanya perubahan skill/saldo. */
  const statusKey = useGameSelector(
    (s) => defs.map((d) => skillStatus(s, d)).join(","), "");
  const statuses = useMemo(() => {
    const map = new Map<string, SkillStatus>();
    statusKey.split(",").forEach((status, i) => {
      const def = defs[i];
      if (def) map.set(def.id, status as SkillStatus);
    });
    return map;
  }, [statusKey, defs]);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [view, setView] = useState<View>({ tx: 0, ty: 0, scale: 0.65 });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmRespec, setConfirmRespec] = useState(false);
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const dragRef = useRef<{ moved: number; pinchDist: number }>(
    { moved: 0, pinchDist: 0 });
  const suppressClickRef = useRef(0);

  const fitView = useCallback(() => {
    const el = viewportRef.current;
    if (!el) return;
    /* Lihat semua: seluruh pohon muat lebar DAN tinggi
       viewport (layar penuh bisa lebih lebar dari tinggi). */
    const scale = clampSkillScale(Math.min(
      skillFitScale(el.clientWidth),
      el.clientHeight / SKILL_MAP.height));
    const clamped = clampSkillPan(0, 0, scale, el.clientWidth, el.clientHeight);
    setView({ ...clamped, scale });
  }, []);

  /* Tampilan awal layar penuh: pohon muat UTUH, tidak
     kepotong/offside. Non-layar-penuh: skala besar
     ditengahkan ke kolom tengah. */
  const initialView = useCallback(() => {
    const el = viewportRef.current;
    if (!el) return;
    if (fullscreen) { fitView(); return; }
    const scale = skillInitialScale(el.clientWidth);
    const tx = (el.clientWidth - SKILL_MAP.width * scale) / 2;
    const clamped = clampSkillPan(tx, 0, scale, el.clientWidth, el.clientHeight);
    setView({ ...clamped, scale });
  }, [fullscreen, fitView]);

  useEffect(() => { initialView(); }, [initialView]);

  /* Putar/resize layar: pohon layar penuh tetap muat utuh. */
  useEffect(() => {
    if (!fullscreen) return;
    const onResize = () => fitView();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [fullscreen, fitView]);

  const applyView = useCallback((next: View) => {
    const el = viewportRef.current;
    const scale = clampSkillScale(next.scale);
    if (!el) { setView({ ...next, scale }); return; }
    const clamped = clampSkillPan(
      next.tx, next.ty, scale, el.clientWidth, el.clientHeight);
    setView({ ...clamped, scale });
  }, []);

  const zoomAt = useCallback((factor: number, cx?: number, cy?: number) => {
    const el = viewportRef.current;
    setView((prev) => {
      const scale = clampSkillScale(prev.scale * factor);
      const px = cx ?? (el ? el.clientWidth / 2 : 0);
      const py = cy ?? (el ? el.clientHeight / 2 : 0);
      const ratio = scale / prev.scale;
      const tx = px - (px - prev.tx) * ratio;
      const ty = py - (py - prev.ty) * ratio;
      if (!el) return { tx, ty, scale };
      const clamped = clampSkillPan(tx, ty, scale, el.clientWidth, el.clientHeight);
      return { ...clamped, scale };
    });
  }, []);

  /* Roda mouse zoom tanpa menggulir halaman (desktop).
     Layar penuh tanpa zoom: pohon tampil utuh saja. */
  useEffect(() => {
    const el = viewportRef.current;
    if (!el || fullscreen) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      zoomAt(e.deltaY < 0 ? 1.12 : 0.89,
        e.clientX - rect.left, e.clientY - rect.top);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt, fullscreen]);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    dragRef.current.moved = 0;
    if (pointersRef.current.size === 2) {
      const [a, b] = [...pointersRef.current.values()];
      dragRef.current.pinchDist = a && b
        ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
    }
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const prev = pointersRef.current.get(e.pointerId);
    if (!prev) return;
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 1) {
      dragRef.current.moved += Math.abs(dx) + Math.abs(dy);
      if (dragRef.current.moved > 4) {
        applyView({ ...view, tx: view.tx + dx, ty: view.ty + dy });
      }
    } else if (pointersRef.current.size === 2) {
      const [a, b] = [...pointersRef.current.values()];
      if (!a || !b) return;
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const rect = viewportRef.current?.getBoundingClientRect();
      if (dragRef.current.pinchDist > 0 && rect) {
        zoomAt(dist / dragRef.current.pinchDist,
          (a.x + b.x) / 2 - rect.left, (a.y + b.y) / 2 - rect.top);
      }
      dragRef.current.pinchDist = dist;
      dragRef.current.moved += 10;
    }
  };

  const endPointer = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (dragRef.current.moved > 8) suppressClickRef.current = Date.now();
    pointersRef.current.delete(e.pointerId);
    dragRef.current.pinchDist = 0;
  };

  const selected = defs.find((d) => d.id === selectedId) ?? null;
  const selectedStatus = selected ? statuses.get(selected.id) : undefined;
  const capstones = defs.filter((d) => d.tier === 4);
  const colors = BRANCH_COLORS[layer];

  return (
    <section className={fullscreen
      ? "flex h-full min-h-0 flex-col"
      : embedded ? "" : "pt-5"}
      aria-label={layer === "musim" ? "Pohon skill Musim" : "Pohon skill Pelayaran"}>
      <div className="flex flex-wrap items-center gap-2 pb-1">
        <h3 className={`font-game flex items-center gap-2 text-lg font-bold ${embedded ? "sr-only" : ""}`}>
          {layer === "musim"
            ? <><Gem size={19} className="text-[#0284c7]" /> Pohon Skill Musim</>
            : <><Sparkles size={19} className="text-[#c026d3]" /> Pohon Skill Pelayaran</>}
        </h3>
        <span className="ph-panel-soft ph-btn font-game flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-base font-bold ring-1 ring-[var(--border)]"
          role="status"
          aria-label={`Saldo ${fmt(balance)} ${currency}`}>
          {layer === "musim"
            ? <Gem size={18} className="text-[#0284c7]" aria-hidden="true" />
            : <Sparkles size={18} className="text-[#c026d3]" aria-hidden="true" />}
          {fmt(balance)}
        </span>
        {spent > 0 && (
          <button type="button" onClick={() => setConfirmRespec(true)}
            aria-label={`Respec skill ${layer === "musim" ? "Musim" : "Pelayaran"}, kembali ${respecRefund(spent)} dari ${spent} ${currency}`}
            className="font-game ml-auto flex min-h-11 items-center gap-1.5 ph-panel-soft ph-btn rounded-full px-3.5 py-1.5 text-sm font-bold ring-1 ring-[var(--border)]">
            <RotateCcw size={15} /> Respec 80%
          </button>
        )}
      </div>
      {!fullscreen && (
        <p className="pb-2 text-sm text-[var(--dim)]">
          {layer === "musim"
            ? "Dibeli dengan permata. Permata yang dibelanjakan tidak lagi memberi +4% pasif, jadi menahan vs membelanjakan adalah pilihan. Skill Musim hilang saat Pelayaran."
            : "Dibeli dengan mutiara dan permanen melewati Pelayaran berikutnya. Mutiara terbelanja tetap memberi pengali."}
          {" "}Geser peta, cubit buat zoom, ketuk node buat detailnya.
          Capstone satu cabang mengunci capstone cabang lain.
        </p>
      )}

      <div ref={viewportRef}
        className={`skill-map-viewport relative overflow-hidden rounded-3xl border-2 border-[#7ea6e8] shadow-[inset_0_2px_0_#ffffff,0_4px_0_rgba(70,83,138,0.25)] ${fullscreen ? "min-h-0 flex-1" : embedded ? "h-[min(380px,50dvh)]" : "h-[min(420px,62dvh)] md:h-[460px]"}`}
        style={{
          background: "linear-gradient(180deg,#fffdf4 0%,#fff6e3 70%,#ffefcf 100%)",
          cursor: fullscreen ? "default" : undefined,
        }}
        role="application"
        aria-label={fullscreen
          ? `Peta pohon skill ${layer === "musim" ? "Musim" : "Pelayaran"} tampil utuh, ketuk node untuk detail`
          : `Peta pohon skill ${layer === "musim" ? "Musim" : "Pelayaran"}: geser untuk menggeser, cubit untuk zoom, ketuk node untuk detail`}
        onPointerDown={fullscreen ? undefined : onPointerDown}
        onPointerMove={fullscreen ? undefined : onPointerMove}
        onPointerUp={fullscreen ? undefined : endPointer}
        onPointerCancel={fullscreen ? undefined : endPointer}
        onDoubleClick={fullscreen
          ? undefined
          : () => zoomAt(view.scale < 1 ? 1.6 : 0.62)}>
        <div className="absolute left-0 top-0"
          style={{
            width: SKILL_MAP.width, height: SKILL_MAP.height,
            transform: `translate(${view.tx}px, ${view.ty}px) scale(${view.scale})`,
            transformOrigin: "0 0",
          }}>
          <svg width={SKILL_MAP.width} height={SKILL_MAP.height}
            className="absolute left-0 top-0" aria-hidden="true">
            {/* Jalur cabang */}
            {branches.map((branch, i) => (
              <g key={branch.id}>
                <rect x={6 + i * 144} y={8} width={132} height={SKILL_MAP.height - 16}
                  rx={24} fill={colors[i]} opacity={0.1} />
                <text x={72 + i * 144} y={34} textAnchor="middle"
                  fill={colors[i]} fontSize={16} fontWeight={700}
                  fontFamily="Fredoka, system-ui, sans-serif">
                  {branch.name}
                </text>
              </g>
            ))}
            {/* Garis prasyarat */}
            {defs.map((def) => {
              const prereq = skillPrereq(def);
              if (!prereq) return null;
              const a = skillNodePos(prereq);
              const b = skillNodePos(def);
              const fromStatus = statuses.get(prereq.id);
              const toStatus = statuses.get(def.id);
              const active = fromStatus === "owned" && toStatus === "owned";
              const ready = fromStatus === "owned" && toStatus !== "owned";
              /* Garis tidak menembus label (Giliran A): mulai
                 di bawah label node asal (lingkaran + nama +
                 biaya) dan berhenti di tepi lingkaran tujuan. */
              const dx = b.x - a.x;
              const dy = b.y - a.y;
              const len = Math.hypot(dx, dy) || 1;
              const startOff = a.r + 44;
              const endOff = b.r + 5;
              return (
                <line key={`line-${def.id}`}
                  x1={a.x + (dx / len) * startOff}
                  y1={a.y + (dy / len) * startOff}
                  x2={b.x - (dx / len) * endOff}
                  y2={b.y - (dy / len) * endOff}
                  stroke={active ? "#16a34a" : ready ? "#f59e0b" : "#b9c6ee"}
                  strokeWidth={active || ready ? 6 : 4}
                  strokeLinecap="round"
                  strokeDasharray={ready ? "2 10" : undefined}
                  opacity={active ? 0.9 : ready ? 0.95 : 0.8} />
              );
            })}
            {/* Capstone saling mengunci: garis putus-putus merah */}
            {capstones.map((cap, i) => {
              const next = capstones[i + 1];
              if (!next) return null;
              const a = skillNodePos(cap);
              const b = skillNodePos(next);
              const locked = statuses.get(cap.id) === "locked-capstone" ||
                statuses.get(next.id) === "locked-capstone";
              return (
                <g key={`cap-${cap.id}`}>
                  <line x1={a.x} y1={a.y} x2={b.x} y2={b.y}
                    stroke="#ef4444" strokeWidth={locked ? 4 : 3}
                    strokeDasharray="8 8" opacity={locked ? 0.85 : 0.4} />
                  <circle cx={(a.x + b.x) / 2} cy={(a.y + b.y) / 2} r={13}
                    fill="#fff1f2" stroke="#fca5a5" strokeWidth={2}
                    opacity={locked ? 1 : 0.7} />
                  <g transform={`translate(${(a.x + b.x) / 2 - 6} ${(a.y + b.y) / 2 - 6})`}
                    stroke="#dc2626" strokeWidth={1.8} fill="none"
                    strokeLinecap="round" opacity={locked ? 1 : 0.55}>
                    <rect x={1.5} y={5} width={9} height={7} rx={1.5} />
                    <path d="M3.5 5V3.8a2.5 2.5 0 0 1 5 0V5" />
                  </g>
                </g>
              );
            })}
          </svg>

          {defs.map((def) => {
            const pos = skillNodePos(def);
            const status = statuses.get(def.id) ?? "locked-prereq";
            const col = Math.max(0, branches.findIndex((b) => b.id === def.branch));
            const color = colors[col] ?? "#0284c7";
            const owned = status === "owned";
            const available = status === "available";
            const lockedCap = status === "locked-capstone";
            return (
              <button key={def.id} type="button"
                onClick={() => {
                  if (Date.now() - suppressClickRef.current < 250) return;
                  setSelectedId(def.id);
                }}
                aria-label={`Skill ${def.name}, tingkat ${def.tier}${def.tier === 4 ? " capstone" : ""}, ${STATUS_LABEL[status]}, biaya ${def.cost} ${currency}. Ketuk untuk detail.`}
                className="absolute flex flex-col items-center"
                style={{
                  left: pos.x, top: pos.y,
                  width: 120,
                  transform: `translate(-50%, ${-pos.r}px)`,
                }}>
                <span
                  className={`relative grid place-items-center rounded-full ${
                    available ? "anim-skill-available" : ""}`}
                  style={{
                    width: pos.r * 2, height: pos.r * 2,
                    background: owned
                      ? color
                      : available
                        ? "#fffbeb"
                        : lockedCap
                          ? "#fff1f2"
                          : status === "locked-prereq"
                            ? "#eef2ff"
                            : "#ffffff",
                    color: owned
                      ? "#ffffff"
                      : available
                        ? "#d97706"
                        : lockedCap
                          ? "#dc2626"
                          : status === "locked-prereq"
                            ? "#7c89b8"
                            : color,
                    boxShadow: owned
                      ? `0 0 0 3px #ffffff, 0 0 0 5px ${color}, 0 4px 0 rgba(70,83,138,0.25)`
                      : available
                        ? "0 0 0 3px #f59e0b, 0 4px 0 rgba(70,83,138,0.25)"
                        : lockedCap
                          ? "0 0 0 3px #fca5a5, 0 4px 0 rgba(70,83,138,0.2)"
                          : status === "locked-prereq"
                            ? "0 0 0 2px #b9c6ee, 0 4px 0 rgba(70,83,138,0.18)"
                            : `0 0 0 2.5px ${color}, 0 4px 0 rgba(70,83,138,0.25)`,
                    border: lockedCap ? "2px dashed #f87171" : undefined,
                  }}>
                  <GameIcon name={SKILL_ICONS[def.id] ?? "sparkles"}
                    size={def.tier === 4 ? 34 : 30} />
                  {owned && (
                    <span className="absolute -right-1 -top-1 grid h-6 w-6 place-items-center rounded-full bg-emerald-500 text-white ring-2 ring-white">
                      <Check size={15} strokeWidth={3.2} />
                    </span>
                  )}
                  {(status === "locked-prereq" || lockedCap) && (
                    <span className={`absolute -right-1 -top-1 grid h-6 w-6 place-items-center rounded-full ring-2 ring-white ${
                      lockedCap ? "bg-red-500 text-white" : "bg-[#8fa3e8] text-white"}`}>
                      <Lock size={13} />
                    </span>
                  )}
                </span>
                <span className="mt-1.5 flex min-h-[42px] w-full flex-col items-center justify-center rounded-xl px-1 py-0.5"
                  style={{
                    background: "rgba(255,255,255,0.94)",
                    boxShadow: "inset 0 0 0 1.5px #dbe4fb, 0 2px 0 rgba(70,83,138,0.18)",
                  }}>
                  <span className={`font-game text-center text-[15px] font-bold leading-tight ${
                    available ? "text-[#b45309]" : "text-[#1b2250]"}`}>
                    {def.name}
                  </span>
                  <span className="text-[13px] font-bold leading-tight text-[#46538a]">
                    {owned ? "Dimiliki"
                      : lockedCap ? "TERKUNCI"
                      : `${def.cost} ${currency}`}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

      </div>

      {!fullscreen && (
        <div className="grid gap-1 pt-2 text-xs text-[var(--dim)] sm:grid-cols-3">
          {branches.map((branch, i) => (
            <p key={branch.id}>
              <b style={{ color: colors[i] }}>{branch.name}:</b> {branch.desc}
            </p>
          ))}
        </div>
      )}

      {selected && selectedStatus && (
        <BottomSheet
          title={`${selected.name}${selected.tier === 4 ? " • Capstone" : ""}`}
          onClose={() => setSelectedId(null)}>
          <div className="flex items-start gap-3">
            <span className="grid h-16 w-16 shrink-0 place-items-center ph-panel-soft ph-btn rounded-full text-[#d97706] ring-2 ring-[#f59e0b]/70">
              <GameIcon name={SKILL_ICONS[selected.id] ?? "sparkles"} size={32} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold">
                Cabang {branches.find((b) => b.id === selected.branch)?.name}
                {" "}• Tingkat {selected.tier}
              </p>
              <p className="pt-0.5 text-sm leading-relaxed text-[var(--dim)]">
                {selected.desc}
              </p>
            </div>
          </div>
          <div className="grid gap-1.5 pt-3 text-sm">
            <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
              <span className="text-[var(--dim)]">Biaya</span>
              <b>{selected.cost} {currency} (saldo {fmt(balance)})</b>
            </p>
            <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
              <span className="text-[var(--dim)]">Status</span>
              <b>{STATUS_LABEL[selectedStatus]}</b>
            </p>
            {skillPrereq(selected) && (
              <p className="flex justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2">
                <span className="text-[var(--dim)]">Syarat node sebelumnya</span>
                <b>{skillPrereq(selected)!.name}</b>
              </p>
            )}
            {selected.tier === 4 && (
              <p className="rounded-2xl bg-red-500/10 px-3 py-2 text-[#b91c1c] ring-1 ring-red-400/40">
                Capstone saling mengunci: mengambil ini mengunci capstone
                dua cabang lain sampai kamu respec.
              </p>
            )}
            {selectedStatus === "unaffordable" && (
              <p className="text-sm text-[var(--dim)]">
                Kurang {fmtFull(selected.cost - balance)} {currency} lagi.
                {layer === "musim"
                  ? " Permata datang dari Pindah Musim, misi, dan bos pertama tiap zona."
                  : " Mutiara datang dari Pelayaran."}
              </p>
            )}
          </div>
          {selectedStatus === "available" ? (
            <button type="button"
              onClick={() => controller.buySkill(selected.id)}
              aria-label={`Ambil skill ${selected.name} seharga ${selected.cost} ${currency}`}
              className="font-game mt-4 min-h-11 w-full rounded-full btn-sambal px-5 py-3 text-lg font-bold">
              Ambil Skill • {selected.cost} {currency}
            </button>
          ) : (
            <button type="button" disabled
              aria-label={`Skill ${selected.name}: ${STATUS_LABEL[selectedStatus]}`}
              className="font-game mt-4 min-h-11 w-full cursor-not-allowed rounded-full bg-black/25 px-5 py-3 text-lg font-bold text-[var(--dim)]">
              {STATUS_LABEL[selectedStatus]}
            </button>
          )}
        </BottomSheet>
      )}

      {confirmRespec && spent > 0 && (
        <ConfirmDialog
          title={`Respec skill ${layer === "musim" ? "Musim" : "Pelayaran"}?`}
          body={(
            <>
              <p>
                Semua {ownedCount} skill {layer === "musim" ? "Musim" : "Pelayaran"} dilepas,
                termasuk capstone yang sedang mengunci cabang lain.
              </p>
              <p className="pt-2">
                <b className="text-[var(--text)]">Kembali:</b> {respecRefund(spent)} dari {spent} {currency} (80%).
                {" "}<b className="text-[var(--text)]">Hangus:</b> {spent - respecRefund(spent)} {currency} (20%).
              </p>
              <p className="pt-2">Progres lain (koin, zona, koleksi, pet) tidak berubah.</p>
            </>
          )}
          confirmLabel="Ya, respec 80%"
          onCancel={() => setConfirmRespec(false)}
          onConfirm={() => {
            setConfirmRespec(false);
            setSelectedId(null);
            controller.respec(layer);
          }}
        />
      )}
    </section>
  );
}

/* Pohon Pelayaran sebelum Pelayaran pertama (Giliran A):
   satu petunjuk cara membukanya, bukan 12 node yang belum
   bisa dibeli. Syaratnya dibaca dari engine yang sama dengan
   kartu Pelayaran (zona >= 8, run >= 1 Sx di balance.ts). */
function PelayaranTreeLocked() {
  const notation = useGameSelector((s) => s.notation, "suffix");
  const zones = useGameSelector((s) => unlockedCount(s), 1);
  const runEarned = useGameSelector((s) => s.runEarned, 0);
  return (
    <section aria-label="Pohon skill Pelayaran belum terbuka">
      <h3 className="font-game flex items-center gap-2 text-lg font-bold">
        <Sparkles size={19} className="text-[#c026d3]" /> Pohon Skill Pelayaran
        <span className="flex items-center gap-1 ph-panel-soft ph-btn rounded-full px-2.5 py-1 text-xs font-bold ring-1 ring-[var(--border)]">
          <Lock size={13} /> Belum terbuka
        </span>
      </h3>
      <p className="pt-1.5 text-sm leading-relaxed text-[var(--dim)]">
        Terbuka sesudah Pelayaran pertamamu: buka {PELAYARAN_MIN_ZONES} zona
        (sekarang {zones}/{PELAYARAN_MIN_ZONES}) dan hasilkan{" "}
        {fmt(PELAYARAN_MIN_RUN, notation)} koin musim ini
        (sekarang {fmt(runEarned, notation)}), lalu ketuk{" "}
        <b className="text-[var(--text)]">Berlayar</b> di kartu Pelayaran
        di atas. Mutiara dari sana yang dipakai membeli node di pohon ini.
      </p>
    </section>
  );
}

/* Tombol masuk satu pohon skill: tiap pohon (Musim dan
   Pelayaran) punya popup layar penuhnya sendiri, jadi di
   menu Misi hanya tombolnya yang tampil, bukan dua peta
   bertumpuk. */
function SkillTreeButton({ layer, onOpen }: {
  layer: SkillLayer; onOpen: () => void;
}) {
  const musim = layer === "musim";
  const balance = useGameSelector(
    (s) => (musim ? s.gems : s.pearls), 0);
  const owned = useGameSelector(
    (s) => (musim ? s.musimSkills : s.pelayaranSkills).length, 0);
  const available = useGameSelector(
    (s) => SKILLS.filter((def) =>
      def.layer === layer && skillStatus(s, def) === "available").length, 0);
  const branches = SKILL_BRANCHES.filter((b) => b.layer === layer);
  const name = musim ? "Skill Musim" : "Skill Pelayaran";
  const currency = musim ? "permata" : "mutiara";
  return (
    <button type="button" onClick={onOpen}
      aria-label={`Buka ${name} layar penuh, pohon skill ${branches.map((b) => b.name).join(", ")}. Saldo ${fmt(balance)} ${currency}, ${owned} dari 12 node dimiliki${available > 0 ? `, ${available} skill bisa diambil sekarang` : ""}.`}
      className="ph-panel flex w-full items-center gap-2.5 rounded-3xl p-3 text-left ring-1 ring-[var(--border)]">
      <span className="ph-panel-soft grid h-12 w-12 shrink-0 place-items-center rounded-2xl ring-1 ring-[var(--border)]"
        style={{ color: musim ? "#0284c7" : "#c026d3" }} aria-hidden="true">
        <GameIcon name="skill-tree" size={32} strokeWidth={2.3} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="font-game flex flex-wrap items-center gap-2 text-[17px] font-bold leading-tight">
          {name}
          {available > 0 && (
            <span className="rounded-full bg-[#ffc93c] px-2 py-0.5 text-[11px] font-bold leading-tight text-[#5c3d00]">
              {available} bisa diambil
            </span>
          )}
        </span>
        <span className="block text-[12px] leading-snug text-[var(--dim)]">
          {branches.map((b) => b.name).join(" • ")}
        </span>
        <span className="block text-[12px] font-semibold leading-snug">
          {owned}/12 node dimiliki • dibeli pakai {currency}
        </span>
      </span>
      <span className="font-game ph-panel-soft flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1.5 text-sm font-bold ring-1 ring-[var(--border)]"
        aria-hidden="true">
        {musim
          ? <Gem size={16} style={{ color: "#0284c7" }} />
          : <Sparkles size={16} style={{ color: "#c026d3" }} />}
        {fmt(balance)}
      </span>
      <ChevronRight size={22} className="shrink-0 text-[var(--dim)]"
        aria-hidden="true" />
    </button>
  );
}

export function SkillTrees({ controller }: { controller: GameController }) {
  const pelayaranOpen = useGameSelector(
    (s) => pelayaranTreeUnlocked(s), false);
  const [openLayer, setOpenLayer] = useState<SkillLayer | null>(null);
  return (
    <section className="grid gap-2.5 pt-5" aria-label="Pohon skill">
      <SkillTreeButton layer="musim"
        onOpen={() => setOpenLayer("musim")} />
      {pelayaranOpen
        ? <SkillTreeButton layer="pelayaran"
            onOpen={() => setOpenLayer("pelayaran")} />
        : <PelayaranTreeLocked />}
      {openLayer && (
        <PopupCard
          title={openLayer === "musim" ? "Skill Musim" : "Skill Pelayaran"}
          fullscreen zClass="z-[58]"
          onClose={() => setOpenLayer(null)}>
          <SkillTreeMap layer={openLayer} controller={controller}
            embedded fullscreen />
        </PopupCard>
      )}
    </section>
  );
}
