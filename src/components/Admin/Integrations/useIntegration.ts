"use client";

import {useCallback, useEffect, useState} from "react";
import axios from "axios";
import {message} from "antd";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {showValidationErrors} from "@/utils/showValidationErrors";

// Loads and saves one integration's settings. Secrets are write-only: the API only says which are set.
export function useIntegration<TConfig extends object>(key: string) {
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [config, setConfig] = useState<TConfig | null>(null);
	const [secretsSet, setSecretsSet] = useState<Record<string, boolean>>({});
	const [newSecrets, setNewSecrets] = useState<Record<string, string>>({});

	const load = useCallback(async () => {
		try {
			setLoading(true);
			const {data} = await axios.get(`/api/v1/admin/integrations/${key}`);
			setConfig(data.config);
			setSecretsSet(data.secretsSet ?? {});
		} catch (error) {
			message.error(getErrorMessage(error));
		} finally {
			setLoading(false);
		}
	}, [key]);

	useEffect(() => {
		void load();
	}, [load]);

	const updateConfig = (patch: Partial<TConfig>) => setConfig((prev) => (prev ? {...prev, ...patch} : prev));

	const save = async () => {
		if (!config) return;
		try {
			setSaving(true);
			const {data} = await axios.put(`/api/v1/admin/integrations/${key}`, {config, secrets: newSecrets});
			setConfig(data.config);
			setSecretsSet(data.secretsSet ?? {});
			setNewSecrets({});
			message.success("Saved");
		} catch (error) {
			showValidationErrors(error);
		} finally {
			setSaving(false);
		}
	};

	return {loading, saving, config, updateConfig, secretsSet, newSecrets, setSecret: (name: string, value: string) => setNewSecrets((prev) => ({...prev, [name]: value})), save};
}
