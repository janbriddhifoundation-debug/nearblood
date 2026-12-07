import axios from "axios";

interface LocationIQItem {
	display_name: string;
	lat: number;
	lon: number;
	address?: {name?: string; city?: string; town?: string; village?: string; county?: string; state_district?: string; state?: string};
}

export type TLocationOption = {key: number; label: string; value: string; lat: number; lon: number; city: string | null};

// Best "city" for matching NGOs by place name
function getCity(item: LocationIQItem): string | null {
	const address = item.address;
	return address?.city || address?.town || address?.village || address?.county || address?.state_district || null;
}

// Place search in India (LocationIQ autocomplete). Throws on a bad response so callers can return 502/500.
export async function searchLocations(query: string): Promise<TLocationOption[]> {
	const {data} = await axios.get("https://api.locationiq.com/v1/autocomplete", {params: {key: process.env.NEXT_PUBLIC_LOCATIONIQ_KEY, q: query, limit: 5, countrycodes: "in"}, timeout: 5000});
	if (!Array.isArray(data)) throw new Error("Unexpected response from the location service");

	const seen = new Set<string>();
	return data
		.filter((item: LocationIQItem) => {
			if (seen.has(item.display_name)) return false;
			seen.add(item.display_name);
			return true;
		})
		.map((item: LocationIQItem, i: number) => ({key: i, label: item.display_name, value: item.display_name, lat: item.lat, lon: item.lon, city: getCity(item)}));
}
