import { expect, it } from 'vitest';
import type { CostCentreOption, LocationDeptCostCentreOption } from '../../src/shared/types';
import { getDepartmentCostCentreOptions } from '../../src/use-cases/staffing-request/costCentreOptions';

const costCentres: CostCentreOption[] = ['030', '410', '430', '999'].map((code, index) => ({
  costCentreId: index + 1,
  costCentre: code,
  college: '',
  jobCategory: `Category ${code}`,
  supplyType: '',
}));

const mappings: LocationDeptCostCentreOption[] = [1, 2, 3].flatMap(costCentreId => [
  { departmentId: 10, costCentreId, locationCode: '100', collegeName: 'Uxbridge' },
  { departmentId: 10, costCentreId, locationCode: '110', collegeName: 'Institute of Technology' },
]);

it('shows all six cost centre/location options without including unmapped cost centres', () => {
  const options = getDepartmentCostCentreOptions(10, costCentres, mappings);

  expect(options.map(option => `${option.costCentre}-${option.locationCode}`)).toEqual([
    '030-100', '030-110', '410-100', '410-110', '430-100', '430-110',
  ]);
  expect(new Set(options.map(option => option.selectionKey)).size).toBe(6);

  const selected = options.find(option => option.costCentre === '410' && option.locationCode === '110')!;
  expect(selected.costCentreId).toBe(2);
  expect(selected.college).toBe('Institute of Technology');
  expect(options.find(option => option.costCentre === '410' && option.locationCode === '100')!.college)
    .toBe('Uxbridge');
});

it('does not include locations belonging only to a different department', () => {
  const options = getDepartmentCostCentreOptions(10, costCentres, [
    ...mappings,
    { departmentId: 20, costCentreId: 2, locationCode: '500', collegeName: 'Richmond' },
  ]);

  expect(options).toHaveLength(6);
  expect(options.some(option => option.locationCode === '500')).toBe(false);
});

it('does not duplicate an option when the same mapping is returned twice', () => {
  expect(getDepartmentCostCentreOptions(10, costCentres, [...mappings, mappings[0]])).toHaveLength(6);
});

it('keeps the existing unscoped fallback when department mappings are unavailable', () => {
  const options = getDepartmentCostCentreOptions(10, costCentres, []);

  expect(options.map(option => option.costCentreId)).toEqual([1, 2, 3, 4]);
  expect(options.every(option => option.locationCode === '')).toBe(true);
});
