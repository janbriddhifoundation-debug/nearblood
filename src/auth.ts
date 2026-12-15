import NextAuth, {CredentialsSignin} from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
// Note: Avoid importing Prisma here because NextAuth callbacks run in the Edge
// runtime on some deployments (like Vercel Edge) where Prisma (Node) is not
// supported. Role fetching should happen via an HTTP call or in a Node-only
// handler.

// Same server, called directly (see deploy/docker-compose.yml INTERNAL_APP_URL)
const internalBaseUrl = () => (process.env.INTERNAL_APP_URL || `http://127.0.0.1:${process.env.PORT || 3002}`).replace(/\/$/, "");

// Phone login failures carry a short code the sign-in modal turns into a message (components/SignInModal.tsx)
class PhoneLoginError extends CredentialsSignin {
	constructor(code: string) {
		super();
		this.code = code;
	}
}
const PHONE_ERROR_CODES: Record<number, string> = {400: "invalid", 401: "wrong_code", 403: "unavailable", 429: "too_many"};

export const {handlers, signIn, signOut, auth} = NextAuth({
	providers: [
		Google,
		// Email + password only for the payment-gateway reviewer set in Admin -> Settings -> Reviewer access (/reviewer-login)
		Credentials({
			id: "reviewer",
			name: "Reviewer",
			credentials: {email: {label: "Email", type: "email"}, password: {label: "Password", type: "password"}},
			async authorize(credentials) {
				const email = typeof credentials?.email === "string" ? credentials.email : "";
				const password = typeof credentials?.password === "string" ? credentials.password : "";
				if (!email || !password) return null;
				try {
					const response = await fetch(`${internalBaseUrl()}/api/auth/reviewer-verify`, {
						method: "POST",
						headers: {"content-type": "application/json", "x-internal-secret": process.env.AUTH_SECRET ?? ""},
						body: JSON.stringify({email, password}),
						cache: "no-store",
					});
					if (!response.ok) return null;
					const {user} = await response.json();
					return user ? {id: user.id, email: user.email, name: user.name} : null;
				} catch (error) {
					console.error("Reviewer sign-in failed:", error);
					return null;
				}
			},
		}),
		// WhatsApp phone login (one-time code). Refused unless admin Settings → Phone login is on.
		Credentials({
			id: "phone",
			name: "Phone",
			credentials: {phone: {label: "Phone", type: "tel"}, code: {label: "Code", type: "text"}, name: {label: "Name", type: "text"}},
			async authorize(credentials) {
				const phone = typeof credentials?.phone === "string" ? credentials.phone : "";
				const code = typeof credentials?.code === "string" ? credentials.code : "";
				const name = typeof credentials?.name === "string" ? credentials.name : undefined;
				if (!phone || !code) throw new PhoneLoginError("invalid");
				let response: Response;
				try {
					response = await fetch(`${internalBaseUrl()}/api/auth/phone/verify`, {
						method: "POST",
						headers: {"content-type": "application/json", "x-internal-secret": process.env.AUTH_SECRET ?? ""},
						body: JSON.stringify({phone, code, name}),
						cache: "no-store",
					});
				} catch (error) {
					console.error("Phone sign-in failed:", error);
					throw new PhoneLoginError("unavailable");
				}
				const data = await response.json().catch(() => null);
				if (!response.ok || !data?.user) {
					// "expired" vs "wrong_code" both come back as 401; the message tells them apart
					const expired = response.status === 401 && /expired/i.test(data?.error ?? "");
					throw new PhoneLoginError(expired ? "expired" : (PHONE_ERROR_CODES[response.status] ?? "unavailable"));
				}
				return {id: data.user.id, email: data.user.email, name: data.user.name};
			},
		}),
	],
	callbacks: {
		async jwt({token, user}) {
			// Store basic user info
			if (user) {
				token.id = user.id;
				token.email = user.email;
			}
			return token;
		},

		async session({session, token}) {
			if (session.user && token.email) {
				session.user.id = token.id as string;
				session.user.email = token.email;

				// Prefer role stored on the token (set at sign-in / jwt creation).
				// Fallback to fetching from /api/auth/get-user only if role is missing.
				if (token.role) {
					session.user.role = token.role as string;
				} else {
					const baseUrl = internalBaseUrl();
					try {
						const fetchUrl = `${baseUrl.replace(/\/$/, "")}/api/auth/get-user?email=${encodeURIComponent(token.email)}`;
						// get-user is server-to-server only; it checks this header
						const response = await fetch(fetchUrl, {headers: {"x-internal-secret": process.env.AUTH_SECRET ?? ""}, cache: "no-store"});
						if (response.ok) {
							const userData = await response.json();
							if (userData.user) {
								session.user.role = userData.user.role;
								session.user.organisationId = userData.user.organisationId;
								session.user.isApprovedNgo = userData.user.isApprovedNgo;
								session.user.donorId = userData.user.donorId;
								session.user.donorStatus = userData.user.donorStatus;
								session.user.companyId = userData.user.companyId;
								session.user.hasCompany = userData.user.hasCompany;
								session.user.isApprovedCompany = userData.user.isApprovedCompany;
							}
						} else {
							console.error(`Failed to fetch user role from ${fetchUrl} - status: ${response.status} ${response.statusText}`);
						}
					} catch (error) {
						console.error("Error fetching user role in session:", error);
					}
				}
			}
			return session;
		},
	},
});
