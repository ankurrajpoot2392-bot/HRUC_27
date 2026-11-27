export type UseCaseRegistration = {
  id: string;
  title: string;
  route: string;
  icon: string;
  apiBaseUrlConfigKey: string;
  featureFlag: string;
};

export const useCases: UseCaseRegistration[] = [
  {
    id: "staffing-request",
    title: "Temporary Staffing Request",
    route: "/staffing",
    icon: "people",
    apiBaseUrlConfigKey: "STAFFING_API_BASE_URL",
    featureFlag: "usecase.staffing.enabled"
  },
  {
    id: "budget-approval",
    title: "Budget Approval",
    route: "/budget",
    icon: "currency",
    apiBaseUrlConfigKey: "BUDGET_API_BASE_URL",
    featureFlag: "usecase.budget.enabled"
  }
];
