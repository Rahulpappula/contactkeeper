// script.js

// Simple hash function for passwords
async function hashPassword(password) {
    const encoder = new TextEncoder();
    const data = encoder.encode(password);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// Check if user is logged in
function checkLogin() {
    const loggedInUser = localStorage.getItem('loggedInUser');
    const currentPage = window.location.pathname;
    
    // Pages that require login
    const protectedPages = ['index.html', 'about.html', 'contact.html'];
    const isProtectedPage = protectedPages.some(page => currentPage.includes(page));
    
    if (!loggedInUser && isProtectedPage) {
        window.location.href = 'login.html';
    } else if (loggedInUser && currentPage.includes('login.html')) {
        window.location.href = 'index.html';
    }
}

// Dark mode toggle
function toggleTheme() {
    const body = document.body;
    const toggleBtn = document.getElementById('themeToggle');
    body.classList.toggle('dark-mode');
    toggleBtn.textContent = body.classList.contains('dark-mode') ? '☀️' : '🌙';
    localStorage.setItem('theme', body.classList.contains('dark-mode') ? 'dark' : 'light');
}

// Load theme
function loadTheme() {
    const theme = localStorage.getItem('theme');
    if (theme === 'dark') {
        document.body.classList.add('dark-mode');
        document.getElementById('themeToggle').textContent = '☀️';
    }
}

// Convert image to base64
function imageToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

// Get current location
function getCurrentLocation() {
    return new Promise((resolve, reject) => {
        if (!navigator.geolocation) {
            reject(new Error('Geolocation is not supported by this browser.'));
            return;
        }

        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords;
                resolve(`${latitude},${longitude}`);
            },
            (error) => {
                reject(error);
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 300000
            }
        );
    });
}

// Open location in Google Maps
function openInMaps(destination, contactIndex) {
    const contacts = JSON.parse(localStorage.getItem('contacts') || '[]');
    const contact = contacts[contactIndex];
    
    if (!contact) {
        alert('Contact not found.');
        return;
    }

    // Use address first, then location coordinates
    let searchQuery = '';
    if (contact.address && contact.address.trim()) {
        searchQuery = contact.address.trim();
    } else if (contact.location && contact.location.trim()) {
        searchQuery = contact.location.trim();
    } else {
        alert('No address or location data available for this contact.');
        return;
    }

    // Try to get current location for routing
    getCurrentLocation().then(currentLocation => {
        // Open Google Maps with directions from current location to destination
        const mapsUrl = `https://www.google.com/maps/dir/${currentLocation}/${encodeURIComponent(searchQuery)}`;
        window.open(mapsUrl, '_blank');
    }).catch(error => {
        console.warn('Could not get current location:', error);
        // Fallback: just show the destination location
        const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(searchQuery)}`;
        window.open(mapsUrl, '_blank');
    });
}

// Save address to Google Maps (opens in edit mode)
function saveToMaps(contactIndex) {
    const contacts = JSON.parse(localStorage.getItem('contacts') || '[]');
    const contact = contacts[contactIndex];
    
    if (!contact || !contact.address) {
        alert('No address available to save to Google Maps.');
        return;
    }

    // Open Google Maps in a way that allows saving the location
    const mapsUrl = `https://www.google.com/maps/place/${encodeURIComponent(contact.address)}`;
    window.open(mapsUrl, '_blank');
    
    alert('Google Maps opened. You can save this location to your Google Maps by clicking the "Save" button.');
}

// Login form
if (document.getElementById('loginForm')) {
    document.getElementById('loginForm').addEventListener('submit', async function(e) {
        e.preventDefault();
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;
        const hashedPassword = await hashPassword(password);
        
        const users = JSON.parse(localStorage.getItem('users') || '[]');
        const user = users.find(u => u.username === username && u.password === hashedPassword);
        
        if (user) {
            localStorage.setItem('loggedInUser', username);
            window.location.href = 'index.html';
        } else {
            alert('Invalid credentials');
        }
    });

    // Register
    document.getElementById('registerLink').addEventListener('click', function() {
        document.getElementById('registerForm').style.display = 'block';
    });

    document.getElementById('registerBtn').addEventListener('click', async function() {
        const username = document.getElementById('regUsername').value;
        const password = document.getElementById('regPassword').value;
        if (!username || !password) return;
        
        const users = JSON.parse(localStorage.getItem('users') || '[]');
        if (users.find(u => u.username === username)) {
            alert('Username already exists');
            return;
        }
        
        const hashedPassword = await hashPassword(password);
        users.push({username, password: hashedPassword});
        localStorage.setItem('users', JSON.stringify(users));
        alert('Registered successfully');
        document.getElementById('registerForm').style.display = 'none';
    });

    // Google Sync placeholder
    document.getElementById('googleSync').addEventListener('click', function() {
        alert('Google sync requires backend integration. This is a placeholder.');
    });
}

// Main page functionality
if (document.getElementById('contactForm')) {
    // Load contacts
    function loadContacts() {
        const contacts = JSON.parse(localStorage.getItem('contacts') || '[]');
        const searchTerm = document.getElementById('searchBar').value.toLowerCase();
        const filteredContacts = contacts.filter(c => 
            c.name.toLowerCase().includes(searchTerm) || 
            c.mobile.includes(searchTerm)
        );
        
        const contactsList = document.getElementById('contacts');
        contactsList.innerHTML = '';
        filteredContacts.forEach((contact, index) => {
            const li = document.createElement('li');
            const hasAddress = contact.address && contact.address.trim();
            const hasLocation = contact.location && contact.location.trim();
            
            li.innerHTML = `
                ${contact.image ? `<img src="${contact.image}" alt="Contact" class="contact-image">` : ''}
                <div>
                    <strong>${contact.name}</strong><br>
                    Mobile: ${contact.mobile}<br>
                    Address: ${contact.address || 'Not provided'}<br>
                    ${hasLocation ? `GPS: ${contact.location}` : ''}
                </div>
                <div class="contact-actions">
                    ${hasAddress ? `<button onclick="openInMaps('${contact.address}', ${index})">🗺️ View in Maps</button>` : ''}
                    ${hasAddress && !hasLocation ? `<button onclick="saveToMaps(${index})">💾 Save to Maps</button>` : ''}
                    <button onclick="deleteContact(${index})">Delete</button>
                </div>
            `;
            contactsList.appendChild(li);
        });
        
        // Update contact count
        if (document.getElementById('totalContacts')) {
            document.getElementById('totalContacts').textContent = contacts.length;
        }
    }

    // Add contact
    document.getElementById('contactForm').addEventListener('submit', async function(e) {
        e.preventDefault();
        const name = document.getElementById('name').value;
        const mobile = document.getElementById('mobile').value;
        const address = document.getElementById('address').value;
        const location = document.getElementById('location').value;
        const imageFile = document.getElementById('image').files[0];
        
        let image = null;
        if (imageFile) {
            image = await imageToBase64(imageFile);
        }
        
        const contacts = JSON.parse(localStorage.getItem('contacts') || '[]');
        contacts.push({name, mobile, address, location, image});
        localStorage.setItem('contacts', JSON.stringify(contacts));
        
        document.getElementById('contactForm').reset();
        loadContacts();
    });

    // Get location button
    document.getElementById('getLocationBtn').addEventListener('click', async function() {
        try {
            const locationCoords = await getCurrentLocation();
            document.getElementById('location').value = locationCoords;
            alert('Location captured! You can now save the contact.');
        } catch (error) {
            alert('Unable to get your location. Please make sure location services are enabled and try again.');
            console.error('Location error:', error);
        }
    });

    // Search
    document.getElementById('searchBar').addEventListener('input', loadContacts);

    // Delete contact
    window.deleteContact = function(index) {
        const contacts = JSON.parse(localStorage.getItem('contacts') || '[]');
        contacts.splice(index, 1);
        localStorage.setItem('contacts', JSON.stringify(contacts));
        loadContacts();
    };

    // Logout
    const logoutBtn = document.getElementById('logoutBtn') || document.getElementById('logoutLink');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function() {
            localStorage.removeItem('loggedInUser');
            window.location.href = 'login.html';
        });
    }

    // Google Sync placeholder
    const googleSyncBtn = document.getElementById('googleSync');
    if (googleSyncBtn) {
        googleSyncBtn.addEventListener('click', function() {
            alert('Google sync requires backend integration. This is a placeholder.');
        });
    }

    // Initial load
    loadContacts();
}

// Contact form functionality
if (document.getElementById('messageForm')) {
    document.getElementById('messageForm').addEventListener('submit', function(e) {
        e.preventDefault();
        const name = document.getElementById('contactName').value;
        const email = document.getElementById('contactEmail').value;
        const subject = document.getElementById('contactSubject').value;
        const message = document.getElementById('contactMessage').value;
        
        // In a real application, this would send the message to a server
        alert(`Thank you for your message, ${name}! We'll get back to you soon.`);
        document.getElementById('messageForm').reset();
    });
    
    // Logout for contact page
    const logoutLink = document.getElementById('logoutLink');
    if (logoutLink) {
        logoutLink.addEventListener('click', function() {
            localStorage.removeItem('loggedInUser');
            window.location.href = 'login.html';
        });
    }
}

// About page logout
if (window.location.pathname.includes('about.html')) {
    const logoutLink = document.getElementById('logoutLink');
    if (logoutLink) {
        logoutLink.addEventListener('click', function() {
            localStorage.removeItem('loggedInUser');
            window.location.href = 'login.html';
        });
    }
}

// Theme toggle
if (document.getElementById('themeToggle')) {
    document.getElementById('themeToggle').addEventListener('click', toggleTheme);
}

// Mobile menu toggle
function initMobileMenu() {
    const mobileMenuToggle = document.getElementById('mobileMenuToggle');
    const navMenu = document.getElementById('navMenu');

    if (mobileMenuToggle && navMenu) {
        mobileMenuToggle.addEventListener('click', function() {
            navMenu.classList.toggle('active');
            mobileMenuToggle.textContent = navMenu.classList.contains('active') ? '✕' : '☰';
        });

        // Close menu when clicking outside
        document.addEventListener('click', function(event) {
            if (!mobileMenuToggle.contains(event.target) && !navMenu.contains(event.target)) {
                navMenu.classList.remove('active');
                mobileMenuToggle.textContent = '☰';
            }
        });

        // Close menu when clicking a link
        navMenu.addEventListener('click', function(event) {
            if (event.target.tagName === 'A' || event.target.id === 'logoutLink') {
                navMenu.classList.remove('active');
                mobileMenuToggle.textContent = '☰';
            }
        });
    }
}

window.addEventListener('DOMContentLoaded', function() {
    loadTheme();
    checkLogin();
    initMobileMenu();
});