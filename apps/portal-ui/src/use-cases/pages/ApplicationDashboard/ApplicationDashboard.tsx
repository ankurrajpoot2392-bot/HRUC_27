
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { applicationApi } from '../../api/applicationApi';
import { staffingRequestApi } from '../../staffing-request/api/staffingRequestApi';
import { useAuth } from '../../../shared/auth/useAuth';
import { getStaffingAccess } from '../../staffing-request/staffingAccess';
import type { ApplicationItem } from '../../../shared/types';
import ApplicationTile from './ApplicationTile';
import RoleSelectionDialog from '../../../shared/components/RoleSelectionDialog';
import { activateAuthRole } from '../../../shared/auth/authSession';

const DISPLAY_NAMES: Record<string, string> = {
  agency: 'Agency Staffing Application',
  budget: 'Budget Change Control Application',
  training: 'Compliance Training Application',
};

const ApplicationDashboard: React.FC = () => {
  const [apps, setApps] = useState<ApplicationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [requestCount, setRequestCount] = useState<number | undefined>(undefined);
  const [roleSelectionOpen, setRoleSelectionOpen] = useState(false);

  const navigate = useNavigate();
  const { user } = useAuth();
  const { canViewAllRequests } = getStaffingAccess(user);

  // Build role options from the actual database-assigned roles.
  const roles = user?.dbRoles?.map(role => ({
    id: role.roleCode,
    label: role.roleName,
  })) ?? [];

  // Display the role-selection popup after the dashboard loads.
useEffect(() => {
  const assignedRoles = user?.dbRoles ?? [];

  if (assignedRoles.length > 1) {
    setRoleSelectionOpen(true);
  }
}, [user?.id, user?.dbRoles]);

  useEffect(() => {
    let cancelled = false;

    applicationApi.getAll()
      .then(items => {
        if (!cancelled) setApps(items);
      })
      .catch(() => {
        if (!cancelled) setLoadError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const fetch = canViewAllRequests
      ? staffingRequestApi.getAll()
      : staffingRequestApi.getMyRequisitions();

    fetch
      .then(result => {
        if (!cancelled) setRequestCount(result.totalCount);
      })
      .catch(() => {
        // Leave count as undefined.
      });

    return () => {
      cancelled = true;
    };
  }, [canViewAllRequests]);

  const handleOpen = (app: ApplicationItem) => {
    if (!app.isEnabled) return;
    if (app.iconKey === 'agency') navigate('/temporary-staffing/overview');
  };

  const handleRoleProceed = (roleCode: string) => {
    const session = activateAuthRole(roleCode);

    if (!session) return;

    setRoleSelectionOpen(false);
  };

  return (
    <section aria-label="Application dashboard">
      <h1 className="sr-only">Your applications</h1>

      {loading && (
        <p role="status" className="my-0 mb-4 text-sm text-gray-500">
          Loading applications...
        </p>
      )}

      {loadError && (
        <p role="alert" className="my-0 mb-4 rounded-lg bg-red-50 p-4 text-sm text-red-800">
          Applications could not be loaded. Please refresh the page to try again.
        </p>
      )}

      <div
        className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4 2xl:gap-7"
        aria-busy={loading}
      >
        {apps.map(app => (
          <ApplicationTile
            key={app.id}
            name={DISPLAY_NAMES[app.iconKey] ?? app.name}
            description={app.description}
            enabled={app.isEnabled}
            count={app.iconKey === 'agency' ? requestCount : undefined}
            onOpen={() => handleOpen(app)}
          />
        ))}

        {!loading && !loadError && (
          <ApplicationTile
            name="Future Application"
            description="Additional HRUC workflows can be added in later delivery phases."
            enabled={false}
          />
        )}
      </div>

      <RoleSelectionDialog
        open={roleSelectionOpen}
        roles={roles}
        onClose={() => setRoleSelectionOpen(false)}
        onProceed={handleRoleProceed}
      />
    </section>
  );
};

export default ApplicationDashboard;
