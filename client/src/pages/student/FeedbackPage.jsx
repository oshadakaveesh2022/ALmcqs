import { useState, useEffect } from 'react';
import { MessageSquare, Send, Star, CheckCircle2 } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';

const CATEGORIES = [
  { value: 'question_error', label: 'Wrong question / answer' },
  { value: 'app_bug', label: 'App bug / problem' },
  { value: 'content_request', label: 'Content request' },
  { value: 'account', label: 'Account issue' },
  { value: 'other', label: 'Other' },
];

const STATUS_STYLES = {
  open: 'bg-amber-50 text-amber-700 border-amber-200',
  in_review: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

const emptyForm = { type: 'feedback', category: 'other', subject: '', message: '', rating: 0 };

export default function FeedbackPage() {
  const toast = useToast();
  const [form, setForm] = useState(emptyForm);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const load = () =>
    api
      .get('/feedback/mine')
      .then((res) => setItems(res.data.items || []))
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/feedback', {
        ...form,
        rating: form.type === 'feedback' && form.rating ? form.rating : null,
      });
      toast.success(form.type === 'complaint' ? 'Complaint submitted.' : 'Thanks for your feedback!');
      setForm(emptyForm);
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls =
    'w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Feedback & Complaints</h1>
        <p className="mt-1 text-sm text-slate-600">
          Tell us what is good, what is wrong, or what you want added. Admin replies appear below.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4"
      >
        <div className="flex gap-2">
          {['feedback', 'complaint'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setForm((f) => ({ ...f, type: t }))}
              className={`px-4 py-2 rounded-xl text-sm font-medium border transition-colors capitalize ${
                form.type === t
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Category</label>
            <select value={form.category} onChange={set('category')} className={inputCls}>
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Subject</label>
            <input
              value={form.subject}
              onChange={set('subject')}
              maxLength={120}
              required
              placeholder="Short title"
              className={inputCls}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Message</label>
          <textarea
            value={form.message}
            onChange={set('message')}
            rows={5}
            minLength={10}
            maxLength={2000}
            required
            placeholder="Describe in detail (at least 10 characters)"
            className={inputCls}
          />
          <p className="mt-1 text-[11px] text-slate-400 text-right">{form.message.length}/2000</p>
        </div>

        {form.type === 'feedback' && (
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Rating (optional)
            </label>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, rating: f.rating === n ? 0 : n }))}
                  aria-label={`${n} star`}
                >
                  <Star
                    className={`w-6 h-6 ${
                      n <= form.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-60"
        >
          <Send className="w-4 h-4" />
          {submitting ? 'Sending...' : 'Submit'}
        </button>
      </form>

      <div>
        <h2 className="text-lg font-semibold text-slate-900 mb-3">My submissions</h2>
        {loading ? (
          <LoadingSpinner label="Loading..." />
        ) : items.length === 0 ? (
          <EmptyState
            icon={MessageSquare}
            title="Nothing submitted yet"
            description="Your feedback and complaints will appear here with the admin reply."
          />
        ) : (
          <div className="space-y-3">
            {items.map((it) => (
              <div key={it._id} className="bg-white rounded-2xl border border-slate-200 p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold uppercase text-slate-500">{it.type}</span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${STATUS_STYLES[it.status]}`}
                  >
                    {it.status.replace('_', ' ')}
                  </span>
                  <span className="ml-auto text-xs text-slate-400">
                    {new Date(it.createdAt).toLocaleString()}
                  </span>
                </div>
                <p className="mt-2 font-semibold text-slate-900">{it.subject}</p>
                <p className="mt-1 text-sm text-slate-600 whitespace-pre-wrap">{it.message}</p>
                {it.adminReply && (
                  <div className="mt-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Admin reply
                    </p>
                    <p className="mt-1 text-sm text-emerald-900 whitespace-pre-wrap">
                      {it.adminReply}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}