"use client";

import React from "react";
import {Avatar, Carousel} from "antd";
import SectionHeading from "./SectionHeading";

type TTestimonial = {id: string; name: string; designation: string | null; quote: string; photoUrl: string | null};

// Success stories (admin → Site content). The section is hidden until at least one is published.
const TestimonialsSection = ({testimonials}: {testimonials: TTestimonial[]}) => {
	if (testimonials.length === 0) return null;

	return (
		<section className="py-14 sm:py-20 bg-ink" aria-label="Success stories">
			<div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
				<SectionHeading eyebrow="Success stories" title="Stories of hope" dark />
				<Carousel autoplay autoplaySpeed={7000} dots={{className: "!-bottom-8"}} adaptiveHeight>
					{testimonials.map((testimonial) => (
						<div key={testimonial.id}>
							<figure className="text-center px-2 sm:px-10 pb-4">
								<div className="font-display text-6xl leading-none text-[#F2303F]" aria-hidden>
									&ldquo;
								</div>
								<blockquote className="text-lg sm:text-xl text-gray-100 leading-relaxed">{testimonial.quote}</blockquote>
								<figcaption className="mt-6 flex items-center justify-center gap-3">
									<Avatar size={48} src={testimonial.photoUrl ?? undefined} className="!bg-brand">
										{testimonial.name.charAt(0)}
									</Avatar>
									<div className="text-left">
										<div className="font-semibold text-white">{testimonial.name}</div>
										{testimonial.designation && <div className="text-sm text-gray-400">{testimonial.designation}</div>}
									</div>
								</figcaption>
							</figure>
						</div>
					))}
				</Carousel>
			</div>
		</section>
	);
};

export default TestimonialsSection;
