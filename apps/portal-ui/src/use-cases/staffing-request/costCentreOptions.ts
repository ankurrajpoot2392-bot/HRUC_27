import type { CostCentreOption, LocationDeptCostCentreOption } from '../../shared/types';

export interface CostCentreLocationOption extends CostCentreOption {
  selectionKey: string;
  locationCode: string;
}

export function getDepartmentCostCentreOptions(
  departmentId: number,
  costCentres: CostCentreOption[],
  mappings: LocationDeptCostCentreOption[],
): CostCentreLocationOption[] {
  const departmentMappings = departmentId
    ? mappings.filter(mapping => mapping.departmentId === departmentId)
    : [];

  return costCentres.flatMap(costCentre => {
    // Preserve the existing fallback when no department mapping is available.
    if (!departmentMappings.length) {
      return [{ ...costCentre, selectionKey: String(costCentre.costCentreId), locationCode: '' }];
    }

    const locations = new Map(
      departmentMappings
        .filter(mapping => mapping.costCentreId === costCentre.costCentreId)
        .map(mapping => [mapping.locationCode, mapping]),
    );

    return [...locations.values()].map(mapping => ({
      ...costCentre,
      selectionKey: JSON.stringify([departmentId, costCentre.costCentreId, mapping.locationCode]),
      locationCode: mapping.locationCode,
      college: mapping.collegeName || costCentre.college,
    }));
  });
}
