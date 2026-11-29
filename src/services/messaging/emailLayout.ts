import {BRAND_ASSETS, BRAND_COLORS} from "@/data/Brand";

// Branded HTML email shell. Table layout + inline styles because email clients (Gmail, Outlook) ignore most CSS.

export function escapeHtml(value: string | number | null | undefined) {
	return String(value ?? "")
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;")
		.replaceAll("'", "&#39;");
}

export function appUrl(path = "") {
	const base = (process.env.NEXT_PUBLIC_APP_URL ?? "https://nearblood.com").replace(/\/$/, "");
	return `${base}${path}`;
}

export function emailButton(label: string, href: string) {
	return `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:24px 0;"><tr><td style="border-radius:8px;background:${BRAND_COLORS.bloodRed};"><a href="${escapeHtml(href)}" style="display:inline-block;padding:12px 24px;font-family:Arial,Helvetica,sans-serif;font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:8px;">${escapeHtml(label)}</a></td></tr></table>`;
}

// Two-column key/value table (receipts, payouts)
export function emailDetails(rows: [string, string][]) {
	const body = rows
		.map(([label, value]) => `<tr><td style="padding:8px 0;border-bottom:1px solid #eeeeee;font-family:Arial,Helvetica,sans-serif;color:#6b7280;font-size:14px;">${escapeHtml(label)}</td><td style="padding:8px 0;border-bottom:1px solid #eeeeee;font-family:Arial,Helvetica,sans-serif;color:${BRAND_COLORS.ink};font-size:14px;text-align:right;">${escapeHtml(value)}</td></tr>`)
		.join("");
	return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:16px 0;">${body}</table>`;
}

export function emailParagraph(html: string) {
	return `<p style="margin:0 0 14px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:${BRAND_COLORS.ink};">${html}</p>`;
}

type TLayoutInput = {
	heading: string;
	// Already-escaped HTML built from emailParagraph / emailButton / emailDetails
	bodyHtml: string;
	// Short preview line shown by inbox lists
	preheader?: string;
	supportEmail?: string;
};

export function renderEmailLayout({heading, bodyHtml, preheader, supportEmail}: TLayoutInput) {
	const logoUrl = appUrl(BRAND_ASSETS.logoPng);
	const year = new Date().getFullYear();

	return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<title>${escapeHtml(heading)}</title>
</head>
<body style="margin:0;padding:0;background:#f4f4f5;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader ?? heading)}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f4f4f5;">
<tr><td align="center" style="padding:24px 12px;">
	<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden;">
		<tr><td style="height:4px;background:${BRAND_COLORS.bloodRed};font-size:0;line-height:0;">&nbsp;</td></tr>
		<tr><td style="padding:28px 32px 8px;">
			<a href="${appUrl()}"><img src="${logoUrl}" width="180" alt="NearBlood" style="display:block;width:180px;max-width:60%;height:auto;border:0;"></a>
		</td></tr>
		<tr><td style="padding:16px 32px 8px;">
			<h1 style="margin:0 0 16px;font-family:Arial,Helvetica,sans-serif;font-size:22px;line-height:1.3;color:${BRAND_COLORS.ink};">${escapeHtml(heading)}</h1>
			${bodyHtml}
		</td></tr>
		<tr><td style="padding:24px 32px 28px;border-top:1px solid #eeeeee;">
			<p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.6;color:#6b7280;">
				NearBlood connects people who need blood with verified NGOs and donors near them.<br>
				This is an automated message from noreply@nearblood.com, please don't reply.${supportEmail ? ` For help, write to <a href="mailto:${escapeHtml(supportEmail)}" style="color:${BRAND_COLORS.bloodRed};">${escapeHtml(supportEmail)}</a>.` : " For help, raise a ticket from Help &amp; support in your dashboard."}<br>
				&copy; ${year} NearBlood
			</p>
		</td></tr>
	</table>
</td></tr>
</table>
</body>
</html>`;
}

// Plain-text version for clients that don't show HTML (also helps spam scores)
export function htmlToText(html: string) {
	return html
		.replace(/<style[\s\S]*?<\/style>/gi, "")
		.replace(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, "$2 ($1)")
		.replace(/<(br|\/p|\/tr|\/h1)>/gi, "\n")
		.replace(/<[^>]+>/g, "")
		.replace(/&nbsp;/g, " ")
		.replace(/&amp;/g, "&")
		.replace(/&lt;/g, "<")
		.replace(/&gt;/g, ">")
		.replace(/&quot;/g, '"')
		.replace(/&#39;/g, "'")
		.replace(/\n\s*\n\s*\n+/g, "\n\n")
		.trim();
}
