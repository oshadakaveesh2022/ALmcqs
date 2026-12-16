import { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  Eye,
  HelpCircle,
  Image as ImageIcon,
  X,
  Upload,
} from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import ConfirmDialog from '../../components/ConfirmDialog';
import MathText from '../../components/MathText';
import EmptyState from '../../components/EmptyState';
import BulkQuestionUploadModal from './BulkQuestionUploadModal';

const OPTION_LABELS = ['A', 'B', 'C', 'D'];

const emptyForm = {
  stream: '',
  subject: '',
  lesson: '',
  questionText: '',
  options: ['', '', '', ''],
  correctAnswer: 0,
  explanation: '',
  difficulty: 'Medium',
  status: 'published',
  imageFile: null,
  existingImage: '',
  removeImage: false,
  subTopic: '',
};

export default function ManageQuestionsPage() {
  const toast = useToast();
  const [streams, setStreams] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [lessons, setLessons] = useState([]);

  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [filterStream, setFilterStream] = useState('');
  const [filterSubject, setFilterSubject] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterDifficulty, setFilterDifficulty] = useState('');

  // Modal / Form state
  const [showForm, setShowForm] = useState(false);
  const [showBulkUpload, setShowBulkUpload] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [showPreview, setShowPreview] = useState(false);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    Promise.all([api.get('/streams'), api.get('/subjects'), api.get('/lessons')])
      .then(([sRes, subRes, lRes]) => {
        const sList = sRes.data.streams || [];
        setStreams(sList);
        setSubjects(subRes.data.subjects || []);
        setLessons(lRes.data.lessons || []);
      })
      .catch(() => { });
  }, []);

  const fetchQuestions = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: '50' });
      if (search.trim()) params.append('search', search.trim());
      if (filterStream) params.append('stream', filterStream);
      if (filterSubject) params.append('subject', filterSubject);
      if (filterStatus) params.append('status', filterStatus);
      if (filterDifficulty) params.append('difficulty', filterDifficulty);

      const { data } = await api.get(`/questions?${params.toString()}`);
      setQuestions(data.questions || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, filterStream, filterSubject, filterStatus, filterDifficulty, toast]);

  useEffect(() => {
    const timer = setTimeout(fetchQuestions, 250);
    return () => clearTimeout(timer);
  }, [fetchQuestions]);

  const formSubjects = subjects.filter(
    (s) => !form.stream || String(s.stream?._id || s.stream) === String(form.stream)
  );
  const formLessons = lessons.filter(
    (l) => !form.subject || String(l.subject?._id || l.subject) === String(form.subject)
  );
  const subTopics = lessons.find((l) => l._id === form.lesson)?.subTopics || [];

  const openCreateModal = () => {
    const defaultStream = streams[0]?._id || '';
    const defaultSub =
      subjects.find((s) => String(s.stream?._id || s.stream) === String(defaultStream))
        ?._id || '';
    const defaultLesson =
      lessons.find((l) => String(l.subject?._id || l.subject) === String(defaultSub))
        ?._id || '';

    setEditingId(null);
    setForm({
      ...emptyForm,
      stream: defaultStream,
      subject: defaultSub,
      lesson: defaultLesson,
    });
    setShowPreview(false);
    setShowForm(true);
  };

  const openEditModal = (q) => {
    setEditingId(q._id);
    setForm({
      stream: q.stream?._id || q.stream,
      subject: q.subject?._id || q.subject,
      lesson: q.lesson?._id || q.lesson,
      questionText: q.questionText,
      options: [...q.options],
      correctAnswer: q.correctAnswer,
      explanation: q.explanation,
      difficulty: q.difficulty,
      status: q.status,
      imageFile: null,
      existingImage: q.image || '',
      removeImage: false,
      subTopic: q.subTopic || '',
    });
    setShowPreview(false);
    setShowForm(true);
  };

  const handleOptionChange = (idx, val) => {
    setForm((prev) => {
      const next = [...prev.options];
      next[idx] = val;
      return { ...prev, options: next };
    });
  };

  const handleSaveQuestion = async (e) => {
    e.preventDefault();
    if (form.options.some((o) => !o.trim())) {
      toast.error('All four answer options are required.');
      return;
    }

    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('stream', form.stream);
      fd.append('subject', form.subject);
      fd.append('lesson', form.lesson);
      fd.append('subTopic', subTopics.includes(form.subTopic) ? form.subTopic : '');
      fd.append('questionText', form.questionText.trim());
      fd.append('options', JSON.stringify(form.options.map((o) => o.trim())));
      fd.append('correctAnswer', String(form.correctAnswer));
      fd.append('explanation', form.explanation.trim());
      fd.append('difficulty', form.difficulty);
      fd.append('status', form.status);
      if (form.imageFile) {
        fd.append('image', form.imageFile);
      }
      if (form.removeImage) {
        fd.append('removeImage', 'true');
      }

      const config = { headers: { 'Content-Type': 'multipart/form-data' } };
      if (editingId) {
        const { data } = await api.put(`/questions/${editingId}`, fd, config);
        toast.success(data.message);
      } else {
        const { data } = await api.post('/questions', fd, config);
        toast.success(data.message);
      }
      setShowForm(false);
      fetchQuestions();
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
      const { data } = await api.delete(`/questions/${deleteTarget._id}`);
      toast.success(data.message);
      setDeleteTarget(null);
      fetchQuestions();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Manage MCQ Questions</h1>
          <p className="mt-1 text-sm text-slate-600">
            Create, edit, publish, and filter MCQs with KaTeX math notation ($...$) and diagrams.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowBulkUpload(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-100"
          >
            <Upload className="h-4 w-4" />
            <span>Bulk Upload CSV</span>
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" />
            <span>New MCQ Question</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search question text..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <select
          value={filterStream}
          onChange={(e) => {
            setFilterStream(e.target.value);
            setFilterSubject('');
          }}
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="">All Streams</option>
          {streams.map((s) => (
            <option key={s._id} value={s._id}>
              {s.name}
            </option>
          ))}
        </select>

        <select
          value={filterSubject}
          onChange={(e) => setFilterSubject(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="">All Subjects</option>
          {subjects
            .filter((sub) => !filterStream || String(sub.stream?._id) === filterStream)
            .map((sub) => (
              <option key={sub._id} value={sub._id}>
                {sub.name}
              </option>
            ))}
        </select>

        <div className="flex gap-2">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="">All Status</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
          <select
            value={filterDifficulty}
            onChange={(e) => setFilterDifficulty(e.target.value)}
            className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="">Difficulty</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>
        </div>
      </div>

      {/* Questions List */}
      {loading ? (
        <LoadingSpinner label="Loading question bank..." />
      ) : questions.length === 0 ? (
        <EmptyState
          icon={HelpCircle}
          title="No questions found"
          description="No MCQ questions match your current filters."
          action={
            <button
              type="button"
              onClick={openCreateModal}
              className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
            >
              Add First Question
            </button>
          }
        />
      ) : (
        <div className="space-y-3">
          {questions.map((q) => (
            <div
              key={q._id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-semibold">
                    {q.stream?.name}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium">
                    {q.subject?.name} • {q.lesson?.title}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-semibold ${q.difficulty === 'Easy'
                      ? 'bg-emerald-50 text-emerald-700'
                      : q.difficulty === 'Medium'
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-rose-50 text-rose-700'
                      }`}
                  >
                    {q.difficulty}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-semibold ${q.status === 'published'
                      ? 'bg-teal-50 text-teal-700'
                      : 'bg-slate-200 text-slate-600'
                      }`}
                  >
                    {q.status === 'published' ? 'Published' : 'Draft'}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditModal(q)}
                    className="p-1.5 rounded-lg text-indigo-600 hover:bg-indigo-50"
                    title="Edit Question"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(q)}
                    className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                    title="Delete Question"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="text-sm font-medium text-slate-900">
                <MathText text={q.questionText} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {q.options.map((opt, idx) => (
                  <div
                    key={idx}
                    className={`px-3 py-2 rounded-xl border ${idx === q.correctAnswer
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                  >
                    <span className="font-bold mr-1.5">{OPTION_LABELS[idx]}.</span>
                    <MathText text={opt} />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Question Modal */}
      {showBulkUpload && (
        <BulkQuestionUploadModal
          streams={streams}
          subjects={subjects}
          lessons={lessons}
          onClose={() => setShowBulkUpload(false)}
          onUploaded={() => {
            setShowBulkUpload(false);
            fetchQuestions();
          }}
        />
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-slate-900">
                {editingId ? 'Edit MCQ Question' : 'Create MCQ Question'}
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowPreview((p) => !p)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{showPreview ? 'Edit Mode' : 'Preview KaTeX'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {showPreview ? (
              <div className="space-y-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-xs font-bold uppercase text-indigo-600">
                  Live KaTeX Preview
                </p>
                <div className="text-base font-medium text-slate-900">
                  <MathText text={form.questionText || 'Question text...'} />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {form.options.map((opt, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-xl border text-sm ${idx === Number(form.correctAnswer)
                        ? 'bg-emerald-50 border-emerald-400'
                        : 'bg-white border-slate-200'
                        }`}
                    >
                      <span className="font-bold mr-1.5">{OPTION_LABELS[idx]}.</span>
                      <MathText text={opt || `Option ${OPTION_LABELS[idx]}`} />
                    </div>
                  ))}
                </div>
                <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-sm">
                  <p className="text-xs font-bold text-indigo-700 mb-1">Explanation:</p>
                  <MathText text={form.explanation || 'Explanation text...'} />
                </div>
              </div>
            ) : (
              <form onSubmit={handleSaveQuestion} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      A/L Stream
                    </label>
                    <select
                      value={form.stream}
                      onChange={(e) => {
                        const nextStream = e.target.value;
                        const firstSub =
                          subjects.find(
                            (s) => String(s.stream?._id || s.stream) === nextStream
                          )?._id || '';
                        const firstLesson =
                          lessons.find(
                            (l) => String(l.subject?._id || l.subject) === firstSub
                          )?._id || '';
                        setForm((prev) => ({
                          ...prev,
                          stream: nextStream,
                          subject: firstSub,
                          lesson: firstLesson,
                        }));
                      }}
                      required
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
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
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Subject
                    </label>
                    <select
                      value={form.subject}
                      onChange={(e) => {
                        const nextSub = e.target.value;
                        const firstLesson =
                          lessons.find(
                            (l) => String(l.subject?._id || l.subject) === nextSub
                          )?._id || '';
                        setForm((prev) => ({
                          ...prev,
                          subject: nextSub,
                          lesson: firstLesson,
                        }));
                      }}
                      required
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      <option value="">Select subject</option>
                      {formSubjects.map((s) => (
                        <option key={s._id} value={s._id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Lesson
                    </label>
                    <select
                      value={form.lesson}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, lesson: e.target.value }))
                      }
                      required
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      <option value="">Select lesson</option>
                      {formLessons.map((l) => (
                        <option key={l._id} value={l._id}>
                          {l.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  {subTopics.length > 0 && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Sub-topic
                      </label>
                      <select
                        value={form.subTopic}
                        onChange={(e) => setForm((prev) => ({ ...prev, subTopic: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                      >
                        <option value="">General (No sub-topic)</option>
                        {subTopics.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Question Text (supports KaTeX: wrap math in $...$ or $$...$$)
                  </label>
                  <textarea
                    rows={3}
                    value={form.questionText}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, questionText: e.target.value }))
                    }
                    placeholder="e.g., Find $\frac{d}{dx}(x^2)$..."
                    required
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Diagram / Image Attachment (Optional)
                  </label>
                  <div className="flex items-center gap-3">
                    <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
                      <ImageIcon className="w-4 h-4 text-slate-500" />
                      <span>
                        {form.imageFile ? form.imageFile.name : 'Choose Image'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            imageFile: e.target.files?.[0] || null,
                            removeImage: false,
                          }))
                        }
                      />
                    </label>
                    {(form.existingImage || form.imageFile) && !form.removeImage && (
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            imageFile: null,
                            removeImage: true,
                          }))
                        }
                        className="text-xs text-rose-600 hover:underline"
                      >
                        Remove image
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {form.options.map((opt, idx) => (
                    <div key={idx}>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Option {OPTION_LABELS[idx]}
                      </label>
                      <input
                        type="text"
                        value={opt}
                        onChange={(e) => handleOptionChange(idx, e.target.value)}
                        required
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Correct Answer
                    </label>
                    <select
                      value={form.correctAnswer}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          correctAnswer: Number(e.target.value),
                        }))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      {OPTION_LABELS.map((lbl, idx) => (
                        <option key={lbl} value={idx}>
                          Option {lbl}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Difficulty
                    </label>
                    <select
                      value={form.difficulty}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, difficulty: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      <option value="Easy">Easy</option>
                      <option value="Medium">Medium</option>
                      <option value="Hard">Hard</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Status
                    </label>
                    <select
                      value={form.status}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, status: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      <option value="published">Published</option>
                      <option value="draft">Draft</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Detailed Explanation (shown after quiz submission)
                  </label>
                  <textarea
                    rows={3}
                    value={form.explanation}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, explanation: e.target.value }))
                    }
                    required
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-sm font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold disabled:opacity-60"
                  >
                    {saving
                      ? 'Saving...'
                      : editingId
                        ? 'Update Question'
                        : 'Create Question'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete MCQ Question"
        message="Are you sure you want to permanently delete this question?"
        confirmText="Delete"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
