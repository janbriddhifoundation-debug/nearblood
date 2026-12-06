"use client";

import React, {useCallback, useEffect, useState} from "react";
import axios from "axios";
import dayjs from "dayjs";
import Image from "next/image";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {Alert, Button, Card, Empty, Input, InputNumber, Radio, Spin, Tag, message} from "antd";
import {HeartFilled, LockOutlined, SafetyCertificateOutlined} from "@ant-design/icons";
import Show from "@/components/Show";
import {BRAND_ASSETS} from "@/data/Brand";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {showValidationErrors} from "@/utils/showValidationErrors";

type TGateway = {key: "RAZORPAY" | "CCAVENUE"; label: string; processingFeePercent: number};
type TNgo = {id: string; name: string | null; address: string | null; canReceive: boolean; isPlatform: boolean};
type TOptions = {
	request: {id: string; hospital: string | null; bloodGroup: string | null; units: number | null; isClosed: boolean};
	ngos: TNgo[];
	gateways: TGateway[];
	limits: {min: number; max: number};
	donations: {id: string; receiptNumber: string; amountPaise: number; paidAt: string; Organisation: {name: string | null}}[];
	payer: {name: string | null; email: string};
};

const PRESET_AMOUNTS = [100, 250, 500, 1000];

declare global {
	interface Window {
		Razorpay?: new (options: Record<string, unknown>) => {open: () => void; on: (event: string, handler: (response: {error?: {description?: string}}) => void) => void};
	}
}

function loadRazorpayCheckout() {
	return new Promise<void>((resolve, reject) => {
		if (window.Razorpay) return resolve();
		const script = document.createElement("script");
		script.src = "https://checkout.razorpay.com/v1/checkout.js";
		script.onload = () => resolve();
		script.onerror = () => reject(new Error("Couldn't load the payment window. Check your connection and try again."));
		document.body.appendChild(script);
	});
}

// CCAvenue needs a real form POST from the browser
function submitCcavenueForm({formUrl, encRequest, accessCode}: {formUrl: string; encRequest: string; accessCode: string}) {
	const form = document.createElement("form");
	form.method = "POST";
	form.action = formUrl;
	for (const [name, value] of Object.entries({encRequest, access_code: accessCode})) {
		const input = document.createElement("input");
		input.type = "hidden";
		input.name = name;
		input.value = value;
		form.appendChild(input);
	}
	document.body.appendChild(form);
	form.submit();
}

const rupees = (value: number) => `₹${value.toLocaleString("en-IN", {minimumFractionDigits: value % 1 ? 2 : 0, maximumFractionDigits: 2})}`;

const DonateToNgoView = ({requestId}: {requestId: string}) => {
	const router = useRouter();
	const [loading, setLoading] = useState(true);
	const [paying, setPaying] = useState(false);
	const [options, setOptions] = useState<TOptions | null>(null);
	const [organisationId, setOrganisationId] = useState<string>("");
	const [amount, setAmount] = useState<number | null>(250);
	const [gateway, setGateway] = useState<TGateway["key"] | "">("");
	const [payerPhone, setPayerPhone] = useState("");
	const [note, setNote] = useState("");

	const load = useCallback(async () => {
		try {
			setLoading(true);
			const {data} = await axios.get(`/api/v1/user/requests/${requestId}/donation-options`);
			setOptions(data);
			// Prefer a real NGO; NearBlood is the fallback when none can receive yet
			const firstReady = (data.ngos as TNgo[]).find((ngo) => ngo.canReceive && !ngo.isPlatform) ?? (data.ngos as TNgo[]).find((ngo) => ngo.canReceive);
			if (firstReady) setOrganisationId(firstReady.id);
			if (data.gateways?.[0]) setGateway(data.gateways[0].key);
		} catch (error) {
			message.error(getErrorMessage(error));
		} finally {
			setLoading(false);
		}
	}, [requestId]);

	useEffect(() => {
		void load();
	}, [load]);

	const selectedGateway = options?.gateways.find((item) => item.key === gateway);
	const processingCharge = amount && selectedGateway ? Math.round(amount * selectedGateway.processingFeePercent) / 100 : 0;
	const total = (amount ?? 0) + processingCharge;
	const amountValid = !!amount && !!options && amount >= options.limits.min && amount <= options.limits.max;

	const pay = async () => {
		if (!options || !amountValid || !organisationId || !gateway) return;

		try {
			setPaying(true);
			const {data} = await axios.post("/api/v1/payments/donations", {requestId, organisationId, amountRupees: amount, gateway, payerPhone, message: note || undefined});

			if (data.gateway === "CCAVENUE") {
				submitCcavenueForm(data.ccavenue);
				return;
			}

			await loadRazorpayCheckout();
			const ngoName = options.ngos.find((ngo) => ngo.id === organisationId)?.name ?? "the NGO";
			const checkout = new window.Razorpay!({
				key: data.razorpay.keyId,
				order_id: data.razorpay.orderId,
				amount: data.razorpay.amount,
				currency: "INR",
				name: "NearBlood",
				description: `Donation to ${ngoName}`,
				image: `${window.location.origin}${BRAND_ASSETS.appIcon}`,
				prefill: data.razorpay.prefill,
				theme: {color: "#E11D2E"},
				handler: async (response: {razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string}) => {
					try {
						await axios.post("/api/v1/payments/razorpay/verify", {donationId: data.donationId, ...response});
						router.push(`/user/donations/${data.donationId}`);
					} catch (error) {
						message.error(getErrorMessage(error));
						router.push(`/user/donations/${data.donationId}`);
					}
				},
				modal: {ondismiss: () => setPaying(false)},
			});
			checkout.on("payment.failed", (response) => message.error(response.error?.description ?? "Payment failed. You can try again."));
			checkout.open();
		} catch (error) {
			showValidationErrors(error);
			setPaying(false);
		}
	};

	if (loading) {
		return (
			<div className="h-[70vh] flex items-center justify-center">
				<Spin size="large" />
			</div>
		);
	}

	if (!options) {
		return <Empty className="!mt-20" description="This request couldn't be loaded" />;
	}

	const donatableNgos = options.ngos.filter((ngo) => ngo.canReceive);
	// No gateway switched on yet, or no NGO with a verified bank account: show a plain thank-you instead of a payment form
	const canDonate = donatableNgos.length > 0 && options.gateways.length > 0;

	return (
		<div className="min-h-full bg-gray-50 py-8 px-4">
			<div className="max-w-2xl mx-auto">
				<div className="text-center mb-8">
					<div className="mx-auto mb-4 h-16 w-16 rounded-full bg-red-100 flex items-center justify-center">
						<HeartFilled className="text-3xl !text-red-600" />
					</div>
					<h1 className="text-2xl md:text-3xl font-bold tracking-tight text-gray-900">{options.request.isClosed ? "Your blood request is fulfilled" : "Thank the NGO"}</h1>
					<p className="text-gray-600 mt-2 max-w-lg mx-auto">{canDonate || !options.request.isClosed ? "Volunteers at these NGOs found donors for you. A donation of any amount helps them reach the next patient faster." : "Thank you for using NearBlood. We wish the patient a speedy recovery."}</p>
				</div>

				<Show IF={!options.request.isClosed}>
					<Alert type="info" showIcon className="!mb-6" message="You can donate once your request is fulfilled and proof is uploaded." />
				</Show>

				<Show IF={options.donations.length > 0}>
					<Alert
						type="success"
						showIcon
						className="!mb-6"
						message="Thank you for your donation!"
						description={options.donations.map((donation) => (
							<div key={donation.id}>
								<Link href={`/user/donations/${donation.id}`} className="!text-green-700 underline">
									{rupees(donation.amountPaise / 100)} to {donation.Organisation.name}
								</Link>{" "}
								on {dayjs(donation.paidAt).format("DD MMM YYYY")}
							</div>
						))}
					/>
				</Show>

				<Show IF={options.request.isClosed && !canDonate}>
					<Card className="!rounded-xl !shadow-sm text-center">
						<div className="font-semibold text-gray-900">{options.ngos.length > 1 ? "These NGOs helped you" : "This NGO helped you"}</div>
						<div className="mt-2 text-gray-600">{options.ngos.map((ngo) => ngo.name).filter(Boolean).join(", ")}</div>
						<p className="mt-4 text-sm text-gray-500">Online donations to NGOs are coming soon. We&apos;ll let you know when you can thank them here.</p>
						<Link href="/user/dashboard">
							<Button type="primary" className="!mt-2">
								Go to my dashboard
							</Button>
						</Link>
					</Card>
				</Show>

				<Show IF={options.request.isClosed && canDonate}>
					<Card className="!rounded-xl !shadow-sm">
						{/* NGO */}
						<div className="mb-6">
							<div className="font-semibold text-gray-900 mb-3">{options.ngos.some((ngo) => ngo.isPlatform) ? "Who would you like to thank?" : options.ngos.length > 1 ? "Which NGO would you like to thank?" : "Donating to"}</div>
							<Radio.Group value={organisationId} onChange={(e) => setOrganisationId(e.target.value)} className="!w-full !text-base">
								<div className="flex flex-col gap-3">
									{options.ngos.map((ngo) => (
										<label key={ngo.id} className={`flex items-center gap-3 p-4 rounded-xl border ${ngo.canReceive ? "cursor-pointer" : "opacity-60 cursor-not-allowed"} ${organisationId === ngo.id ? "border-red-500 bg-red-50" : "border-gray-200"}`}>
											<Radio value={ngo.id} disabled={!ngo.canReceive} />
											<div className="min-w-0">
												<div className="font-medium text-gray-900">{ngo.name}</div>
												{ngo.address && <div className="text-xs text-gray-500 truncate">{ngo.address}</div>}
												{!ngo.canReceive && <div className="text-xs text-gray-500">Not accepting online donations yet</div>}
												{ngo.isPlatform && <div className="text-xs text-gray-500">Helps keep NearBlood free for patients and NGOs</div>}
											</div>
										</label>
									))}
								</div>
							</Radio.Group>
						</div>

						<Show IF={donatableNgos.length === 0}>
							<Alert type="info" showIcon message="This NGO isn't set up to receive online donations yet. Thank you for using NearBlood!" />
						</Show>

						<Show IF={donatableNgos.length > 0 && options.gateways.length === 0}>
							<Alert type="info" showIcon message="Online donations aren't available right now. Please try again later." />
						</Show>

						<Show IF={donatableNgos.length > 0 && options.gateways.length > 0}>
							{/* Amount */}
							<div className="mb-6">
								<div className="font-semibold text-gray-900 mb-3">Amount</div>
								<div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-3">
									{PRESET_AMOUNTS.map((preset) => (
										<button
											key={preset}
											type="button"
											onClick={() => setAmount(preset)}
											className={`h-12 rounded-xl border font-semibold transition-colors ${amount === preset ? "border-red-500 bg-red-50 text-red-600" : "border-gray-200 text-gray-800 hover:border-red-300"}`}>
											{rupees(preset)}
										</button>
									))}
								</div>
								<InputNumber className="!w-full" size="large" addonBefore="₹" min={1} precision={0} value={amount} onChange={(value) => setAmount(value)} placeholder="Other amount" />
								{amount !== null && !amountValid && (
									<div className="text-red-500 text-xs mt-1">
										Please enter between {rupees(options.limits.min)} and {rupees(options.limits.max)}
									</div>
								)}
							</div>

							{/* Payment method */}
							<Show IF={options.gateways.length > 1}>
								<div className="mb-6">
									<div className="font-semibold text-gray-900 mb-3">Pay with</div>
									<Radio.Group value={gateway} onChange={(e) => setGateway(e.target.value)} className="flex flex-col gap-2 !text-base">
										{options.gateways.map((item) => (
											<Radio key={item.key} value={item.key}>
												{item.label}
											</Radio>
										))}
									</Radio.Group>
								</div>
							</Show>

							<div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
								<div>
									<label className="block text-sm font-medium mb-1 text-gray-600">Mobile (for your receipt)</label>
									<Input addonBefore="+91" maxLength={10} value={payerPhone} onChange={(e) => setPayerPhone(e.target.value.replace(/\D/g, ""))} placeholder="Optional" />
								</div>
								<div>
									<label className="block text-sm font-medium mb-1 text-gray-600">Message to the NGO</label>
									<Input maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional" />
								</div>
							</div>

							{/* Total */}
							<div className="rounded-xl bg-gray-50 p-4 mb-6 space-y-1 text-sm">
								<div className="flex justify-between">
									<span className="text-gray-600">Donation</span>
									<span>{rupees(amount ?? 0)}</span>
								</div>
								<div className="flex justify-between">
									<span className="text-gray-600">Payment processing charge</span>
									<span>{rupees(processingCharge)}</span>
								</div>
								<div className="flex justify-between font-semibold text-base pt-2 border-t border-gray-200">
									<span>You pay</span>
									<span>{rupees(total)}</span>
								</div>
							</div>

							<Button type="primary" size="large" block loading={paying} disabled={!amountValid || !organisationId || !gateway} onClick={pay} icon={<HeartFilled />}>
								Donate {rupees(total)}
							</Button>
							<div className="flex items-center justify-center gap-1 text-xs text-gray-500 mt-3">
								<LockOutlined /> Secure payment. Indian cards, UPI and net banking only.
							</div>
						</Show>
					</Card>
				</Show>

				<div className="flex flex-col items-center gap-3 mt-6">
					<Link href="/user/dashboard" className="!text-gray-500 hover:!text-gray-700 text-sm">
						{options.donations.length ? "Back to dashboard" : "Maybe later"}
					</Link>
					<div className="flex items-center gap-2 text-xs text-gray-400">
						<SafetyCertificateOutlined /> Donations go to verified NGOs through
						<Image src={BRAND_ASSETS.logo} alt="NearBlood" width={411} height={100} className="w-[80px] h-auto inline" />
					</div>
				</div>

				<Show IF={!!options.request.bloodGroup}>
					<div className="text-center mt-6">
						<Tag>
							Request {options.request.id} · {options.request.bloodGroup} · {options.request.hospital}
						</Tag>
					</div>
				</Show>
			</div>
		</div>
	);
};

export default DonateToNgoView;
