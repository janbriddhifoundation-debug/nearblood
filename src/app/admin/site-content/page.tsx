"use client";

import React from "react";
import {Tabs} from "antd";
import SupportersPanel from "@/components/Admin/SiteContent/SupportersPanel";
import TestimonialsPanel from "@/components/Admin/SiteContent/TestimonialsPanel";

const Page = () => {
	return (
		<div style={{padding: 32, maxWidth: 1320, margin: "0 auto"}}>
			<div className="text-2xl font-semibold mb-5">Site content</div>
			<div className="text-sm leading-[22px] text-gray-600 mb-6">What the public sees: supporter logos (also on certificates) and success stories on the home page. Featured camps are chosen under Events management.</div>

			<Tabs
				items={[
					{key: "supporters", label: "Supported by", children: <SupportersPanel />},
					{key: "testimonials", label: "Success stories", children: <TestimonialsPanel />},
				]}
			/>
		</div>
	);
};

export default Page;
