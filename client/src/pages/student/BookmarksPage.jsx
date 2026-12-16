import { useEffect, useState } from 'react';
import { Bookmark, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import MathText from '../../components/MathText';

const OPTION_LABELS = ['A', 'B', 'C', 'D'];

export default function BookmarksPage() {
  const toast = useToast();
  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState('');

  useEffect(() => {
    api
      .get('/bookmarks')
      .then(({ data }) => setBookmarks(data.bookmarks || []))
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const removeBookmark = async (questionId) => {
    setRemovingId(questionId);
    try {
      await api.delete(`/bookmarks/${questionId}`);
      setBookmarks((current) =>
        current.filter((bookmark) => bookmark.question?._id !== questionId),
      );
      toast.success('Question removed from saved questions.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setRemovingId('');
    }
  };

  if (loading) return <LoadingSpinner label="Loading saved questions..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Saved Questions</h1>
        <p className="mt-1 text-sm text-slate-600">
          Questions you bookmarked while practicing. Correct answers stay hidden here.
        </p>
      </div>

      {bookmarks.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No saved questions yet"
          description="Use Save during a practice quiz to keep a question here for later."
          action={null}
        />
      ) : (
        <div className="space-y-4">
          {bookmarks.map(({ question }) => (
            <article
              key={question._id}
              className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full bg-indigo-50 px-2.5 py-1 font-semibold text-indigo-700">
                    {question.subject?.name}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">
                    {question.lesson?.title || 'Lesson'}
                  </span>
                  <span className="rounded-full bg-amber-50 px-2.5 py-1 font-semibold text-amber-700">
                    {question.difficulty}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => removeBookmark(question._id)}
                  disabled={removingId === question._id}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                  aria-label="Remove saved question"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </button>
              </div>

              <div className="text-sm font-medium leading-relaxed text-slate-900">
                <MathText text={question.questionText} />
              </div>

              {question.image && (
                <img
                  src={question.image}
                  alt="Question diagram"
                  className="max-h-56 rounded-xl border border-slate-200 object-contain"
                />
              )}

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {question.options.map((option, index) => (
                  <div
                    key={index}
                    className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700"
                  >
                    <span className="font-bold">{OPTION_LABELS[index]}.</span>
                    <MathText text={option} />
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
