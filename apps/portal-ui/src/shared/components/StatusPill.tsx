import React from 'react';

interface Props { status: string; }

function statusClass(status: string): string {
  if (status === 'Submitted') return 'st-submitted';
  if (status === 'Finance Review' || status === 'More Information Required') return 'st-finance';
  if (status === 'Ready for EC') return 'st-ready';
  if (status.startsWith('Approved')) return 'st-approved';
  if (status === 'Rejected') return 'st-rejected';
  if (status === 'On Hold') return 'st-hold';
  if (status === 'XMS Raised') return 'st-xms';
  return 'st-submitted';
}

const StatusPill: React.FC<Props> = ({ status }) => (
  <span className={`status-pill ${statusClass(status)}`}>{status}</span>
);

export default StatusPill;
