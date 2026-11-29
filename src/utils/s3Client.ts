import {S3Client} from "@aws-sdk/client-s3";

// Any S3-compatible store. On the VPS this is the MinIO container (S3_ENDPOINT=http://files:9000);
// without S3_ENDPOINT it falls back to Cloudflare R2.
const endpoint = process.env.S3_ENDPOINT || `https://${process.env.R2_ACCOUNT_ID!}.r2.cloudflarestorage.com`;

const s3 = new S3Client({
	region: process.env.R2_REGION || "auto",
	endpoint,
	forcePathStyle: !!process.env.S3_ENDPOINT,
	credentials: {
		accessKeyId: process.env.R2_ACCESS_KEY_ID!,
		secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
	},
});

export default s3;
