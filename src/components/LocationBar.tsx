import { CITIES, type LocationApi } from '../lib/location';

export function LocationBar({ location }: { location: LocationApi }) {
  const { place, locate, chooseCity, locating, error } = location;
  return (
    <section className="card locbar">
      <div className="loc-info">
        <div className="loc-label">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z" />
            <circle cx="12" cy="10" r="2.5" />
          </svg>
          {place.label}
        </div>
        <div className="muted small">
          {place.lat.toFixed(4)}, {place.lng.toFixed(4)}
        </div>
      </div>
      <div className="loc-actions">
        <button className="btn" onClick={() => locate()} disabled={locating}>
          {locating ? 'กำลังหา…' : place.source === 'gps' ? '↻ อัปเดตตำแหน่ง' : 'ใช้ตำแหน่งปัจจุบัน'}
        </button>
        <select
          className="btn"
          aria-label="เลือกเมือง"
          value=""
          onChange={(e) => chooseCity(e.target.value)}
        >
          <option value="" disabled>
            เลือกเมือง
          </option>
          {CITIES.map((c) => (
            <option key={c.label} value={c.label}>
              {c.label}
            </option>
          ))}
        </select>
      </div>
      {error && <p className="error">{error}</p>}
    </section>
  );
}
