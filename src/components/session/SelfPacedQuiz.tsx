import { useState } from "react";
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
  const [index, setIndex] = useState(() => participant.question_index ?? 0);
  const [answered, setAnswered] = useState(false);
  const [pending, setPending] = useState(false);
  const question = questions[index];

  const answer = async (selected: string, correct: boolean) => {
    if (!question || answered || pending) return;
    setPending(true);
    try {
      await submitAnswer(sessionCode, participant.id, index, question.question, selected, correct);
      setAnswered(true);
      await onRefresh();
    } catch (error) {
      toast({
        title: "Answer not submitted",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-gradient-to-br from-purple-950 via-violet-900 to-purple-950 p-4">
      <div className="mx-auto max-w-4xl">
        <ExamCountdown endsAt={endsAt} />
        {question ? (
          <>
            <p className="mb-4 text-white">Question {index + 1} / {questions.length}</p>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="min-w-0 md:col-span-2">
                <LiveQuizSession key={index} question={question} onAnswer={answer} hasAnswered={answered} pending={pending} />
                {answered && (
                  <Button
                    className="mt-4 w-full bg-blue-600 text-white hover:bg-blue-700"
                    disabled={pending}
                    onClick={() => { setIndex(index + 1); setAnswered(false); }}
                  >
                    {index === questions.length - 1 ? "Finish exam" : "Next question"}
                  </Button>
                )}
              </div>
              <SessionLeaderboard participants={participants} />
            </div>
          </>
        ) : (
          <>
            <h1 className="mb-3 text-2xl font-bold text-white">Exam finished</h1>
            <p className="mb-5 text-white/80">Your answers have been recorded. Other players can finish at their own pace.</p>
            <SessionLeaderboard participants={participants} />
          </>
        )}
      </div>
    </div>
  );
};

export default SelfPacedQuiz;
