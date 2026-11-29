import {message, Upload} from "antd";
import type {RcFile} from "antd/es/upload";
import {TUploadKind, UPLOAD_RULES} from "@/data/Uploads";

// antd Upload beforeUpload: stops wrong types or oversized files in the browser with a clear message.
// The upload API checks the same rules again on the server.
export const checkUploadFile = (kind: TUploadKind) => (file: RcFile) => {
	const rule = UPLOAD_RULES[kind];
	const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
	const allowedExtensions = rule.accept.split(",").map((item) => item.replace(".", ""));

	if (!allowedExtensions.includes(extension)) {
		message.error(`"${file.name}" isn't supported. Please upload ${rule.label}.`);
		return Upload.LIST_IGNORE;
	}
	if (file.size > rule.maxMb * 1024 * 1024) {
		message.error(`"${file.name}" is ${(file.size / 1024 / 1024).toFixed(1)} MB. The maximum is ${rule.maxMb} MB.`);
		return Upload.LIST_IGNORE;
	}
	return true;
};
