"use client";

import React, {useState} from "react";
import axios from "axios";
import {Alert, Button, Card, Input, InputNumber, Space, Spin, Switch, Tag, message} from "antd";
import {SendOutlined} from "@ant-design/icons";
import {SecretField, SettingField} from "./SettingField";
import {useIntegration} from "./useIntegration";
import {getErrorMessage} from "@/utils/getErrorMessage";
import type {TEmailConfig} from "@/validationSchema/integrationSchema";

const EmailSettings = () => {
	const {loading, saving, config, updateConfig, secretsSet, newSecrets, setSecret, save} = useIntegration<TEmailConfig>("email");
	const [testTo, setTestTo] = useState("");
	const [testing, setTesting] = useState(false);

	const sendTest = async () => {
		try {
			setTesting(true);
			await axios.post("/api/v1/admin/integrations/email/test", {to: testTo});
			message.success(`Test email sent to ${testTo}`);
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
				message="Sending from noreply@nearblood.com"
				description="Use any SMTP service (Amazon SES, Zoho Mail, Resend, Brevo). Add the SPF and DKIM records it gives you to nearblood.com's DNS, otherwise emails land in spam."
			/>
			<Card className="!rounded-xl" title={<span className="flex items-center gap-2">Email (SMTP) {config?.enabled ? <Tag color="green">On</Tag> : <Tag>Off</Tag>}</span>} extra={config && <Switch checked={config.enabled} onChange={(enabled) => updateConfig({enabled})} aria-label="Enable Email" />}>
				<Spin spinning={loading}>
					{config && (
						<div className="grid grid-cols-1 md:grid-cols-2 gap-5">
							<SettingField label="SMTP Host">
								<Input value={config.host} onChange={(e) => updateConfig({host: e.target.value})} placeholder="email-smtp.ap-south-1.amazonaws.com" />
							</SettingField>
							<SettingField label="Port" hint="587 (STARTTLS) or 465 (SSL)">
								<Space>
									<InputNumber min={1} max={65535} value={config.port} onChange={(value) => updateConfig({port: value ?? 587})} />
									<Switch checked={config.secure} onChange={(secure) => updateConfig({secure})} checkedChildren="SSL" unCheckedChildren="STARTTLS" />
								</Space>
							</SettingField>
							<SettingField label="Username">
								<Input value={config.username} onChange={(e) => updateConfig({username: e.target.value})} autoComplete="off" />
							</SettingField>
							<SecretField label="Password" isSet={!!secretsSet.password} value={newSecrets.password ?? ""} onChange={(value) => setSecret("password", value)} />
							<SettingField label="From Name">
								<Input value={config.fromName} onChange={(e) => updateConfig({fromName: e.target.value})} />
							</SettingField>
							<SettingField label="From Email">
								<Input value={config.fromEmail} onChange={(e) => updateConfig({fromEmail: e.target.value})} />
							</SettingField>
							<SettingField label="Reply-To (Optional)" hint="Where replies go, e.g. your support inbox">
								<Input value={config.replyTo} onChange={(e) => updateConfig({replyTo: e.target.value})} placeholder="support@nearblood.com" />
							</SettingField>
							<div className="md:col-span-2 flex flex-wrap justify-between gap-3 pt-2 border-t border-gray-100">
								<Space.Compact>
									<Input value={testTo} onChange={(e) => setTestTo(e.target.value)} placeholder="Send a test to..." className="!w-[260px]" />
									<Button icon={<SendOutlined />} loading={testing} disabled={!testTo} onClick={sendTest}>
										Send Test
									</Button>
								</Space.Compact>
								<Button type="primary" loading={saving} onClick={save}>
									Save Email Settings
								</Button>
							</div>
						</div>
					)}
				</Spin>
			</Card>
		</div>
	);
};

export default EmailSettings;
