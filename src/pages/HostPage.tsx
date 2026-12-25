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
import { loadRoomQuestions, roomSubjects, emptyRoomFilters, filterRoomQuestions, roomFilterOptions,
  roomQuestionId, roomQuestionContentId, questionTypeLabels, type RoomFilters, type RoomQuestion, type RoomSource } from "@/lib/roomQuestionCatalog";
import TopBar from "@/components/TopBar";
import { usePageTitle } from "@/hooks/usePageTitle";
import QuestionRichText from "@/components/session/QuestionRichText";

const filterFields: { key: keyof RoomFilters; label: string }[] = [
  { key: "year", label: "Matric year" }, { key: "stream", label: "Stream" },
  { key: "chapter", label: "Chapter" }, { key: "difficulty", label: "Difficulty" },
  { key: "questionType", label: "Question type" },
];
const filterLabel = (key: keyof RoomFilters, value: string) => {
  if (value === "unlabeled") return "Unspecified";
  if (key === "stream") return value === "natural" ? "Natural Science" : value === "social" ? "Social Science" : value;
  if (key === "questionType") return questionTypeLabels[value] ?? value;
  if (key === "difficulty") return value.charAt(0).toUpperCase() + value.slice(1);
  return value;
};

const HostPage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t } = useLanguage();
  const [hostName, setHostName] = useState("");
  const [grade, setGrade] = useState("12");
  const [subject, setSubject] = useState("");
  const [source, setSource] = useState<RoomSource>("chapter");
  const [filters, setFilters] = useState<RoomFilters>(emptyRoomFilters);
  const [selectionMode, setSelectionMode] = useState("auto");
  const [count, setCount] = useState("10");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");
  const [pool, setPool] = useState<RoomQuestion[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [duration, setDuration] = useState("15");
  const [isCreating, setIsCreating] = useState(false);

  const grades = source === "matric" || source === "predicted" ? ["12"] : ["9", "10", "11", "12"];
  const subjects = useMemo(() => roomSubjects(grade, source), [grade, source]);
  useEffect(() => {
    let active = true;
    setPool([]);
    setFilters(emptyRoomFilters);
    setSelected(new Set());
    setSearch("");
    setLoadError(false);
    if (!subject) { setLoadingQuestions(false); return; }
    setLoadingQuestions(true);
    loadRoomQuestions(grade, subject, source).then((questions) => {
      if (active) setPool(questions);
    }).catch(() => { if (active) setLoadError(true); }).finally(() => { if (active) setLoadingQuestions(false); });
    return () => { active = false; };
  }, [grade, subject, source]);
  const filterOptions = useMemo(() => {
    const preceding = { ...emptyRoomFilters };
    return filterFields.map(({ key, label }) => {
      const options = roomFilterOptions(filterRoomQuestions(pool, preceding), key);
      preceding[key] = filters[key];
      return { key, label, options };
    });
  }, [pool, filters]);
  const matching = useMemo(() => filterRoomQuestions(pool, filters), [pool, filters]);
  const chosen = useMemo(() => matching.filter((q) => selected.has(roomQuestionId(q))), [matching, selected]);
  const preview = useMemo(() => matching.filter((q) =>
    q.question.toLowerCase().includes(search.trim().toLowerCase())).slice(0, 50), [matching, search]);
  const questionCount = matching.length;
  const availableCount = useMemo(() => new Set(matching.map(roomQuestionContentId)).size, [matching]);
  const effectiveCount = Math.min(Number(count), availableCount);
  const chosenContent = useMemo(() => new Set(chosen.map(roomQuestionContentId)), [chosen]);
  const changeFilter = (key: keyof RoomFilters, value: string) => {
    const next = { ...filters };
    const position = filterFields.findIndex((field) => field.key === key);
    filterFields.slice(position + 1).forEach((field) => { next[field.key] = "all"; });
    next[key] = value;
    setFilters(next);
    setSelected(new Set());
  };
  const toggleQuestion = (q: RoomQuestion) => {
    const id = roomQuestionId(q);
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else if (next.size < 10) next.add(id);
      return next;
    });
  };

  usePageTitle("Create an Exam Room");

  const handleGradeChange = (value: string) => {
    setGrade(value);
    setSubject("");
  };

  const handleCreateSession = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (hostName.trim().length > ROOM_NAME_MAX_LENGTH) {
      toast({ title: "Name is too long", description: "Use up to 20 characters, including spaces.", variant: "destructive" });
      return;
    }
    if (!hostName.trim() || !grade || !subject || loadingQuestions || questionCount === 0 || (selectionMode === "manual" && !chosen.length)) {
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
        filters.chapter,
        ["easy", "medium", "hard"].includes(filters.difficulty) ? filters.difficulty : "all",
        Number(duration),
        { source, questions: selectionMode === "manual" ? chosen : matching, count: selectionMode === "manual" ? chosen.length : effectiveCount }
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
              <p className="mt-1 text-xs text-white/60">Up to 20 characters, including spaces.</p>
            </div>

            <div>
              <label className="text-sm text-white/80 mb-2 block">Question source</label>
              <Select value={source} onValueChange={(value: RoomSource) => {
                setSource(value); setSubject("");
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

            {filterOptions.filter((field) => field.options.some((v) => v !== "unlabeled")).map(({ key, label, options }) => (
              <div key={key}>
                <label className="text-sm text-white/80 mb-2 block">{label}</label>
                <Select value={filters[key]} onValueChange={(value) => changeFilter(key, value)}>
                  <SelectTrigger aria-label={label} className="bg-white/10 border-white/20 text-white"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    {options.map((value) => <SelectItem key={value} value={value}>{filterLabel(key, value)}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            ))}

            <div>
              <label className="text-sm text-white/80 mb-2 block">Question selection</label>
              <Select value={selectionMode} onValueChange={setSelectionMode}>
                <SelectTrigger aria-label="Question selection" className="bg-white/10 border-white/20 text-white"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">Automatic selection</SelectItem>
                  <SelectItem value="manual">Choose individual questions</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {selectionMode === "auto" ? (
              <div>
                <label className="text-sm text-white/80 mb-2 block">Number of questions</label>
                <Select value={String(effectiveCount || 1)} onValueChange={setCount}>
                  <SelectTrigger aria-label="Number of questions" className="bg-white/10 border-white/20 text-white"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: Math.max(1, Math.min(10, availableCount)) }, (_, i) => String(i + 1)).map((n) => <SelectItem key={n} value={n}>{n}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div className="space-y-2">
                <label className="text-sm text-white/80">Search questions</label>
                <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search question text"
                  className="bg-white/10 border-white/20 text-white placeholder:text-white/50" />
                <p className="text-xs text-white/60">{chosen.length} of 10 selected. Showing up to 50 matches.</p>
                <div className="max-h-72 space-y-2 overflow-y-auto rounded-lg border border-white/20 p-2">
                  {preview.map((q) => {
                    const id = roomQuestionId(q);
                    const checked = selected.has(id);
                    return (
                      <div key={id} className="rounded bg-white/5 p-2 text-sm text-white">
                      <label className="flex items-start gap-2">
                        <input type="checkbox" checked={checked} disabled={!checked && (selected.size >= 10 || chosenContent.has(roomQuestionContentId(q)))}
                          onChange={() => toggleQuestion(q)} className="mt-1 shrink-0" />
                        <span className="min-w-0 break-words"><QuestionRichText text={q.question} />
                          <span className="mt-1 block text-xs text-white/60">{[q.year, q.stream && filterLabel("stream", q.stream), q.chapter, questionTypeLabels[q.questionType] ?? q.questionType].filter(Boolean).join(" · ")}</span>
                        </span>
                      </label>
                      <details className="ml-5 mt-1 text-xs text-white/70">
                        <summary className="cursor-pointer">Preview choices</summary>
                        <ul className="mt-1 space-y-1">
                          {q.options.map((option, i) => <li key={i}><QuestionRichText text={option} /></li>)}
                        </ul>
                      </details>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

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
              disabled={sharedRoomsUnavailable || isCreating || loadingQuestions || !hostName.trim() || !subject || questionCount === 0 || (selectionMode === "manual" && !chosen.length)}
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
