// Variables globales pour la carte
let map;
let userMarker;
let searchMarker;
let distributorMarkers = [];
let distributors = [];

// Initialisation de la carte
function initMap() {
    // Centrer sur Douala
    map = L.map('map').setView([4.0511, 9.7679], 13);
    
    // Ajouter la couche de tuiles (OpenStreetMap)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);
    
    // Initialiser les tableaux
    distributorMarkers = [];
    distributors = [];
}

// Ajouter les distributeurs à la carte
function addDistributorsToMap(distributorsList) {
    // Supprimer les anciens marqueurs
    distributorMarkers.forEach(marker => {
        map.removeLayer(marker);
    });
    distributorMarkers = [];
    
    // Ajouter les nouveaux marqueurs
    distributorsList.forEach(distributor => {
        const marker = L.marker([distributor.lat, distributor.lng], {
            icon: L.divIcon({
                className: 'custom-marker',
                html: getMarkerIcon(distributor.type),
                iconSize: [30, 30],
                iconAnchor: [15, 15]
            })
        }).addTo(map);
        
        // Préparer le contenu du popup
        const popupContent = `
            <div class="distributor-popup">
                <h3>${distributor.name}</h3>
                <p><strong>Type:</strong> ${getTypeName(distributor.type)}</p>
                <p><strong>Adresse:</strong> ${distributor.address}</p>
                <p>${distributor.description}</p>
                ${distributor.images && distributor.images.length > 0 ? 
                    `<img src="${distributor.images[0]}" alt="${distributor.name}">` : ''}
                ${distributor.distance ? `<p><strong>Distance:</strong> ${distributor.distance.toFixed(2)} km</p>` : ''}
            </div>
        `;
        
        marker.bindPopup(popupContent);
        distributorMarkers.push(marker);
    });
}

// Obtenir l'icône du marqueur en fonction du type
function getMarkerIcon(type) {
    const icons = {
        food: '<i class="fas fa-utensils" style="color: white; font-size: 16px; line-height: 30px;"></i>',
        drink: '<i class="fas fa-wine-bottle" style="color: white; font-size: 16px; line-height: 30px;"></i>',
        ticket: '<i class="fas fa-ticket-alt" style="color: white; font-size: 16px; line-height: 30px;"></i>',
        other: '<i class="fas fa-shopping-cart" style="color: white; font-size: 16px; line-height: 30px;"></i>'
    };
    
    return icons[type] || icons.other;
}

// Obtenir le nom du type en français
function getTypeName(type) {
    const typeNames = {
        food: 'Distributeur nourriture',
        drink: 'Distributeur boissons',
        ticket: 'Distributeur tickets',
        other: 'Autre'
    };
    
    return typeNames[type] || typeNames.other;
}