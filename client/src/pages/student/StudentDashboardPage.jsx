import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Target,
  TrendingUp,
  BookOpen,
  Play,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  Clock,
  RotateCcw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import api, { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';

const PIE_COLORS = ['#0d9488', '#f43f5e', '#94a3b8'];

export default function StudentDashboardPage() {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/analytics/student')
      .then((res) => setAnalytics(res.data.analytics))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading your learning analytics..." />;

  if (error) {
    return (
      <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
        {error}
      </div>
    );
  }

  const pieData = [
    { name: 'Correct', value: analytics?.totalCorrect || 0 },
    { name: 'Incorrect', value: analytics?.totalIncorrect || 0 },
    { name: 'Unanswered', value: analytics?.totalUnanswered || 0 },
  ].filter((d) => d.value > 0);
  const subjectWithMistakes = analytics?.subjectPerformance?.find(
    (subject) => subject.incorrect > 0,
  );

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-slate-900 rounded-2xl p-6 sm:p-7 text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-sm">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-400">
            {user?.stream?.name || 'GCE A/L Student'}
            {user?.examYear ? ` • ${user.examYear} Exam` : ''}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">
            Welcome back, {user?.fullName}
          </h1>
          <p className="mt-1 text-sm text-slate-300">
            Track your A/L MCQ accuracy, identify weak topics, and practice past-paper style questions.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/practice"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-sm font-semibold transition-colors shrink-0"
          >
            <Play className="w-4 h-4" />
            <span>Start MCQ Practice</span>
          </Link>
          {analytics?.totalIncorrect > 0 && (
            <Link
              to={`/practice?wrong=true${
                subjectWithMistakes ? `&subject=${subjectWithMistakes.subjectId}` : ''
              }`}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-sm font-semibold transition-colors shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Practice Wrong Answers</span>
            </Link>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              Quizzes Completed
            </span>
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">
            {analytics?.totalQuizzes || 0}
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              Questions Attempted
            </span>
            <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">
            {analytics?.totalQuestionsAttempted || 0}
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              Overall Accuracy
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Target className="w-5 h-5" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">
            {analytics?.overallAccuracy || 0}%
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              Average Score
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">
            {analytics?.averageScore || 0}%
          </p>
        </div>
      </div>

      {analytics?.totalQuizzes === 0 ? (
        <EmptyState
          icon={Play}
          title="No quizzes completed yet"
          description="Start your first A/L MCQ practice session to see your learning progress charts, subject-wise accuracy, and personalized recommendations."
          action={
            <Link
              to="/practice"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
            >
              Start First Quiz
            </Link>
          }
        />
      ) : (
        <>
          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
              <h2 className="text-base font-semibold text-slate-900">
                Quiz Performance Over Time
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Score percentage across your recent practice sessions
              </p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analytics.progressOverTime}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#64748b' }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748b' }} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="percentage"
                      name="Score (%)"
                      stroke="#4f46e5"
                      fill="#e0e7ff"
                      strokeWidth={2.5}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
              <h2 className="text-base font-semibold text-slate-900">
                Answer Breakdown
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Correct vs incorrect vs unanswered
              </p>
              <div className="h-64 flex flex-col items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={80}
                      paddingAngle={3}
                    >
                      {pieData.map((entry, index) => (
                        <Cell
                          key={entry.name}
                          fill={PIE_COLORS[index % PIE_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex items-center gap-4 text-xs text-slate-600 mt-1">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-teal-600" />
                    Correct ({analytics.totalCorrect})
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                    Incorrect ({analytics.totalIncorrect})
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Subject-wise Performance & Recommendations */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
              <h2 className="text-base font-semibold text-slate-900">
                Subject-wise Accuracy
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Accuracy percentage across subjects you have practiced
              </p>
              {analytics.subjectPerformance.length > 0 ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.subjectPerformance}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="subjectName" tick={{ fontSize: 11, fill: '#64748b' }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748b' }} />
                      <Tooltip />
                      <Bar
                        dataKey="accuracy"
                        name="Accuracy (%)"
                        fill="#0d9488"
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-sm text-slate-500 py-8 text-center">
                  No subject performance data yet.
                </p>
              )}
            </div>

            <div className="space-y-6">
              {/* Weak Subjects */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                <div className="flex items-center gap-2 mb-3">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <h2 className="text-sm font-semibold text-slate-900">
                    Weak Subjects
                  </h2>
                </div>
                {analytics.weakSubjects.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Great job! No subjects below 65% accuracy.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {analytics.weakSubjects.map((s) => (
                      <div
                        key={s.subjectId}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/80"
                      >
                        <div>
                          <p className="text-xs font-semibold text-slate-900">
                            {s.subjectName}
                          </p>
                          <p className="text-[11px] text-amber-700">
                            {s.accuracy}% accuracy ({s.quizzes} quizzes)
                          </p>
                        </div>
                        <Link
                          to={`/practice?subject=${s.subjectId}`}
                          className="text-xs font-semibold text-indigo-600 hover:underline"
                        >
                          Practice
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recommended Subjects */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="w-4 h-4 text-indigo-600" />
                  <h2 className="text-sm font-semibold text-slate-900">
                    Recommended to Practice
                  </h2>
                </div>
                {analytics.recommendedSubjects.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Keep practicing your stream subjects regularly.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {analytics.recommendedSubjects.map((rec) => (
                      <div
                        key={rec.subjectId}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200"
                      >
                        <div>
                          <p className="text-xs font-semibold text-slate-900">
                            {rec.subjectName}
                          </p>
                          <p className="text-[11px] text-slate-500">{rec.reason}</p>
                        </div>
                        <Link
                          to={`/practice?subject=${rec.subjectId}`}
                          className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600 hover:bg-indigo-100"
                        >
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Recent Quiz History */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Recent Quiz History
              </h2>
              <Link
                to="/history"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-500"
              >
                View All
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                  <tr>
                    <th className="px-6 py-3 font-medium">Subject</th>
                    <th className="px-6 py-3 font-medium">Lesson</th>
                    <th className="px-6 py-3 font-medium">Score</th>
                    <th className="px-6 py-3 font-medium">Time</th>
                    <th className="px-6 py-3 font-medium">Date</th>
                    <th className="px-6 py-3 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {analytics.recentHistory.map((item) => (
                    <tr key={item._id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-3.5 font-medium text-slate-900">
                        {item.subject?.name}
                      </td>
                      <td className="px-6 py-3.5 text-slate-600">
                        {item.lesson?.title || 'All Lessons'}
                      </td>
                      <td className="px-6 py-3.5">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            item.percentage >= 70
                              ? 'bg-emerald-50 text-emerald-700'
                              : item.percentage >= 50
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {item.score}/{item.totalQuestions} ({item.percentage}%)
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          {Math.floor(item.timeTaken / 60)}m {item.timeTaken % 60}s
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-slate-500">
                        {new Date(item.submittedAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <Link
                          to={`/results/${item._id}`}
                          className="text-xs font-semibold text-indigo-600 hover:text-indigo-500"
                        >
                          Review
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
