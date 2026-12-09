import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  HelpCircle,
  BookOpen,
  ClipboardList,
  UserCheck,
  PlusCircle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import api, { getErrorMessage } from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function AdminDashboardPage() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/analytics/admin')
      .then((res) => setAnalytics(res.data.analytics))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading platform statistics..." />;

  if (error) {
    return (
      <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Platform-wide overview of Sri Lankan GCE A/L students, question bank, and quiz activity.
          </p>
        </div>

        <Link
          to="/admin/questions"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Manage Questions</span>
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 uppercase">Students</span>
            <Users className="w-5 h-5 text-indigo-600" />
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{analytics.totalStudents}</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 uppercase">Active (30d)</span>
            <UserCheck className="w-5 h-5 text-teal-600" />
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{analytics.activeStudents}</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 uppercase">MCQ Questions</span>
            <HelpCircle className="w-5 h-5 text-emerald-600" />
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{analytics.totalQuestions}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {analytics.publishedQuestions} published • {analytics.draftQuestions} draft
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 uppercase">Subjects</span>
            <BookOpen className="w-5 h-5 text-amber-600" />
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{analytics.totalSubjects}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {analytics.totalStreams} streams • {analytics.totalLessons} lessons
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 uppercase">Quiz Attempts</span>
            <ClipboardList className="w-5 h-5 text-indigo-600" />
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">
            {analytics.totalQuizzesAttempted}
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900 mb-4">
            Questions by A/L Stream
          </h2>
          {analytics.questionsByStream.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.questionsByStream}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748b' }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Questions" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-10 text-center">No questions yet.</p>
          )}
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900 mb-4">
            Subject Average Scores (%)
          </h2>
          {analytics.subjectPerformance.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.subjectPerformance}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748b' }} />
                  <Tooltip />
                  <Bar
                    dataKey="avgPercentage"
                    name="Avg Score (%)"
                    fill="#0d9488"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-10 text-center">
              No submitted quiz attempts yet.
            </p>
          )}
        </div>
      </div>

      {/* Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Recent Quiz Attempts</h2>
            <Link to="/admin/attempts" className="text-xs font-semibold text-indigo-600">
              View All
            </Link>
          </div>
          <div className="divide-y divide-slate-200">
            {analytics.recentAttempts.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">No recent quiz attempts.</p>
            ) : (
              analytics.recentAttempts.map((att) => (
                <div key={att._id} className="px-6 py-3.5 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {att.student?.fullName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {att.subject?.name} • {new Date(att.submittedAt).toLocaleString()}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold">
                    {att.percentage}%
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Newly Registered Students</h2>
            <Link to="/admin/students" className="text-xs font-semibold text-indigo-600">
              Manage
            </Link>
          </div>
          <div className="divide-y divide-slate-200">
            {analytics.recentStudents.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">No students registered yet.</p>
            ) : (
              analytics.recentStudents.map((st) => (
                <div key={st._id} className="px-6 py-3.5 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{st.fullName}</p>
                    <p className="text-xs text-slate-500">{st.email}</p>
                  </div>
                  <span className="text-xs font-medium text-teal-700 bg-teal-50 px-2.5 py-1 rounded-full">
                    {st.stream?.name || 'N/A'}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
