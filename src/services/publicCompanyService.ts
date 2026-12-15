import {prisma} from "../../prisma/prisma";
import {getCompanyLogoUrl} from "@/data/Company";

// What the employee invite page shows. Only approved companies; nothing about who has joined.
export async function getInviteCompany(inviteCode: string) {
	if (!/^[a-z0-9]{4,20}$/.test(inviteCode)) return null;
	const company = await prisma.company.findFirst({
		where: {inviteCode, approvedAt: {not: null}},
		select: {name: true, logoFilekey: true, requireWorkEmail: true, emailDomains: true, Offices: {select: {id: true, locationName: true}, orderBy: {createdAt: "asc"}}},
	});
	if (!company) return null;
	return {name: company.name, logoUrl: getCompanyLogoUrl(company.logoFilekey), requireWorkEmail: company.requireWorkEmail, emailDomains: company.emailDomains, offices: company.Offices};
}

export type TInviteCompany = NonNullable<Awaited<ReturnType<typeof getInviteCompany>>>;
