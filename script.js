
// --- Map Initialization ---
const map = L.map('map').setView([23.8103, 90.4125], 6); // Bangladesh default
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '© OpenStreetMap contributors',
}).addTo(map);

// --- Pin Sharing ---
let savedPins = JSON.parse(localStorage.getItem('pins') || '[]');
let pinMarkers = [];
function addPin(latlng, save = true) {
  const marker = L.marker(latlng).addTo(map);
  marker.bindPopup(`Pinned: ${latlng.lat.toFixed(5)}, ${latlng.lng.toFixed(5)}<br><button class='remove-marker-btn'>❌ Remove</button>`);
  marker.on('popupopen', function() {
    const btn = document.querySelector('.remove-marker-btn');
    if (btn) {
      btn.onclick = function(e) {
        e.stopPropagation();
        map.removeLayer(marker);
        // Remove from pinMarkers and savedPins
        pinMarkers = pinMarkers.filter(m => m !== marker);
        savedPins = savedPins.filter(p => !(p.lat === latlng.lat && p.lng === latlng.lng));
        localStorage.setItem('pins', JSON.stringify(savedPins));
      };
    }
  });
  pinMarkers.push(marker);
  if (save) {
    savedPins.push(latlng);
    localStorage.setItem('pins', JSON.stringify(savedPins));
  }
}
function clearPins() {
  pinMarkers.forEach(m => map.removeLayer(m));
  pinMarkers = [];
  savedPins = [];
  localStorage.removeItem('pins');
}
savedPins.forEach(latlng => addPin(latlng, false));
const urlParams = new URLSearchParams(window.location.search);
if (urlParams.has('pins')) {
  const pinsStr = urlParams.get('pins');
  pinsStr.split(';').forEach(pair => {
    const [lat, lng] = pair.split(',').map(Number);
    if (!isNaN(lat) && !isNaN(lng)) addPin({lat, lng}, false);
  });
}
map.on('dblclick', function(e) {
  addPin(e.latlng);
  document.getElementById('sidebar').textContent = `Pin added at ${e.latlng.lat.toFixed(5)}, ${e.latlng.lng.toFixed(5)}`;
});

// Optional: Add a button to clear all pins
// Example: <button onclick="clearPins()">Clear Pins</button>

// --- Current Location ---
let currentLocationMarker = null;
map.locate({ setView: true, maxZoom: 16, watch: true });
map.on("locationfound", (e) => {
  if (currentLocationMarker) {
    currentLocationMarker.setLatLng(e.latlng);
    currentLocationMarker.bindPopup('Current Location').openPopup();
  } else {
    currentLocationMarker = L.marker(e.latlng).addTo(map).bindPopup('Current Location').openPopup();
  }
});

// --- Search Control ---
L.Control.geocoder().addTo(map);

// --- Route Drawing ---
let routeMode = false;
let routePoints = [];
let routingControl = null;
document.getElementById('routeBtn').onclick = function() {
  routeMode = !routeMode;
  routePoints = [];
  if (routingControl) {
    map.removeControl(routingControl);
    routingControl = null;
  }
  document.getElementById('sidebar').textContent = routeMode ? 'Route mode: Click two points on the map.' : 'Route mode off.';
  this.textContent = routeMode ? '❌ Cancel Route' : '🛣️ Route Mode';
};
map.on('click', function(e) {
  if (!routeMode) return;
  routePoints.push(e.latlng);
  if (routePoints.length === 2) {
    if (routingControl) map.removeControl(routingControl);
    routingControl = L.Routing.control({
      waypoints: routePoints,
      routeWhileDragging: false,
      show: false,
      addWaypoints: false,
      draggableWaypoints: false,
      createMarker: function(i, wp) {
        return L.marker(wp.latLng);
      }
    }).addTo(map);
    document.getElementById('sidebar').textContent = 'Route drawn. Click "Route Mode" to start again.';
    routeMode = false;
    document.getElementById('routeBtn').textContent = '🛣️ Route Mode';
    routePoints = [];
  } else {
    document.getElementById('sidebar').textContent = 'Route mode: Click the second point.';
  }
});

// --- Distance Measure ---
let startPoint = null;
let startMarker = null;
let endMarker = null;
map.on("click", (e) => {
  if (!startPoint) {
    startPoint = e.latlng;
    if (startMarker) { map.removeLayer(startMarker); }
    startMarker = L.marker(startPoint).addTo(map).bindPopup("Start Point").openPopup();
    document.getElementById('sidebar').textContent = `Start: ${startPoint.lat.toFixed(5)}, ${startPoint.lng.toFixed(5)}. Click another point to measure distance.`;
  } else {
    const endPoint = e.latlng;
    const distance = startPoint.distanceTo(endPoint) / 1000;
    if (endMarker) { map.removeLayer(endMarker); }
    endMarker = L.marker(endPoint).addTo(map).bindPopup(`End Point<br>Distance: ${distance.toFixed(2)} km`).openPopup();
    document.getElementById('sidebar').textContent = `Distance: ${distance.toFixed(2)} km`;
    startPoint = null;
    // Remove markers after showing distance for a short time
    setTimeout(() => {
      if (startMarker) { map.removeLayer(startMarker); startMarker = null; }
      if (endMarker) { map.removeLayer(endMarker); endMarker = null; }
    }, 3000);
  }
});

// --- Share Location ---
map.on("contextmenu", (e) => {
  const url = `https://www.openstreetmap.org/?mlat=${e.latlng.lat}&mlon=${e.latlng.lng}#map=16/${e.latlng.lat}/${e.latlng.lng}`;
  navigator.clipboard.writeText(url);
  alert("Location URL copied:\n" + url);
});
