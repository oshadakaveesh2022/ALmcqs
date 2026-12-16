# A/L MCQ Practice Platform

A full-stack MERN (MongoDB, Express.js, React.js, Node.js) web application built for Sri Lankan GCE Advanced Level (A/L) students to practice subject-wise and lesson-wise MCQs, review detailed KaTeX-formatted explanations, and track learning analytics.

## Features

- **Student Portal**:
  - Secure JWT authentication via HTTP-only cookies (Register, Login, Forgot/Reset Password, Profile management)
  - A/L Stream & Subject selection (Biological Science, Physical Science, Commerce, Arts, Technology)
  - Interactive MCQ Practice System with question navigator, optional countdown timer, answer changing before submission, and backend-enforced scoring
  - Resume in-progress quizzes with saved answers and question position
  - Practice previously incorrect questions and bookmark questions for later review
  - Detailed Results & Explanations (revealed strictly after submission) with KaTeX mathematical and scientific formula rendering
  - Student Dashboard with Recharts analytics (performance over time, subject-wise accuracy, weak subjects, recommended subjects)
  - Practice History & Results archive

- **Admin Console**:
  - Role-based access control (`admin` vs `student`)
  - Platform analytics dashboard (total students, active students, question bank stats, quiz attempts)
  - Dynamic CRUD for Streams, Subjects, Lessons, and MCQ Questions
  - Question management with KaTeX live preview, difficulty levels (`Easy`, `Medium`, `Hard`), `published`/`draft` status, optional image attachments, and search/filtering
  - Bulk question import from a CSV template with row validation and draft-by-default imports
  - Student management (activate/deactivate accounts) & Quiz Attempts monitor

### Admin CSV Question Import

Select a stream, subject, and lesson, then upload a CSV with `questionText`, `optionA`, `optionB`, `optionC`, `optionD`, `correctAnswer`, and `explanation` columns. `difficulty`, `status`, and `subTopic` are optional; imported questions default to `Medium` difficulty and `draft` status. Use the downloadable template in the Admin Questions page. CSV imports support text questions only; add diagrams through the regular question editor.

## Tech Stack

- **Frontend**: React.js, Vite, Tailwind CSS, React Router DOM, Axios, Lucide React, Recharts, KaTeX
- **Backend**: Node.js, Express.js, MVC architecture, `express-validator`, `helmet`, `express-rate-limit`, `multer`
- **Database**: MongoDB & Mongoose
- **Security**: JWT in HTTP-only cookies, `bcryptjs` password hashing, role-based middleware, backend quiz validation & duplicate submission prevention

## Project Structure

```text
al-mcq-platform/
├── .env.example
├── .gitignore
├── README.md
├── client/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── components/       # ConfirmDialog, EmptyState, LoadingSpinner, MathText, ProtectedRoute
│       ├── context/          # AuthContext, ToastContext
│       ├── layouts/          # StudentLayout, AdminLayout
│       ├── pages/
│       │   ├── auth/         # Login, Register, ForgotPassword, ResetPassword
│       │   ├── student/      # Dashboard, PracticePage, SubjectsPage, HistoryPage, QuizResultPage, BookmarksPage, ProfilePage
│       │   └── admin/        # AdminDashboard, ManageStudents, ManageStreams, ManageSubjects, ManageLessons, ManageQuestions, BulkQuestionUpload, QuizAttempts, AdminSettings
│       ├── services/         # Axios API client
│       ├── App.jsx
│       └── main.jsx
└── server/
    ├── config/               # db.js
    ├── controllers/          # auth, stream, subject, lesson, question, quiz, analytics, admin
    ├── middleware/           # auth.js, errorHandler.js, upload.js
    ├── models/               # User, Stream, Subject, Lesson, Question, QuizAttempt
    ├── routes/               # REST API route definitions
    ├── seed/                 # seedData.js
    ├── uploads/              # Uploaded question diagrams
    ├── validators/           # express-validator schemas
    ├── app.js
    └── index.js
```

## Setup & Installation

### 1. Prerequisites
- Node.js (v18+ recommended)
- MongoDB (Local MongoDB Community Server or MongoDB Atlas connection string)

### 2. Configure Environment Variables
Copy `.env.example` to `server/.env` and update values as needed:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/al-mcq-platform
JWT_SECRET=your_long_random_secret_string
JWT_EXPIRE=7d
CLIENT_URL=http://localhost:5173
ADMIN_NAME=Platform Administrator
ADMIN_EMAIL=admin@almcq.lk
ADMIN_PASSWORD=Admin@2026!
```

### 3. Install Dependencies
```bash
# Backend
cd server
npm install

# Frontend
cd ../client
npm install
```

### 4. Seed Initial Data & Admin Account
Ensure MongoDB is running, then run the seed script from `server/`:
```bash
cd server
npm run seed
```
This seeds the 5 Sri Lankan A/L streams, sample subjects, lessons, KaTeX MCQ questions, an initial Admin account, and a demo Student account:
- **Admin**: `admin@almcq.lk` / `Admin@2026!` (or whatever you set in `server/.env`)
- **Demo Student**: `student@almcq.lk` / `Student@2026!`

### 5. Run the Application
In two separate terminals:
```bash
# Terminal 1 - Backend API (http://localhost:5000)
cd server
npm run dev

# Terminal 2 - Frontend App (http://localhost:5173)
cd client
npm run dev
```

## Key Security & Examination Rules Enforced
1. `GET /api/questions` is restricted to `admin` only.
2. `POST /api/quiz/start` returns only sanitized question text, options, difficulty, and optional image—`correctAnswer` and `explanation` are stripped.
3. `POST /api/quiz/submit` computes scores on the backend and rejects duplicate submissions (`status === 'submitted'`).
4. `GET /api/quiz/results/:id` verifies attempt ownership and only returns `correctAnswer` and `explanation` after submission.
