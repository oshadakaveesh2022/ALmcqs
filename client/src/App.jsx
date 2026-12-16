import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';
import LoadingSpinner from './components/LoadingSpinner';

import StudentLayout from './layouts/StudentLayout';
import AdminLayout from './layouts/AdminLayout';

import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';

import StudentDashboardPage from './pages/student/StudentDashboardPage';
import PracticePage from './pages/student/PracticePage';
import SubjectsPage from './pages/student/SubjectsPage';
import HistoryPage from './pages/student/HistoryPage';
import QuizResultPage from './pages/student/QuizResultPage';
import ProfilePage from './pages/student/ProfilePage';

import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import ManageStudentsPage from './pages/admin/ManageStudentsPage';
import ManageStreamsPage from './pages/admin/ManageStreamsPage';
import ManageSubjectsPage from './pages/admin/ManageSubjectsPage';
import ManageLessonsPage from './pages/admin/ManageLessonsPage';
import ManageQuestionsPage from './pages/admin/ManageQuestionsPage';
import QuizAttemptsPage from './pages/admin/QuizAttemptsPage';
import AdminSettingsPage from './pages/admin/AdminSettingsPage';
import FeedbackPage from './pages/student/FeedbackPage';
import ManageFeedbackPage from './pages/admin/ManageFeedbackPage';
import BookmarksPage from './pages/student/BookmarksPage';

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner fullScreen label="Loading platform..." />;
  if (!user) return <Navigate to="/login" replace />;
  return (
    <Navigate
      to={user.role === 'admin' ? '/admin/dashboard' : '/dashboard'}
      replace
    />
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route path="/" element={<RootRedirect />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />

            {/* Student Routes */}
            <Route
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <StudentLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/dashboard" element={<StudentDashboardPage />} />
              <Route path="/practice" element={<PracticePage />} />
              <Route path="/subjects" element={<SubjectsPage />} />
              <Route path="/results" element={<HistoryPage mode="results" />} />
              <Route path="/results/:id" element={<QuizResultPage />} />
              <Route path="/history" element={<HistoryPage mode="history" />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/feedback" element={<FeedbackPage />} />
              <Route path="/bookmarks" element={<BookmarksPage />} />
            </Route>

            {/* Admin Routes */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboardPage />} />
              <Route path="students" element={<ManageStudentsPage />} />
              <Route path="streams" element={<ManageStreamsPage />} />
              <Route path="subjects" element={<ManageSubjectsPage />} />
              <Route path="lessons" element={<ManageLessonsPage />} />
              <Route path="questions" element={<ManageQuestionsPage />} />
              <Route path="attempts" element={<QuizAttemptsPage />} />
              <Route path="feedback" element={<ManageFeedbackPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
            </Route>

            <Route path="*" element={<RootRedirect />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
