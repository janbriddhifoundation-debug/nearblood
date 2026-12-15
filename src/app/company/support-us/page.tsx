"use client";

import React from "react";
import {Card} from "antd";
import {CheckCircleOutlined} from "@ant-design/icons";
import PageHeader from "@/components/PageHeader";
import CompanyEnquiryForm from "@/components/Company/CompanyEnquiryForm";
import {CSR_CREDENTIALS, CSR_USES} from "@/data/Company";
import {OPERATOR} from "@/data/Operator";

// CSR partnership and donations to the NearBlood initiative (coordinated by email)
const Page = () => (
	<div className="dashboard-page">
		<PageHeader title="CSR & Donations" description={`The employee programme is free. If your company would like to fund NearBlood's work, ${OPERATOR.name} runs NearBlood as a registered non-profit.`} />
		<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
			<div className="space-y-6">
				<Card className="!rounded-xl" title={`${OPERATOR.name} Is Registered For`}>
					<ul className="m-0 p-0 list-none space-y-2">
						{CSR_CREDENTIALS.map((item) => (
							<li key={item.title} className="flex gap-2 text-sm">
								<CheckCircleOutlined className="!text-green-600 mt-1" />
								<span>
									<strong>{item.title}</strong>: {item.text}
								</span>
							</li>
						))}
					</ul>
					<p className="text-xs text-gray-500 mt-3 mb-0">Certificates and registration numbers are shared by email during the partnership discussion.</p>
				</Card>
				<Card className="!rounded-xl" title="What Your Support Funds">
					<ul className="m-0 pl-5 space-y-1 text-sm text-gray-700">
						{CSR_USES.map((item) => (
							<li key={item}>{item}</li>
						))}
					</ul>
				</Card>
			</div>
			<Card className="!rounded-xl" title="Talk to Our Team">
				<CompanyEnquiryForm kinds={["CSR", "DONATION", "OTHER"]} defaultKind="CSR" messagePlaceholder="What would you like to support? Budget range and timelines help." />
			</Card>
		</div>
	</div>
);

export default Page;
