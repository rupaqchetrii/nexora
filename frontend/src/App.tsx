import type { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ForgotPasswordPage } from './pages/Auth/ForgotPasswordPage';
import { LoginPage } from './pages/Auth/LoginPage';
import { RegisterPage } from './pages/Auth/RegisterPage';
import { LandingPage } from './pages/Landing/LandingPage';
import { SharedNotebookPage } from './pages/Shared/SharedNotebookPage';
import { NotebookEditorPage } from './pages/Workspace/NotebookEditorPage';
import { WorkspacePage } from './pages/Workspace/WorkspacePage';

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading, isConfigured } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center text-sm text-text-secondary">
        Loading workspace...
      </div>
    );
  }

  if (isConfigured && !user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/shared/:token" element={<SharedNotebookPage />} />
          <Route
            path="/workspace"
            element={
              <ProtectedRoute>
                <WorkspacePage mode="dashboard" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/workspace/library"
            element={
              <ProtectedRoute>
                <WorkspacePage mode="library" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/workspace/folders/:folderId"
            element={
              <ProtectedRoute>
                <WorkspacePage mode="folder" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/workspace/templates"
            element={
              <ProtectedRoute>
                <WorkspacePage mode="templates" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/workspace/favourites"
            element={
              <ProtectedRoute>
                <WorkspacePage mode="favourites" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/workspace/trash"
            element={
              <ProtectedRoute>
                <WorkspacePage mode="trash" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/workspace/notebook/:notebookId"
            element={
              <ProtectedRoute>
                <NotebookEditorPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <Toaster position="bottom-right" richColors />
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
