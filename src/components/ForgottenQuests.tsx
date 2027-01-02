import { Check, Lock, Sparkles } from "lucide-react";
import { FORGOTTEN_PNG } from "../data/forgottenArt";
import { FORGOTTEN_QUESTS } from "../data/forgottenQuests";
import {
  questCompleted, questReady, questRequirements, questRevealed,
  questUnlocked,
} from "../engine/forgotten";
import type { GameController } from "../hooks/useGameController";
import { useGameSelector } from "../hooks/useGameStore";

/* Tab Forgotten di popup Misi: 4 misi NPC berurutan.
   Syarat semua wajib, klaim umpan khusus mengonsumsi ikan
   serahan, lemparan manual berikutnya di zona quest adalah
   cast penentu minigame ekstrem; gagal/mundur = umpan
   hancur + misi reset. Misi selesai bisa diulang buat
   salinan ikan serahan misi berikutnya.
   Gambar ikannya PNG Forgotten kiriman Andrian yang sama
   dengan Fish Index (data/forgottenArt) di tile hitam-abu,
   bukan gambar kode. Sebelum pemain mencapai zona misi
   itu (10/12/14/16), gambar + nama ikan/NPC (termasuk
   nama umpan yang membocorkannya) ditampilkan sebagai
   ??? saja; sesudah sampai zonanya baru terbuka. */

export function ForgottenQuests({ controller }: {
  controller: GameController;
}) {
  const state = useGameSelector((s) => s, null);
  if (!state) return null;
  const baitQuestId = state.secret.forgotten.baitQuestId;
  return (
    <div className="flex flex-col gap-3 pt-3">
      <p className="text-sm leading-relaxed text-[var(--dim)]">
        Four Forgotten missions in order. Finish every requirement,
        talk to the NPC to claim the special bait (surrendered fish
        are consumed), then your next manual cast in that zone hooks
        the Forgotten fish for an extreme reel. Fail or retreat and
        the bait is destroyed and the whole mission resets.
        Completed missions can be repeated for another copy.
      </p>
      {FORGOTTEN_QUESTS.map((quest) => {
        const unlocked = questUnlocked(state, quest);
        const completed = questCompleted(state, quest);
        const ready = questReady(state, quest);
        const armed = baitQuestId === quest.id;
        const reqs = questRequirements(state, quest);
        /* Belum sampai zona misi ini (dan belum punya
           ikannya): ??? saja. */
        const revealed = questRevealed(state, quest);
        const png = FORGOTTEN_PNG[quest.fishId];
        const baitLabel = revealed ? quest.baitName : "???";
        return (
          <section key={quest.id}
            aria-label={revealed
              ? quest.title
              : `Forgotten mission ${quest.order}, reach Zone ${quest.zoneNumber} to reveal`}
            className={`ph-panel rounded-3xl p-3 ring-1 ${
              armed ? "ring-[#ffc93c]" : "ring-[var(--border)]"}`}>
            <div className="flex items-start gap-3">
              {/* Tile hitam-abu sama kayak card Forgotten di
                  Fish Index, isinya PNG aslinya. */}
              <div className="grid h-[76px] w-[76px] shrink-0 place-items-center rounded-3xl bg-[linear-gradient(180deg,#3f3f46_0%,#27272a_42%,#131315_100%)] p-1.5 ring-1 ring-[#d4d4d8]">
                {revealed && png ? (
                  <img src={png} alt="" aria-hidden="true"
                    width={512} height={512} loading="lazy"
                    decoding="async" draggable={false}
                    className="h-full w-full select-none object-contain drop-shadow-[0_3px_5px_rgba(0,0,0,0.55)]" />
                ) : (
                  <span aria-hidden="true"
                    className="font-game text-2xl font-bold tracking-wide text-[#d4d4d8]">
                    ???
                  </span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-game text-lg font-bold leading-tight">
                  {revealed
                    ? quest.title
                    : `${quest.title.split(":")[0]}: ???`}
                </p>
                <p className="text-[13px] font-semibold text-[var(--dim)]">
                  Zone {quest.zoneNumber} • {quest.zoneName}
                </p>
                <p className="pt-0.5 text-[12px] font-bold">
                  {!unlocked
                    ? <span className="inline-flex items-center gap-1 text-[var(--dim)]">
                        <Lock size={13} /> Locked — complete the previous mission
                      </span>
                    : armed
                      ? <span className="text-[#b45309]">
                          {baitLabel} armed!
                        </span>
                      : completed
                        ? <span className="inline-flex items-center gap-1 text-[#1d7a16]">
                            <Check size={14} /> Completed — repeatable for another copy
                          </span>
                        : <span className="text-[var(--dim)]">In progress</span>}
                </p>
                {!revealed && (
                  <p className="pt-0.5 text-[12px] font-semibold text-[var(--dim)]">
                    Reach Zone {quest.zoneNumber} to reveal this mission.
                  </p>
                )}
              </div>
            </div>
            <div className="mt-2 rounded-2xl bg-black/5 px-3 py-2">
              {revealed ? (
                <>
                  <p className="font-game text-sm font-bold">
                    {quest.npcName}
                    <span className="font-semibold text-[var(--dim)]">
                      {" "}— {quest.npcDesc}
                    </span>
                  </p>
                  <p className="pt-0.5 text-[13px] italic leading-snug text-[var(--dim)]">
                    “{quest.greeting}”
                  </p>
                </>
              ) : (
                <p className="font-game text-sm font-bold">???</p>
              )}
            </div>
            {unlocked && (
              <ul className="flex flex-col gap-1.5 pt-2.5">
                {reqs.map((req) => (
                  <li key={req.label}
                    className="rounded-2xl bg-black/5 px-3 py-2">
                    <div className="flex items-start justify-between gap-2">
                      <span className={`text-[13px] font-semibold leading-snug ${
                        req.done ? "text-[#1d7a16]" : ""}`}>
                        {req.done ? "✓ " : ""}{req.label}
                      </span>
                      <span className="font-game shrink-0 text-[13px] font-bold">
                        {req.current.toLocaleString("en-US")}/
                        {req.target.toLocaleString("en-US")}
                      </span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-black/10"
                      role="progressbar" aria-label={req.label}
                      aria-valuenow={req.current} aria-valuemin={0}
                      aria-valuemax={req.target}>
                      <div className={`h-full rounded-full ${
                        req.done ? "bg-emerald-500" : "bg-[#2f7fe0]"}`}
                        style={{
                          width: `${Math.min(100,
                            (req.current / Math.max(1, req.target)) * 100)}%`,
                        }} />
                    </div>
                    {req.note && (
                      <p className="pt-0.5 text-[11px] font-semibold text-[var(--dim)]">
                        {req.note}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {armed ? (
              <p className="font-game mt-3 rounded-2xl bg-[#ffc93c]/25 px-3 py-2.5 text-center text-sm font-bold ring-1 ring-[#ffc93c]">
                <Sparkles size={16} className="mr-1 inline" aria-hidden="true" />
                Make your next manual cast in {quest.zoneName}. Win the
                extreme reel — fail or retreat destroys the bait and
                resets this mission.
              </p>
            ) : (
              <button type="button"
                disabled={!ready || !!baitQuestId}
                aria-label={ready
                  ? revealed
                    ? `Claim ${quest.baitName} from ${quest.npcName}`
                    : "Claim the special bait"
                  : `${baitLabel} is not ready to claim yet`}
                onClick={() => controller.claimForgottenBait(quest.id)}
                className={`font-game mt-3 min-h-12 w-full rounded-full px-4 py-2.5 font-bold ring-1 ${
                  ready && !baitQuestId
                    ? "ph-nav-active ring-[#ffc93c]"
                    : "cursor-not-allowed ph-panel-soft text-[var(--dim)] ring-[var(--border)]"}`}>
                {baitQuestId
                  ? "Another special bait is already armed"
                  : ready
                    ? `Claim ${baitLabel}`
                    : `Claim ${baitLabel} (requirements not met)`}
              </button>
            )}
          </section>
        );
      })}
    </div>
  );
}
