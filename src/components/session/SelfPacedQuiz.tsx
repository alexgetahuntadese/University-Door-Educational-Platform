import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import ExamCountdown from "@/components/session/ExamCountdown";
import LiveQuizSession from "@/components/session/LiveQuizSession";
import SessionLeaderboard from "@/components/session/SessionLeaderboard";
import { submitAnswer, type Participant } from "@/lib/sessionUtils";
import { useToast } from "@/hooks/use-toast";

type Question = { question: string; options: string[]; correctAnswer: string };
interface SelfPacedQuizProps {
  sessionCode: string;
  endsAt?: string;
  participant: Participant;
  participants: Participant[];
  questions: Question[];
  onRefresh: () => Promise<void>;
}

const SelfPacedQuiz = ({ sessionCode, endsAt, participant, participants, questions, onRefresh }: SelfPacedQuizProps) => {
  const { toast } = useToast();
  const storageKey = `exam-answers:${sessionCode}:${participant.id}`;
  const [answers, setAnswers] = useState<Record<number, string>>(() => {
    try { return JSON.parse(sessionStorage.getItem(storageKey) ?? "{}"); } catch { return {}; }
  });
  const answersRef = useRef(answers);
  const synced = useRef(participant.question_index ?? 0);
  const busy = useRef(false);
  const [index, setIndex] = useState(() => {
    const saved = Number(sessionStorage.getItem(storageKey + ":cursor"));
    return sessionStorage.getItem(storageKey + ":cursor") !== null && Number.isInteger(saved) && saved >= 0 && saved < questions.length
      ? saved : Math.min(participant.question_index ?? 0, questions.length - 1);
  });
  const [pending, setPending] = useState(false);
  const [syncError, setSyncError] = useState(false);
  const [finished, setFinished] = useState(() => sessionStorage.getItem(storageKey + ":finished") === "true");

  useEffect(() => {
    synced.current = Math.max(synced.current, participant.question_index ?? 0);
  }, [participant.question_index]);

  // Submit in order for compatibility with the room service. Navigation stays local to each player.
  const flush = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setSyncError(false);
    try {
      while (synced.current < questions.length) {
        const i = synced.current;
        const selected = answersRef.current[i];
        if (selected === undefined) break;
        await submitAnswer(sessionCode, participant.id, i, questions[i].question, selected, selected === questions[i].correctAnswer);
        synced.current = i + 1;
      }
      await onRefresh();
    } catch (error) {
      setSyncError(true);
      toast({ title: "Answers could not be synced", description: error instanceof Error ? error.message : "Please retry.", variant: "destructive" });
    } finally {
      busy.current = false;
      setPending(false);
    }
  }, [sessionCode, participant.id, questions, onRefresh, toast]);

  useEffect(() => {
    // Resume queued answers after a connection interruption or an in-flight sync.
    if (!pending && !syncError && answersRef.current[synced.current] !== undefined) void flush();
  }, [answers, pending, syncError, flush]);

  const goTo = (next: number) => {
    if (next < 0 || next >= questions.length) return;
    setIndex(next);
    sessionStorage.setItem(storageKey + ":cursor", String(next));
  };
  const answer = (selected: string) => {
    if (answersRef.current[index] !== undefined || index < synced.current) return;
    const updated = { ...answersRef.current, [index]: selected };
    answersRef.current = updated;
    setAnswers(updated);
    sessionStorage.setItem(storageKey, JSON.stringify(updated));
    void flush();
  };
  const isAnswered = (i: number) => i < synced.current || answers[i] !== undefined;
  const allAnswered = questions.every((_, i) => isAnswered(i));
  const finish = async () => {
    if (!allAnswered || busy.current) return;
    await flush();
    if (synced.current === questions.length) {
      sessionStorage.setItem(storageKey + ":finished", "true");
      setFinished(true);
    }
  };

  return (
    <div className="relative min-h-screen bg-gradient-to-br from-purple-950 via-violet-900 to-purple-950 p-4">
      <div className="mx-auto max-w-4xl">
        <ExamCountdown endsAt={endsAt} />
        {finished ? (
          <>
            <h1 className="mb-3 text-2xl font-bold text-white">Exam finished</h1>
            <p className="mb-5 text-white/80">Your answers have been recorded. Other participants can continue.</p>
            <SessionLeaderboard participants={participants} />
          </>
        ) : (
          <>
            <p className="mb-4 text-white">Question {index + 1} / {questions.length}</p>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="min-w-0 md:col-span-2">
                <LiveQuizSession key={index} question={questions[index]} onAnswer={answer}
                  hasAnswered={isAnswered(index)} initialSelection={answers[index] ?? null} />
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button variant="outline" disabled={index === 0} onClick={() => goTo(index - 1)}>Previous</Button>
                  <Button disabled={index === questions.length - 1} onClick={() => goTo(index + 1)}>Next</Button>
                  {allAnswered && <Button disabled={pending} onClick={() => void finish()}>Finish my exam</Button>}
                </div>
                <nav aria-label="Question navigation" className="mt-4 flex flex-wrap gap-2">
                  {questions.map((_, i) => (
                    <Button key={i} size="sm" variant={i === index ? "default" : "outline"}
                      aria-current={i === index ? "step" : undefined}
                      className={isAnswered(i) ? "border-green-400/60 text-green-200" : ""}
                      onClick={() => goTo(i)}>{i + 1}</Button>
                  ))}
                </nav>
                {syncError && <Button className="mt-4" onClick={() => void flush()}>Retry syncing answers</Button>}
              </div>
              <SessionLeaderboard participants={participants} />
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default SelfPacedQuiz;
