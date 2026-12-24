// An NGO's own "request blood" link. Requests sent through it go to that NGO only.
export function getNgoRequestPath(organisationId: string) {
	return `/request/${organisationId}`;
}

// The full request form with the NGO already chosen
export function getRequestFormPath(organisationId?: string | null) {
	return organisationId ? `/user/request?ngo=${encodeURIComponent(organisationId)}` : "/user/request?draft=1";
}

// On an NGO's request page: that NGO's id, so every "Request Blood" button there leads to the same NGO
export function getLinkedNgoId(pathname: string) {
	return /^\/request\/([^/]+)\/?$/.exec(pathname)?.[1] ?? null;
}

// Where Google sign-in returns to; AuthButtons then opens the form with the NGO chosen
export function getNgoRequestSignInPath(organisationId: string) {
	return `${getNgoRequestPath(organisationId)}?intent=request&ngo=${encodeURIComponent(organisationId)}`;
}
