// FIXED PLATFORM ROLES CONFIGURATION
// UltraBlue+ strictly supports 4 fixed enterprise roles: Admin, Sales Operator, Distributor, Vendor.

export const ROLES = Object.freeze({
  ADMIN: 'admin',
  OPERATOR: 'operator',
  DISTRIBUTOR: 'distributor',
  VENDOR: 'vendor'
});

export const ROLE_LABELS = Object.freeze({
  [ROLES.ADMIN]: 'Admin',
  [ROLES.OPERATOR]: 'Sales Operator',
  [ROLES.DISTRIBUTOR]: 'Distributor',
  [ROLES.VENDOR]: 'Vendor'
});

export const FIXED_ROLES = Object.freeze([
  ROLES.ADMIN,
  ROLES.OPERATOR,
  ROLES.DISTRIBUTOR,
  ROLES.VENDOR
]);

export const isValidRole = (role) => {
  return FIXED_ROLES.includes(role);
};
