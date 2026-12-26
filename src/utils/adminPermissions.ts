// Admin staff roles and what each may do. Safe to import on the client (menu) and the server (APIs).

export type TStaffRole = "super_admin" | "moderator" | "support";

export type TAdminPermission = "ngos" | "requests" | "requests_manage" | "users" | "donors" | "proofs" | "certificates" | "events" | "reports" | "support" | "logs" | "settings" | "staff" | "payments" | "content";

export const STAFF_ROLES: {value: TStaffRole; label: string; description: string}[] = [
	{value: "super_admin", label: "Super admin", description: "Everything, including payments, settings and managing staff"},
	{value: "moderator", label: "Moderator", description: "Approve NGOs, manage users, donors, proofs, certificates and camps"},
	{value: "support", label: "Support", description: "Answer support tickets and look up requests and donors"},
];

// requests = see them, add notes and take on follow-ups; requests_manage = also message NGOs, close, reopen and change dates
const ROLE_PERMISSIONS: Record<TStaffRole, TAdminPermission[]> = {
	super_admin: ["ngos", "requests", "requests_manage", "users", "donors", "proofs", "certificates", "events", "reports", "support", "logs", "settings", "staff", "payments", "content"],
	moderator: ["ngos", "requests", "requests_manage", "users", "donors", "proofs", "certificates", "events", "reports", "support", "logs", "content"],
	support: ["requests", "donors", "support"],
};

// Admins created directly in the database before staff roles existed have no staffRole: treat them as super admins.
export function getStaffRole(staffRole?: string | null): TStaffRole {
	return staffRole && staffRole in ROLE_PERMISSIONS ? (staffRole as TStaffRole) : "super_admin";
}

export function hasAdminPermission(user: {role?: string | null; staffRole?: string | null} | null | undefined, permission: TAdminPermission): boolean {
	if (user?.role !== "admin") return false;
	return ROLE_PERMISSIONS[getStaffRole(user.staffRole)].includes(permission);
}

// Admin menu path -> permission needed to see it
export const ADMIN_PAGE_PERMISSIONS: Record<string, TAdminPermission | null> = {
	"/admin/dashboard": null,
	"/admin/blood-request-monitoring": "requests",
	"/admin/ngo-management": "ngos",
	"/admin/company-management": "ngos",
	"/admin/user-management": "users",
	"/admin/donor-donation-oversight": "donors",
	"/admin/proof-verification": "proofs",
	"/admin/certificates-branding": "certificates",
	"/admin/events-management": "events",
	"/admin/reports-analytics": "reports",
	"/admin/setting-configuration": "settings",
	"/admin/logs": "logs",
	"/admin/staff-management": "staff",
	"/admin/support-grievance": "support",
	"/admin/payments": "payments",
	"/admin/site-content": "content",
};
