import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { History, Clock, ArrowRight, Award } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';

export default function HistoryPage({ mode = 'history' }) {
  const [attempts, setAttempts] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [subjectFilter, setSubjectFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/subjects').then((res) => setSubjects(res.data.subjects || [])).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const query = subjectFilter ? `?subject=${subjectFilter}` : '';
    api
      .get(`/quiz/history${query}`)
      .then((res) => setAttempts(res.data.attempts || []))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [subjectFilter]);

  const isResults = mode === 'results';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {isResults ? 'My Quiz Results' : 'Practice History'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {isResults
              ? 'Review your scores, accuracy, and detailed MCQ explanations.'
              : 'Complete timeline of all your submitted A/L MCQ practice sessions.'}
          </p>
        </div>

        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">All Subjects</option>
          {subjects.map((s) => (
            <option key={s._id} value={s._id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading quiz records..." />
      ) : attempts.length === 0 ? (
        <EmptyState
          icon={isResults ? Award : History}
          title="No quiz attempts found"
          description="You haven't completed any MCQ practice quizzes matching this filter yet."
          action={
            <Link
              to="/practice"
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
            >
              Start Practice Quiz
            </Link>
          }
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                <tr>
                  <th className="px-6 py-3.5 font-medium">Subject & Stream</th>
                  <th className="px-6 py-3.5 font-medium">Lesson</th>
                  <th className="px-6 py-3.5 font-medium">Score</th>
                  <th className="px-6 py-3.5 font-medium">Correct / Wrong</th>
                  <th className="px-6 py-3.5 font-medium">Time Taken</th>
                  <th className="px-6 py-3.5 font-medium">Submitted</th>
                  <th className="px-6 py-3.5 font-medium text-right">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {attempts.map((att) => (
                  <tr key={att._id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4">
                      <p className="font-semibold text-slate-900">{att.subject?.name}</p>
                      <p className="text-xs text-slate-500">{att.stream?.name}</p>
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {att.lesson?.title || 'All Lessons'}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          att.percentage >= 70
                            ? 'bg-emerald-50 text-emerald-700'
                            : att.percentage >= 50
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {att.score}/{att.totalQuestions} ({att.percentage}%)
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs">
                      <span className="text-emerald-700 font-semibold">
                        {att.correctCount} ✓
                      </span>{' '}
                      /{' '}
                      <span className="text-rose-600 font-semibold">
                        {att.incorrectCount} ✗
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {Math.floor(att.timeTaken / 60)}m {att.timeTaken % 60}s
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-500 text-xs">
                      {new Date(att.submittedAt).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link
                        to={`/results/${att._id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs font-semibold"
                      >
                        <span>Details</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
