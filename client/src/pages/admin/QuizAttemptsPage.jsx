import { useState, useEffect } from 'react';
import { ClipboardList, Clock } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';

export default function QuizAttemptsPage() {
  const [attempts, setAttempts] = useState([]);
  const [streams, setStreams] = useState([]);
  const [filterStream, setFilterStream] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/streams').then((res) => setStreams(res.data.streams || [])).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const query = filterStream ? `?stream=${filterStream}` : '';
    api
      .get(`/admin/quiz-attempts${query}`)
      .then((res) => setAttempts(res.data.attempts || []))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [filterStream]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Quiz Attempts</h1>
          <p className="mt-1 text-sm text-slate-600">
            Monitor student quiz submissions and scores across all A/L streams.
          </p>
        </div>

        <select
          value={filterStream}
          onChange={(e) => setFilterStream(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="">All Streams</option>
          {streams.map((s) => (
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
        <LoadingSpinner label="Loading quiz attempts..." />
      ) : attempts.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No quiz attempts yet"
          description="Submitted student quiz attempts will appear here."
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                <tr>
                  <th className="px-6 py-3.5 font-medium">Student</th>
                  <th className="px-6 py-3.5 font-medium">Subject</th>
                  <th className="px-6 py-3.5 font-medium">Stream</th>
                  <th className="px-6 py-3.5 font-medium">Score</th>
                  <th className="px-6 py-3.5 font-medium">Time Taken</th>
                  <th className="px-6 py-3.5 font-medium">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {attempts.map((att) => (
                  <tr key={att._id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4">
                      <p className="font-semibold text-slate-900">{att.student?.fullName}</p>
                      <p className="text-xs text-slate-500">{att.student?.email}</p>
                    </td>
                    <td className="px-6 py-4 text-slate-900 font-medium">
                      {att.subject?.name}
                    </td>
                    <td className="px-6 py-4 text-slate-600">{att.stream?.name}</td>
                    <td className="px-6 py-4">
                      <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold">
                        {att.score}/{att.totalQuestions} ({att.percentage}%)
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {Math.floor(att.timeTaken / 60)}m {att.timeTaken % 60}s
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-500">
                      {new Date(att.submittedAt).toLocaleString()}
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
