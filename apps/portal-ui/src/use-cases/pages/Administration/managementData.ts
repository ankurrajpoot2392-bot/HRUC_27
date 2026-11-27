export type ManagementKind = 'users' | 'roles' | 'user-roles' | 'establishments' | 'positions';
export interface ManagementRecord { id: string; [key: string]: string | string[] | boolean; }
export type FieldOption = string | { value: string; label: string };
export interface ManagementField {
  key: string;
  label: string;
  type?: 'email' | 'select' | 'textarea' | 'multi-select' | 'checkbox';
  options?: FieldOption[];
  /** Shown but not editable. */
  readOnly?: boolean;
  /** Only show this field when adding ('add') or editing ('edit'). Always shown when omitted. */
  showOn?: 'add' | 'edit';
  placeholder?: string;
}
export interface ManagementDefinition {
  title: string;
  entity: string;
  addLabel: string;
  columns: { key: string; label: string }[];
  fields: ManagementField[];
  rows: ManagementRecord[];
  /** Delete confirmation text. {name} is replaced with the row's name. */
  deleteMessage?: string;
  /** Text of the red confirm button when deleting. */
  deleteLabel?: string;
}

const status: ManagementField = { key: 'status', label: 'Status', type: 'select', options: ['Active', 'Inactive'] };
const users: ManagementRecord[] = [
  { id: '1', name: 'Adam Turner', email: 'adam.turner@example.com', type: 'User', status: 'Active' },
  { id: '2', name: 'John Doe05', email: 'john.doe@example.com', type: 'User', status: 'Inactive' },
  { id: '3', name: 'Alex Jones', email: 'alex.jones@example.com', type: 'User', status: 'Active' },
  { id: '4', name: 'Finance Review Team', email: 'finance.review@example.com', type: 'Group', status: 'Active' },
  { id: '5', name: 'Jane Smith', email: 'jane.smith@example.com', type: 'User', status: 'Active' },
  { id: '6', name: 'Sarah Jenkins', email: 'sarah.j@example.com', type: 'User', status: 'Inactive' },
  { id: '7', name: 'Michael Chang', email: 'm.chang@example.com', type: 'User', status: 'Active' },
  { id: '8', name: 'Emily Rodriguez', email: 'emily.r@example.com', type: 'User', status: 'Inactive' },
  { id: '9', name: 'POD Team', email: 'pod.team@example.com', type: 'Group', status: 'Active' },
  { id: '10', name: 'Test Admin', email: 'admin@example.com', type: 'User', status: 'Inactive' },
];
const roleNames = ['Admin', 'Requester', 'Finance Reviewer', 'POD Viewer'];

// Presentation fixtures only. These rows and options never grant permissions.
export const MANAGEMENT_PAGES: Record<ManagementKind, ManagementDefinition> = {
  users: {
    title: 'User Management', entity: 'User', addLabel: 'Add User',
    columns: [{ key: 'name', label: 'User Display Name' }, { key: 'email', label: 'User Email ID' }, { key: 'type', label: 'User Type' }, { key: 'status', label: 'Status' }],
    fields: [{ key: 'email', label: 'User Email ID', type: 'email' }, { key: 'name', label: 'User Display Name' }, { key: 'type', label: 'User Type', type: 'select', options: ['User', 'Group'] }, status],
    rows: users,
  },
  roles: {
    title: 'Master Role Management', entity: 'Role', addLabel: 'Add Role',
    columns: [{ key: 'roleId', label: 'Role ID' }, { key: 'name', label: 'Role Name' }, { key: 'description', label: 'Description' }, { key: 'status', label: 'Status' }],
    fields: [{ key: 'roleId', label: 'Role ID' }, { key: 'name', label: 'Role Name' }, { key: 'description', label: 'Role Description', type: 'textarea' }, { ...status, label: 'Role Status' }],
    rows: roleNames.map((name, index) => ({ id: String(index + 1), roleId: `RoleID-0${index + 1}`, name, description: name, status: 'Active' })),
  },
  'user-roles': {
    title: 'User Role Management', entity: 'User Role', addLabel: 'Assign Roles',
    columns: [{ key: 'name', label: 'User Display Name' }, { key: 'email', label: 'User Email ID' }, { key: 'assignedRoles', label: 'Assigned Roles' }, { key: 'status', label: 'Status' }],
    fields: [{ key: 'name', label: 'User / Group', type: 'select', options: users.map(user => String(user.name)) }, { key: 'email', label: 'User Email ID', type: 'email' }, { key: 'assignedRoles', label: 'Application Roles', type: 'multi-select', options: roleNames }, status],
    rows: [
      { ...users[0], assignedRoles: ['Requester', 'Finance Reviewer'] },
      { ...users[1], assignedRoles: ['Requester'] },
      { ...users[2], assignedRoles: ['Finance Reviewer', 'POD Viewer'] },
      { ...users[3], assignedRoles: ['Finance Reviewer'] },
    ],
  },
  establishments: {
    title: 'Establishment Code Management', entity: 'Establishment Code', addLabel: 'Add Establishment Code',
    columns: [{ key: 'name', label: 'Establishment Name' }, { key: 'code', label: 'Establishment Code' }, { key: 'isActive', label: 'IsActive' }],
    fields: [{ key: 'name', label: 'Establishment Name' }, { key: 'code', label: 'Establishment Code' }, { key: 'isActive', label: 'IsActive', type: 'checkbox' }],
    rows: [
      { id: 'est-1', name: 'Student Services', code: 'EST-1001', isActive: true },
      { id: 'est-2', name: 'Engineering', code: 'EST-1002', isActive: true },
      { id: 'est-3', name: 'Learning Support', code: 'EST-1003', isActive: false },
      { id: 'est-4', name: 'Estates', code: 'EST-1004', isActive: true },
      { id: 'est-5', name: 'Finance', code: 'EST-1005', isActive: false },
      { id: 'est-6', name: 'IT Services', code: 'EST-1006', isActive: true },
    ],
  },
  positions: {
    title: 'Job Category Management', entity: 'Position', addLabel: 'Add Position',
    columns: [{ key: 'name', label: 'Position Name' }, { key: 'code', label: 'Position Code' }, { key: 'isActive', label: 'IsActive' }],
    fields: [{ key: 'name', label: 'Position Name' }, { key: 'code', label: 'Position Code' }, { key: 'isActive', label: 'IsActive', type: 'checkbox' }],
    rows: [
      { id: 'pos-1', name: 'Manager', code: 'POS-001', isActive: true },
      { id: 'pos-2', name: 'Lecturer', code: 'POS-002', isActive: true },
      { id: 'pos-3', name: 'Learning Support Advisor', code: 'POS-003', isActive: true },
      { id: 'pos-4', name: 'Technician', code: 'POS-004', isActive: false },
      { id: 'pos-5', name: 'Administrator', code: 'POS-005', isActive: true },
      { id: 'pos-6', name: 'Support Assistant', code: 'POS-006', isActive: false },
    ],
  },
};

export const MANAGEMENT_LINKS: { kind: ManagementKind | 'rate-cards'; path: string; label: string }[] = [
  { kind: 'users', path: '/admin/users', label: 'User Management' },
  { kind: 'user-roles', path: '/admin/user-roles', label: 'User Role Management' },
  { kind: 'roles', path: '/admin/roles', label: 'Master Role Management' },
  { kind: 'establishments', path: '/admin/establishments', label: 'Establishment Code Management' },
  { kind: 'positions', path: '/admin/positions', label: 'Job Category Management' },
  { kind: 'rate-cards', path: '/admin/reed-rate-cards', label: 'Reed Rate Card & Job Categories' },
];
