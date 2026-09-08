import React from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { api } from './lib/api';
import PrivateRoute from './components/PrivateRoute';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import ProjectDashboard from './pages/ProjectDashboard';
import Editor from './pages/Editor';
import Preview from './pages/PublicPreview';
import ProfileSettings from './pages/ProfileSettings';
import AdminDashboard from './pages/AdminDashboard';
import AdminRoute from './components/AdminRoute';
import FormBuilder from './pages/FormBuilder';
import UpdatePassword from './pages/UpdatePassword';
import PageEditor from './pages/PageEditor';
import SectionBuilder from './pages/SectionBuilder';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';

const App = () => {
  const navigate = useNavigate();

  React.useEffect(() => {
    // Listen only for password recovery event
    const { data: listener } = api.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        navigate('/update-password');
      }
    });

    return () => {
      listener?.subscription?.unsubscribe();
    };
  }, [navigate]);

  return (
    <AuthProvider>
      <LanguageProvider>
      <ThemeProvider>
          <Routes>
          <Route path="/login" element={<Login key="login" />} />
          <Route path="/register" element={<Login key="register" register />} />
          <Route path="/update-password" element={<UpdatePassword />} />
          {/* Protected Routes */}
          <Route element={<PrivateRoute />}>
            <Route path="/preview/:projectId/:pageSlug?" element={<Preview />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/project/:projectId" element={<ProjectDashboard />} />
            <Route path="/project/:projectId/editor/:pageId" element={<Editor />} />
            <Route path="/project/:projectId/page-editor/:pageId" element={<PageEditor />} />
            <Route path="/project/:projectId/section-builder/:pageId" element={<SectionBuilder />} />
            <Route path="/settings" element={<ProfileSettings />} />
            <Route path="/forms/builder/:formId" element={<FormBuilder />} />
          </Route>

          {/* Admin Routes */}
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<AdminDashboard />} />
          </Route>

          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </ThemeProvider>
      </LanguageProvider>
    </AuthProvider>
  );
};

export default App;
