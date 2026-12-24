import React, {Suspense} from "react";
import UserUploadProofView from "@/views/UserUploadProofView";

// The view reads ?request= from the address, which needs a Suspense boundary to build
const UploadProofPage = () => {
	return (
		<Suspense>
			<UserUploadProofView />
		</Suspense>
	);
};

export default UploadProofPage;
