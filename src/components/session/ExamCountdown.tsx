import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

export default function ExamCountdown({ endsAt }: { endsAt?: string }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!endsAt) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [endsAt]);
  if (!endsAt) return null;
  const seconds = Math.max(0, Math.ceil((Date.parse(endsAt) - now) / 1000));
  const minutes = Math.floor(seconds / 60);
  const display = `${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  return (
    <div role="timer" aria-label={`Time remaining: ${minutes} minutes and ${seconds % 60} seconds`}
      className={`mb-4 inline-flex items-center gap-2 rounded-full border px-4 py-2 font-semibold tabular-nums ${seconds <= 60 ? "border-red-300/40 bg-red-950/60 text-red-200" : "border-amber-300/30 bg-amber-400/10 text-amber-200"}`}>
      <Clock className="h-4 w-4" aria-hidden /> {seconds ? display : "Time ended"}
    </div>
  );
}
