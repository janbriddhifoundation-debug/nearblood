// An NGO's "join as a donor" link (/join/<id>) remembers the NGO across Google sign-in and the role pop-up,
// so the donor registration form can preselect it. Browser storage can be blocked: every call is guarded.

const STORAGE_KEY = "nb_join_ngo";

export function getJoinNgoPath(organisationId: string) {
	return `/join/${organisationId}`;
}

export function rememberJoinNgo(organisationId: string) {
	try {
		window.sessionStorage.setItem(STORAGE_KEY, organisationId);
	} catch {
		// Registration still works, the donor just picks the NGO themselves
	}
}

export function readJoinNgo(): string | null {
	try {
		return window.sessionStorage.getItem(STORAGE_KEY);
	} catch {
		return null;
	}
}

export function forgetJoinNgo() {
	try {
		window.sessionStorage.removeItem(STORAGE_KEY);
	} catch {
		// Nothing to clean up
	}
}
