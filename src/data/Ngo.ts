// Stored values; show them with formatNgoType
export const NGO_TYPES = ["Trust", "Society", "Section 8", "Club/Association", "College/university club", "Youth organization", "Volunteer Group(unregistered)"];

// "Volunteer Group(unregistered)" is stored without a space; keep the stored value, fix it for display
export const formatNgoType = (type: string | null | undefined) => (type ? type.replace(/(\S)\(/g, "$1 (") : type);
