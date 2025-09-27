import { useRef, useState } from "react";
import axios from "axios";
import RouteMap from "./components/RouteMap";
import ELDLog from "./components/ELDLog";
import "./App.css";

type LatLng = { lat: number; lng: number };
type Segment = { start: string; end: string; status: string };
type Stop = { type: string; time: string; location: string; lat: number; lng: number };
type Remark = { time: string; label: string };
type DayLog = { date: string; segments: Segment[]; stops: Stop[]; remarks: Remark[] };

export default function App() {
  const [current, setCurrent] = useState<LatLng>({ lat: 36.8065, lng: 10.1815 });
  const [pickup, setPickup] = useState<LatLng>({ lat: 35.8256, lng: 10.6411 });
  const [dropoff, setDropoff] = useState<LatLng>({ lat: 34.738, lng: 10.76 });
  const [cycle, setCycle] = useState<number>(20);

  const [polylines, setPolylines] = useState<string[]>([]);
  const [days, setDays] = useState<DayLog[]>([]);
  const [miles, setMiles] = useState<number>(0);
  const [loading, setLoading] = useState(false);

  const logsRef = useRef<HTMLDivElement | null>(null);


  const [carrier, setCarrier] = useState("");
  const [officeAddress, setOfficeAddress] = useState("");
  const [truckNumber, setTruckNumber] = useState("");
  const [coDriver, setCoDriver] = useState("");
  const [shippingDoc, setShippingDoc] = useState("");
  const [driverSignature, setDriverSignature] = useState("");

  async function planTrip() {
    setLoading(true);
    try {
      const res = await axios.post(
        `${import.meta.env.VITE_API_BASE}/api/plan`,
        { current, pickup, dropoff, currentCycleUsedHours: cycle },
        { headers: { "Content-Type": "application/json" } }
      );

      setPolylines(res.data.polylines ?? []);
      setMiles(res.data.totalMiles ?? 0);
      setDays(Array.isArray(res.data.days) ? res.data.days : []);

      requestAnimationFrame(() => {
        logsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    } catch (e) {
      console.error("Trip planning failed:", e);
      setDays([]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1 className="logo">ELD Trip Planner</h1>
        {miles > 0 && (
          <div className="miles">
            Total Miles: <b>{miles}</b>
          </div>
        )}
      </header>

      <main className="app-main">
        {/* Combined Trip + Log Form */}
        <section className="card form-card">
          <h2>Trip & Daily Log Info</h2>
          <div className="form-grid compact-grid">
            {/* Trip Inputs */}
            <Input label="Current Latitude" value={current.lat} onChange={(v) => setCurrent({ ...current, lat: v })} />
            <Input label="Current Longitude" value={current.lng} onChange={(v) => setCurrent({ ...current, lng: v })} />
            <Input label="Pickup Latitude" value={pickup.lat} onChange={(v) => setPickup({ ...pickup, lat: v })} />
            <Input label="Pickup Longitude" value={pickup.lng} onChange={(v) => setPickup({ ...pickup, lng: v })} />
            <Input label="Dropoff Latitude" value={dropoff.lat} onChange={(v) => setDropoff({ ...dropoff, lat: v })} />
            <Input label="Dropoff Longitude" value={dropoff.lng} onChange={(v) => setDropoff({ ...dropoff, lng: v })} />
            <Input label="Cycle Used (hrs)" value={cycle} onChange={setCycle} />

            {/* Daily Log Info */}
            <TextInput label="Carrier Name" value={carrier} onChange={setCarrier} />
            <TextInput label="Main Office Address" value={officeAddress} onChange={setOfficeAddress} />
            <TextInput label="Truck/Trailer Number" value={truckNumber} onChange={setTruckNumber} />
            <TextInput label="Co-driver Name" value={coDriver} onChange={setCoDriver} />
            <TextInput label="Shipping Document #" value={shippingDoc} onChange={setShippingDoc} />
            <TextInput label="Driver’s Signature" value={driverSignature} onChange={setDriverSignature} />
          </div>

          <button className="primary-btn" onClick={planTrip} disabled={loading}>
            {loading ? "Planning..." : "Plan Trip"}
          </button>
        </section>

        {/* Route map */}
        <section className="card">
          <h2>Route Map</h2>
          <RouteMap
            polylines={polylines}
            current={[current.lat, current.lng]}
            pickup={[pickup.lat, pickup.lng]}
            dropoff={[dropoff.lat, dropoff.lng]}
            stops={days.flatMap((d) => d.stops || [])}
          />
        </section>

        {/* Daily logs */}
        {days.length > 0 && (
          <section className="card log-full" ref={logsRef}>
            <h2>Daily Logs</h2>
            {days.map((day, i) => (
              <div key={i} className="log-day">
                <h3>{day.date}</h3>
                <ELDLog
                  segments={day.segments || []}
                  remarks={day.remarks || []}
                  recentFirst={false}
                  carrier={carrier}
                  officeAddress={officeAddress}
                  truckNumber={truckNumber}
                  coDriver={coDriver}
                  shippingDoc={shippingDoc}
                  driverSignature={driverSignature}
                />
              </div>
            ))}
          </section>
        )}
      </main>
    </div>
  );
}

function Input({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="form-input">
      <span>{label}</span>
      <input
        type="number"
        step="0.0001"
        value={Number.isFinite(value) ? value : ""}
        onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
      />
    </label>
  );
}

function TextInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="form-input">
      <span>{label}</span>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
