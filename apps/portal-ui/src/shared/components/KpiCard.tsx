import React from 'react';

interface Props {
  label: string;
  value: string | number;
  delta?: string;
  deltaColor?: string;
}

const KpiCard: React.FC<Props> = ({ label, value, delta, deltaColor }) => (
  <div className="card kpi">
    <div className="k-label">{label}</div>
    <div className="k-num" style={{ fontSize: String(value).length > 8 ? 20 : undefined }}>{value}</div>
    {delta && <div className="delta" style={deltaColor ? { color: deltaColor } : {}}>{delta}</div>}
  </div>
);

export default KpiCard;
