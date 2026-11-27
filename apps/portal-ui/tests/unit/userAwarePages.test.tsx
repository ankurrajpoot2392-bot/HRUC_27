import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';
import ApplicationDashboard from '../../src/use-cases/pages/ApplicationDashboard/ApplicationDashboard';
import RequestsPage from '../../src/use-cases/staffing-request/TemporaryStaffing/RequestsPage';
import NewStaffingRequest from '../../src/use-cases/staffing-request/TemporaryStaffing/NewStaffingRequest';
import Sidebar from '../../src/shared/components/Sidebar';
import Topbar from '../../src/shared/components/Topbar';
import ProtectedRoute from '../../src/shared/auth/ProtectedRoute';
import type { UserInfo } from '../../src/shared/types';

const context = vi.hoisted(() => ({ user: null as UserInfo | null, profileError: null as string | null, isLoading: false }));
vi.mock('../../src/shared/auth/useAuth', () => ({ useAuth: () => context }));
vi.mock('react-router-dom', () => ({
  useNavigate: () => vi.fn(),
  useLocation: () => ({ pathname: '/temporary-staffing/requests' }),
  Navigate: ({ to }: { to: string }) => <span>Redirect to {to}</span>,
}));

beforeEach(() => {
  context.user = { id: 'tenant:person', name: 'Signed In Person', username: 'person@example.com', role: 'Requester', appRoles: ['HRUC.Staff.Requester'], department: 'Finance' };
  context.profileError = null;
});

it('shows user, role and department on the application dashboard', () => {
  const html = renderToStaticMarkup(<ApplicationDashboard />);
  expect(html).toContain('Signed In Person');
  expect(html).toContain('HRUC.Staff.Requester');
  expect(html).toContain('Finance');
});

it('shows a Requester their history and creation action without register exports', () => {
  const html = renderToStaticMarkup(<RequestsPage />);
  expect(html).toContain('My staffing requests');
  expect(html).toContain('New staffing request');
  expect(html).toContain('Signed In Person');
  expect(html).toContain('Finance');
  expect(html).not.toContain('Export CSV');
});

it('shows Finance Approvers the full-register actions in the page and navigation', () => {
  context.user!.role = 'FinanceApprover';
  context.user!.appRoles = ['HRUC.Finance.Approver', 'HRUC.Report.Reader'];
  const page = renderToStaticMarkup(<RequestsPage />);
  const sidebar = renderToStaticMarkup(<Sidebar />);
  const topbar = renderToStaticMarkup(<Topbar />);
  expect(page).toContain('All temporary staffing requests');
  expect(page).toContain('Export CSV');
  for (const html of [page, sidebar, topbar]) {
    expect(html).toContain('HRUC.Finance.Approver, HRUC.Report.Reader');
  }
  expect(page).not.toContain('New staffing request');
  expect(sidebar).toContain('All Requests');
  expect(sidebar).not.toContain('New Staffing Request');
});

it('prefills the directory department even when it is absent from the prototype list', () => {
  const html = renderToStaticMarkup(<NewStaffingRequest />);
  expect(html).toContain('<option selected="">Finance</option>');
  expect(html).toContain('Signed In Person');
  expect(html).toContain('adjust for this request');
});

it('keeps missing profile information visible without inventing a department', () => {
  context.user!.department = null;
  context.user!.appRoles = [];
  context.profileError = 'Consent missing';
  const html = renderToStaticMarkup(<ApplicationDashboard />);
  expect(html).toContain('Not available');
  expect(html).toContain('No assigned role');
  expect(html).toContain('directory profile could not be loaded');
});

it('blocks direct navigation to the creation route for Finance Approvers', () => {
  context.user!.role = 'FinanceApprover';
  const html = renderToStaticMarkup(<ProtectedRoute requiredRole="Requester"><NewStaffingRequest /></ProtectedRoute>);
  expect(html).toContain('Redirect to /applications');
  expect(html).not.toContain('Submit staffing request');
});
