import {create} from "zustand";
import axios from "axios";
import type {TNearbyNgo} from "@/components/Home/NgosSection";
import type {THomeCamp} from "@/components/Home/CampsSection";
import {getErrorMessage} from "@/utils/getErrorMessage";

type TLocationStatus = "idle" | "locating" | "ready" | "denied" | "unavailable" | "error";
type TNearby = {ngos: TNearbyNgo[]; camps: THomeCamp[]; radiusKm: number};
type TCoords = {lat: number; lon: number};

interface LocationStore {
	status: TLocationStatus;
	coords: TCoords | null;
	place: string | null;
	nearby: TNearby | null;
	error: string | null;
	locate: () => void; // ask the browser (shows the permission prompt if needed)
	autoLocate: () => void; // on page load: reuse a recent location, or ask once per visit
}

// Visitor location is kept in this browser only (30 minutes), never sent anywhere except the nearby search
const CACHE_KEY = "nb-location";
const ASKED_KEY = "nb-location-asked";
const CACHE_MINUTES = 30;

const readCache = (): {coords: TCoords; place: string | null} | null => {
	try {
		const cached = JSON.parse(localStorage.getItem(CACHE_KEY) ?? "null");
		if (cached && Date.now() - cached.at < CACHE_MINUTES * 60 * 1000) return {coords: cached.coords, place: cached.place ?? null};
	} catch {
		// Storage can be blocked; just ask again
	}
	return null;
};

const writeCache = (coords: TCoords, place: string | null) => {
	try {
		localStorage.setItem(CACHE_KEY, JSON.stringify({coords, place, at: Date.now()}));
	} catch {
		// Not critical
	}
};

export const useLocationStore = create<LocationStore>((set, get) => {
	const loadNearby = async (coords: TCoords) => {
		try {
			const {data} = await axios.get("/api/v1/public/nearby", {params: {lat: coords.lat, lon: coords.lon}});
			set({status: "ready", coords, place: data.place ?? get().place, nearby: {ngos: data.ngos ?? [], camps: data.camps ?? [], radiusKm: data.radiusKm}, error: null});
			writeCache(coords, data.place ?? null);
		} catch (error) {
			set({status: "error", coords, error: getErrorMessage(error)});
		}
	};

	return {
		status: "idle",
		coords: null,
		place: null,
		nearby: null,
		error: null,

		locate: () => {
			if (typeof navigator === "undefined" || !navigator.geolocation) {
				set({status: "unavailable", error: "This browser can't share its location."});
				return;
			}
			set({status: "locating", error: null});
			navigator.geolocation.getCurrentPosition(
				(position) => {
					const coords = {lat: Math.round(position.coords.latitude * 1e4) / 1e4, lon: Math.round(position.coords.longitude * 1e4) / 1e4};
					void loadNearby(coords);
				},
				(positionError) => {
					const denied = positionError.code === positionError.PERMISSION_DENIED;
					set({status: denied ? "denied" : "error", error: denied ? "Location is turned off for this site. Allow it in your browser's address bar, then try again." : "We couldn't get your location. Please try again."});
				},
				{enableHighAccuracy: false, timeout: 10000, maximumAge: 10 * 60 * 1000},
			);
		},

		autoLocate: () => {
			if (get().status !== "idle") return;
			const cached = readCache();
			if (cached) {
				set({status: "locating", coords: cached.coords, place: cached.place});
				void loadNearby(cached.coords);
				return;
			}
			const askOnce = () => {
				try {
					if (sessionStorage.getItem(ASKED_KEY)) return;
					sessionStorage.setItem(ASKED_KEY, "1");
				} catch {
					// Ask anyway
				}
				get().locate();
			};
			// Don't nag people who already said no; ask everyone else once per visit
			if (navigator.permissions?.query) {
				navigator.permissions
					.query({name: "geolocation" as PermissionName})
					.then((permission) => {
						if (permission.state === "granted") get().locate();
						else if (permission.state === "prompt") askOnce();
						else set({status: "denied"});
					})
					.catch(askOnce);
			} else {
				askOnce();
			}
		},
	};
});
