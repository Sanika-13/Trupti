import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix default marker icon paths for Vite bundling
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

export default function FoodMap({ listings, userCoords, onClaim }) {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);

  const mappable = listings.filter((item) => item.location?.lat && item.location?.lng);

  useEffect(() => {
    if (!mapRef.current) return;

    const center = userCoords
      ? [userCoords.lat, userCoords.lng]
      : mappable.length > 0
      ? [mappable[0].location.lat, mappable[0].location.lng]
      : [19.076, 72.8777];

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
    }

    const map = L.map(mapRef.current).setView(center, 12);
    mapInstanceRef.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    if (userCoords) {
      L.circleMarker([userCoords.lat, userCoords.lng], {
        radius: 8,
        color: '#2563eb',
        fillColor: '#3b82f6',
        fillOpacity: 0.9,
      })
        .addTo(map)
        .bindPopup('<strong>Your Location</strong>');
    }

    mappable.forEach((item) => {
      const marker = L.marker([item.location.lat, item.location.lng]).addTo(map);
      const container = document.createElement('div');
      container.style.minWidth = '170px';
      container.innerHTML = `
        <div style="font-weight:700;margin-bottom:4px;">${item.title}</div>
        <div style="font-size:12px;color:#475569;margin-bottom:4px;">
          ${item.category} • ${item.servings} servings<br/>
          ${item.area}, ${item.city}
        </div>
      `;
      const btn = document.createElement('button');
      btn.textContent = 'Claim Pickup';
      btn.style.cssText =
        'background:#16a34a;color:#fff;border:none;padding:6px 10px;border-radius:6px;font-weight:600;cursor:pointer;width:100%;margin-top:4px;';
      btn.onclick = () => onClaim(item._id);
      container.appendChild(btn);

      marker.bindPopup(container);
    });

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [listings, userCoords]);

  return (
    <div>
      {mappable.length === 0 ? (
        <div className="empty-state">
          None of the current listings have GPS coordinates attached. Switch to List View to see
          all listings by Area &amp; City!
        </div>
      ) : (
        <div ref={mapRef} className="map-container" />
      )}
    </div>
  );
}
