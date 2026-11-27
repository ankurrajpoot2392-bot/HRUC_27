import React from 'react';
import { useNavigate } from 'react-router-dom';
import type { StaffingRequest } from '../../../../shared/types';
import { formatMoney, formatDate } from '../../../../shared/utils/format';
import StatusPill from '../../../../shared/components/StatusPill';

interface Props {
  requests: StaffingRequest[];
  showRequester?: boolean;
}

const RequestsTable: React.FC<Props> = ({ requests, showRequester = false }) => {
  const navigate = useNavigate();

  if (requests.length === 0) {
    return (
      <div className="empty">
        <div style={{ fontSize: 42, marginBottom: 10 }}>📋</div>
        <p>No requests to show.</p>
      </div>
    );
  }

  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Request</th>
            {showRequester && <th>Requester</th>}
            <th>Department</th>
            <th>Requirement</th>
            <th>Estimated Cost</th>
            <th>Submitted</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {requests.map(r => (
            <tr
              key={r.id}
              className="clickable"
              onClick={() => navigate(`/temporary-staffing/requests/${r.id}`)}
            >
              <td>
                <strong>{r.requestNumber}</strong><br />
                <span className="mini">{r.requirementType}</span>
              </td>
              {showRequester && <td>{r.requesterName}</td>}
              <td>{r.department}</td>
              <td>{r.requirementType}</td>
              <td>{formatMoney(r.estimatedCost)}</td>
              <td>{formatDate(r.submittedAt)}</td>
              <td><StatusPill status={r.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default RequestsTable;
