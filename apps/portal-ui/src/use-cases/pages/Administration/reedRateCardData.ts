export type RateUnit = 'hour' | 'day';

export interface ReedRateCard {
  id: string;
  jobTitle: string;
  jobCategory: string;
  jobGroup: string;
  agencyMinimum: number;
  agencyMaximum: number;
  agencyUnit: RateUnit;
  internalMinimum: number;
  internalMaximum: number;
  internalUnit: RateUnit;
  isActive: boolean;
}

// Presentation fixtures only; no lookup APIs or submitted requests are changed.
export const REED_JOB_GROUPS = ['Academic', 'SEND / Pastoral', 'Corporate Services', 'Seniors and Interims'];

export const SAMPLE_REED_RATE_CARDS: ReedRateCard[] = [
  { id: 'reed-1', jobTitle: 'Lecturer', jobCategory: 'Lecturer — Academic', jobGroup: 'Academic', agencyMinimum: 25, agencyMaximum: 35, agencyUnit: 'hour', internalMinimum: 22, internalMaximum: 30, internalUnit: 'hour', isActive: true },
  { id: 'reed-2', jobTitle: 'Learning Support Advisor', jobCategory: 'Learning Support Advisor — SEND / Pastoral', jobGroup: 'SEND / Pastoral', agencyMinimum: 15, agencyMaximum: 20, agencyUnit: 'hour', internalMinimum: 13, internalMaximum: 18, internalUnit: 'hour', isActive: true },
  { id: 'reed-3', jobTitle: 'Finance Officer', jobCategory: 'Finance Officer — Corporate Services', jobGroup: 'Corporate Services', agencyMinimum: 180, agencyMaximum: 240, agencyUnit: 'day', internalMinimum: 160, internalMaximum: 210, internalUnit: 'day', isActive: true },
  { id: 'reed-4', jobTitle: 'Interim Director', jobCategory: 'Interim Director — Seniors and Interims', jobGroup: 'Seniors and Interims', agencyMinimum: 450, agencyMaximum: 600, agencyUnit: 'day', internalMinimum: 400, internalMaximum: 550, internalUnit: 'day', isActive: false },
];

const pounds = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' });
export const formatRateRange = (minimum: number, maximum: number, unit: RateUnit) =>
  `${pounds.format(minimum)}–${pounds.format(maximum)} / ${unit}`;
