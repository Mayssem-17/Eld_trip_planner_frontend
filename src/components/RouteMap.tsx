import { MapContainer, TileLayer, Polyline, Marker, Popup, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import polyline from "@mapbox/polyline";
import type { LatLngExpression, LatLngBoundsExpression } from "leaflet";
import "leaflet-defaulticon-compatibility";
import "leaflet-defaulticon-compatibility/dist/leaflet-defaulticon-compatibility.css";
import "./RouteMap.css";

type Stop = { type: string; time: string; location: string; lat: number; lng: number };

type Props = {
  polylines: string[];
  current?: LatLngExpression;
  pickup?: LatLngExpression;
  dropoff?: LatLngExpression;
  stops?: Stop[];
};

function FitBounds({ points }: { points: LatLngExpression[] }) {
  const map = useMap();
  if (points.length > 1) {
    const b = points as unknown as LatLngBoundsExpression;
    map.fitBounds(b, { padding: [30, 30] });
  }
  return null;
}

export default function RouteMap({ polylines, current, pickup, dropoff, stops = [] }: Props) {
  const decoded: LatLngExpression[] = polylines.flatMap((p) =>
    polyline.decode(p).map(([lat, lng]) => [lat, lng] as [number, number])
  );

  const center: LatLngExpression = decoded[0] ?? [36.8, 10.18];

  const colorFor = (type: string) => {
    switch (type.toLowerCase()) {
      case "pickup": return "green";
      case "dropoff": return "red";
      case "fuel": return "orange";
      case "rest": return "blue";
      default: return "gray";
    }
  };

  return (
    <MapContainer center={center} zoom={6} className="route-map">
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

      {decoded.length > 1 && <FitBounds points={decoded} />}

      {/* route lines */}
      {decoded.length > 0 && (
        <>
          <Polyline positions={decoded} pathOptions={{ color: "#2563eb", weight: 10, opacity: 0.15 }} />
          <Polyline positions={decoded} pathOptions={{ color: "#ef4444", weight: 5, opacity: 0.95 }} />
        </>
      )}

      {/* stops */}
      {stops.map((s, i) => (
        <Marker key={i} position={[s.lat, s.lng]}>
          <Popup>
            <b style={{ color: colorFor(s.type) }}>{s.type.toUpperCase()}</b><br />
            {s.location}<br />
            {new Date(s.time).toLocaleString()}
          </Popup>
        </Marker>
      ))}

      {/* explicit markers */}
      {current && <Marker position={current}><Popup>Current Location</Popup></Marker>}
      {pickup && <Marker position={pickup}><Popup>Pickup</Popup></Marker>}
      {dropoff && <Marker position={dropoff}><Popup>Dropoff</Popup></Marker>}
    </MapContainer>
  );
}
