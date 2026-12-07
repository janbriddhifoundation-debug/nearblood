// People who sign up with WhatsApp phone login have no email, but User.email is required and unique.
// They get this placeholder (.invalid can never receive mail); sendEmail skips it.
export const PHONE_EMAIL_DOMAIN = "phone.nearblood.invalid";

export const phonePlaceholderEmail = (phone: string) => `${phone}@${PHONE_EMAIL_DOMAIN}`;

export const isPlaceholderEmail = (email: string | null | undefined) => !!email && email.endsWith(`@${PHONE_EMAIL_DOMAIN}`);

// Sign-in code rules
export const LOGIN_CODE_TTL_MINUTES = 10;
export const LOGIN_CODE_MAX_ATTEMPTS = 5;
// Per phone number: at most this many codes in the window
export const LOGIN_CODE_MAX_SENDS = 3;
export const LOGIN_CODE_SEND_WINDOW_MINUTES = 15;
export const LOGIN_CODE_RESEND_SECONDS = 30;

// What to show for an account's email: the phone number for phone-login accounts ("+91 98765 43210")
export const accountLabel = (email: string | null | undefined) => {
	if (!isPlaceholderEmail(email)) return email ?? "";
	const digits = email!.split("@")[0].slice(-10);
	return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
};
