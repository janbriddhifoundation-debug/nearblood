import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
// Note: Avoid importing Prisma here because NextAuth callbacks run in the Edge
// runtime on some deployments (like Vercel Edge) where Prisma (Node) is not
// supported. Role fetching should happen via an HTTP call or in a Node-only
// handler.

// Same server, called directly (see deploy/docker-compose.yml INTERNAL_APP_URL)
const internalBaseUrl = () => (process.env.INTERNAL_APP_URL || `http://127.0.0.1:${process.env.PORT || 3002}`).replace(/\/$/, "");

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
