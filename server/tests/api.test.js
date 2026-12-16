const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const app = require('../app');
const User = require('../models/User');

let mongod;
let server;
let baseUrl;

const request = async (method, path, { body, cookie } = {}) => {
  const url = new URL(path, baseUrl);
  const headers = { 'Content-Type': 'application/json' };
  if (cookie) headers.Cookie = cookie;

  const res = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const setCookie = res.headers.get('set-cookie');
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data, setCookie };
};

describe('A/L MCQ Platform API Integration Tests', () => {
  let adminCookie = '';
  let studentCookie = '';
  let otherStudentCookie = '';
  let streamId = '';
  let subjectId = '';
  let lessonId = '';
  let questionId = '';
  let attemptId = '';

  before(async () => {
    mongod = await MongoMemoryServer.create();
    process.env.MONGODB_URI = mongod.getUri();
    await mongoose.connect(process.env.MONGODB_URI);
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;

    // Create Admin user
    await User.create({
      fullName: 'Test Admin',
      email: 'admin@test.lk',
      password: 'Password123!',
      role: 'admin',
      isActive: true,
    });
  });

  after(async () => {
    await mongoose.connection.close();
    if (mongod) await mongod.stop();
    if (server) await new Promise((resolve) => server.close(resolve));
  });

  test('GET /api/health returns 200 OK', async () => {
    const res = await request('GET', '/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.data.status, 'ok');
  });

  test('GET / returns API status without requiring a database', async () => {
    const res = await request('GET', '/');
    assert.equal(res.status, 200);
    assert.equal(res.data.success, true);
    assert.equal(res.data.health, '/api/health');
  });

  test('Admin login & Stream/Subject/Lesson/Question CRUD', async () => {
    const loginRes = await request('POST', '/api/auth/login', {
      body: { email: 'admin@test.lk', password: 'Password123!' },
    });
    assert.equal(loginRes.status, 200);
    assert.equal(loginRes.data.user.role, 'admin');
    adminCookie = loginRes.setCookie.split(';')[0];

    const streamRes = await request('POST', '/api/streams', {
      cookie: adminCookie,
      body: { name: 'Physical Science', description: 'Maths, Physics, Chemistry' },
    });
    assert.equal(streamRes.status, 201);
    streamId = streamRes.data.stream._id;

    const subjectRes = await request('POST', '/api/subjects', {
      cookie: adminCookie,
      body: { name: 'Physics', code: 'PHY-01', stream: streamId },
    });
    assert.equal(subjectRes.status, 201);
    subjectId = subjectRes.data.subject._id;

    const lessonRes = await request('POST', '/api/lessons', {
      cookie: adminCookie,
      body: { title: 'Mechanics', stream: streamId, subject: subjectId },
    });
    assert.equal(lessonRes.status, 201);
    lessonId = lessonRes.data.lesson._id;

    const qRes = await request('POST', '/api/questions', {
      cookie: adminCookie,
      body: {
        stream: streamId,
        subject: subjectId,
        lesson: lessonId,
        questionText: 'What is $F = ma$?',
        options: ['Newton 1st Law', 'Newton 2nd Law', 'Newton 3rd Law', 'Gravitation'],
        correctAnswer: 1,
        explanation: 'Newton second law relates net force to mass and acceleration.',
        difficulty: 'Easy',
        status: 'published',
      },
    });
    assert.equal(qRes.status, 201);
    questionId = qRes.data.question._id;

    const bulkRes = await request('POST', '/api/questions/bulk', {
      cookie: adminCookie,
      body: {
        stream: streamId,
        subject: subjectId,
        lesson: lessonId,
        questions: [
          {
            questionText: 'CSV batch fixture',
            options: ['A', 'B', 'C', 'D'],
            correctAnswer: 0,
            explanation: 'Bulk import test explanation.',
            difficulty: 'Easy',
          },
        ],
      },
    });
    assert.equal(bulkRes.status, 201);
    assert.equal(bulkRes.data.insertedCount, 1);

    const importedRes = await request(
      'GET',
      '/api/questions?search=CSV%20batch%20fixture',
      { cookie: adminCookie },
    );
    assert.equal(importedRes.data.questions.length, 1);
    assert.equal(importedRes.data.questions[0].status, 'draft');
    const importedQuestionId = importedRes.data.questions[0]._id;

    const invalidBulkRes = await request('POST', '/api/questions/bulk', {
      cookie: adminCookie,
      body: {
        stream: streamId,
        subject: subjectId,
        lesson: lessonId,
        questions: [
          {
            questionText: 'Should not be inserted',
            options: ['A', 'B', 'C', 'D'],
            correctAnswer: 0,
            explanation: 'This row should roll back with the invalid row.',
            status: 'draft',
          },
          {
            questionText: '',
            options: ['A', 'B', 'C', 'D'],
            correctAnswer: 0,
            explanation: 'Invalid question text.',
          },
        ],
      },
    });
    assert.equal(invalidBulkRes.status, 400);
    assert.equal(invalidBulkRes.data.errors[0].row, 3);

    const afterInvalidBulkRes = await request(
      'GET',
      '/api/questions?search=Should%20not%20be%20inserted',
      { cookie: adminCookie },
    );
    assert.equal(afterInvalidBulkRes.data.questions.length, 0);

    const removeFixtureRes = await request(
      'DELETE',
      `/api/questions/${importedQuestionId}`,
      { cookie: adminCookie },
    );
    assert.equal(removeFixtureRes.status, 200);
  });

  test('Student registration, duplicate email check, and RBAC enforcement', async () => {
    const regRes = await request('POST', '/api/auth/register', {
      body: {
        fullName: 'Nimal Silva',
        email: 'nimal@test.lk',
        password: 'Student123!',
        confirmPassword: 'Student123!',
        stream: streamId,
        examYear: 2026,
      },
    });
    assert.equal(regRes.status, 201);
    assert.equal(regRes.data.user.role, 'student');
    studentCookie = regRes.setCookie.split(';')[0];

    // Duplicate email rejected
    const dupRes = await request('POST', '/api/auth/register', {
      body: {
        fullName: 'Nimal Duplicate',
        email: 'nimal@test.lk',
        password: 'Student123!',
        confirmPassword: 'Student123!',
        stream: streamId,
        examYear: 2026,
      },
    });
    assert.equal(dupRes.status, 409);

    // Register second student for ownership test
    const otherRes = await request('POST', '/api/auth/register', {
      body: {
        fullName: 'Amal Perera',
        email: 'amal@test.lk',
        password: 'Student123!',
        confirmPassword: 'Student123!',
        stream: streamId,
        examYear: 2026,
      },
    });
    assert.equal(otherRes.status, 201);
    otherStudentCookie = otherRes.setCookie.split(';')[0];

    // Student cannot access admin routes
    const qListRes = await request('GET', '/api/questions', { cookie: studentCookie });
    assert.equal(qListRes.status, 403);

    const adminAnalyticsRes = await request('GET', '/api/analytics/admin', {
      cookie: studentCookie,
    });
    assert.equal(adminAnalyticsRes.status, 403);

    const bulkQuestionRes = await request('POST', '/api/questions/bulk', {
      cookie: studentCookie,
      body: {},
    });
    assert.equal(bulkQuestionRes.status, 403);
  });

  test('Students can save and remove bookmarks without exposing answer keys', async () => {
    const saveRes = await request('POST', `/api/bookmarks/${questionId}`, {
      cookie: studentCookie,
    });
    assert.equal(saveRes.status, 200);
    assert.equal(saveRes.data.bookmarked, true);

    const duplicateSaveRes = await request(
      'POST',
      `/api/bookmarks/${questionId}`,
      { cookie: studentCookie },
    );
    assert.equal(duplicateSaveRes.status, 200);

    const listRes = await request('GET', '/api/bookmarks', {
      cookie: studentCookie,
    });
    assert.equal(listRes.status, 200);
    assert.equal(listRes.data.bookmarks.length, 1);
    assert.equal(listRes.data.bookmarks[0].question.correctAnswer, undefined);
    assert.equal(listRes.data.bookmarks[0].question.explanation, undefined);

    const otherStudentListRes = await request('GET', '/api/bookmarks/ids', {
      cookie: otherStudentCookie,
    });
    assert.deepEqual(otherStudentListRes.data.questionIds, []);

    const removeRes = await request('DELETE', `/api/bookmarks/${questionId}`, {
      cookie: studentCookie,
    });
    assert.equal(removeRes.data.bookmarked, false);
  });

  test('Quiz start hides answers, submit scores on backend & blocks duplicates', async () => {
    const startRes = await request('POST', '/api/quiz/start', {
      cookie: studentCookie,
      body: {
        stream: streamId,
        subject: subjectId,
        lesson: lessonId,
        questionCount: 5,
      },
    });
    assert.equal(startRes.status, 201);
    assert.equal(startRes.data.questions.length, 1);
    assert.equal(startRes.data.questions[0].correctAnswer, undefined);
    assert.equal(startRes.data.questions[0].explanation, undefined);
    attemptId = startRes.data.attempt._id;

    const emptyResumeRes = await request('GET', '/api/quiz/resume', {
      cookie: studentCookie,
    });
    assert.equal(emptyResumeRes.status, 200);
    assert.equal(emptyResumeRes.data.attempt._id, attemptId);
    assert.deepEqual(emptyResumeRes.data.answers, {});
    assert.equal(emptyResumeRes.data.questions[0].correctAnswer, undefined);

    const saveProgressRes = await request('PUT', `/api/quiz/progress/${attemptId}`, {
      cookie: studentCookie,
      body: {
        currentQuestionIndex: 0,
        answers: [{ questionId, selectedOption: 1 }],
      },
    });
    assert.equal(saveProgressRes.status, 200);

    const resumeRes = await request('GET', '/api/quiz/resume', {
      cookie: studentCookie,
    });
    assert.equal(resumeRes.data.answers[questionId], 1);
    assert.equal(resumeRes.data.questions[0].explanation, undefined);

    const clearProgressRes = await request(
      'PUT',
      `/api/quiz/progress/${attemptId}`,
      {
        cookie: studentCookie,
        body: {
          currentQuestionIndex: 0,
          answers: [{ questionId, selectedOption: null }],
        },
      },
    );
    assert.equal(clearProgressRes.status, 200);

    const clearedResumeRes = await request('GET', '/api/quiz/resume', {
      cookie: studentCookie,
    });
    assert.deepEqual(clearedResumeRes.data.answers, {});

    const restoreAnswerRes = await request(
      'PUT',
      `/api/quiz/progress/${attemptId}`,
      {
        cookie: studentCookie,
        body: {
          currentQuestionIndex: 0,
          answers: [{ questionId, selectedOption: 1 }],
        },
      },
    );
    assert.equal(restoreAnswerRes.status, 200);

    const forbiddenProgressRes = await request(
      'PUT',
      `/api/quiz/progress/${attemptId}`,
      {
        cookie: otherStudentCookie,
        body: {
          currentQuestionIndex: 0,
          answers: [{ questionId, selectedOption: 0 }],
        },
      },
    );
    assert.equal(forbiddenProgressRes.status, 403);

    // Submit quiz
    const submitRes = await request('POST', '/api/quiz/submit', {
      cookie: studentCookie,
      body: {
        attemptId,
        answers: [{ questionId, selectedOption: 0 }],
      },
    });
    assert.equal(submitRes.status, 200);
    assert.equal(submitRes.data.summary.correctCount, 0);
    assert.equal(submitRes.data.summary.percentage, 0);

    const wrongCountRes = await request(
      'GET',
      `/api/questions/count?stream=${streamId}&subject=${subjectId}&wrongAnswersOnly=true`,
      { cookie: studentCookie },
    );
    assert.equal(wrongCountRes.status, 200);
    assert.equal(wrongCountRes.data.count, 1);
    const otherStudentWrongCountRes = await request(
      'GET',
      `/api/questions/count?stream=${streamId}&subject=${subjectId}&wrongAnswersOnly=true`,
      { cookie: otherStudentCookie },
    );
    assert.equal(otherStudentWrongCountRes.data.count, 0);

    const wrongPracticeRes = await request('POST', '/api/quiz/start', {
      cookie: studentCookie,
      body: {
        stream: streamId,
        subject: subjectId,
        lesson: lessonId,
        questionCount: 5,
        wrongAnswersOnly: true,
      },
    });
    assert.equal(wrongPracticeRes.status, 201);
    assert.equal(wrongPracticeRes.data.questions.length, 1);
    assert.equal(wrongPracticeRes.data.questions[0]._id, questionId);
    assert.equal(wrongPracticeRes.data.questions[0].correctAnswer, undefined);
    const wrongPracticeAttemptId = wrongPracticeRes.data.attempt._id;

    const wrongPracticeSubmitRes = await request('POST', '/api/quiz/submit', {
      cookie: studentCookie,
      body: {
        attemptId: wrongPracticeAttemptId,
        answers: [{ questionId, selectedOption: 1 }],
      },
    });
    assert.equal(wrongPracticeSubmitRes.status, 200);
    assert.equal(wrongPracticeSubmitRes.data.summary.correctCount, 1);

    const completedResumeRes = await request('GET', '/api/quiz/resume', {
      cookie: studentCookie,
    });
    assert.equal(completedResumeRes.status, 200);
    assert.equal(completedResumeRes.data.attempt, null);

    // Duplicate submission blocked
    const dupSubmitRes = await request('POST', '/api/quiz/submit', {
      cookie: studentCookie,
      body: {
        attemptId,
        answers: [{ questionId, selectedOption: 0 }],
      },
    });
    assert.equal(dupSubmitRes.status, 400);

    // Result available with explanation to owner
    const resultRes = await request('GET', `/api/quiz/results/${attemptId}`, {
      cookie: studentCookie,
    });
    assert.equal(resultRes.status, 200);
    assert.equal(resultRes.data.result.reviewItems[0].correctAnswer, 1);
    assert.ok(resultRes.data.result.reviewItems[0].explanation.includes('Newton'));

    // Another student cannot view this result
    const forbiddenResultRes = await request('GET', `/api/quiz/results/${attemptId}`, {
      cookie: otherStudentCookie,
    });
    assert.equal(forbiddenResultRes.status, 403);
  });

  test('Student and Admin analytics return real database metrics', async () => {
    const stuAnalytics = await request('GET', '/api/analytics/student', {
      cookie: studentCookie,
    });
    assert.equal(stuAnalytics.status, 200);
    assert.equal(stuAnalytics.data.analytics.totalQuizzes, 2);
    assert.equal(stuAnalytics.data.analytics.overallAccuracy, 50);

    const admAnalytics = await request('GET', '/api/analytics/admin', {
      cookie: adminCookie,
    });
    assert.equal(admAnalytics.status, 200);
    assert.equal(admAnalytics.data.analytics.totalStudents, 2);
    assert.equal(admAnalytics.data.analytics.totalQuestions, 1);
    assert.equal(admAnalytics.data.analytics.totalQuizzesAttempted, 2);
  });
});
