import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Users } from "lucide-react";
import { createSession, sharedRoomsUnavailable, sharedRoomsMessage, ROOM_NAME_MAX_LENGTH } from "@/lib/sessionUtils";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/i18n/LanguageContext";
import { loadRoomQuestions, roomSubjects, type RoomQuestion, type RoomSource } from "@/lib/roomQuestionCatalog";
import TopBar from "@/components/TopBar";
import { usePageTitle } from "@/hooks/usePageTitle";

const HostPage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t } = useLanguage();
  const [hostName, setHostName] = useState("");
  const [grade, setGrade] = useState("12");
  const [subject, setSubject] = useState("");
  const [source, setSource] = useState<RoomSource>("chapter");
  const [chapter, setChapter] = useState("all");
  const [pool, setPool] = useState<RoomQuestion[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [difficulty, setDifficulty] = useState("all");
  const [duration, setDuration] = useState("15");
  const [isCreating, setIsCreating] = useState(false);

  const grades = source === "matric" || source === "predicted" ? ["12"] : ["9", "10", "11", "12"];
  const subjects = useMemo(() => roomSubjects(grade, source), [grade, source]);
  const difficulties = ["all", "easy", "medium", "hard"];
  useEffect(() => {
    let active = true;
    setPool([]);
    setChapter("all");
    setLoadError(false);
    if (!subject) { setLoadingQuestions(false); return; }
    setLoadingQuestions(true);
    loadRoomQuestions(grade, subject, source).then((questions) => {
      if (active) setPool(questions);
    }).catch(() => { if (active) setLoadError(true); }).finally(() => { if (active) setLoadingQuestions(false); });
    return () => { active = false; };
  }, [grade, subject, source]);
  const chapters = useMemo(() => [...new Set(pool.map((q) => q.chapter).filter(Boolean))] as string[], [pool]);
  const matching = useMemo(() => pool.filter((q) =>
    (chapter === "all" || q.chapter === chapter) &&
    (difficulty === "all" || !q.difficulty || q.difficulty === difficulty)), [pool, chapter, difficulty]);
  const questionCount = matching.length;

  usePageTitle("Create an Exam Room");

  const handleGradeChange = (value: string) => {
    setGrade(value);
    setSubject("");
  };

  const handleCreateSession = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (hostName.trim().length > ROOM_NAME_MAX_LENGTH) {
      toast({ title: "Name is too long", description: "Use up to 10 characters.", variant: "destructive" });
      return;
    }
    if (!hostName.trim() || !grade || !subject || loadingQuestions || questionCount === 0) {
      toast({
        title: t('host.missingFields'),
        description: t('host.fillRequired'),
        variant: "destructive"
      });
      return;
    }

    setIsCreating(true);
    try {
      const { session, participant } = await createSession(
        hostName.trim(),
        grade,
        subject,
        chapter,
        difficulty,
        Number(duration),
        { source, questions: matching }
      );
      
      sessionStorage.setItem('participantId', participant.id);
      sessionStorage.setItem('isHost', 'true');
      
      navigate(`/session/${session.session_code}`);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : t('host.errorCreating'),
        variant: "destructive"
      });
    } finally {
      setIsCreating(false);
    }
  };

  return (
      <div className="min-h-screen bg-gradient-to-br from-purple-950 via-violet-900 to-purple-950 p-4 pt-16 overflow-hidden relative">
      <TopBar />
      <div className="max-w-md mx-auto">
        <Button
          variant="ghost"
          onClick={() => navigate("/exam-room")}
          className="text-white hover:bg-white/10 mb-6"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          {t('common.back')}
        </Button>

        <Card className="bg-white/10 backdrop-blur-md border-white/20">
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center mb-4">
              <Users className="h-8 w-8 text-white" />
            </div>
            <CardTitle className="text-2xl text-white">{t('host.hostQuiz')}</CardTitle>
            <CardDescription className="text-blue-100">
              {t('host.hostDescription')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {sharedRoomsUnavailable && <p role="status" className="mb-4 rounded-lg bg-amber-400/10 p-3 text-sm text-amber-100">{sharedRoomsMessage}</p>}
            <form onSubmit={handleCreateSession} className="space-y-4">
            <div>
              <label className="text-sm text-white/80 mb-2 block">{t('host.yourName')}</label>
              <Input
                placeholder={t('host.enterName')}
                value={hostName}
                onChange={(e) => setHostName(e.target.value.slice(0, ROOM_NAME_MAX_LENGTH))}
                maxLength={ROOM_NAME_MAX_LENGTH}
                autoComplete="nickname"
                className="bg-white/10 border-white/20 text-white placeholder:text-white/50"
              />
              <p className="mt-1 text-xs text-white/60">Up to 10 characters.</p>
            </div>

            <div>
              <label className="text-sm text-white/80 mb-2 block">Question source</label>
              <Select value={source} onValueChange={(value: RoomSource) => {
                setSource(value); setSubject(""); setDifficulty("all");
                if (value === "matric" || value === "predicted") setGrade("12");
              }}>
                <SelectTrigger className="bg-white/10 border-white/20 text-white"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="chapter">Grade and chapter questions</SelectItem>
                  <SelectItem value="matric">Past matric questions</SelectItem>
                  <SelectItem value="predicted">2018 predicted matric questions</SelectItem>
                  <SelectItem value="mixed">Mix all available sources</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm text-white/80 mb-2 block">{t('common.grade')}</label>
              <Select value={grade} onValueChange={handleGradeChange}>
                <SelectTrigger className="bg-white/10 border-white/20 text-white">
                  <SelectValue placeholder={t('host.selectGrade')} />
                </SelectTrigger>
                <SelectContent>
                  {grades.map((g) => (
                    <SelectItem key={g} value={g}>{t('common.grade')} {g}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {source !== "mixed" && chapters.length > 0 && (
              <div>
                <label className="text-sm text-white/80 mb-2 block">{source === "chapter" ? "Chapter" : "Paper or stream"}</label>
                <Select value={chapter} onValueChange={setChapter}>
                  <SelectTrigger className="bg-white/10 border-white/20 text-white"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    {chapters.map((name) => <SelectItem key={name} value={name}>{name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div>
              <label className="text-sm text-white/80 mb-2 block">{t('common.subject')}</label>
              <Select value={subject} onValueChange={setSubject}>
                <SelectTrigger className="bg-white/10 border-white/20 text-white">
                  <SelectValue placeholder={t('host.selectSubject')} />
                </SelectTrigger>
                <SelectContent>
                  {subjects.map((s) => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm text-white/80 mb-2 block">{t('common.difficulty')}</label>
              <Select value={difficulty} onValueChange={setDifficulty}>
                <SelectTrigger className="bg-white/10 border-white/20 text-white">
                  <SelectValue placeholder={t('host.selectDifficulty')} />
                </SelectTrigger>
                <SelectContent>
                  {difficulties.map((d) => (
                    <SelectItem key={d} value={d}>{d === "all" ? "Any difficulty" : d.charAt(0).toUpperCase() + d.slice(1)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="mt-1 text-xs text-white/60">Questions without a difficulty label remain available.</p>
            </div>

            <div>
              <label htmlFor="exam-duration" className="mb-2 block text-sm text-white/80">Exam duration</label>
              <Select value={duration} onValueChange={setDuration}>
                <SelectTrigger id="exam-duration" className="bg-white/10 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[5, 10, 15, 20, 30, 45, 60, 90, 120].map((minutes) => (
                    <SelectItem key={minutes} value={String(minutes)}>{minutes} minutes</SelectItem>
                  ))}
                  <SelectItem value="0">No time limit</SelectItem>
                </SelectContent>
              </Select>
              <p className="mt-1 text-xs text-white/60">The timer starts when the host starts the exam.</p>
            </div>

            <p className="text-sm text-white/55">
              {loadingQuestions ? "Loading questions…" : loadError ? "Could not load questions. Change the selection to retry." : subject ? `${questionCount} questions available · up to 10 per room` : "Choose a subject to see available questions."}
            </p>

            <Button
              type="submit"
              disabled={sharedRoomsUnavailable || isCreating || loadingQuestions || !hostName.trim() || !subject || questionCount === 0}
              className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold py-3"
            >
              {isCreating ? t('host.creating') : t('host.createSession')}
            </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default HostPage;
