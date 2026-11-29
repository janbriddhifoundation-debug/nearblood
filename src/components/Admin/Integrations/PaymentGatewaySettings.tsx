"use client";

import React from "react";
import {Alert, Button, Card, Input, InputNumber, Radio, Spin, Switch, Tag} from "antd";
import {SecretField, SettingField} from "./SettingField";
import {useIntegration} from "./useIntegration";
import type {TCcavenueConfig, TRazorpayConfig} from "@/validationSchema/integrationSchema";

function ModeSwitch({mode, onChange}: {mode: "test" | "live"; onChange: (mode: "test" | "live") => void}) {
	return (
		<Radio.Group value={mode} onChange={(e) => onChange(e.target.value)} optionType="button" buttonStyle="solid" size="small">
			<Radio.Button value="test">Test</Radio.Button>
			<Radio.Button value="live">Live</Radio.Button>
		</Radio.Group>
	);
}

function RazorpayCard({webhookUrl}: {webhookUrl: string}) {
	const {loading, saving, config, updateConfig, secretsSet, newSecrets, setSecret, save} = useIntegration<TRazorpayConfig>("razorpay");

	return (
		<Card
			className="!rounded-xl"
			title={
				<span className="flex items-center gap-2">
					Razorpay {config?.enabled ? <Tag color="green">On</Tag> : <Tag>Off</Tag>} {config?.mode === "live" && <Tag color="red">Live</Tag>}
				</span>
			}
			extra={config && <Switch checked={config.enabled} onChange={(enabled) => updateConfig({enabled})} aria-label="Enable Razorpay" />}>
			<Spin spinning={loading}>
				{config && (
					<div className="space-y-4">
						<SettingField label="Mode" hint="Test keys start with rzp_test_, live keys with rzp_live_">
							<ModeSwitch mode={config.mode} onChange={(mode) => updateConfig({mode})} />
						</SettingField>
						<SettingField label="Key ID">
							<Input value={config.keyId} onChange={(e) => updateConfig({keyId: e.target.value})} placeholder="rzp_test_..." />
						</SettingField>
						<SecretField label="Key secret" isSet={!!secretsSet.keySecret} value={newSecrets.keySecret ?? ""} onChange={(value) => setSecret("keySecret", value)} />
						<SecretField
							label="Webhook secret"
							isSet={!!secretsSet.webhookSecret}
							value={newSecrets.webhookSecret ?? ""}
							onChange={(value) => setSecret("webhookSecret", value)}
							hint={
								<>
									In Razorpay Dashboard → Webhooks, add <code className="bg-gray-100 px-1 rounded">{webhookUrl}</code> with events payment.captured, payment.failed, refund.processed.
								</>
							}
						/>
						<SettingField label="Processing charge added for the payer (%)" hint="Razorpay's standard fee is 2% + 18% GST = 2.36%. Shown to the payer as a payment processing charge.">
							<InputNumber className="!w-full" min={0} max={10} step={0.01} value={config.processingFeePercent} onChange={(value) => updateConfig({processingFeePercent: value ?? 0})} addonAfter="%" />
						</SettingField>
						<div className="flex justify-end">
							<Button type="primary" loading={saving} onClick={save}>
								Save Razorpay
							</Button>
						</div>
					</div>
				)}
			</Spin>
		</Card>
	);
}

function CcavenueCard({responseUrl}: {responseUrl: string}) {
	const {loading, saving, config, updateConfig, secretsSet, newSecrets, setSecret, save} = useIntegration<TCcavenueConfig>("ccavenue");

	return (
		<Card
			className="!rounded-xl"
			title={
				<span className="flex items-center gap-2">
					CCAvenue {config?.enabled ? <Tag color="green">On</Tag> : <Tag>Off</Tag>} {config?.mode === "live" && <Tag color="red">Live</Tag>}
				</span>
			}
			extra={config && <Switch checked={config.enabled} onChange={(enabled) => updateConfig({enabled})} aria-label="Enable CCAvenue" />}>
			<Spin spinning={loading}>
				{config && (
					<div className="space-y-4">
						<SettingField label="Mode" hint="Test uses test.ccavenue.com; live uses secure.ccavenue.com">
							<ModeSwitch mode={config.mode} onChange={(mode) => updateConfig({mode})} />
						</SettingField>
						<SettingField label="Merchant ID">
							<Input value={config.merchantId} onChange={(e) => updateConfig({merchantId: e.target.value})} />
						</SettingField>
						<SecretField label="Access code" isSet={!!secretsSet.accessCode} value={newSecrets.accessCode ?? ""} onChange={(value) => setSecret("accessCode", value)} />
						<SecretField
							label="Working key"
							isSet={!!secretsSet.workingKey}
							value={newSecrets.workingKey ?? ""}
							onChange={(value) => setSecret("workingKey", value)}
							hint={
								<>
									Whitelist this return URL in CCAvenue: <code className="bg-gray-100 px-1 rounded">{responseUrl}</code>
								</>
							}
						/>
						<SettingField label="Processing charge added for the payer (%)" hint="Use the rate in your CCAvenue agreement, including GST.">
							<InputNumber className="!w-full" min={0} max={10} step={0.01} value={config.processingFeePercent} onChange={(value) => updateConfig({processingFeePercent: value ?? 0})} addonAfter="%" />
						</SettingField>
						<div className="flex justify-end">
							<Button type="primary" loading={saving} onClick={save}>
								Save CCAvenue
							</Button>
						</div>
					</div>
				)}
			</Spin>
		</Card>
	);
}

const PaymentGatewaySettings = () => {
	const origin = typeof window !== "undefined" ? window.location.origin : "";

	return (
		<div className="space-y-6">
			<Alert
				type="info"
				showIcon
				message="Donations to NGOs"
				description="Requesters donate to the NGO that fulfilled their request. If both gateways are on, the requester chooses. The platform fee % and donation limits are under General."
			/>
			<div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
				<RazorpayCard webhookUrl={`${origin}/api/v1/payments/razorpay/webhook`} />
				<CcavenueCard responseUrl={`${origin}/api/v1/payments/ccavenue/response`} />
			</div>
		</div>
	);
};

export default PaymentGatewaySettings;
