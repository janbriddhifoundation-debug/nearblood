import type {Metadata} from "next";

// Not linked from the site and kept out of search results
export const metadata: Metadata = {title: "Reviewer sign-in", robots: {index: false, follow: false}};

export default function ReviewerLoginLayout({children}: {children: React.ReactNode}) {
	return children;
}
