import type {TAttentionKey, TRequestActorType, TRequestEventType} from "@/data/RequestEvents";
import type {TRequestMessageRow} from "@/data/RequestMessages";

// What the admin blood request pages receive (dates as ISO strings)
export interface IAdminRequestRecord {
	id: string;
	patientName: string | null;
	bloodGroup: string | null;
	units: number | null;
	urgency: string | null;
	hospital: string | null;
	locationName: string | null;
	contact: string | null;
	requirementDate: string | null;
	createdAt: string;
	closeReason: string | null;
	directNgo: string | null;
	requesterName: string | null;
	assignedTo: string | null;
	status: string | null;
	statusAt: string | null;
	ngosAlerted: number;
	ngosViewed: number;
	donorsAsked: number;
	donorsSaidYes: number;
	donorsConfirmed: number;
	attention: TAttentionKey[];
}

export interface IAdminRequestEvent {
	id: string;
	type: TRequestEventType;
	at: string;
	actorType: TRequestActorType;
	actorName: string | null;
	ngo: string | null;
	donor: string | null;
	detail: Record<string, string | number | boolean | null> | null;
}

export interface IAdminRequestNgo {
	id: string;
	name: string | null;
	phone: string | null;
	distanceKm: number | null;
	inRange: boolean;
	whatsappOptIn: boolean;
	freeDonors: number;
	matchingDonors: number;
	alertedAt: string | null;
	viewedAt: string | null;
}

export interface IAdminRequestDonor {
	id: string;
	name: string | null;
	phone: string | null;
	bloodGroup: string | null;
	ngo: string | null;
	askStatus: "ASKED" | "ACCEPTED" | "DECLINED" | null;
	confirmed: boolean;
	donated: boolean | null;
	certificateNumber: string | null;
}

export interface IAdminRequestDetails {
	request: {
		id: string;
		patientName: string | null;
		age: number | null;
		gender: string | null;
		patientAddress: string | null;
		relWRequester: string | null;
		hospitalRegNo: string | null;
		bloodGroup: string | null;
		units: number | null;
		urgency: string | null;
		reason: string | null;
		hospital: string | null;
		locationName: string | null;
		requirementDate: string | null;
		contact: string | null;
		notes: string | null;
		feedback: string | null;
		createdAt: string;
		closeReason: string | null;
		status: string | null;
		statusAt: string | null;
		user: {id: string; name: string | null; email: string; phone: string | null; whatsappOptIn: boolean};
		Organisation: {id: string; name: string | null} | null;
		AssignedTo: {id: string; name: string | null} | null;
	};
	attention: TAttentionKey[];
	events: IAdminRequestEvent[];
	messages: TRequestMessageRow[];
	donors: IAdminRequestDonor[];
	ngos: IAdminRequestNgo[];
	staff: {id: string; name: string}[];
}
