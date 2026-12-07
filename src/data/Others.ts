export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

// Red-cell compatibility: donor groups that can give to each patient group (same group first)
export const COMPATIBLE_DONOR_GROUPS: Record<string, string[]> = {
	"O-": ["O-"],
	"O+": ["O+", "O-"],
	"A-": ["A-", "O-"],
	"A+": ["A+", "A-", "O+", "O-"],
	"B-": ["B-", "O-"],
	"B+": ["B+", "B-", "O+", "O-"],
	"AB-": ["AB-", "A-", "B-", "O-"],
	"AB+": ["AB+", "AB-", "A+", "A-", "B+", "B-", "O+", "O-"],
};
