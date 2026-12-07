import {create} from "zustand";

// Sign-in modal (components/SignInModal.tsx): Google, plus WhatsApp phone login when it's switched on in Settings
interface SignInStore {
	open: boolean;
	callbackUrl?: string;
	phoneLoginEnabled: boolean;
	show: (callbackUrl?: string) => void;
	hide: () => void;
	setPhoneLoginEnabled: (enabled: boolean) => void;
}

export const useSignInStore = create<SignInStore>((set) => ({
	open: false,
	callbackUrl: undefined,
	phoneLoginEnabled: false,
	show: (callbackUrl) => set({open: true, callbackUrl}),
	hide: () => set({open: false}),
	setPhoneLoginEnabled: (phoneLoginEnabled) => set({phoneLoginEnabled}),
}));
