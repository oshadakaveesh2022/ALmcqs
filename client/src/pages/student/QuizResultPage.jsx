import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  MinusCircle,
  Clock,
  Award,
  ArrowLeft,
  RotateCcw,
  BookOpen,
} from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import MathText from '../../components/MathText';

const OPTION_LABELS = ['A', 'B', 'C', 'D'];

export default function QuizResultPage() {
  const { id } = useParams();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/quiz/results/${id}`)
      .then((res) => setResult(res.data.result))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <LoadingSpinner label="Loading quiz results..." />;

  if (error) {
    return (
      <div className="space-y-4">
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
        <Link to="/results" className="text-sm font-semibold text-indigo-600 hover:underline">
          Back to My Results
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/results"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Results</span>
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">
            {result.subject?.name} — Quiz Review
          </h1>
          <p className="text-sm text-slate-600">
            {result.stream?.name} • {result.lesson?.title || 'All Lessons'} •{' '}
            {new Date(result.submittedAt).toLocaleString()}
          </p>
        </div>

        <Link
          to={`/practice?subject=${result.subject?._id}`}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Practice Again</span>
        </Link>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-xs text-slate-500">Total Marks</p>
          <p className="mt-1 text-xl font-bold text-slate-900">
            {result.score} / {result.totalQuestions}
          </p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-xs text-slate-500">Percentage</p>
          <p className="mt-1 text-xl font-bold text-indigo-600">
            {result.percentage}%
          </p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-xs text-slate-500">Accuracy</p>
          <p className="mt-1 text-xl font-bold text-teal-600">
            {result.accuracy}%
          </p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-xs text-slate-500">Correct</p>
          <p className="mt-1 text-xl font-bold text-emerald-600">
            {result.correctCount}
          </p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-xs text-slate-500">Incorrect</p>
          <p className="mt-1 text-xl font-bold text-rose-600">
            {result.incorrectCount}
          </p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <p className="text-xs text-slate-500">Time Taken</p>
          <p className="mt-1 text-xl font-bold text-slate-900 flex items-center gap-1">
            <Clock className="w-4 h-4 text-slate-400" />
            {Math.floor(result.timeTaken / 60)}m {result.timeTaken % 60}s
          </p>
        </div>
      </div>

      {/* Detailed Question Review */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <Award className="w-5 h-5 text-indigo-600" />
          <span>Detailed Answers & Explanations</span>
        </h2>

        {result.reviewItems.map((item, idx) => {
          const isUnanswered = item.selectedOption === null || item.selectedOption === undefined;
          return (
            <div
              key={item._id}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold">
                    Q{idx + 1}
                  </span>
                  {item.lesson?.title && (
                    <span className="text-xs text-slate-500">{item.lesson.title}</span>
                  )}
                </div>

                {isUnanswered ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold">
                    <MinusCircle className="w-3.5 h-3.5" />
                    Unanswered
                  </span>
                ) : item.isCorrect ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Correct
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 text-xs font-semibold">
                    <XCircle className="w-3.5 h-3.5" />
                    Incorrect
                  </span>
                )}
              </div>

              <div className="text-base font-medium text-slate-900 leading-relaxed">
                <MathText text={item.questionText} />
              </div>

              {item.image && (
                <img
                  src={item.image}
                  alt="Question diagram"
                  className="max-h-56 rounded-xl border border-slate-200 object-contain"
                />
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {item.options.map((opt, optIdx) => {
                  const isCorrectOpt = optIdx === item.correctAnswer;
                  const isStudentOpt = optIdx === item.selectedOption;

                  let style = 'border-slate-200 bg-slate-50/50 text-slate-700';
                  if (isCorrectOpt) {
                    style = 'border-emerald-500 bg-emerald-50 text-emerald-900';
                  } else if (isStudentOpt && !isCorrectOpt) {
                    style = 'border-rose-400 bg-rose-50 text-rose-900';
                  }

                  return (
                    <div
                      key={optIdx}
                      className={`p-3 rounded-xl border flex items-start gap-2.5 text-sm ${style}`}
                    >
                      <span className="font-bold shrink-0">
                        {OPTION_LABELS[optIdx]}.
                      </span>
                      <span className="flex-1">
                        <MathText text={opt} />
                      </span>
                      {isCorrectOpt && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      )}
                      {isStudentOpt && !isCorrectOpt && (
                        <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200 text-sm text-slate-800">
                <p className="text-xs font-bold uppercase tracking-wider text-indigo-700 mb-1 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" />
                  Explanation
                </p>
                <MathText text={item.explanation} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
