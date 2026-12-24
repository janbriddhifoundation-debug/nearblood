export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

// Only for requests (e.g. a replacement donation, where the hospital takes any group). Donors always have a real group.
export const ANY_BLOOD_GROUP = "Any Group";
export const REQUEST_BLOOD_GROUPS = [...BLOOD_GROUPS, ANY_BLOOD_GROUP];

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
	[ANY_BLOOD_GROUP]: BLOOD_GROUPS,
};
