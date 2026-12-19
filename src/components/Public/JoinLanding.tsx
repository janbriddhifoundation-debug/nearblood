import React from "react";
import {CheckCircleFilled} from "@ant-design/icons";
import PageHero from "@/components/Public/PageHero";
import JoinButton from "@/components/Public/JoinButton";
import {TBenefit} from "@/components/Public/Benefits";
import CollapsibleBenefitGrid from "@/components/Public/CollapsibleBenefitGrid";
import StickyJoinBar from "@/components/Public/StickyJoinBar";
import JsonLd from "@/components/Seo/JsonLd";
import {faqJsonLd} from "@/data/Seo";

type TStep = {title: string; text: string};
type TQuestion = {question: string; answer: string};

interface JoinLandingProps {
	target: "donor" | "ngo";
	eyebrow: string;
	title: string;
	description: string;
	cta: string;
	highlights: string[];
	benefitsTitle: string;
	benefits: TBenefit[];
	steps: TStep[];
	questions: TQuestion[];
	closingTitle: string;
	closingText: string;
}

// Landing page for joining NearBlood as a donor or an NGO
const JoinLanding: React.FC<JoinLandingProps> = ({target, eyebrow, title, description, cta, highlights, benefitsTitle, benefits, steps, questions, closingTitle, closingText}) => (
	<>
		<JsonLd data={faqJsonLd(questions.map((item) => ({question: item.question, answer: item.answer})))} />
		<PageHero eyebrow={eyebrow} title={title} description={description}>
			<div className="flex flex-col sm:flex-row sm:items-center gap-5">
				<JoinButton target={target} label={cta} />
				<ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-gray-300">
					{highlights.map((item) => (
						<li key={item} className="flex items-center gap-2">
							<CheckCircleFilled className="!text-green-400" /> {item}
						</li>
					))}
				</ul>
			</div>
		</PageHero>

		<section className="py-16 sm:py-20 bg-gray-50">
			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<div className="max-w-3xl mb-10">
					<div className="text-sm font-semibold uppercase tracking-wider text-brand mb-2">Benefits</div>
					<h2 className="text-3xl md:text-4xl font-bold tracking-tight text-ink">{benefitsTitle}</h2>
				</div>
				<CollapsibleBenefitGrid benefits={benefits} />
			</div>
		</section>

		<section className="py-16 sm:py-20">
			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<div className="max-w-3xl mb-10">
					<div className="text-sm font-semibold uppercase tracking-wider text-brand mb-2">Getting started</div>
					<h2 className="text-3xl md:text-4xl font-bold tracking-tight text-ink">How Joining Works</h2>
				</div>
				<ol className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
					{steps.map((step, index) => (
						<li key={step.title} className="flex gap-4 md:block rounded-2xl border border-gray-100 p-5 sm:p-6">
							<div className="h-9 w-9 shrink-0 rounded-full bg-brand text-white font-display font-semibold flex items-center justify-center">{index + 1}</div>
							<div>
								<h3 className="md:mt-4 text-base font-semibold text-ink">{step.title}</h3>
								<p className="mt-1 md:mt-2 text-sm text-gray-600 leading-relaxed">{step.text}</p>
							</div>
						</li>
					))}
				</ol>
			</div>
		</section>

		<section className="pb-16 sm:pb-20">
			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-3 gap-10">
				<div>
					<div className="text-sm font-semibold uppercase tracking-wider text-brand mb-2">Questions</div>
					<h2 className="text-3xl font-bold tracking-tight text-ink">Good to Know</h2>
				</div>
				<dl className="lg:col-span-2 divide-y divide-gray-100 border-y border-gray-100">
					{questions.map((item) => (
						<div key={item.question} className="py-5">
							<dt className="font-semibold text-ink">{item.question}</dt>
							<dd className="mt-2 text-gray-600 leading-relaxed">{item.answer}</dd>
						</div>
					))}
				</dl>
			</div>
		</section>

		<section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-20">
			<div className="rounded-3xl bg-brand px-6 py-12 sm:px-12 text-center">
				<h2 className="text-2xl sm:text-3xl font-bold !text-white">{closingTitle}</h2>
				<p className="mt-3 text-red-50 max-w-xl mx-auto">{closingText}</p>
				<div className="mt-7">
					<JoinButton target={target} label={cta} variant="light" />
				</div>
			</div>
		</section>

		<StickyJoinBar target={target} label={cta} />
	</>
);

export default JoinLanding;
