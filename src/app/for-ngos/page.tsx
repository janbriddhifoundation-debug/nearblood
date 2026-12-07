import type {Metadata} from "next";
import PublicShell from "@/components/Public/PublicShell";
import JoinLanding from "@/components/Public/JoinLanding";
import {NGO_BENEFITS} from "@/components/Public/Benefits";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
	title: "Register Your Blood Donation NGO",
	description: "Register your NGO, blood donation club or volunteer group on NearBlood: get requests from your area, manage donors and camps, and issue verifiable certificates.",
	alternates: {canonical: "/for-ngos"},
};

const STEPS = [
	{title: "Sign in with Google", text: "Use your organisation's Google account and choose “NGO” as your role."},
	{title: "Tell Us About Your NGO", text: "Add your registration details, the locations you serve and a contact person."},
	{title: "Get Verified", text: "Our team checks your documents and emails you when you're approved."},
	{title: "Start Helping", text: "Add your donors, publish camps and respond to requests from your area."},
];

const QUESTIONS = [
	{question: "Does it cost anything?", answer: "No. Registering and using NearBlood is free for NGOs. If families choose to donate to you after a request, a small platform fee is deducted as set out in the NGO partner terms."},
	{question: "Who can register?", answer: "Registered NGOs, trusts, societies, blood donation clubs and volunteer groups that organise blood donation in India."},
	{question: "What documents do I need?", answer: "Your registration certificate and a government ID for the contact person. Bank details are only needed if you want to receive donations."},
	{question: "Can my existing donors join?", answer: "Yes. Add them from your dashboard, or share NearBlood so they sign up and choose your NGO. You approve every donor who joins under you."},
];

export default function ForNgosPage() {
	return (
		<PublicShell>
			<JoinLanding
				target="ngo"
				eyebrow="For NGOs"
				title="Run your blood donation work in one place"
				description="NearBlood sends you the requests from your area, keeps your donor list organised, and gives every donation a certificate people can trust."
				cta="Register Your NGO"
				highlights={["Free to join", "Every NGO verified by our team"]}
				benefitsTitle="Everything your team needs"
				benefits={NGO_BENEFITS}
				steps={STEPS}
				questions={QUESTIONS}
				closingTitle="Bring your NGO to NearBlood"
				closingText="Join the verified NGOs already helping patients find blood near them."
			/>
		</PublicShell>
	);
}
