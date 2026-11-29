"use client";

import React, {useEffect, useMemo} from "react";
import L from "leaflet";
import {MapContainer, Marker, TileLayer, Tooltip, useMap, ZoomControl} from "react-leaflet";
import {useLocationStore} from "@/stores/useLocationStore";

export type TMapPoint = {lat: number; lon: number; area: string; ngoId: string; ngoName: string};

const INDIA_BOUNDS = L.latLngBounds([6.5, 68], [35.5, 97.5]);

// Brand pins drawn with CSS (no image files)
const ngoIcon = L.divIcon({className: "nb-map-pin", html: '<span class="nb-map-pin__dot"></span>', iconSize: [22, 22], iconAnchor: [11, 11]});
const youIcon = L.divIcon({className: "nb-map-you", html: '<span class="nb-map-you__pulse"></span><span class="nb-map-you__dot"></span>', iconSize: [22, 22], iconAnchor: [11, 11]});

// Frames every NGO area (and the visitor, if known) without zooming in too far on a single point
const FitToPoints = ({points, you}: {points: TMapPoint[]; you: {lat: number; lon: number} | null}) => {
	const map = useMap();
	useEffect(() => {
		const coords: [number, number][] = points.map((point) => [point.lat, point.lon]);
		if (you) coords.push([you.lat, you.lon]);
		if (coords.length === 0) {
			map.fitBounds(INDIA_BOUNDS);
			return;
		}
		map.fitBounds(L.latLngBounds(coords).pad(0.6), {maxZoom: 7});
	}, [map, points, you]);
	return null;
};

// Where NearBlood NGOs work: one pin per covered area (rounded to ~1 km). Client-side only (Leaflet needs window).
const PresenceMap = ({points, showYou = true}: {points: TMapPoint[]; showYou?: boolean}) => {
	const coords = useLocationStore((state) => state.coords);
	const you = showYou ? coords : null;
	const uniquePoints = useMemo(() => points.filter((point, index) => points.findIndex((other) => other.lat === point.lat && other.lon === point.lon && other.ngoId === point.ngoId) === index), [points]);

	return (
		<MapContainer bounds={INDIA_BOUNDS} scrollWheelZoom={false} zoomControl={false} className="h-full w-full z-0 nb-map" attributionControl minZoom={4}>
			<TileLayer
				attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
				url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager_nolabels/{z}/{x}/{y}{r}.png"
			/>
			<TileLayer url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager_only_labels/{z}/{x}/{y}{r}.png" opacity={0.7} />
			<ZoomControl position="bottomright" />
			<FitToPoints points={uniquePoints} you={you} />
			{uniquePoints.map((point, index) => (
				<Marker key={`${point.ngoId}-${index}`} position={[point.lat, point.lon]} icon={ngoIcon}>
					<Tooltip direction="top" offset={[0, -10]}>
						<div className="font-semibold">{point.ngoName}</div>
						<div className="text-xs text-gray-500">{point.area}</div>
					</Tooltip>
				</Marker>
			))}
			{you && (
				<Marker position={[you.lat, you.lon]} icon={youIcon} zIndexOffset={1000}>
					<Tooltip direction="top" offset={[0, -10]}>You are here</Tooltip>
				</Marker>
			)}
		</MapContainer>
	);
};

export default PresenceMap;
