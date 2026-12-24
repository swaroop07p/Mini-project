import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext';
import { AuthProvider } from './contexts/AuthContext';
import { WorkspaceStateProvider } from './contexts/WorkspaceStateContext';
import ProtectedRoute from './components/ProtectedRoute';
import TeacherRoute from './components/TeacherRoute';
import AppLayout from './components/AppLayout';
import HomePage from './pages/HomePage';
import AuthPortalPage from './pages/AuthPortalPage';
import HoneycombBackground from './components/HoneycombBackground';

// Lazy-loaded authenticated modules for fast initial homepage load & lag-free navigation
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const SingleAnalyzerPage = lazy(() => import('./pages/SingleAnalyzerPage'));
const PaperBatchPage = lazy(() => import('./pages/PaperBatchPage'));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage'));
const ModelInsightsPage = lazy(() => import('./pages/ModelInsightsPage'));
const CognitiveLabPage = lazy(() => import('./pages/CognitiveLabPage'));
const QuestionBankPage = lazy(() => import('./pages/QuestionBankPage'));
const PaperStudioPage = lazy(() => import('./pages/PaperStudioPage'));
const HistoryReviewPage = lazy(() => import('./pages/HistoryReviewPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));

function PageLoader() {
  return (
    <div className="py-20 flex flex-col items-center justify-center gap-3">
      <div className="w-8 h-8 rounded-full border-2 border-brand-600 border-t-transparent animate-spin" />
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Loading module...</p>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <HoneycombBackground />
      <AuthProvider>
        <WorkspaceStateProvider>
          <div className="relative z-10 min-h-screen">
            <BrowserRouter>
            <Routes>
              {/* Public First Route (Homepage + Guest Analyzer) */}
              <Route path="/" element={<HomePage />} />
              {/* Shared Morphing Auth Portal keeping liquid cyan wave alive between /login <-> /signup */}
              <Route element={<AuthPortalPage />}>
                <Route path="/login" element={null} />
                <Route path="/signup" element={null} />
              </Route>

              {/* Protected Workspace Shell */}
              <Route
                element={
                  <ProtectedRoute>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route
                  path="/dashboard"
                  element={
                    <Suspense fallback={<PageLoader />}>
                      <DashboardPage />
                    </Suspense>
                  }
                />
                <Route
                  path="/analyze"
                  element={
                    <Suspense fallback={<PageLoader />}>
                      <SingleAnalyzerPage />
                    </Suspense>
                  }
                />
                <Route
                  path="/paper-analyzer"
                  element={
                    <Suspense fallback={<PageLoader />}>
                      <PaperBatchPage />
                    </Suspense>
                  }
                />
                {/* Backward-compatible redirects from former separate routes */}
                <Route path="/batch-csv" element={<Navigate to="/paper-analyzer" replace />} />
                <Route path="/pdf-paper" element={<Navigate to="/paper-analyzer" replace />} />
              <Route
                path="/analytics"
                element={
                  <Suspense fallback={<PageLoader />}>
                    <AnalyticsPage />
                  </Suspense>
                }
              />
              <Route
                path="/model-insights"
                element={
                  <Suspense fallback={<PageLoader />}>
                    <ModelInsightsPage />
                  </Suspense>
                }
              />
              <Route
                path="/lab"
                element={
                  <Suspense fallback={<PageLoader />}>
                    <CognitiveLabPage />
                  </Suspense>
                }
              />
              <Route
                path="/question-bank"
                element={
                  <Suspense fallback={<PageLoader />}>
                    <QuestionBankPage />
                  </Suspense>
                }
              />
              <Route
                path="/paper-studio"
                element={
                  <TeacherRoute>
                    <Suspense fallback={<PageLoader />}>
                      <PaperStudioPage />
                    </Suspense>
                  </TeacherRoute>
                }
              />
              <Route
                path="/history"
                element={
                  <Suspense fallback={<PageLoader />}>
                    <HistoryReviewPage />
                  </Suspense>
                }
              />
              <Route
                path="/settings"
                element={
                  <Suspense fallback={<PageLoader />}>
                    <SettingsPage />
                  </Suspense>
                }
              />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
        </div>
        </WorkspaceStateProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
