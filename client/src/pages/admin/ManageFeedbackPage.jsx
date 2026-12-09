import { useState, useEffect } from 'react';
import { MessageSquare, Star, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import ConfirmDialog from '../../components/ConfirmDialog';

const STATUS_STYLES = {
  open: 'bg-amber-50 text-amber-700 border-amber-200',
  in_review: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

function FeedbackCard({ item, onSaved, onDelete }) {
  const toast = useToast();
  const [reply, setReply] = useState(item.adminReply || '');
  const [status, setStatus] = useState(item.status);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      const res = await api.patch(`/feedback/${item._id}`, { status, adminReply: reply });
      onSaved(res.data.feedback);
      toast.success('Updated.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5">
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
            item.type === 'complaint' ? 'bg-rose-50 text-rose-700' : 'bg-teal-50 text-teal-700'
          }`}
        >
          {item.type}
        </span>
        <span className="text-xs text-slate-500">{item.category.replace('_', ' ')}</span>
        <span
          className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${STATUS_STYLES[item.status]}`}
        >
          {item.status.replace('_', ' ')}
        </span>
        {item.rating && (
          <span className="inline-flex items-center gap-0.5 text-xs text-amber-600 font-semibold">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {item.rating}/5
          </span>
        )}
        <span className="ml-auto text-xs text-slate-400">
          {new Date(item.createdAt).toLocaleString()}
        </span>
      </div>

      <p className="mt-2 text-xs text-slate-500">
        {item.student?.fullName} ({item.student?.email})
      </p>
      <p className="mt-1 font-semibold text-slate-900">{item.subject}</p>
      <p className="mt-1 text-sm text-slate-600 whitespace-pre-wrap">{item.message}</p>

      <div className="mt-4 grid gap-3">
        <textarea
          value={reply}
          onChange={(e) => setReply(e.target.value)}
          rows={2}
          maxLength={2000}
          placeholder="Write a reply (student will see this)"
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
        />
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="open">Open</option>
            <option value="in_review">In review</option>
            <option value="resolved">Resolved</option>
          </select>
          <button
            onClick={save}
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
          <button
            onClick={() => onDelete(item)}
            className="ml-auto p-2 rounded-lg text-rose-600 hover:bg-rose-50"
            aria-label="Delete"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ManageFeedbackPage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [openCount, setOpenCount] = useState(0);
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (type) params.set('type', type);
    if (status) params.set('status', status);
    api
      .get(`/feedback?${params.toString()}`)
      .then((res) => {
        setItems(res.data.items || []);
        setOpenCount(res.data.openCount || 0);
      })
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, status]);

  const handleSaved = (updated) =>
    setItems((prev) => prev.map((i) => (i._id === updated._id ? updated : i)));

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/feedback/${toDelete._id}`);
      setItems((prev) => prev.filter((i) => i._id !== toDelete._id));
      toast.success('Deleted.');
      setToDelete(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const selectCls = 'px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Feedback & Complaints</h1>
          <p className="mt-1 text-sm text-slate-600">
            {openCount} open item{openCount === 1 ? '' : 's'} waiting for a response.
          </p>
        </div>
        <div className="flex gap-2">
          <select value={type} onChange={(e) => setType(e.target.value)} className={selectCls}>
            <option value="">All types</option>
            <option value="feedback">Feedback</option>
            <option value="complaint">Complaints</option>
          </select>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={selectCls}>
            <option value="">All statuses</option>
            <option value="open">Open</option>
            <option value="in_review">In review</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading..." />
      ) : items.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No feedback yet"
          description="Student feedback and complaints will appear here."
        />
      ) : (
        <div className="space-y-4">
          {items.map((it) => (
            <FeedbackCard key={it._id} item={it} onSaved={handleSaved} onDelete={setToDelete} />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!toDelete}
        title="Delete this item?"
        message="This permanently removes it. The student will no longer see it."
        confirmText="Delete"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}