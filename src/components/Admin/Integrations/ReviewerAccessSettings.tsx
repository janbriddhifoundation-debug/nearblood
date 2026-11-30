"use client";

import React from "react";
import {Alert, Button, Card, Input, Spin, Switch, Tag, Typography} from "antd";
import {SecretField, SettingField} from "./SettingField";
import {useIntegration} from "./useIntegration";
import type {TReviewerConfig} from "@/validationSchema/integrationSchema";

const LOGIN_URL = "https://nearblood.com/reviewer-login";

// One email + password that payment-gateway reviewers (Razorpay, CCAvenue) can use to see the donation checkout
const ReviewerAccessSettings = () => {
	const {loading, saving, config, updateConfig, secretsSet, newSecrets, setSecret, save} = useIntegration<TReviewerConfig>("reviewer");

	return (
		<div className="space-y-6">
			<Alert
				type="info"
				showIcon
				message="Test login for payment gateway reviewers"
				description={
					<>
						Razorpay and CCAvenue ask for a test account to check the payment flow. NearBlood normally uses Google sign-in, so this gives one email address a password instead. It signs in as a requester with a demo request that is already fulfilled, so the reviewer can open
						the donation checkout. The demo request is left out of all public and admin numbers. Turn this off once the review is done.
					</>
				}
			/>
			<Card className="!rounded-xl" title={<span className="flex items-center gap-2">Reviewer access {config?.enabled ? <Tag color="green">On</Tag> : <Tag>Off</Tag>}</span>} extra={config && <Switch checked={config.enabled} onChange={(enabled) => updateConfig({enabled})} aria-label="Enable reviewer access" />}>
				<Spin spinning={loading}>
					{config && (
						<div className="grid grid-cols-1 md:grid-cols-2 gap-5">
							<SettingField label="Reviewer email" hint="Use an address that isn't anyone's real NearBlood account, e.g. razorpay.review@nearblood.com">
								<Input value={config.email} onChange={(e) => updateConfig({email: e.target.value})} placeholder="razorpay.review@nearblood.com" autoComplete="off" />
							</SettingField>
							<SecretField label="Password" isSet={!!secretsSet.password} value={newSecrets.password ?? ""} onChange={(value) => setSecret("password", value)} />
							<div className="md:col-span-2 rounded-lg bg-gray-50 border border-gray-100 p-4 text-sm">
								<div className="font-medium text-ink">Give the reviewer:</div>
								<div className="mt-1 text-gray-600">
									Sign-in page: <Typography.Text copyable>{LOGIN_URL}</Typography.Text>
								</div>
								<div className="text-gray-600">Email and password: the ones above (at least 10 characters).</div>
							</div>
							<div className="md:col-span-2 flex justify-end pt-2 border-t border-gray-100">
								<Button type="primary" loading={saving} onClick={save}>
									Save reviewer access
								</Button>
							</div>
						</div>
					)}
				</Spin>
			</Card>
		</div>
	);
};

export default ReviewerAccessSettings;
