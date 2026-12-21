// Custom Meta Pixel events for the NGO sign-up funnel. Meta drops the standard Lead / CompleteRegistration events
// for this site, so ads count and optimise on these instead (as custom conversions in Events Manager).
export const NGO_PIXEL_EVENTS = {
	start: "NgoSignupStart", // pressed "Register Your NGO" (before sign-in)
	formView: "NgoFormView", // reached the registration form after signing in
	done: "NgoSignupDone", // submitted the registration form
} as const;
