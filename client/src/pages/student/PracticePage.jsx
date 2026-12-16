import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Play,
  Clock,
  ChevronLeft,
  ChevronRight,
  Send,
  CheckCircle2,
  Circle,
  BookOpen,
  Bookmark,
} from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import MathText from '../../components/MathText';
import ConfirmDialog from '../../components/ConfirmDialog';
import LoadingSpinner from '../../components/LoadingSpinner';

const OPTION_LABELS = ['A', 'B', 'C', 'D'];

export default function PracticePage() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Setup state
  const [streams, setStreams] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [lessons, setLessons] = useState([]);
  const [selectedStream, setSelectedStream] = useState(
    user?.stream?._id || user?.stream || ''
  );
  const [selectedSubject, setSelectedSubject] = useState(
    searchParams.get('subject') || ''
  );
  const [selectedLesson, setSelectedLesson] = useState(
    searchParams.get('lesson') || ''
  );
  const [selectedSubTopic, setSelectedSubTopic] = useState('');
  const [wrongAnswersOnly, setWrongAnswersOnly] = useState(
    searchParams.get('wrong') === 'true'
  );
  const subTopics = lessons.find((l) => l._id === selectedLesson)?.subTopics || [];
  const activeSubTopic = subTopics.includes(selectedSubTopic) ? selectedSubTopic : '';
  const [questionCount, setQuestionCount] = useState(10);
  const [timeLimitMinutes, setTimeLimitMinutes] = useState('');
  const [availableCount, setAvailableCount] = useState(0);
  const [loadingSetup, setLoadingSetup] = useState(true);
  const [restoringQuiz, setRestoringQuiz] = useState(true);
  const [startingQuiz, setStartingQuiz] = useState(false);

  // Active Quiz state
  const [attempt, setAttempt] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({}); // { [questionId]: 0..3 }
  const [secondsLeft, setSecondsLeft] = useState(null);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [submittingQuiz, setSubmittingQuiz] = useState(false);
  const [progressSaveStatus, setProgressSaveStatus] = useState('saved');
  const [progressReady, setProgressReady] = useState(false);
  const [bookmarkedQuestionIds, setBookmarkedQuestionIds] = useState(new Set());
  const [bookmarkBusy, setBookmarkBusy] = useState(false);
  const hasAutoSubmitted = useRef(false);
  const progressSaveVersion = useRef(0);
  const progressSaveRequest = useRef(Promise.resolve());

  // Load streams
  useEffect(() => {
    api
      .get('/streams?activeOnly=true')
      .then((res) => {
        const list = res.data.streams || [];
        setStreams(list);
        if (!selectedStream && list.length > 0) {
          setSelectedStream(list[0]._id);
        }
      })
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoadingSetup(false));
  }, []);

  useEffect(() => {
    api
      .get('/quiz/resume')
      .then(({ data }) => {
        if (!data.attempt) return;
        if (!data.questions?.length) {
          toast.error('Your saved quiz has no available questions. Please start a new quiz.');
          return;
        }

        setAttempt(data.attempt);
        setQuestions(data.questions);
        setCurrentIndex(data.attempt.currentQuestionIndex || 0);
        setAnswers(data.answers || {});
        setSecondsLeft(data.attempt.remainingTimeSeconds);
        setSelectedStream(data.attempt.stream?._id || '');
        setSelectedSubject(data.attempt.subject?._id || '');
        setSelectedLesson(data.attempt.lesson?._id || '');
        setProgressReady(true);
        hasAutoSubmitted.current = false;
        toast.info('Your unfinished quiz has been restored.');
      })
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setRestoringQuiz(false));
  }, []);

  useEffect(() => {
    api
      .get('/bookmarks/ids')
      .then(({ data }) => setBookmarkedQuestionIds(new Set(data.questionIds || [])))
      .catch((err) => toast.error(getErrorMessage(err)));
  }, []);

  // Load subjects when stream changes
  useEffect(() => {
    if (!selectedStream) {
      setSubjects([]);
      return;
    }
    api
      .get(`/subjects?stream=${selectedStream}&activeOnly=true`)
      .then((res) => {
        const list = res.data.subjects || [];
        setSubjects(list);
        if (list.length > 0 && !list.some((s) => s._id === selectedSubject)) {
          setSelectedSubject(list[0]._id);
        } else if (list.length === 0) {
          setSelectedSubject('');
        }
      })
      .catch((err) => toast.error(getErrorMessage(err)));
  }, [selectedStream]);

  // Load lessons when subject changes
  useEffect(() => {
    if (!selectedSubject) {
      setLessons([]);
      setSelectedLesson('');
      return;
    }
    api
      .get(`/lessons?subject=${selectedSubject}&activeOnly=true`)
      .then((res) => {
        setLessons(res.data.lessons || []);
      })
      .catch((err) => toast.error(getErrorMessage(err)));
  }, [selectedSubject]);

  // Fetch available question count
  useEffect(() => {
    if (!selectedStream || !selectedSubject) {
      setAvailableCount(0);
      return;
    }
    const params = new URLSearchParams({
      stream: selectedStream,
      subject: selectedSubject,
    });
    if (selectedLesson) params.append('lesson', selectedLesson);
    if (activeSubTopic) params.append('subTopic', activeSubTopic);
    if (wrongAnswersOnly) params.append('wrongAnswersOnly', 'true');

    api
      .get(`/questions/count?${params.toString()}`)
      .then((res) => setAvailableCount(res.data.count || 0))
      .catch(() => setAvailableCount(0));
  }, [selectedStream, selectedSubject, selectedLesson, activeSubTopic, wrongAnswersOnly]);

  const handleToggleBookmark = async (questionId) => {
    if (bookmarkBusy) return;
    setBookmarkBusy(true);
    try {
      if (bookmarkedQuestionIds.has(questionId)) {
        await api.delete(`/bookmarks/${questionId}`);
        setBookmarkedQuestionIds((current) => {
          const next = new Set(current);
          next.delete(questionId);
          return next;
        });
        toast.success('Question removed from bookmarks.');
      } else {
        await api.post(`/bookmarks/${questionId}`);
        setBookmarkedQuestionIds((current) => new Set(current).add(questionId));
        toast.success('Question saved to bookmarks.');
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBookmarkBusy(false);
    }
  };

  const handleSubmitQuiz = useCallback(async () => {
    if (!attempt || submittingQuiz) return;
    setSubmittingQuiz(true);
    try {
      const formattedAnswers = questions.map((q) => ({
        questionId: q._id,
        selectedOption: answers[q._id] !== undefined ? answers[q._id] : null,
      }));
      const { data } = await api.post('/quiz/submit', {
        attemptId: attempt._id,
        answers: formattedAnswers,
      });
      toast.success('Quiz submitted! Viewing your results.');
      navigate(`/results/${data.resultId}`, { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
      setSubmittingQuiz(false);
      setConfirmSubmitOpen(false);
    }
  }, [attempt, answers, questions, navigate, submittingQuiz, toast]);

  // Countdown timer effect
  useEffect(() => {
    if (!attempt || secondsLeft === null) return;
    if (secondsLeft <= 0) {
      if (!hasAutoSubmitted.current) {
        hasAutoSubmitted.current = true;
        toast.info('Time is up! Submitting your quiz automatically.');
        handleSubmitQuiz();
      }
      return;
    }
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [attempt, secondsLeft, handleSubmitQuiz, toast]);

  useEffect(() => {
    if (!attempt || !progressReady || !questions.length || submittingQuiz) return;

    const version = ++progressSaveVersion.current;
    setProgressSaveStatus('saving');
    const timer = setTimeout(() => {
      const progress = {
        currentQuestionIndex: currentIndex,
        answers: questions.map((question) => ({
          questionId: question._id,
          selectedOption:
            answers[question._id] !== undefined ? answers[question._id] : null,
        })),
      };

      progressSaveRequest.current = progressSaveRequest.current
        .catch(() => {})
        .then(() => api.put(`/quiz/progress/${attempt._id}`, progress));
      progressSaveRequest.current
        .then(() => {
          if (progressSaveVersion.current === version) {
            setProgressSaveStatus('saved');
          }
        })
        .catch(() => {
          if (progressSaveVersion.current === version) {
            setProgressSaveStatus('error');
          }
        });
    }, 400);

    return () => clearTimeout(timer);
  }, [attempt, answers, currentIndex, questions, progressReady, submittingQuiz]);

  const handleStartQuiz = async (e) => {
    e.preventDefault();
    if (!selectedStream || !selectedSubject) {
      toast.error('Please select a stream and subject.');
      return;
    }
    if (availableCount === 0) {
      toast.error('No published questions available for this selection.');
      return;
    }

    setStartingQuiz(true);
    try {
      const { data } = await api.post('/quiz/start', {
        stream: selectedStream,
        subject: selectedSubject,
        lesson: selectedLesson || null,
        subTopic: activeSubTopic,
        questionCount: Math.min(Number(questionCount), availableCount),
        timeLimitMinutes: timeLimitMinutes ? Number(timeLimitMinutes) : null,
        wrongAnswersOnly,
      });

      setAttempt(data.attempt);
      setQuestions(data.questions);
      setCurrentIndex(0);
      setAnswers({});
      hasAutoSubmitted.current = false;
      if (data.attempt.timeLimitSeconds) {
        setSecondsLeft(data.attempt.timeLimitSeconds);
      } else {
        setSecondsLeft(null);
      }
      setProgressReady(true);
      setProgressSaveStatus('saving');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setStartingQuiz(false);
    }
  };

  if (loadingSetup || restoringQuiz) return <LoadingSpinner label="Loading quiz setup..." />;

  // Active Quiz View
  if (attempt && questions.length > 0) {
    const currentQ = questions[currentIndex];
    const answeredCount = Object.keys(answers).length;
    const unansweredCount = questions.length - answeredCount;

    const formatTimer = (secs) => {
      const m = Math.floor(secs / 60);
      const s = secs % 60;
      return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    };

    return (
      <div className="space-y-6">
        {/* Quiz Header Bar */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:px-6 flex flex-wrap items-center justify-between gap-4 shadow-xs">
          <div>
            <p className="text-xs font-semibold text-indigo-600 uppercase tracking-wider">
              {attempt.stream?.name} • {attempt.subject?.name}
            </p>
            <h1 className="text-lg font-bold text-slate-900">
              {attempt.lesson?.title || 'Mixed Topic Practice'}
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-xs text-slate-600 flex items-center gap-3">
              <span className="inline-flex items-center gap-1 font-medium text-teal-700">
                <CheckCircle2 className="w-4 h-4" />
                Answered: {answeredCount}
              </span>
              <span className="inline-flex items-center gap-1 font-medium text-slate-500">
                <Circle className="w-4 h-4" />
                Remaining: {unansweredCount}
              </span>
            </div>

            {secondsLeft !== null && (
              <div
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-bold border ${secondsLeft < 60
                  ? 'bg-rose-50 border-rose-200 text-rose-700'
                  : 'bg-slate-900 border-slate-800 text-white'
                  }`}
              >
                <Clock className="w-4 h-4" />
                <span>{formatTimer(secondsLeft)}</span>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Question Card */}
          <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold">
                  Question {currentIndex + 1} of {questions.length}
                </span>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-medium text-slate-500">
                    Difficulty: {currentQ.difficulty}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleToggleBookmark(currentQ._id)}
                    disabled={bookmarkBusy}
                    aria-pressed={bookmarkedQuestionIds.has(currentQ._id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold disabled:opacity-50 ${
                      bookmarkedQuestionIds.has(currentQ._id)
                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                        : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    {bookmarkedQuestionIds.has(currentQ._id) ? 'Saved' : 'Save'}
                  </button>
                </div>
              </div>
              <p
                className={`mb-3 text-xs ${
                  progressSaveStatus === 'error'
                    ? 'text-rose-600'
                    : progressSaveStatus === 'saving'
                      ? 'text-slate-500'
                      : 'text-teal-700'
                }`}
                role="status"
              >
                {progressSaveStatus === 'error'
                  ? 'Could not save your progress. Make another selection to retry.'
                  : progressSaveStatus === 'saving'
                    ? 'Saving your progress...'
                    : 'Progress saved'}
              </p>

              <div className="text-base sm:text-lg font-medium text-slate-900 leading-relaxed">
                <MathText text={currentQ.questionText} />
              </div>

              {currentQ.image && (
                <div className="mt-4">
                  <img
                    src={currentQ.image}
                    alt="Question diagram"
                    className="max-h-64 rounded-xl border border-slate-200 object-contain"
                  />
                </div>
              )}

              {/* Four Answer Options */}
              <div className="mt-6 space-y-3">
                {currentQ.options.map((opt, idx) => {
                  const isSelected = answers[currentQ._id] === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => ({ ...prev, [currentQ._id]: idx }))
                      }
                      className={`w-full text-left p-4 rounded-xl border-2 transition-all flex items-start gap-3.5 ${isSelected
                        ? 'border-indigo-600 bg-indigo-50/70 text-slate-900'
                        : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700'
                        }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 ${isSelected
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-600'
                          }`}
                      >
                        {OPTION_LABELS[idx]}
                      </span>
                      <span className="text-sm sm:text-base leading-relaxed">
                        <MathText text={opt} />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Navigation Footer */}
            <div className="mt-8 pt-5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                  disabled={currentIndex === 0}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setCurrentIndex((prev) =>
                      Math.min(questions.length - 1, prev + 1)
                    )
                  }
                  disabled={currentIndex === questions.length - 1}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  <span>Next</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setConfirmSubmitOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold transition-colors"
              >
                <Send className="w-4 h-4" />
                <span>Submit Quiz</span>
              </button>
            </div>
          </div>

          {/* Question Navigation Panel */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs h-fit">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">
              Question Navigator
            </h2>
            <div className="grid grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const isAnswered = answers[q._id] !== undefined;
                const isCurrent = idx === currentIndex;
                return (
                  <button
                    key={q._id}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    className={`h-9 rounded-lg text-xs font-bold transition-all ${isCurrent
                      ? 'ring-2 ring-indigo-600 ring-offset-1 bg-indigo-600 text-white'
                      : isAnswered
                        ? 'bg-teal-100 text-teal-800 border border-teal-300'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            <div className="mt-4 pt-4 border-t border-slate-200 space-y-1.5 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-indigo-600" />
                <span>Current Question</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-teal-100 border border-teal-300" />
                <span>Answered</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-slate-100" />
                <span>Unanswered</span>
              </div>
            </div>
          </div>
        </div>

        <ConfirmDialog
          open={confirmSubmitOpen}
          title="Submit Quiz?"
          message={`You have answered ${answeredCount} of ${questions.length} questions (${unansweredCount} unanswered). Once submitted, answers cannot be changed.`}
          confirmText="Submit Final Answers"
          variant="primary"
          loading={submittingQuiz}
          onConfirm={handleSubmitQuiz}
          onCancel={() => setConfirmSubmitOpen(false)}
        />
      </div>
    );
  }

  // Setup Form View
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Practice MCQs</h1>
        <p className="mt-1 text-sm text-slate-600">
          Configure your A/L practice session by stream, subject, lesson, and question count.
        </p>
      </div>

      <form
        onSubmit={handleStartQuiz}
        className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              1. A/L Stream
            </label>
            <select
              value={selectedStream}
              onChange={(e) => setSelectedStream(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">Select stream</option>
              {streams.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              2. Subject
            </label>
            <select
              value={selectedSubject}
              onChange={(e) => {
                setSelectedSubject(e.target.value);
                setSelectedLesson('');
              }}
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">Select subject</option>
              {subjects.map((sub) => (
                <option key={sub._id} value={sub._id}>
                  {sub.name} {sub.code ? `(${sub.code})` : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">
            3. Lesson / Topic (Optional)
          </label>
          <select
            value={selectedLesson}
            onChange={(e) => setSelectedLesson(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">All Lessons in Subject</option>
            {lessons.map((l) => (
              <option key={l._id} value={l._id}>
                {l.title}
              </option>
            ))}
          </select>
        </div>
        <label className="flex items-start gap-3 p-4 rounded-xl border border-amber-200 bg-amber-50/60 cursor-pointer">
          <input
            type="checkbox"
            checked={wrongAnswersOnly}
            onChange={(e) => setWrongAnswersOnly(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          <span>
            <span className="block text-sm font-semibold text-slate-800">
              Practice questions I answered incorrectly
            </span>
            <span className="mt-0.5 block text-xs text-slate-600">
              Only questions you previously answered wrong in completed quizzes will be included.
            </span>
          </span>
        </label>
        {subTopics.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {['', ...subTopics].map((s) => (
              <button
                type="button"
                key={s}
                onClick={() => setSelectedSubTopic(s)}
                className={`px-4 py-2 rounded-full border text-sm ${activeSubTopic === s
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-slate-700 border-slate-300'
                  }`}
              >
                {s || 'ALL'}
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              4. Number of Questions
            </label>
            <select
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {[5, 10, 15, 20, 30, 40, 50].map((num) => (
                <option key={num} value={num}>
                  {num} Questions
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              5. Countdown Timer (Optional)
            </label>
            <select
              value={timeLimitMinutes}
              onChange={(e) => setTimeLimitMinutes(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">No Time Limit</option>
              <option value="5">5 Minutes</option>
              <option value="10">10 Minutes</option>
              <option value="20">20 Minutes</option>
              <option value="30">30 Minutes</option>
              <option value="60">60 Minutes</option>
            </select>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-sm text-slate-700">
            <BookOpen className="w-4 h-4 text-indigo-600" />
            <span>
              {wrongAnswersOnly ? 'Available Incorrect Questions:' : 'Available Published MCQs:'}
            </span>
          </div>
          <span
            className={`text-sm font-bold ${availableCount > 0 ? 'text-teal-700' : 'text-rose-600'
              }`}
          >
            {availableCount} Questions
          </span>
        </div>

        <button
          type="submit"
          disabled={startingQuiz || availableCount === 0}
          className="w-full flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors disabled:opacity-50"
        >
          <Play className="w-4 h-4" />
          <span>
            {startingQuiz
              ? 'Preparing Quiz...'
              : wrongAnswersOnly
                ? 'Practice Wrong Answers'
                : 'Start MCQ Practice'}
          </span>
        </button>
      </form>
    </div>
  );
}
