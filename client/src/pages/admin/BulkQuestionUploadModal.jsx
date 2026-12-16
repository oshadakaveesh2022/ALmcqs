import { useEffect, useState } from 'react';
import { Download, FileUp, X } from 'lucide-react';
import Papa from 'papaparse';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';

const REQUIRED_HEADERS = [
  'questionText',
  'optionA',
  'optionB',
  'optionC',
  'optionD',
  'correctAnswer',
  'explanation',
];
const TEMPLATE_HEADERS = [
  ...REQUIRED_HEADERS,
  'difficulty',
  'status',
  'subTopic',
];
const MAX_FILE_SIZE = 1024 * 1024;
const MAX_ROWS = 500;

const templateCsv = `${TEMPLATE_HEADERS.join(',')}\r\n`;

const getCorrectAnswerIndex = (value) => {
  const answer = String(value || '').trim().toUpperCase();
  if (/^[A-D]$/.test(answer)) return answer.charCodeAt(0) - 65;
  if (/^[0-3]$/.test(answer)) return Number(answer);
  return -1;
};

export default function BulkQuestionUploadModal({
  streams,
  subjects,
  lessons,
  onClose,
  onUploaded,
}) {
  const toast = useToast();
  const [selection, setSelection] = useState({
    stream: '',
    subject: '',
    lesson: '',
  });
  const [fileName, setFileName] = useState('');
  const [questions, setQuestions] = useState([]);
  const [errors, setErrors] = useState([]);
  const [uploading, setUploading] = useState(false);

  const availableSubjects = subjects.filter(
    (subject) =>
      !selection.stream ||
      String(subject.stream?._id || subject.stream) === selection.stream,
  );
  const availableLessons = lessons.filter(
    (lesson) =>
      !selection.subject ||
      String(lesson.subject?._id || lesson.subject) === selection.subject,
  );

  useEffect(() => {
    if (selection.stream || !streams.length) return;
    const stream = streams[0]._id;
    const subject = subjects.find(
      (item) => String(item.stream?._id || item.stream) === String(stream),
    );
    const lesson = lessons.find(
      (item) => String(item.subject?._id || item.subject) === String(subject?._id),
    );
    setSelection({
      stream,
      subject: subject?._id || '',
      lesson: lesson?._id || '',
    });
  }, [streams, subjects, lessons, selection.stream]);

  const downloadTemplate = () => {
    const blob = new Blob([templateCsv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'mcq-question-template.csv';
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  const handleFileChange = (event) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = '';
    setQuestions([]);
    setErrors([]);
    setFileName(file?.name || '');
    if (!file) return;

    if (file.size > MAX_FILE_SIZE) {
      setErrors(['CSV file must be 1 MB or smaller.']);
      return;
    }

    Papa.parse(file, {
      header: true,
      skipEmptyLines: 'greedy',
      transformHeader: (header) => header.trim(),
      complete: ({ data, errors: parseErrors, meta }) => {
        const headers = meta.fields || [];
        const missingHeaders = REQUIRED_HEADERS.filter(
          (header) => !headers.includes(header),
        );
        const fileErrors = [];

        if (missingHeaders.length) {
          fileErrors.push(`Missing required columns: ${missingHeaders.join(', ')}.`);
        }
        parseErrors.forEach((error) => {
          fileErrors.push(`CSV row ${error.row + 2}: ${error.message}`);
        });
        if (data.length === 0) fileErrors.push('The CSV has no question rows.');
        if (data.length > MAX_ROWS) {
          fileErrors.push(`Import no more than ${MAX_ROWS} questions at a time.`);
        }

        const parsedQuestions = data.map((row, index) => {
          const options = ['optionA', 'optionB', 'optionC', 'optionD'].map(
            (key) => String(row[key] || '').trim(),
          );
          const correctAnswer = getCorrectAnswerIndex(row.correctAnswer);
          const difficulty = String(row.difficulty || 'Medium').trim() || 'Medium';
          const status = String(row.status || 'draft').trim() || 'draft';
          const question = {
            questionText: String(row.questionText || '').trim(),
            options,
            correctAnswer,
            explanation: String(row.explanation || '').trim(),
            difficulty,
            status,
            subTopic: String(row.subTopic || '').trim(),
          };

          if (!question.questionText) {
            fileErrors.push(`CSV row ${index + 2}: Question text is required.`);
          }
          if (options.some((option) => !option)) {
            fileErrors.push(`CSV row ${index + 2}: All four options are required.`);
          }
          if (correctAnswer < 0) {
            fileErrors.push(`CSV row ${index + 2}: Correct answer must be A, B, C, D, or 0-3.`);
          }
          if (!question.explanation) {
            fileErrors.push(`CSV row ${index + 2}: Explanation is required.`);
          }
          if (!['Easy', 'Medium', 'Hard'].includes(difficulty)) {
            fileErrors.push(`CSV row ${index + 2}: Difficulty must be Easy, Medium, or Hard.`);
          }
          if (!['published', 'draft'].includes(status)) {
            fileErrors.push(`CSV row ${index + 2}: Status must be published or draft.`);
          }

          return question;
        });

        setQuestions(parsedQuestions);
        setErrors(fileErrors);
      },
    });
  };

  const handleImport = async () => {
    if (!selection.stream || !selection.subject || !selection.lesson || errors.length) return;

    setUploading(true);
    try {
      const { data } = await api.post('/questions/bulk', {
        ...selection,
        questions,
      });
      toast.success(data.message);
      onUploaded();
    } catch (error) {
      const rowErrors = error.response?.data?.errors;
      if (Array.isArray(rowErrors)) {
        setErrors(rowErrors.map((item) => `CSV row ${item.row}: ${item.message}`));
      }
      toast.error(getErrorMessage(error));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/60 p-4">
      <div className="my-auto max-h-[92vh] w-full max-w-3xl space-y-5 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Bulk Upload Questions</h2>
            <p className="mt-1 text-xs text-slate-500">
              Import up to {MAX_ROWS} questions at once. Images are not included in CSV imports.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={uploading}
            className="text-slate-400 hover:text-slate-600 disabled:opacity-50"
            aria-label="Close bulk upload"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={downloadTemplate}
          className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100"
        >
          <Download className="h-4 w-4" />
          Download CSV template
        </button>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="text-xs font-semibold text-slate-700">
            Stream
            <select
              value={selection.stream}
              onChange={(event) => {
                const stream = event.target.value;
                const subject = subjects.find(
                  (item) => String(item.stream?._id || item.stream) === stream,
                );
                const lesson = lessons.find(
                  (item) =>
                    String(item.subject?._id || item.subject) ===
                    String(subject?._id),
                );
                setSelection({
                  stream,
                  subject: subject?._id || '',
                  lesson: lesson?._id || '',
                });
              }}
              required
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-normal"
            >
              <option value="">Select stream</option>
              {streams.map((stream) => (
                <option key={stream._id} value={stream._id}>
                  {stream.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-semibold text-slate-700">
            Subject
            <select
              value={selection.subject}
              onChange={(event) => {
                const subject = event.target.value;
                const lesson = lessons.find(
                  (item) =>
                    String(item.subject?._id || item.subject) === subject,
                );
                setSelection((current) => ({
                  ...current,
                  subject,
                  lesson: lesson?._id || '',
                }));
              }}
              required
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-normal"
            >
              <option value="">Select subject</option>
              {availableSubjects.map((subject) => (
                <option key={subject._id} value={subject._id}>
                  {subject.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-semibold text-slate-700">
            Lesson
            <select
              value={selection.lesson}
              onChange={(event) =>
                setSelection((current) => ({
                  ...current,
                  lesson: event.target.value,
                }))
              }
              required
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-normal"
            >
              <option value="">Select lesson</option>
              {availableLessons.map((lesson) => (
                <option key={lesson._id} value={lesson._id}>
                  {lesson.title}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="space-y-2">
          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 p-3 text-sm text-slate-700 hover:bg-slate-50">
            <FileUp className="h-4 w-4 text-indigo-600" />
            <span>{fileName || 'Choose a CSV file (maximum 1 MB)'}</span>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>
          <p className="text-xs text-slate-500">
            Required columns: questionText, optionA-D, correctAnswer (A-D), explanation.
            Difficulty defaults to Medium; status defaults to Draft.
          </p>
        </div>

        {questions.length > 0 && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="text-sm font-semibold text-slate-800">
              {questions.length} question{questions.length === 1 ? '' : 's'} ready to import
            </p>
            <div className="mt-2 space-y-1 text-xs text-slate-600">
              {questions.slice(0, 3).map((question, index) => (
                <p key={index} className="truncate">
                  Row {index + 2}: {question.questionText || '(missing question text)'}
                </p>
              ))}
              {questions.length > 3 && <p>And {questions.length - 3} more...</p>}
            </div>
          </div>
        )}

        {errors.length > 0 && (
          <div
            className="max-h-40 space-y-1 overflow-y-auto rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"
            role="alert"
          >
            {errors.slice(0, 20).map((error, index) => (
              <p key={`${index}-${error}`}>{error}</p>
            ))}
            {errors.length > 20 && <p>And {errors.length - 20} more errors.</p>}
          </div>
        )}

        <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={uploading}
            className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleImport}
            disabled={
              uploading ||
              !questions.length ||
              errors.length > 0 ||
              !selection.stream ||
              !selection.subject ||
              !selection.lesson
            }
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            <FileUp className="h-4 w-4" />
            {uploading ? 'Importing...' : `Import ${questions.length || ''} Questions`}
          </button>
        </div>
      </div>
    </div>
  );
}
