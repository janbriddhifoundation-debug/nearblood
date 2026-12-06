"use client";

import React from "react";
import {Tabs} from "antd";
import SupportersPanel from "@/components/Admin/SiteContent/SupportersPanel";
import TestimonialsPanel from "@/components/Admin/SiteContent/TestimonialsPanel";
import PageHeader from "@/components/PageHeader";

const Page = () => {
	return (
		<div className="dashboard-page">
			<PageHeader title="Site Content" description={<>What the public sees: supporter logos (also on certificates) and success stories on the home page. Featured camps are chosen under Events management.</>} />

			<Tabs
				items={[
					{key: "supporters", label: "Supported By", children: <SupportersPanel />},
					{key: "testimonials", label: "Success Stories", children: <TestimonialsPanel />},
				]}
			/>
		</div>
	);
};

export default Page;
