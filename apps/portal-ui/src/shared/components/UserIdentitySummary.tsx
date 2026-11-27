import React from 'react';
import { useAuth } from '../auth/useAuth';
import { getEntraRoleLabel } from '../auth/roleDisplay';

// Shared presentation only: feature modules decide what the identity can access.
const UserIdentitySummary: React.FC = () => {
  const { user, profileError } = useAuth();
  if (!user) return null;

  return (
    <section className="card user-context" aria-label="Signed-in user">
      <dl className="user-context-fields">
        <div><dt>Signed in as</dt><dd>{user.name}</dd></div>
        <div><dt>Role</dt><dd>{getEntraRoleLabel(user)}</dd></div>
        <div><dt>Department</dt><dd>{user.department || 'Not available'}</dd></div>
      </dl>
      {profileError && <p className="mini" role="status">Your directory profile could not be loaded. Your department may be unavailable.</p>}
    </section>
  );
};

export default UserIdentitySummary;
