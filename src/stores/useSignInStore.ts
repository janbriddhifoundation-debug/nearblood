import {create} from "zustand";

// Sign-in modal (components/SignInModal.tsx): Google, plus WhatsApp phone login when it's switched on in Settings.
// inAppOpen: the "open in your browser" prompt (components/InAppBrowserModal.tsx) for Facebook/Instagram in-app browsers.
interface SignInStore {
	open: boolean;
	inAppOpen: boolean;
	callbackUrl?: string;
	phoneLoginEnabled: boolean;
	show: (callbackUrl?: string) => void;
	hide: () => void;
	showInApp: () => void;
	hideInApp: () => void;
	setPhoneLoginEnabled: (enabled: boolean) => void;
}

export const useSignInStore = create<SignInStore>((set) => ({
	open: false,
	inAppOpen: false,
	callbackUrl: undefined,
	phoneLoginEnabled: false,
	show: (callbackUrl) => set({open: true, callbackUrl}),
	hide: () => set({open: false}),
	showInApp: () => set({inAppOpen: true, open: false}),
	hideInApp: () => set({inAppOpen: false}),
	setPhoneLoginEnabled: (phoneLoginEnabled) => set({phoneLoginEnabled}),
}));
