import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './shared/auth/ProtectedRoute';
import LoginPage from './use-cases/pages/Login/LoginPage';
import ApplicationDashboard from './use-cases/pages/ApplicationDashboard/ApplicationDashboard';
import Overview from './use-cases/staffing-request/TemporaryStaffing/Overview';
import RequestsPage from './use-cases/staffing-request/TemporaryStaffing/RequestsPage';
import RequestDetail from './use-cases/staffing-request/TemporaryStaffing/RequestDetail';
import NewStaffingRequest from './use-cases/staffing-request/TemporaryStaffing/NewStaffingRequest';
import ExtensionRequestPage from './use-cases/staffing-request/TemporaryStaffing/ExtensionRequestPage';
import AppLayout from './shared/components/AppLayout';
import StaffingLayout from './use-cases/staffing-request/components/StaffingLayout';
import ToastContainer from './shared/components/Toast';
import ManagementLayout from './use-cases/pages/Administration/ManagementLayout';
import ManagementPage from './use-cases/pages/Administration/ManagementPage';
import ReedRateCardPage from './use-cases/pages/Administration/ReedRateCardPage';
 
const App: React.FC = () => {
  return (
    <>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        {/* Administration pages. Only User Role Management is wired to the API and limited to Application Administrators. */}
        <Route element={<ManagementLayout />}>
          <Route path="/admin" element={<Navigate to="/admin/users" replace />} />
          <Route path="/admin/users" element={<ManagementPage key="users" kind="users" />} />
          <Route path="/admin/roles" element={<ManagementPage key="roles" kind="roles" />} />
          <Route path="/admin/user-roles" element={<ProtectedRoute requireAdmin><ManagementPage key="user-roles" kind="user-roles" /></ProtectedRoute>} />
          <Route path="/admin/establishments" element={<ManagementPage key="establishments" kind="establishments" />} />
          <Route path="/admin/positions" element={<ManagementPage key="positions" kind="positions" />} />
          <Route path="/admin/reed-rate-cards" element={<ReedRateCardPage />} />
        </Route>
 
        {/* Application dashboard — uses the AppLayout (Tailwind grid + branded sidebar) */}
        <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
          <Route path="/applications" element={<ApplicationDashboard />} />
        </Route>
 
        {/* Temporary staffing — all routes share StaffingLayout */}
        <Route element={<ProtectedRoute><StaffingLayout /></ProtectedRoute>}>
          <Route path="/temporary-staffing" element={<Navigate to="/temporary-staffing/requests" replace />} />
          <Route path="/temporary-staffing/overview" element={<Overview />} />
          <Route path="/temporary-staffing/requests" element={<RequestsPage />} />
          <Route path="/temporary-staffing/my-requests" element={<RequestsPage viewMode="my" />} />
          <Route path="/temporary-staffing/requests/:id" element={<RequestDetail />} />
          <Route path="/temporary-staffing/new" element={
            <ProtectedRoute requiredRole="Requester"><NewStaffingRequest /></ProtectedRoute>
          } />
          <Route path="/temporary-staffing/requests/:id/extend" element={
            <ProtectedRoute requiredRole="Requester"><ExtensionRequestPage /></ProtectedRoute>
          } />
        </Route>
 
        {/* Legacy redirect shims */}
        <Route path="/ui/staffing-requests" element={<Navigate to="/temporary-staffing/requests" replace />} />
        <Route path="/ui/staffing-requests/new" element={<Navigate to="/temporary-staffing/new" replace />} />
 
        <Route path="/" element={<Navigate to="/applications" replace />} />
        <Route path="*" element={<Navigate to="/applications" replace />} />
      </Routes>
      <ToastContainer />
    </>
  );
};
 
export default App;
