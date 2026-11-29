"use client";

import React from "react";
import {CircleMarker, MapContainer, TileLayer, Tooltip} from "react-leaflet";

export type TMapPoint = {lat: number; lon: number; area: string; ngoId: string; ngoName: string};

// Where NearBlood NGOs work: one dot per covered area (rounded to ~1 km). Loaded client-side only (Leaflet needs window).
const PresenceMap = ({points}: {points: TMapPoint[]}) => {
	// Centre on India; zoom in when every point is in one region
	const center: [number, number] = points.length ? [points.reduce((sum, point) => sum + point.lat, 0) / points.length, points.reduce((sum, point) => sum + point.lon, 0) / points.length] : [22.5, 80];
	const spread = points.length ? Math.max(...points.map((point) => Math.abs(point.lat - center[0])), ...points.map((point) => Math.abs(point.lon - center[1]))) : 20;
	const zoom = spread < 1 ? 9 : spread < 3 ? 7 : spread < 8 ? 6 : 5;

	return (
		<MapContainer center={center} zoom={zoom} scrollWheelZoom={false} className="h-full w-full rounded-2xl z-0" attributionControl>
			<TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
			{points.map((point, index) => (
				<CircleMarker key={`${point.ngoId}-${index}`} center={[point.lat, point.lon]} radius={9} pathOptions={{color: "#ffffff", weight: 2, fillColor: "#E11D2E", fillOpacity: 0.9}}>
					<Tooltip>
						<div className="font-semibold">{point.ngoName}</div>
						<div className="text-xs">{point.area}</div>
					</Tooltip>
				</CircleMarker>
			))}
		</MapContainer>
	);
};

export default PresenceMap;
