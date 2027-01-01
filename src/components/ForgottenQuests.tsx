import { Check, Lock, Sparkles } from "lucide-react";
import { FORGOTTEN_QUESTS } from "../data/forgottenQuests";
import { fishById } from "../data/gameData";
import {
  questCompleted, questReady, questRequirements, questUnlocked,
} from "../engine/forgotten";
import { FishShape } from "./FishShape";
import type { GameController } from "../hooks/useGameController";
import { useGameSelector } from "../hooks/useGameStore";

/* Tab Forgotten di popup Misi: 4 misi NPC berurutan.
   Syarat semua wajib, klaim umpan khusus mengonsumsi ikan
   serahan, lemparan manual berikutnya di zona quest adalah
   cast penentu minigame ekstrem; gagal/mundur = umpan
   hancur + misi reset. Misi selesai bisa diulang buat
   salinan ikan serahan misi berikutnya. */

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
        const fish = fishById(quest.fishId);
        return (
          <section key={quest.id}
            aria-label={quest.title}
            className={`ph-panel rounded-3xl p-3 ring-1 ${
              armed ? "ring-[#ffc93c]" : "ring-[var(--border)]"}`}>
            <div className="flex items-start gap-3">
              <div className="grid shrink-0 place-items-center rounded-3xl bg-gradient-to-b from-[#2b1055] to-[#7597de] p-1.5 ring-1 ring-[#8fa3e8]">
                <FishShape color={fish?.color ?? "#ffd60a"} size={64}
                  shape={fish?.shape ?? "standar"}
                  speciesId={quest.fishId} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-game text-lg font-bold leading-tight">
                  {quest.title}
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
                          {quest.baitName} armed!
                        </span>
                      : completed
                        ? <span className="inline-flex items-center gap-1 text-[#1d7a16]">
                            <Check size={14} /> Completed — repeatable for another copy
                          </span>
                        : <span className="text-[var(--dim)]">In progress</span>}
                </p>
              </div>
            </div>
            <div className="mt-2 rounded-2xl bg-black/5 px-3 py-2">
              <p className="font-game text-sm font-bold">
                {quest.npcName}
                <span className="font-semibold text-[var(--dim)]">
                  {" "}— {quest.npcDesc}
                </span>
              </p>
              <p className="pt-0.5 text-[13px] italic leading-snug text-[var(--dim)]">
                “{quest.greeting}”
              </p>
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
                  ? `Claim ${quest.baitName} from ${quest.npcName}`
                  : `${quest.baitName} is not ready to claim yet`}
                onClick={() => controller.claimForgottenBait(quest.id)}
                className={`font-game mt-3 min-h-12 w-full rounded-full px-4 py-2.5 font-bold ring-1 ${
                  ready && !baitQuestId
                    ? "ph-nav-active ring-[#ffc93c]"
                    : "cursor-not-allowed ph-panel-soft text-[var(--dim)] ring-[var(--border)]"}`}>
                {baitQuestId
                  ? "Another special bait is already armed"
                  : ready
                    ? `Claim ${quest.baitName}`
                    : `Claim ${quest.baitName} (requirements not met)`}
              </button>
            )}
          </section>
        );
      })}
    </div>
  );
}
