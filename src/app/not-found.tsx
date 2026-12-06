import Link from "next/link";
import PublicShell from "@/components/Public/PublicShell";

export default function NotFound() {
	return (
		<PublicShell>
			<section className="max-w-3xl mx-auto px-4 py-24 sm:py-32 text-center">
				<div className="font-display text-7xl font-bold text-brand">404</div>
				<h1 className="mt-4 text-3xl font-bold tracking-tight text-ink">We Couldn&apos;t Find That Page</h1>
				<p className="mt-3 text-lg text-gray-600">The link may be old, or the page may have moved.</p>
				<div className="mt-8 flex flex-col sm:flex-row justify-center gap-3">
					<Link href="/" className="inline-flex justify-center items-center rounded-lg !bg-brand px-6 py-3 font-semibold !text-white hover:!bg-brand-dark transition-colors">
						Go to the Home Page
					</Link>
					<Link href="/ngos" className="inline-flex justify-center items-center rounded-lg border border-gray-200 px-6 py-3 font-semibold !text-ink hover:border-gray-300">
						Find an NGO
					</Link>
				</div>
			</section>
		</PublicShell>
	);
}
