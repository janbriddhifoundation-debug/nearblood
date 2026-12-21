"use client";

import {useCallback} from "react";
import {signIn} from "next-auth/react";
import {useSignInStore} from "@/stores/useSignInStore";
import {isInAppBrowser} from "@/utils/inAppBrowser";

// Every "Sign In" in the app goes through here: straight to Google, or a choice of Google / WhatsApp
// when phone login is switched on in admin Settings. Inside Facebook/Instagram, where Google blocks sign-in,
// it asks the person to open the page in their own browser instead.
export function useSignIn() {
	const phoneLoginEnabled = useSignInStore((state) => state.phoneLoginEnabled);
	const show = useSignInStore((state) => state.show);
	const showInApp = useSignInStore((state) => state.showInApp);

	return useCallback(
		(callbackUrl?: string) => {
			if (phoneLoginEnabled) show(callbackUrl);
			else if (isInAppBrowser()) showInApp();
			else void signIn("google", callbackUrl ? {callbackUrl} : undefined);
		},
		[phoneLoginEnabled, show, showInApp],
	);
}
