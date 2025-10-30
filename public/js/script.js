const socket = io();

let username = null;

// Modal handling
const modal = document.getElementById("nameModal");
const joinBtn = document.getElementById("joinBtn");
const usernameInput = document.getElementById("usernameInput");

joinBtn.addEventListener("click", () => {
  const name = usernameInput.value.trim();
  if (name) {
    username = name;
    modal.style.display = "none";
    socket.emit("join", { name });
    startLocationTracking();
  }
});

function startLocationTracking() {
  if (navigator.geolocation) {
    navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        socket.emit("send-location", { latitude, longitude });
      },
      (error) => {
        console.error(error);
      },
      {
        enableHighAccuracy: true,
        timeout: 5000,
        maximumAge: 0,
      }
    );
  }
}

// Initialize Map
const map = L.map("map").setView([0, 0], 10);

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: "OpenStreetMap",
}).addTo(map);

const markers = {};
const trails = {}; // To store each user's movement path (polyline)

// When receiving location updates
socket.on("receive-location", (data) => {
  const { id, name, color, latitude, longitude } = data;

  // Create or update trail
  if (!trails[id]) {
    trails[id] = L.polyline([], { color: color, weight: 4 }).addTo(map);
  }
  trails[id].addLatLng([latitude, longitude]);

  // Create or update marker
  if (markers[id]) {
    markers[id].setLatLng([latitude, longitude]);
  } else {
    const customIcon = L.divIcon({
      className: "custom-marker",
      html: `
        <div class="marker-label" style="background:${color}">
          ${name}
        </div>
        <div class="marker-dot" style="background:${color}"></div>
      `,
      iconSize: [80, 30],
      iconAnchor: [40, 30],
    });

    markers[id] = L.marker([latitude, longitude], { icon: customIcon }).addTo(map);
  }

  // Center map on current user's location only
  if (socket.id === id) {
    map.setView([latitude, longitude], 15);
  }
});

// Remove disconnected user’s marker and trail
socket.on("user-disconnected", (id) => {
  if (markers[id]) {
    map.removeLayer(markers[id]);
    delete markers[id];
  }
  if (trails[id]) {
    map.removeLayer(trails[id]);
    delete trails[id];
  }
});
