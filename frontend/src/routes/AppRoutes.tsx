import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import LoginPage from '../pages/LoginPage';
import Dashboard from '../pages/Dashboard';
import GroupsPage from '../pages/groups/GroupsPage';
import GroupFormPage from '../pages/groups/GroupFormPage';
import GroupDetailPage from '../pages/groups/GroupDetailPage';
import AuditLogsPage from '../pages/audit/AuditLogsPage';
import UserFormPage from '../pages/users/UserFormPage';
import UserDetailPage from '../pages/users/UserDetailPage';
import ForceChangePasswordPage from '../pages/auth/ForceChangePasswordPage';
import { UsersListPage } from '../pages/users/UsersListPage';

export const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route
        path="/force-change-password"
        element={<ForceChangePasswordPage />}
      />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/users"
        element={
          <ProtectedRoute>
            <UsersListPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/users/create"
        element={
          <ProtectedRoute>
            <UserFormPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/users/:id/edit"
        element={
          <ProtectedRoute>
            <UserFormPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/users/:id"
        element={
          <ProtectedRoute>
            <UserDetailPage />
          </ProtectedRoute>
        }
      />
      
      <Route
        path="/groups"
        element={
          <ProtectedRoute>
            <GroupsPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/groups/create"
        element={
          <ProtectedRoute>
            <GroupFormPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/groups/:id/edit"
        element={
          <ProtectedRoute>
            <GroupFormPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/groups/:id"
        element={
          <ProtectedRoute>
            <GroupDetailPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/audit-logs"
        element={
          <ProtectedRoute>
            <AuditLogsPage />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
    
  );
};