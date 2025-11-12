// Variables globales pour l'admin
let currentEditingId = null;
let distributors = [];
let siteSettings = {};

// Initialisation de l'interface admin
document.addEventListener('DOMContentLoaded', function() {
    // Charger les données
    loadDistributors();
    loadSiteSettings();
    
    // Gestion des onglets
    const tabLinks = document.querySelectorAll('.sidebar-menu a');
    tabLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            
            // Mettre à jour l'onglet actif
            tabLinks.forEach(l => l.classList.remove('active'));
            this.classList.add('active');
            
            // Afficher le contenu correspondant
            const tabId = this.getAttribute('data-tab');
            showTab(tabId);
        });
    });
    
    // Gestion du formulaire de distributeur
    const distributorForm = document.getElementById('distributor-form');
    if (distributorForm) {
        distributorForm.addEventListener('submit', saveDistributor);
    }
    
    // Gestion des boutons
    const addDistributorBtn = document.getElementById('add-distributor-btn');
    if (addDistributorBtn) {
        addDistributorBtn.addEventListener('click', showDistributorForm);
    }
    
    const cancelDistributorBtn = document.getElementById('cancel-distributor');
    if (cancelDistributorBtn) {
        cancelDistributorBtn.addEventListener('click', cancelDistributorForm);
    }
    
    // Gestion de la recherche admin
    const adminSearch = document.getElementById('admin-search');
    if (adminSearch) {
        adminSearch.addEventListener('input', filterDistributorsAdmin);
    }
    
    // Gestion des paramètres du site
    const siteSettingsForm = document.getElementById('site-settings-form');
    if (siteSettingsForm) {
        siteSettingsForm.addEventListener('submit', saveSiteSettings);
    }
    
    // Gestion de la déconnexion
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function() {
            if (confirm('Êtes-vous sûr de vouloir vous déconnecter ?')) {
                window.location.href = 'index.html';
            }
        });
    }
    
    // Initialiser les graphiques
    initCharts();
    
    // Mettre à jour les statistiques
    updateStats();
});

// Afficher un onglet spécifique
function showTab(tabId) {
    const tabContents = document.querySelectorAll('.tab-content');
    tabContents.forEach(content => {
        content.classList.remove('active');
    });
    
    const activeTab = document.getElementById(tabId);
    if (activeTab) {
        activeTab.classList.add('active');
    }
}

// Charger les distributeurs depuis le stockage local
function loadDistributors() {
    const storedDistributors = localStorage.getItem('ctl-map-distributors');
    
    if (storedDistributors) {
        distributors = JSON.parse(storedDistributors);
        renderDistributorsTable();
    } else {
        distributors = [];
    }
}

// Charger les paramètres du site depuis le stockage local
function loadSiteSettings() {
    const storedSettings = localStorage.getItem('ctl-map-settings');
    
    if (storedSettings) {
        siteSettings = JSON.parse(storedSettings);
        
        // Remplir le formulaire avec les paramètres existants
        document.getElementById('site-title').value = siteSettings.title || 'CTL-MAP';
        document.getElementById('site-description').value = siteSettings.description || 'Localisation de distributeurs automatiques';
        document.getElementById('contact-email').value = siteSettings.contactEmail || 'contact@ctl-map.cm';
        document.getElementById('contact-phone').value = siteSettings.contactPhone || '+237 6XX XXX XXX';
    } else {
        // Paramètres par défaut
        siteSettings = {
            title: 'CTL-MAP',
            description: 'Localisation de distributeurs automatiques',
            contactEmail: 'contact@ctl-map.cm',
            contactPhone: '+237 6XX XXX XXX'
        };
        
        localStorage.setItem('ctl-map-settings', JSON.stringify(siteSettings));
    }
}

// Afficher le formulaire de distributeur
function showDistributorForm() {
    const formContainer = document.getElementById('distributor-form-container');
    const formTitle = document.getElementById('form-title');
    
    formTitle.textContent = 'Ajouter un distributeur';
    formContainer.style.display = 'block';
    
    // Réinitialiser le formulaire
    document.getElementById('distributor-form').reset();
    document.getElementById('distributor-id').value = '';
    document.getElementById('image-preview').innerHTML = '';
    
    currentEditingId = null;
    
    // Faire défiler jusqu'au formulaire
    formContainer.scrollIntoView({ behavior: 'smooth' });
}

// Annuler l'édition/ajout de distributeur
function cancelDistributorForm() {
    const formContainer = document.getElementById('distributor-form-container');
    formContainer.style.display = 'none';
    currentEditingId = null;
}

// Sauvegarder un distributeur
function saveDistributor(e) {
    e.preventDefault();
    
    const distributorId = document.getElementById('distributor-id').value;
    const name = document.getElementById('distributor-name').value;
    const type = document.getElementById('distributor-type').value;
    const lat = parseFloat(document.getElementById('distributor-lat').value);
    const lng = parseFloat(document.getElementById('distributor-lng').value);
    const address = document.getElementById('distributor-address').value;
    const description = document.getElementById('distributor-description').value;
    
    // Gérer les images (simulation pour l'exemple)
    const imageFiles = document.getElementById('distributor-images').files;
    const images = [];
    
    // Dans une implémentation réelle, vous uploaderiez les images vers un serveur
    for (let i = 0; i < imageFiles.length; i++) {
        if (i >= 3) break; // Maximum 3 images
        const reader = new FileReader();
        reader.onload = function(e) {
            images.push(e.target.result);
        };
        reader.readAsDataURL(imageFiles[i]);
    }
    
    const distributorData = {
        id: distributorId ? parseInt(distributorId) : Date.now(),
        name,
        type,
        lat,
        lng,
        address,
        description,
        images
    };
    
    if (distributorId) {
        // Modifier un distributeur existant
        const index = distributors.findIndex(d => d.id === parseInt(distributorId));
        if (index !== -1) {
            // Conserver les images existantes si aucune nouvelle image n'est ajoutée
            if (images.length === 0) {
                distributorData.images = distributors[index].images;
            }
            distributors[index] = distributorData;
        }
    } else {
        // Ajouter un nouveau distributeur
        distributors.push(distributorData);
    }
    
    // Sauvegarder dans le stockage local
    localStorage.setItem('ctl-map-distributors', JSON.stringify(distributors));
    
    // Mettre à jour l'interface
    renderDistributorsTable();
    cancelDistributorForm();
    
    // Mettre à jour les statistiques
    updateStats();
    
    alert(`Distributeur ${distributorId ? 'modifié' : 'ajouté'} avec succès!`);
}

// Rendre le tableau des distributeurs
function renderDistributorsTable() {
    const tableBody = document.getElementById('distributors-table-body');
    
    if (!tableBody) return;
    
    tableBody.innerHTML = '';
    
    distributors.forEach(distributor => {
        const row = document.createElement('tr');
        
        row.innerHTML = `
            <td>${distributor.name}</td>
            <td>${getTypeName(distributor.type)}</td>
            <td>${distributor.address}</td>
            <td class="action-buttons">
                <button class="btn-edit" onclick="editDistributor(${distributor.id})">
                    <i class="fas fa-edit"></i> Modifier
                </button>
                <button class="btn-delete" onclick="deleteDistributor(${distributor.id})">
                    <i class="fas fa-trash"></i> Supprimer
                </button>
            </td>
        `;
        
        tableBody.appendChild(row);
    });
}

// Modifier un distributeur
function editDistributor(id) {
    const distributor = distributors.find(d => d.id === id);
    
    if (!distributor) return;
    
    const formContainer = document.getElementById('distributor-form-container');
    const formTitle = document.getElementById('form-title');
    
    formTitle.textContent = 'Modifier le distributeur';
    formContainer.style.display = 'block';
    
    // Remplir le formulaire avec les données du distributeur
    document.getElementById('distributor-id').value = distributor.id;
    document.getElementById('distributor-name').value = distributor.name;
    document.getElementById('distributor-type').value = distributor.type;
    document.getElementById('distributor-lat').value = distributor.lat;
    document.getElementById('distributor-lng').value = distributor.lng;
    document.getElementById('distributor-address').value = distributor.address;
    document.getElementById('distributor-description').value = distributor.description || '';
    
    // Afficher les images existantes
    const imagePreview = document.getElementById('image-preview');
    imagePreview.innerHTML = '';
    
    if (distributor.images && distributor.images.length > 0) {
        distributor.images.forEach(image => {
            const img = document.createElement('img');
            img.src = image;
            img.alt = 'Image du distributeur';
            imagePreview.appendChild(img);
        });
    }
    
    currentEditingId = id;
    
    // Faire défiler jusqu'au formulaire
    formContainer.scrollIntoView({ behavior: 'smooth' });
}

// Supprimer un distributeur
function deleteDistributor(id) {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce distributeur ?')) {
        return;
    }
    
    distributors = distributors.filter(d => d.id !== id);
    localStorage.setItem('ctl-map-distributors', JSON.stringify(distributors));
    
    renderDistributorsTable();
    updateStats();
    
    alert('Distributeur supprimé avec succès!');
}

// Filtrer les distributeurs dans l'admin
function filterDistributorsAdmin() {
    const searchTerm = document.getElementById('admin-search').value.toLowerCase();
    const tableBody = document.getElementById('distributors-table-body');
    
    if (!tableBody) return;
    
    tableBody.innerHTML = '';
    
    const filteredDistributors = distributors.filter(distributor => 
        distributor.name.toLowerCase().includes(searchTerm) ||
        distributor.address.toLowerCase().includes(searchTerm) ||
        distributor.type.toLowerCase().includes(searchTerm)
    );
    
    filteredDistributors.forEach(distributor => {
        const row = document.createElement('tr');
        
        row.innerHTML = `
            <td>${distributor.name}</td>
            <td>${getTypeName(distributor.type)}</td>
            <td>${distributor.address}</td>
            <td class="action-buttons">
                <button class="btn-edit" onclick="editDistributor(${distributor.id})">
                    <i class="fas fa-edit"></i> Modifier
                </button>
                <button class="btn-delete" onclick="deleteDistributor(${distributor.id})">
                    <i class="fas fa-trash"></i> Supprimer
                </button>
            </td>
        `;
        
        tableBody.appendChild(row);
    });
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

// Sauvegarder les paramètres du site
function saveSiteSettings(e) {
    e.preventDefault();
    
    siteSettings = {
        title: document.getElementById('site-title').value,
        description: document.getElementById('site-description').value,
        contactEmail: document.getElementById('contact-email').value,
        contactPhone: document.getElementById('contact-phone').value
    };
    
    localStorage.setItem('ctl-map-settings', JSON.stringify(siteSettings));
    
    alert('Paramètres enregistrés avec succès!');
}

// Mettre à jour les statistiques
function updateStats() {
    document.getElementById('total-distributors').textContent = distributors.length;
    
    // Simuler des données pour la démonstration
    document.getElementById('today-users').textContent = Math.floor(Math.random() * 100) + 50;
    document.getElementById('today-searches').textContent = Math.floor(Math.random() * 200) + 100;
    document.getElementById('month-distributors').textContent = Math.floor(Math.random() * 20) + 5;
    
    // Mettre à jour la liste d'activité récente
    const activityList = document.getElementById('recent-activity-list');
    if (activityList) {
        activityList.innerHTML = `
            <li><i class="fas fa-plus-circle" style="color: #2ecc71;"></i> Nouveau distributeur ajouté: "Distributeur Central"</li>
            <li><i class="fas fa-edit" style="color: #f39c12;"></i> Distributeur "Bonapp" modifié</li>
            <li><i class="fas fa-user" style="color: #3498db;"></i> 15 nouveaux utilisateurs aujourd'hui</li>
            <li><i class="fas fa-search" style="color: #9b59b6;"></i> 42 recherches effectuées cette heure</li>
        `;
    }
}

// Initialiser les graphiques
function initCharts() {
    // Graphique d'utilisation par jour
    const usageCtx = document.getElementById('usage-chart');
    if (usageCtx) {
        new Chart(usageCtx, {
            type: 'bar',
            data: {
                labels: ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'],
                datasets: [{
                    label: 'Utilisateurs',
                    data: [65, 59, 80, 81, 56, 55, 40],
                    backgroundColor: 'rgba(52, 152, 219, 0.7)',
                    borderColor: 'rgba(52, 152, 219, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                scales: {
                    y: {
                        beginAtZero: true
                    }
                }
            }
        });
    }
    
    // Graphique des types de distributeurs
    const typeCtx = document.getElementById('type-chart');
    if (typeCtx) {
        new Chart(typeCtx, {
            type: 'doughnut',
            data: {
                labels: ['Nourriture', 'Boissons', 'Tickets', 'Autres'],
                datasets: [{
                    data: [40, 30, 20, 10],
                    backgroundColor: [
                        'rgba(46, 204, 113, 0.7)',
                        'rgba(52, 152, 219, 0.7)',
                        'rgba(155, 89, 182, 0.7)',
                        'rgba(241, 196, 15, 0.7)'
                    ],
                    borderColor: [
                        'rgba(46, 204, 113, 1)',
                        'rgba(52, 152, 219, 1)',
                        'rgba(155, 89, 182, 1)',
                        'rgba(241, 196, 15, 1)'
                    ],
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true
            }
        });
    }
}