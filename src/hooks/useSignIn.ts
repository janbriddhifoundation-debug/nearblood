"use client";

import {useCallback} from "react";
import {signIn} from "next-auth/react";
import {useSignInStore} from "@/stores/useSignInStore";

// Every "Sign In" in the app goes through here: straight to Google, or a choice of Google / WhatsApp
// when phone login is switched on in admin Settings
export function useSignIn() {
	const phoneLoginEnabled = useSignInStore((state) => state.phoneLoginEnabled);
	const show = useSignInStore((state) => state.show);

	return useCallback(
		(callbackUrl?: string) => {
			if (phoneLoginEnabled) show(callbackUrl);
			else void signIn("google", callbackUrl ? {callbackUrl} : undefined);
		},
		[phoneLoginEnabled, show],
	);
}
