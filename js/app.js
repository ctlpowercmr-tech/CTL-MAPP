// Gestion de l'interface utilisateur
document.addEventListener('DOMContentLoaded', function() {
    // Initialisation de la carte
    initMap();
    
    // Gestion du bouton de localisation
    const locateBtn = document.getElementById('locate-me');
    if (locateBtn) {
        locateBtn.addEventListener('click', locateUser);
    }
    
    // Gestion de la recherche
    const searchBtn = document.getElementById('search-btn');
    const searchInput = document.getElementById('search-input');
    
    if (searchBtn && searchInput) {
        searchBtn.addEventListener('click', performSearch);
        searchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                performSearch();
            }
        });
    }
    
    // Gestion du filtre
    const typeFilter = document.getElementById('type-filter');
    if (typeFilter) {
        typeFilter.addEventListener('change', filterDistributors);
    }
    
    // Gestion du bouton d'accès admin
    const adminAccessBtn = document.getElementById('admin-access-btn');
    const adminLoginModal = document.getElementById('admin-login-modal');
    const closeModal = document.querySelector('.close');
    const adminLoginForm = document.getElementById('admin-login-form');
    
    if (adminAccessBtn && adminLoginModal) {
        adminAccessBtn.addEventListener('click', function() {
            adminLoginModal.style.display = 'block';
        });
    }
    
    if (closeModal) {
        closeModal.addEventListener('click', function() {
            adminLoginModal.style.display = 'none';
        });
    }
    
    window.addEventListener('click', function(event) {
        if (event.target === adminLoginModal) {
            adminLoginModal.style.display = 'none';
        }
    });
    
    if (adminLoginForm) {
        adminLoginForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const username = document.getElementById('admin-username').value;
            const password = document.getElementById('admin-password').value;
            
            // Vérification simple des identifiants
            if (username === 'admin' && password === 'admin123') {
                window.location.href = 'admin.html';
            } else {
                alert('Identifiants incorrects. Utilisez admin / admin123 pour tester.');
            }
        });
    }
    
    // Charger les distributeurs depuis le stockage local
    loadDistributors();
});

// Fonction pour localiser l'utilisateur
function locateUser() {
    if (!navigator.geolocation) {
        alert('La géolocalisation n\'est pas supportée par votre navigateur.');
        return;
    }
    
    const locateBtn = document.getElementById('locate-me');
    const originalText = locateBtn.innerHTML;
    
    locateBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Localisation...';
    locateBtn.disabled = true;
    
    navigator.geolocation.getCurrentPosition(
        function(position) {
            const userLat = position.coords.latitude;
            const userLng = position.coords.longitude;
            
            // Centrer la carte sur la position de l'utilisateur
            map.setView([userLat, userLng], 15);
            
            // Ajouter un marqueur pour la position de l'utilisateur
            if (userMarker) {
                map.removeLayer(userMarker);
            }
            
            userMarker = L.marker([userLat, userLng], {
                icon: L.divIcon({
                    className: 'user-marker',
                    html: '<i class="fas fa-user" style="color: #e74c3c; font-size: 20px;"></i>',
                    iconSize: [20, 20],
                    iconAnchor: [10, 10]
                })
            }).addTo(map).bindPopup('Votre position').openPopup();
            
            // Mettre à jour les distances
            updateDistances(userLat, userLng);
            
            locateBtn.innerHTML = originalText;
            locateBtn.disabled = false;
        },
        function(error) {
            console.error('Erreur de géolocalisation:', error);
            alert('Impossible de récupérer votre position. Vérifiez les permissions de géolocalisation.');
            locateBtn.innerHTML = originalText;
            locateBtn.disabled = false;
        },
        {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 60000
        }
    );
}

// Fonction pour effectuer une recherche
function performSearch() {
    const searchInput = document.getElementById('search-input');
    const query = searchInput.value.trim();
    
    if (!query) return;
    
    // Utiliser l'API de géocodage de Leaflet (Nominatim)
    fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query + ', Douala, Cameroon')}`)
        .then(response => response.json())
        .then(data => {
            if (data && data.length > 0) {
                const result = data[0];
                const lat = parseFloat(result.lat);
                const lon = parseFloat(result.lon);
                
                map.setView([lat, lon], 15);
                
                // Ajouter un marqueur pour le résultat de recherche
                if (searchMarker) {
                    map.removeLayer(searchMarker);
                }
                
                searchMarker = L.marker([lat, lon], {
                    icon: L.divIcon({
                        className: 'search-marker',
                        html: '<i class="fas fa-search" style="color: #f39c12; font-size: 18px;"></i>',
                        iconSize: [18, 18],
                        iconAnchor: [9, 9]
                    })
                }).addTo(map).bindPopup(`Résultat: ${result.display_name}`).openPopup();
            } else {
                alert('Aucun résultat trouvé pour cette recherche.');
            }
        })
        .catch(error => {
            console.error('Erreur de recherche:', error);
            alert('Erreur lors de la recherche. Veuillez réessayer.');
        });
}

// Fonction pour filtrer les distributeurs
function filterDistributors() {
    const typeFilter = document.getElementById('type-filter');
    const selectedType = typeFilter.value;
    
    // Supprimer tous les marqueurs de distributeurs
    if (distributorMarkers) {
        distributorMarkers.forEach(marker => {
            map.removeLayer(marker);
        });
        distributorMarkers = [];
    }
    
    // Réafficher seulement les distributeurs du type sélectionné
    const filteredDistributors = selectedType === 'all' 
        ? distributors 
        : distributors.filter(dist => dist.type === selectedType);
    
    addDistributorsToMap(filteredDistributors);
}

// Fonction pour mettre à jour les distances
function updateDistances(userLat, userLng) {
    let closestDistributor = null;
    let minDistance = Infinity;
    
    distributors.forEach(distributor => {
        const distance = calculateDistance(
            userLat, userLng, 
            distributor.lat, distributor.lng
        );
        
        distributor.distance = distance;
        
        if (distance < minDistance) {
            minDistance = distance;
            closestDistributor = distributor;
        }
    });
    
    // Mettre à jour l'affichage des distances
    const distanceText = document.getElementById('distance-text');
    if (closestDistributor) {
        distanceText.innerHTML = `
            Distributeur le plus proche: <strong>${closestDistributor.name}</strong> 
            à <strong>${minDistance.toFixed(2)} km</strong>
        `;
    }
    
    // Trier les distributeurs par distance
    distributors.sort((a, b) => a.distance - b.distance);
}

// Fonction pour calculer la distance entre deux points (formule de Haversine)
function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Rayon de la Terre en km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
        Math.sin(dLat/2) * Math.sin(dLat/2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
        Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const distance = R * c;
    return distance;
}

// Fonction pour charger les distributeurs depuis le stockage local
function loadDistributors() {
    const storedDistributors = localStorage.getItem('ctl-map-distributors');
    
    if (storedDistributors) {
        distributors = JSON.parse(storedDistributors);
        addDistributorsToMap(distributors);
    } else {
        // Données par défaut pour la démonstration
        distributors = [
            {
                id: 1,
                name: "Distributeur Bonapp",
                type: "food",
                lat: 4.0511,
                lng: 9.7679,
                address: "Rue Joss, Douala",
                description: "Distributeur de snacks et boissons",
                images: []
            },
            {
                id: 2,
                name: "Distributeur Aquavie",
                type: "drink",
                lat: 4.0486,
                lng: 9.7043,
                address: "Avenue Charles de Gaulle, Douala",
                description: "Distributeur d'eau et boissons fraîches",
                images: []
            },
            {
                id: 3,
                name: "Distributeur TicketPlus",
                type: "ticket",
                lat: 4.0444,
                lng: 9.7013,
                address: "Boulevard de la Liberté, Douala",
                description: "Distributeur de tickets de bus",
                images: []
            }
        ];
        
        localStorage.setItem('ctl-map-distributors', JSON.stringify(distributors));
        addDistributorsToMap(distributors);
    }
}