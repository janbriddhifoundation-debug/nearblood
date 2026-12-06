"use client";

import React, {useCallback, useEffect, useState} from "react";
import axios from "axios";
import dayjs from "dayjs";
import {useFormik} from "formik";
import {Alert, Button, Card, DatePicker, Descriptions, Input, Modal, Spin, Tag, Upload, UploadProps, message} from "antd";
import {BankOutlined, CheckCircleOutlined, EditOutlined, UploadOutlined} from "@ant-design/icons";
import Show from "@/components/Show";
import NgoTermsContent from "@/components/Ngo/NgoTermsContent";
import {getErrorMessage} from "@/utils/getErrorMessage";
import {showValidationErrors} from "@/utils/showValidationErrors";
import {zodFormikValidate} from "@/utils/zodFormikValidate";
import {ngoBankAccountSchema, TNgoBankAccount} from "@/validationSchema/bankSchema";
import {UPLOAD_RULES, uploadHint} from "@/data/Uploads";
import {checkUploadFile} from "@/utils/checkUploadFile";

type TBankAccount = {
	accountHolderName: string;
	accountNumberLast4: string;
	ifsc: string;
	bankName: string;
	branchName: string | null;
	upiId: string | null;
	pan: string;
	reg80GNumber: string | null;
	reg80GValidTill: string | null;
	chequeUrl: string;
	status: "PENDING" | "VERIFIED" | "REJECTED";
	reviewNote: string | null;
	verifiedAt: string | null;
};

type TTerms = {currentVersion: string; platformFeePercent: number; isCurrent: boolean; acceptedAt: string | null};

const STATUS_TAGS = {
	PENDING: {label: "Waiting for Verification", color: "gold"},
	VERIFIED: {label: "Verified", color: "green"},
	REJECTED: {label: "Needs Changes", color: "red"},
} as const;

const EMPTY_FORM: TNgoBankAccount = {accountHolderName: "", accountNumber: "", confirmAccountNumber: "", ifsc: "", bankName: "", branchName: "", upiId: "", pan: "", reg80GNumber: "", reg80GValidTill: null, cancelledChequeFilekey: ""};

// Terms acceptance + payout bank account. Donations can only be received once terms are accepted and the account is verified.
const NgoBankDetails = ({onStatusChange}: {onStatusChange?: () => void}) => {
	const [loading, setLoading] = useState(true);
	const [account, setAccount] = useState<TBankAccount | null>(null);
	const [terms, setTerms] = useState<TTerms | null>(null);
	const [editing, setEditing] = useState(false);
	const [termsOpen, setTermsOpen] = useState(false);
	const [accepting, setAccepting] = useState(false);

	const load = useCallback(async () => {
		try {
			setLoading(true);
			const [bankResponse, termsResponse] = await Promise.all([axios.get("/api/v1/ngo/bank-account"), axios.get("/api/v1/ngo/terms")]);
			setAccount(bankResponse.data.account);
			setTerms(termsResponse.data);
			setEditing(!bankResponse.data.account);
		} catch (error) {
			message.error(getErrorMessage(error));
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		void load();
	}, [load]);

	const formik = useFormik<TNgoBankAccount>({
		initialValues: EMPTY_FORM,
		validate: zodFormikValidate<TNgoBankAccount>(ngoBankAccountSchema),
		onSubmit: async (values, {resetForm}) => {
			try {
				await axios.put("/api/v1/ngo/bank-account", values);
				message.success("Bank details submitted. We'll verify them shortly.");
				resetForm();
				await load();
				onStatusChange?.();
			} catch (error) {
				showValidationErrors(error);
			}
		},
	});

	const acceptTerms = async () => {
		try {
			setAccepting(true);
			await axios.post("/api/v1/ngo/terms");
			message.success("Terms accepted");
			setTermsOpen(false);
			await load();
			onStatusChange?.();
		} catch (error) {
			message.error(getErrorMessage(error));
		} finally {
			setAccepting(false);
		}
	};

	// Fill bank and branch from the IFSC (Razorpay's free public IFSC directory)
	const lookupIfsc = async (ifsc: string) => {
		if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) return;
		try {
			const {data} = await axios.get(`https://ifsc.razorpay.com/${ifsc}`);
			void formik.setFieldValue("bankName", data.BANK ?? formik.values.bankName);
			void formik.setFieldValue("branchName", data.BRANCH ?? formik.values.branchName);
		} catch {
			message.warning("We couldn't find that IFSC. Please check it, or type the bank name yourself.");
		}
	};

	const chequeUploadProps: UploadProps = {
		name: "file",
		multiple: false,
		maxCount: 1,
		accept: UPLOAD_RULES.document.accept,
		beforeUpload: checkUploadFile("document"),
		action: "/api/v1/upload-file",
		data: {type: "TEMP_NGO_CANCELLED_CHEQUE"},
		onChange(info) {
			if (info.file.status === "done" && info.file.response?.filekey) {
				void formik.setFieldValue("cancelledChequeFilekey", info.file.response.filekey);
			} else if (info.file.status === "error") {
				message.error(info.file.response?.error ?? `${info.file.name} could not be uploaded. Please try again.`);
			} else if (info.file.status === "removed") {
				void formik.setFieldValue("cancelledChequeFilekey", "");
			}
		},
	};

	const getError = (field: keyof TNgoBankAccount) => (formik.touched[field] && formik.errors[field] ? <div className="text-red-500 text-xs py-1">{formik.errors[field] as string}</div> : null);

	if (loading) {
		return (
			<div className="py-16 flex justify-center">
				<Spin />
			</div>
		);
	}

	return (
		<div className="space-y-6 max-w-4xl">
			{/* Step 1: terms */}
			<Card className="!rounded-xl" title="1. Partner terms">
				{terms?.isCurrent ? (
					<div className="flex flex-wrap items-center justify-between gap-3">
						<span className="flex items-center gap-2 text-green-700">
							<CheckCircleOutlined /> Accepted version {terms.currentVersion} on {terms.acceptedAt ? dayjs(terms.acceptedAt).format("DD MMM YYYY") : "-"}
						</span>
						<Button size="small" onClick={() => setTermsOpen(true)}>
							Read Terms
						</Button>
					</div>
				) : (
					<div className="flex flex-wrap items-center justify-between gap-3">
						<span className="text-gray-700">{terms?.acceptedAt ? "The terms have been updated. Please review and accept the new version." : "Please read and accept the NGO partner terms to receive donations."}</span>
						<Button type="primary" onClick={() => setTermsOpen(true)}>
							Review & Accept
						</Button>
					</div>
				)}
			</Card>

			{/* Step 2: bank account */}
			<Card
				className="!rounded-xl"
				title={
					<span className="flex items-center gap-2">
						<BankOutlined /> 2. Bank account for payouts {account && <Tag color={STATUS_TAGS[account.status].color}>{STATUS_TAGS[account.status].label}</Tag>}
					</span>
				}
				extra={
					account &&
					!editing && (
						<Button size="small" icon={<EditOutlined />} onClick={() => setEditing(true)} disabled={!terms?.isCurrent}>
							Change
						</Button>
					)
				}>
				<Show IF={!terms?.isCurrent}>
					<Alert type="warning" showIcon className="!mb-4" message="Accept the partner terms first" />
				</Show>
				<Show IF={account?.status === "REJECTED"}>
					<Alert type="error" showIcon className="!mb-4" message="Please fix your bank details" description={account?.reviewNote} />
				</Show>

				{account && !editing ? (
					<Descriptions column={{xs: 1, md: 2}} size="small">
						<Descriptions.Item label="Account Holder">{account.accountHolderName}</Descriptions.Item>
						<Descriptions.Item label="Account Number">•••• {account.accountNumberLast4}</Descriptions.Item>
						<Descriptions.Item label="IFSC">{account.ifsc}</Descriptions.Item>
						<Descriptions.Item label="Bank">
							{account.bankName}
							{account.branchName ? `, ${account.branchName}` : ""}
						</Descriptions.Item>
						<Descriptions.Item label="PAN">{account.pan}</Descriptions.Item>
						<Descriptions.Item label="UPI ID">{account.upiId ?? "-"}</Descriptions.Item>
						<Descriptions.Item label="80G registration">{account.reg80GNumber ? `${account.reg80GNumber}${account.reg80GValidTill ? ` (valid till ${dayjs(account.reg80GValidTill).format("DD MMM YYYY")})` : ""}` : "-"}</Descriptions.Item>
						<Descriptions.Item label="Cancelled Cheque">
							<a href={account.chequeUrl} target="_blank" rel="noopener noreferrer" className="!text-red-600">
								View
							</a>
						</Descriptions.Item>
					</Descriptions>
				) : (
					<form onSubmit={formik.handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
						<fieldset disabled={!terms?.isCurrent} className="contents">
							<div className="md:col-span-2">
								<label className="block font-medium mb-1 text-gray-600">Account holder name</label>
								<Input name="accountHolderName" value={formik.values.accountHolderName} onChange={formik.handleChange} onBlur={formik.handleBlur} placeholder="Exactly as in the bank's records" />
								{getError("accountHolderName")}
							</div>
							<div>
								<label className="block font-medium mb-1 text-gray-600">Account number</label>
								<Input.Password name="accountNumber" value={formik.values.accountNumber} onChange={formik.handleChange} onBlur={formik.handleBlur} visibilityToggle autoComplete="off" />
								{getError("accountNumber")}
							</div>
							<div>
								<label className="block font-medium mb-1 text-gray-600">Confirm account number</label>
								<Input name="confirmAccountNumber" value={formik.values.confirmAccountNumber} onChange={formik.handleChange} onBlur={formik.handleBlur} onPaste={(e) => e.preventDefault()} autoComplete="off" />
								{getError("confirmAccountNumber")}
							</div>
							<div>
								<label className="block font-medium mb-1 text-gray-600">IFSC</label>
								<Input
									name="ifsc"
									maxLength={11}
									value={formik.values.ifsc}
									onChange={(e) => formik.setFieldValue("ifsc", e.target.value.toUpperCase())}
									onBlur={(e) => {
										formik.handleBlur(e);
										void lookupIfsc(formik.values.ifsc);
									}}
								/>
								{getError("ifsc")}
							</div>
							<div>
								<label className="block font-medium mb-1 text-gray-600">Bank name</label>
								<Input name="bankName" value={formik.values.bankName} onChange={formik.handleChange} onBlur={formik.handleBlur} />
								{getError("bankName")}
							</div>
							<div>
								<label className="block font-medium mb-1 text-gray-600">Branch (optional)</label>
								<Input name="branchName" value={formik.values.branchName} onChange={formik.handleChange} />
							</div>
							<div>
								<label className="block font-medium mb-1 text-gray-600">Organisation PAN</label>
								<Input name="pan" maxLength={10} value={formik.values.pan} onChange={(e) => formik.setFieldValue("pan", e.target.value.toUpperCase())} onBlur={formik.handleBlur} />
								{getError("pan")}
							</div>
							<div>
								<label className="block font-medium mb-1 text-gray-600">UPI ID (optional)</label>
								<Input name="upiId" value={formik.values.upiId} onChange={formik.handleChange} onBlur={formik.handleBlur} placeholder="ngo@okaxis" />
								{getError("upiId")}
							</div>
							<div>
								<label className="block font-medium mb-1 text-gray-600">80G registration no. (optional)</label>
								<Input name="reg80GNumber" value={formik.values.reg80GNumber} onChange={formik.handleChange} />
							</div>
							<div>
								<label className="block font-medium mb-1 text-gray-600">80G valid till (optional)</label>
								<DatePicker className="w-full" format="DD MMM YYYY" value={formik.values.reg80GValidTill ? dayjs(formik.values.reg80GValidTill) : null} onChange={(date) => formik.setFieldValue("reg80GValidTill", date ? date.format("YYYY-MM-DD") : null)} />
							</div>
							<div className="md:col-span-2">
								<label className="block font-medium mb-1 text-gray-600">Cancelled cheque or bank letter</label>
								<Upload {...chequeUploadProps}>
									<Button icon={<UploadOutlined />}>Choose File</Button>
								</Upload>
								<div className="text-xs text-gray-500 mt-1">A cancelled cheque or a bank letter showing the account name and number. {uploadHint("document")}.</div>
								{getError("cancelledChequeFilekey")}
							</div>
							<div className="md:col-span-2 flex justify-end gap-3">
								<Show IF={!!account}>
									<Button onClick={() => setEditing(false)}>Cancel</Button>
								</Show>
								<Button type="primary" htmlType="submit" loading={formik.isSubmitting} disabled={!terms?.isCurrent}>
									Submit for Verification
								</Button>
							</div>
						</fieldset>
					</form>
				)}
			</Card>

			<Modal
				title="NGO Partner Terms"
				open={termsOpen}
				onCancel={() => setTermsOpen(false)}
				width={720}
				footer={
					terms?.isCurrent ? (
						<Button onClick={() => setTermsOpen(false)}>Close</Button>
					) : (
						<Button type="primary" loading={accepting} onClick={acceptTerms}>
							I Agree on Behalf of My Organisation
						</Button>
					)
				}>
				{terms && <NgoTermsContent platformFeePercent={terms.platformFeePercent} version={terms.currentVersion} />}
			</Modal>
		</div>
	);
};

export default NgoBankDetails;
