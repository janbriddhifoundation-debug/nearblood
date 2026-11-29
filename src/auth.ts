import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
// Note: Avoid importing Prisma here because NextAuth callbacks run in the Edge
// runtime on some deployments (like Vercel Edge) where Prisma (Node) is not
// supported. Role fetching should happen via an HTTP call or in a Node-only
// handler.

export const {handlers, signIn, signOut, auth} = NextAuth({
	providers: [Google],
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
					// Talk to this same server directly. INTERNAL_APP_URL can override (set in deploy/docker-compose.yml).
					const baseUrl = process.env.INTERNAL_APP_URL || `http://127.0.0.1:${process.env.PORT || 3002}`;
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
