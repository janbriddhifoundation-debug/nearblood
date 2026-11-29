import {NextRequest, NextResponse} from "next/server";
import {prisma} from "../../../../../../prisma/prisma";
import {getSiteImageUrl} from "@/data/Brand";
import {getErrorMessage} from "@/utils/getErrorMessage";

// "Supported by" logos. ?placement=certificate|homepage
export async function GET(req: NextRequest) {
	try {
		const placement = req.nextUrl.searchParams.get("placement");
		const supporters = await prisma.siteSupporter.findMany({
			where: {isActive: true, ...(placement === "certificate" ? {showOnCertificate: true} : placement === "homepage" ? {showOnHomepage: true} : {})},
			orderBy: [{sortOrder: "asc"}, {createdAt: "asc"}],
			select: {id: true, name: true, logoFilekey: true, websiteUrl: true},
		});

		return NextResponse.json(
			{success: true, data: supporters.map(({logoFilekey, ...supporter}) => ({...supporter, logoUrl: getSiteImageUrl(logoFilekey)}))},
			{status: 200, headers: {"Cache-Control": "public, s-maxage=300, stale-while-revalidate=600"}},
		);
	} catch (error) {
		return NextResponse.json({error: getErrorMessage(error)}, {status: 500});
	}
}
