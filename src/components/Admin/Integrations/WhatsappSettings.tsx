"use client";

import React, {useState} from "react";
import axios from "axios";
import {Alert, Button, Card, Input, Select, Space, Spin, Switch, Tag, message} from "antd";
import {SendOutlined} from "@ant-design/icons";
import {SecretField, SettingField} from "./SettingField";
import {useIntegration} from "./useIntegration";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {TWhatsappConfig, TWhatsappEvent, WHATSAPP_EVENTS} from "@/validationSchema/integrationSchema";
import ResponsiveTable from "@/components/ResponsiveTable";

const WhatsappSettings = () => {
	const {loading, saving, config, updateConfig, secretsSet, newSecrets, setSecret, save} = useIntegration<TWhatsappConfig>("whatsapp");
	const [testTo, setTestTo] = useState("");
	const [testEvent, setTestEvent] = useState<TWhatsappEvent | "">("");
	const [testing, setTesting] = useState(false);
	const origin = typeof window !== "undefined" ? window.location.origin : "";
	// The sign-in code is an Authentication template and is tested through phone login instead
	const testOptions = [{value: "", label: "Meta test (hello_world)"}, ...WHATSAPP_EVENTS.filter((event) => event.key !== "loginCode" && config?.templates[event.key]).map((event) => ({value: event.key, label: event.label}))];

	const sendTest = async () => {
		try {
			setTesting(true);
			await axios.post("/api/v1/admin/integrations/whatsapp/test", {to: testTo, event: testEvent || undefined});
			message.success("Test message sent. Check WhatsApp on that number.");
		} catch (error) {
			message.error(getErrorMessage(error));
		} finally {
			setTesting(false);
		}
	};

	return (
		<div className="space-y-6">
			<Alert
				type="info"
				showIcon
				message="Meta WhatsApp Cloud API"
				description="Messages to people use templates approved by Meta (Business Manager → WhatsApp Manager → Message templates). Enter each approved template's name below; leave blank to not send that message. Only people who agreed to WhatsApp messages are contacted."
			/>
			<Card className="!rounded-xl" title={<span className="flex items-center gap-2">WhatsApp {config?.enabled ? <Tag color="green">On</Tag> : <Tag>Off</Tag>}</span>} extra={config && <Switch checked={config.enabled} onChange={(enabled) => updateConfig({enabled})} aria-label="Enable WhatsApp" />}>
				<Spin spinning={loading}>
					{config && (
						<div className="grid grid-cols-1 md:grid-cols-2 gap-5">
							<SettingField label="Phone Number ID">
								<Input value={config.phoneNumberId} onChange={(e) => updateConfig({phoneNumberId: e.target.value})} />
							</SettingField>
							<SettingField label="WhatsApp Business Account ID">
								<Input value={config.businessAccountId} onChange={(e) => updateConfig({businessAccountId: e.target.value})} />
							</SettingField>
							<SecretField label="Access Token" hint="A permanent System User token with whatsapp_business_messaging permission" isSet={!!secretsSet.accessToken} value={newSecrets.accessToken ?? ""} onChange={(value) => setSecret("accessToken", value)} />
							<SecretField label="App Secret" hint="Used to check that delivery updates really come from Meta" isSet={!!secretsSet.appSecret} value={newSecrets.appSecret ?? ""} onChange={(value) => setSecret("appSecret", value)} />
							<SecretField
								label="Webhook Verify Token"
								hint={
									<>
										Any random text. In the Meta app&apos;s WhatsApp → Configuration, set the callback URL to <code className="bg-gray-100 px-1 rounded">{origin}/api/v1/whatsapp/webhook</code> with this token, and subscribe to &quot;messages&quot;.
									</>
								}
								isSet={!!secretsSet.webhookVerifyToken}
								value={newSecrets.webhookVerifyToken ?? ""}
								onChange={(value) => setSecret("webhookVerifyToken", value)}
							/>
							<div className="grid grid-cols-2 gap-4">
								<SettingField label="API Version">
									<Input value={config.apiVersion} onChange={(e) => updateConfig({apiVersion: e.target.value})} />
								</SettingField>
								<SettingField label="Template Language">
									<Input value={config.templateLanguage} onChange={(e) => updateConfig({templateLanguage: e.target.value})} placeholder="en" />
								</SettingField>
							</div>

							<div className="md:col-span-2">
								<div className="font-medium text-gray-700 mb-2">Message templates</div>
								<ResponsiveTable
									rowKey="key"
									size="small"
									pagination={false}
									dataSource={WHATSAPP_EVENTS.map((event) => ({...event}))}
									columns={[
										{title: "When", dataIndex: "label"},
										{
											title: "Approved Template Name",
											key: "template",
											width: 320,
											render: (_, event) => <Input size="small" value={config.templates[event.key] ?? ""} onChange={(e) => updateConfig({templates: {...config.templates, [event.key]: e.target.value}})} placeholder="Not sent" />,
										},
									]}
								/>
								<div className="text-xs text-gray-500 mt-2">Suggested template texts (with their variables) are in doc/WHATSAPP_TEMPLATES.md - submit them in WhatsApp Manager first.</div>
							</div>

							<div className="md:col-span-2 flex flex-wrap justify-between gap-3 pt-2 border-t border-gray-100">
								<Space.Compact>
									<Select value={testEvent} onChange={setTestEvent} options={testOptions} className="!w-[300px]" aria-label="Test message" />
									<Input value={testTo} onChange={(e) => setTestTo(e.target.value)} placeholder="Test number, e.g. 9876543210" className="!w-[260px]" />
									<Button icon={<SendOutlined />} loading={testing} disabled={!testTo} onClick={sendTest}>
										Send Test
									</Button>
								</Space.Compact>
								<Button type="primary" loading={saving} onClick={save}>
									Save WhatsApp Settings
								</Button>
							</div>
						</div>
					)}
				</Spin>
			</Card>
		</div>
	);
};

export default WhatsappSettings;
