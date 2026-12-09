import { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, FileText } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import ConfirmDialog from '../../components/ConfirmDialog';

export default function ManageLessonsPage() {
  const toast = useToast();
  const [streams, setStreams] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [lessons, setLessons] = useState([]);
  const [filterSubject, setFilterSubject] = useState('');
  const [loading, setLoading] = useState(true);

  const [editingId, setEditingId] = useState(null);
  const [stream, setStream] = useState('');
  const [subject, setSubject] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [order, setOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [subTopicsText, setSubTopicsText] = useState('');
  const fetchLessons = async () => {
    try {
      const query = filterSubject ? `?subject=${filterSubject}` : '';
      const { data } = await api.get(`/lessons${query}`);
      setLessons(data.lessons || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    Promise.all([api.get('/streams'), api.get('/subjects')])
      .then(([sRes, subRes]) => {
        const sList = sRes.data.streams || [];
        const subList = subRes.data.subjects || [];
        setStreams(sList);
        setSubjects(subList);
        if (sList.length > 0) setStream(sList[0]._id);
      })
      .catch(() => { });
  }, []);

  useEffect(() => {
    fetchLessons();
  }, [filterSubject]);

  const filteredFormSubjects = subjects.filter(
    (s) => !stream || String(s.stream?._id || s.stream) === String(stream)
  );

  useEffect(() => {
    if (
      filteredFormSubjects.length > 0 &&
      !filteredFormSubjects.some((s) => s._id === subject)
    ) {
      setSubject(filteredFormSubjects[0]._id);
    }
  }, [stream, subjects]);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setOrder(0);
    setIsActive(true);
    setSubTopicsText('');
  };

  const handleEdit = (lesson) => {
    setEditingId(lesson._id);
    setStream(lesson.stream?._id || lesson.stream);
    setSubject(lesson.subject?._id || lesson.subject);
    setTitle(lesson.title);
    setDescription(lesson.description || '');
    setOrder(lesson.order || 0);
    setIsActive(lesson.isActive);
    setSubTopicsText((lesson.subTopics || []).join('\n'));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        stream,
        subject,
        title: title.trim(),
        description: description.trim(),
        order: Number(order),
        isActive,
        subTopics: subTopicsText.split('\n').map((s) => s.trim()).filter(Boolean),
      };
      if (editingId) {
        const { data } = await api.put(`/lessons/${editingId}`, payload);
        toast.success(data.message);
      } else {
        const { data } = await api.post('/lessons', payload);
        toast.success(data.message);
      }
      resetForm();
      fetchLessons();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const { data } = await api.delete(`/lessons/${deleteTarget._id}`);
      toast.success(data.message);
      setDeleteTarget(null);
      fetchLessons();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading lessons..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Manage Lessons</h1>
          <p className="mt-1 text-sm text-slate-600">
            Organize syllabus topics and lessons inside each A/L subject.
          </p>
        </div>

        <select
          value={filterSubject}
          onChange={(e) => setFilterSubject(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">All Subjects</option>
          {subjects.map((sub) => (
            <option key={sub._id} value={sub._id}>
              {sub.name} ({sub.stream?.name})
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleSubmit}
          className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4 h-fit"
        >
          <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <FileText className="w-4 h-4 text-indigo-600" />
            <span>{editingId ? 'Edit Lesson' : 'Add Lesson'}</span>
          </h2>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              A/L Stream
            </label>
            <select
              value={stream}
              onChange={(e) => setStream(e.target.value)}
              required
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {streams.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Subject
            </label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {filteredFormSubjects.map((sub) => (
                <option key={sub._id} value={sub._id}>
                  {sub.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Lesson Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Rotational Motion"
              required
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Sub-topics (Optional, one per line)
            </label>
            <textarea
              rows={4}
              value={subTopicsText}
              onChange={(e) => setSubTopicsText(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Order
              </label>
              <input
                type="number"
                value={order}
                onChange={(e) => setOrder(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span>Active</span>
              </label>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              <span>{saving ? 'Saving...' : editingId ? 'Update Lesson' : 'Create Lesson'}</span>
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                <tr>
                  <th className="px-6 py-3.5 font-medium">Lesson</th>
                  <th className="px-6 py-3.5 font-medium">Subject & Stream</th>
                  <th className="px-6 py-3.5 font-medium">MCQs</th>
                  <th className="px-6 py-3.5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {lessons.map((l) => (
                  <tr key={l._id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4">
                      <p className="font-semibold text-slate-900">{l.title}</p>
                      <p className="text-xs text-slate-500 line-clamp-1">{l.description}</p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-slate-900 font-medium">{l.subject?.name}</p>
                      <p className="text-xs text-slate-500">{l.stream?.name}</p>
                    </td>
                    <td className="px-6 py-4 text-xs font-semibold text-teal-700">
                      {l.questionCount}
                    </td>
                    <td className="px-6 py-4 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => handleEdit(l)}
                        className="p-1.5 rounded-lg text-indigo-600 hover:bg-indigo-50"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(l)}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Lesson"
        message={`Are you sure you want to delete "${deleteTarget?.title}"?`}
        confirmText="Delete"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
