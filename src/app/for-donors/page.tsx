import type {Metadata} from "next";
import PublicShell from "@/components/Public/PublicShell";
import JoinLanding from "@/components/Public/JoinLanding";
import {DONOR_BENEFITS} from "@/components/Public/Benefits";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
	title: "Become a Blood Donor Near You",
	description: "Register as a blood donor with a verified NGO near you. Get called only when your blood group is needed nearby, and receive a verifiable certificate for every donation.",
	alternates: {canonical: "/for-donors"},
};

const STEPS = [
	{title: "Sign in with Google", text: "Use your personal Google account. The same account can also request blood if you ever need it."},
	{title: "Add Your Details", text: "Blood group, date of birth, phone number and the area you live in."},
	{title: "Choose a Nearby NGO", text: "Pick a verified NGO working near you. If none covers your area yet, you can send an NGO you know an invite in one tap."},
	{title: "Get Approved and Help", text: "Your NGO approves you, then contacts you when someone nearby needs your blood group."},
];

const QUESTIONS = [
	{question: "Who can donate blood?", answer: "Generally, healthy adults aged 18 to 65 weighing at least 45 kg. The blood bank always does a short health check before you donate and makes the final decision."},
	{question: "How often will I be contacted?", answer: "Only when a patient near you needs your blood group and you're eligible. You can say no or pause your availability at any time."},
	{question: "How often can I donate?", answer: "Usually every 3 months for men and every 4 months for women. Your dashboard shows when you're eligible again."},
	{question: "Will I be paid?", answer: "No. Blood donation in India is voluntary and unpaid, and no one should ever ask you for, or offer you, money for blood."},
];

export default function ForDonorsPage() {
	return (
		<PublicShell>
			<JoinLanding
				target="donor"
				eyebrow="For Donors"
				title="Your blood can save a life near you"
				description="Join a verified NGO in your area. They'll reach out only when someone nearby needs your blood group, and every donation earns a certificate anyone can verify."
				cta="Register as a Donor"
				highlights={["Takes 2 minutes", "Free and voluntary", "Your contact details stay private"]}
				benefitsTitle="Why donate through NearBlood"
				benefits={DONOR_BENEFITS}
				steps={STEPS}
				questions={QUESTIONS}
				closingTitle="Ready to be someone's hero?"
				closingText="It takes two minutes to register. The next request near you could be the one you answer."
			/>
		</PublicShell>
	);
}
