import { useState, useEffect, useCallback } from 'react';
import { Search, Users, ShieldAlert, ShieldCheck } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';

export default function ManageStudentsPage() {
  const toast = useToast();
  const [students, setStudents] = useState([]);
  const [streams, setStreams] = useState([]);
  const [search, setSearch] = useState('');
  const [streamFilter, setStreamFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.append('search', search.trim());
      if (streamFilter) params.append('stream', streamFilter);
      const { data } = await api.get(`/admin/students?${params.toString()}`);
      setStudents(data.students || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, streamFilter, toast]);

  useEffect(() => {
    api.get('/streams').then((res) => setStreams(res.data.streams || [])).catch(() => {});
  }, []);

  useEffect(() => {
    const timer = setTimeout(fetchStudents, 250);
    return () => clearTimeout(timer);
  }, [fetchStudents]);

  const handleToggleStatus = async (studentId) => {
    try {
      const { data } = await api.patch(`/admin/students/${studentId}/status`);
      setStudents((prev) =>
        prev.map((s) =>
          s._id === studentId ? { ...s, isActive: data.student.isActive } : s
        )
      );
      toast.success(data.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Manage Students</h1>
        <p className="mt-1 text-sm text-slate-600">
          View registered GCE A/L students, their practice activity, and account status.
        </p>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student name or email..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <select
          value={streamFilter}
          onChange={(e) => setStreamFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">All Streams</option>
          {streams.map((s) => (
            <option key={s._id} value={s._id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading students..." />
      ) : students.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No students found"
          description="No registered students match your search criteria."
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                <tr>
                  <th className="px-6 py-3.5 font-medium">Student</th>
                  <th className="px-6 py-3.5 font-medium">Stream & Year</th>
                  <th className="px-6 py-3.5 font-medium">Quizzes</th>
                  <th className="px-6 py-3.5 font-medium">Avg Score</th>
                  <th className="px-6 py-3.5 font-medium">Status</th>
                  <th className="px-6 py-3.5 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {students.map((st) => (
                  <tr key={st._id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4">
                      <p className="font-semibold text-slate-900">{st.fullName}</p>
                      <p className="text-xs text-slate-500">{st.email}</p>
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {st.stream?.name || 'N/A'} {st.examYear ? `(${st.examYear})` : ''}
                    </td>
                    <td className="px-6 py-4 font-medium text-slate-900">{st.quizCount}</td>
                    <td className="px-6 py-4 font-medium text-indigo-600">{st.avgScore}%</td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          st.isActive
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {st.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(st._id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                          st.isActive
                            ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                            : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        }`}
                      >
                        {st.isActive ? (
                          <>
                            <ShieldAlert className="w-3.5 h-3.5" />
                            <span>Deactivate</span>
                          </>
                        ) : (
                          <>
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>Activate</span>
                          </>
                        )}
                      </button>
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
