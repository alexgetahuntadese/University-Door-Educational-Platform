import { useState } from "react";
import { Check, DoorOpen, KeyRound, Trophy, Users } from "lucide-react";

const stages = [
  { title: "Create", heading: "Set up your exam", detail: "Choose your grade, subject and difficulty.", icon: DoorOpen, rows: ["Grade and subject", "Exam difficulty", "Room ready"] },
  { title: "Invite", heading: "Share your room code", detail: "Invite classmates to join the waiting room.", icon: KeyRound, rows: ["Room code created", "Invite classmates", "Ready to start"] },
  { title: "Practise", heading: "Start the exam together", detail: "Answer at your own pace and follow the leaderboard.", icon: Trophy, rows: ["Exam started", "Questions in progress", "Results and leaderboard"] },
];

export default function ExamRoomPreview() {
  const [stage, setStage] = useState(0);
  const current = stages[stage];
  const Icon = current.icon;
  return (
    <section className="exam-preview" aria-label="Explore how the exam room works">
      <div className="exam-preview__glow" aria-hidden="true" />
      <div className="relative">
        <div className="mb-5 flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-amber-200">
            <Users className="h-4 w-4" aria-hidden /> Room walkthrough
          </span>
          <span className="text-xs text-violet-200">Step {stage + 1} of {stages.length}</span>
        </div>
        <div className="exam-preview__screen" key={current.title}>
          <div className="mb-4 inline-flex rounded-2xl bg-amber-400/15 p-3 text-amber-200">
            <Icon className="h-7 w-7" aria-hidden />
          </div>
          <h2 className="text-2xl font-semibold text-white">{current.heading}</h2>
          <p className="mt-2 text-sm leading-relaxed text-violet-100">{current.detail}</p>
          <ul className="mt-5 space-y-2">
            {current.rows.map((row, index) => (
              <li key={row} className="exam-preview__row" style={{ animationDelay: `${index * 90}ms` }}>
                <Check className="h-4 w-4 shrink-0 text-amber-300" aria-hidden /> {row}
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-5 grid grid-cols-3 gap-2" aria-label="Walkthrough steps">
          {stages.map((item, index) => (
            <button key={item.title} type="button" aria-pressed={stage === index} onClick={() => setStage(index)}
              className={`exam-preview__step ${stage === index ? "exam-preview__step--active" : ""}`}>
              {item.title}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
