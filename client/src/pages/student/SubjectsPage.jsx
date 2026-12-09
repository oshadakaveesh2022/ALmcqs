import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Layers, Play, ChevronRight } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';

export default function SubjectsPage() {
  const { user } = useAuth();
  const [streams, setStreams] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [lessons, setLessons] = useState([]);
  const [selectedStream, setSelectedStream] = useState(
    user?.stream?._id || user?.stream || ''
  );
  const [expandedSubject, setExpandedSubject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedStream) return;
    api
      .get(`/subjects?stream=${selectedStream}&activeOnly=true`)
      .then((res) => setSubjects(res.data.subjects || []))
      .catch((err) => setError(getErrorMessage(err)));
  }, [selectedStream]);

  const handleToggleSubject = async (subjectId) => {
    if (expandedSubject === subjectId) {
      setExpandedSubject(null);
      return;
    }
    setExpandedSubject(subjectId);
    try {
      const res = await api.get(`/lessons?subject=${subjectId}&activeOnly=true`);
      setLessons(res.data.lessons || []);
    } catch {
      setLessons([]);
    }
  };

  if (loading) return <LoadingSpinner label="Loading A/L subjects..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">A/L Subjects & Lessons</h1>
          <p className="mt-1 text-sm text-slate-600">
            Explore subjects and lessons organized by Sri Lankan GCE A/L stream.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-slate-400" />
          <select
            value={selectedStream}
            onChange={(e) => {
              setSelectedStream(e.target.value);
              setExpandedSubject(null);
            }}
            className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {streams.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {subjects.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No subjects found"
          description="No active subjects have been added to this A/L stream yet."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {subjects.map((sub) => {
            const isExpanded = expandedSubject === sub._id;
            return (
              <div
                key={sub._id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      {sub.code && (
                        <span className="inline-block px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[11px] font-bold mb-1.5">
                          {sub.code}
                        </span>
                      )}
                      <h2 className="text-lg font-bold text-slate-900">{sub.name}</h2>
                    </div>
                    <span className="text-xs font-semibold text-teal-700 bg-teal-50 px-2.5 py-1 rounded-full">
                      {sub.questionCount} MCQs
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm text-slate-600">
                    {sub.description || 'GCE Advanced Level syllabus coverage.'}
                  </p>
                </div>

                <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => handleToggleSubject(sub._id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-indigo-600"
                  >
                    <span>
                      {isExpanded ? 'Hide Lessons' : `View Lessons (${sub.lessonCount})`}
                    </span>
                    <ChevronRight
                      className={`w-3.5 h-3.5 transition-transform ${
                        isExpanded ? 'rotate-90' : ''
                      }`}
                    />
                  </button>

                  <Link
                    to={`/practice?subject=${sub._id}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Practice Subject</span>
                  </Link>
                </div>

                {isExpanded && (
                  <div className="mt-4 pt-3 border-t border-slate-100 space-y-2">
                    {lessons.length === 0 ? (
                      <p className="text-xs text-slate-500">No lessons added yet.</p>
                    ) : (
                      lessons.map((lesson) => (
                        <div
                          key={lesson._id}
                          className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200/70"
                        >
                          <div>
                            <p className="text-xs font-semibold text-slate-900">
                              {lesson.title}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {lesson.questionCount} published MCQs
                            </p>
                          </div>
                          <Link
                            to={`/practice?subject=${sub._id}&lesson=${lesson._id}`}
                            className="text-xs font-semibold text-indigo-600 hover:underline"
                          >
                            Practice
                          </Link>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
