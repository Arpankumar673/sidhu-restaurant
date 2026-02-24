/* =============================================
   API Configuration & Shared App State
   ============================================= */

const CONFIG = {
    API_BASE: 'http://localhost:5000/api/v1',
    RAZORPAY_KEY: 'rzp_test_your_key_id',
    RESTAURANT: {
        name: 'Sidhu Punjabi Restaurant',
        phone: '+91 98765 43210',
        email: 'hello@sidhupunjabi.com',
        address: 'Plot 12, Sector 17, Chandigarh, Punjab - 160017',
        gst: '03AAACS1234A1Z5',
        currency: '₹'
    }
};

// ======= Token / Auth Helpers =======
const Auth = {
    getToken: () => localStorage.getItem('spr_token'),
    getUser: () => { try { return JSON.parse(localStorage.getItem('spr_user')); } catch { return null; } },
    setAuth: (token, user) => { localStorage.setItem('spr_token', token); localStorage.setItem('spr_user', JSON.stringify(user)); },
    clearAuth: () => { localStorage.removeItem('spr_token'); localStorage.removeItem('spr_user'); },
    isLoggedIn: () => !!localStorage.getItem('spr_token'),
    hasRole: (role) => Auth.getUser()?.role === role,
    isAdmin: () => Auth.hasRole('admin'),
    isKitchen: () => Auth.hasRole('kitchen'),
    isDelivery: () => Auth.hasRole('delivery'),
};

// ======= API Fetch Wrapper =======
const API = {
    async request(endpoint, options = {}) {
        const token = Auth.getToken();
        const config = {
            headers: {
                'Content-Type': 'application/json',
                ...(token && { Authorization: `Bearer ${token}` }),
                ...options.headers
            },
            ...options
        };
        try {
            const res = await fetch(`${CONFIG.API_BASE}${endpoint}`, config);
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || `HTTP ${res.status}`);
            return data;
        } catch (err) {
            throw err;
        }
    },
    get: (endpoint, params = {}) => {
        const qs = new URLSearchParams(params).toString();
        return API.request(`${endpoint}${qs ? '?' + qs : ''}`);
    },
    post: (endpoint, body) => API.request(endpoint, { method: 'POST', body: JSON.stringify(body) }),
    put: (endpoint, body) => API.request(endpoint, { method: 'PUT', body: JSON.stringify(body) }),
    patch: (endpoint, body) => API.request(endpoint, { method: 'PATCH', body: JSON.stringify(body) }),
    delete: (endpoint) => API.request(endpoint, { method: 'DELETE' }),
};

// ======= Cart State =======
const Cart = {
    getItems: () => { try { return JSON.parse(localStorage.getItem('spr_cart')) || []; } catch { return []; } },
    saveItems: (items) => localStorage.setItem('spr_cart', JSON.stringify(items)),
    clear: () => localStorage.removeItem('spr_cart'),

    add(item) {
        const items = Cart.getItems();
        const existing = items.find(i => i.id === item.id);
        if (existing) {
            existing.quantity += (item.quantity || 1);
        } else {
            items.push({ ...item, quantity: item.quantity || 1 });
        }
        Cart.saveItems(items);
        Cart.updateBadge();
        Cart.onUpdate();
        Toast.show(`🍛 ${item.name} added to cart!`, 'success');
    },

    remove(itemId) {
        const items = Cart.getItems().filter(i => i.id !== itemId);
        Cart.saveItems(items);
        Cart.updateBadge();
        Cart.onUpdate();
    },

    updateQty(itemId, qty) {
        const items = Cart.getItems();
        const item = items.find(i => i.id === itemId);
        if (item) {
            if (qty <= 0) return Cart.remove(itemId);
            item.quantity = qty;
            Cart.saveItems(items);
            Cart.updateBadge();
            Cart.onUpdate();
        }
    },

    getCount: () => Cart.getItems().reduce((sum, i) => sum + i.quantity, 0),
    getSubtotal: () => Cart.getItems().reduce((sum, i) => sum + (i.price * i.quantity), 0),
    getTax: function () { return Math.round(Cart.getSubtotal() * 0.05); },
    getDeliveryFee: function (type = 'delivery') { return type === 'delivery' && Cart.getSubtotal() < 500 ? 40 : 0; },
    getTotal: function (type = 'delivery') { return Cart.getSubtotal() + Cart.getTax() + Cart.getDeliveryFee(type); },

    updateBadge() {
        const badges = document.querySelectorAll('.cart-badge');
        const count = Cart.getCount();
        badges.forEach(b => { b.textContent = count; b.style.display = count > 0 ? 'flex' : 'none'; });
    },

    // Callback for UI updates
    onUpdate: () => {
        const event = new CustomEvent('cartUpdated');
        document.dispatchEvent(event);
    }
};

// ======= Toast Notifications =======
const Toast = {
    show(message, type = 'info', duration = 3000) {
        let container = document.getElementById('toast-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'toast-container';
            container.className = 'toast-container';
            document.body.appendChild(container);
        }
        const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `<span class="toast-icon">${icons[type] || '📢'}</span><span class="toast-msg">${message}</span>`;
        container.appendChild(toast);
        setTimeout(() => { toast.style.opacity = '0'; setTimeout(() => toast.remove(), 300); }, duration);
    }
};

// ======= Custom Cursor =======
function initCursor() {
    if (window.matchMedia('(pointer: coarse)').matches) return; // Skip on touch devices
    const cursor = document.createElement('div');
    cursor.className = 'cursor';
    const dot = document.createElement('div');
    dot.className = 'cursor-dot';
    document.body.appendChild(cursor);
    document.body.appendChild(dot);

    document.addEventListener('mousemove', (e) => {
        cursor.style.left = e.clientX + 'px';
        cursor.style.top = e.clientY + 'px';
        dot.style.left = e.clientX + 'px';
        dot.style.top = e.clientY + 'px';
    });

    document.addEventListener('mousedown', () => cursor.style.transform = 'translate(-50%, -50%) scale(0.8)');
    document.addEventListener('mouseup', () => cursor.style.transform = 'translate(-50%, -50%) scale(1)');

    document.querySelectorAll('a, button, .food-card, [role="button"]').forEach(el => {
        el.addEventListener('mouseenter', () => { cursor.style.transform = 'translate(-50%, -50%) scale(1.5)'; cursor.style.background = 'rgba(212,175,55,0.2)'; });
        el.addEventListener('mouseleave', () => { cursor.style.transform = 'translate(-50%, -50%) scale(1)'; cursor.style.background = 'transparent'; });
    });
}

// ======= Navbar Scroll =======
function initNavbar() {
    const navbar = document.querySelector('.navbar');
    if (!navbar) return;
    const onScroll = () => navbar.classList.toggle('scrolled', window.scrollY > 50);
    window.addEventListener('scroll', onScroll, { passive: true });

    // Mobile menu
    const hamburger = document.querySelector('.hamburger');
    const navLinks = document.querySelector('.nav-links');
    if (hamburger && navLinks) {
        hamburger.addEventListener('click', () => {
            hamburger.classList.toggle('active');
            navLinks.classList.toggle('open');
        });
    }

    // User dropdown
    const userBtn = document.querySelector('.nav-user-btn');
    const dropdown = document.querySelector('.user-dropdown');
    if (userBtn && dropdown) {
        userBtn.addEventListener('click', (e) => { e.stopPropagation(); dropdown.classList.toggle('active'); });
        document.addEventListener('click', () => dropdown.classList.remove('active'));
    }

    // Active link
    const path = window.location.pathname;
    const currentPage = path.split('/').pop() || 'index.html';
    document.querySelectorAll('.nav-links a').forEach(a => {
        const href = a.getAttribute('href');
        if (href === currentPage || (path.endsWith('/') && href === 'index.html')) {
            a.classList.add('active');
        } else if (href && href.endsWith(currentPage) && currentPage !== 'index.html') {
            a.classList.add('active');
        }
    });

    // Update user state
    updateNavUserState();
}

function updateNavUserState() {
    const user = Auth.getUser();
    const loginBtn = document.getElementById('nav-login-btn');
    const userArea = document.getElementById('nav-user-area');
    const userInitial = document.getElementById('nav-user-initial');
    const userNameEl = document.getElementById('nav-user-name');

    if (user && Auth.isLoggedIn()) {
        if (loginBtn) loginBtn.style.display = 'none';
        if (userArea) userArea.style.display = 'flex';
        if (userInitial) userInitial.textContent = user.name?.charAt(0).toUpperCase() || 'U';
        if (userNameEl) userNameEl.textContent = user.name;

        // Show role-based links if they exist in the current page
        const adminLink = document.getElementById('admin-link');
        const kitchenLink = document.getElementById('kitchen-link');
        const deliveryLink = document.getElementById('delivery-link');
        if (adminLink && user.role === 'admin') adminLink.style.display = 'flex';
        if (kitchenLink && user.role === 'kitchen') kitchenLink.style.display = 'flex';
        if (deliveryLink && user.role === 'delivery') deliveryLink.style.display = 'flex';
    } else {
        if (loginBtn) loginBtn.style.display = 'flex';
        if (userArea) userArea.style.display = 'none';
    }
}

// ======= Scroll Animations =======
function initScrollAnimations() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry, i) => {
            if (entry.isIntersecting) {
                entry.target.style.animationDelay = `${i * 0.1}s`;
                entry.target.classList.add('visible');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.15 });
    document.querySelectorAll('.fade-in').forEach(el => observer.observe(el));
}

// ======= Page Loader =======
function initLoader() {
    const loader = document.getElementById('page-loader');
    if (!loader) return;
    window.addEventListener('load', () => {
        setTimeout(() => loader.classList.add('hidden'), 500);
    });
}

// ======= Cart Sidebar =======
function initCartSidebar() {
    const overlay = document.getElementById('cart-overlay');
    const sidebar = document.getElementById('cart-sidebar');
    const closeBtn = document.getElementById('cart-close');
    const cartBtns = document.querySelectorAll('.open-cart-btn, .nav-cart-btn');

    if (!sidebar) return;

    function openCart() { overlay?.classList.add('active'); sidebar.classList.add('active'); renderCartItems(); }
    function closeCart() { overlay?.classList.remove('active'); sidebar.classList.remove('active'); }

    cartBtns.forEach(b => b.addEventListener('click', openCart));
    closeBtn?.addEventListener('click', closeCart);
    overlay?.addEventListener('click', closeCart);

    document.addEventListener('cartUpdated', renderCartItems);
}

function renderCartItems() {
    const container = document.getElementById('cart-items-list');
    const emptyState = document.getElementById('cart-empty');
    const totalEl = document.getElementById('cart-total');
    const subtotalEl = document.getElementById('cart-subtotal');
    const taxEl = document.getElementById('cart-tax');
    const deliveryEl = document.getElementById('cart-delivery-fee');
    if (!container) return;

    const items = Cart.getItems();
    if (items.length === 0) {
        container.innerHTML = '';
        if (emptyState) emptyState.style.display = 'flex';
        return;
    }
    if (emptyState) emptyState.style.display = 'none';

    container.innerHTML = items.map(item => `
    <div class="cart-item fade-in visible">
      <img src="${item.image || 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=100'}" alt="${item.name}" class="cart-item-img" onerror="this.src='https://images.unsplash.com/photo-1601050690597-df0568f70950?w=100'">
      <div class="cart-item-info">
        <div class="cart-item-name">${item.name}</div>
        <div class="cart-item-price">${CONFIG.RESTAURANT.currency}${(item.price * item.quantity).toFixed(0)}</div>
        <div class="cart-item-qty">
          <button class="qty-btn" onclick="Cart.updateQty('${item.id}', ${item.quantity - 1})">−</button>
          <span class="qty-value">${item.quantity}</span>
          <button class="qty-btn" onclick="Cart.updateQty('${item.id}', ${item.quantity + 1})">+</button>
          <span class="cart-item-remove" onclick="Cart.remove('${item.id}')">🗑️</span>
        </div>
      </div>
    </div>
  `).join('');

    const subtotal = Cart.getSubtotal();
    const tax = Cart.getTax();
    const delivery = Cart.getDeliveryFee();
    const total = Cart.getTotal();

    if (subtotalEl) subtotalEl.textContent = `₹${subtotal}`;
    if (taxEl) taxEl.textContent = `₹${tax}`;
    if (deliveryEl) deliveryEl.textContent = delivery === 0 ? 'FREE' : `₹${delivery}`;
    if (totalEl) totalEl.textContent = `₹${total}`;
    Cart.updateBadge();
}

// ======= Format helpers =======
const Format = {
    currency: (n) => `₹${Number(n).toLocaleString('en-IN')}`,
    date: (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
    datetime: (d) => new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
    timeAgo: (d) => {
        const diff = (Date.now() - new Date(d)) / 1000;
        if (diff < 60) return 'Just now';
        if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
        if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
        return Format.date(d);
    },
    stars: (rating) => {
        const full = Math.floor(rating);
        const half = rating % 1 >= 0.5;
        return '★'.repeat(full) + (half ? '½' : '') + '☆'.repeat(5 - full - (half ? 1 : 0));
    }
};

// ======= Logout =======
function logout() {
    Auth.clearAuth();
    Cart.clear();
    Toast.show('Logged out successfully', 'info');
    setTimeout(() => {
        // Smart root detection: walk up as many levels as needed
        const segments = window.location.pathname.split('/').filter(Boolean);
        // Find "frontend" root by counting remaining segments after it
        const feIdx = segments.lastIndexOf('frontend');
        let ups = feIdx >= 0 ? segments.length - feIdx - 1 : 0;
        // Fallback: count slashes  
        if (ups === 0) {
            ups = (window.location.pathname.match(/\//g) || []).length - 1;
        }
        const prefix = ups <= 0 ? '' : Array(ups).fill('..').join('/') + '/';
        window.location.href = prefix + 'index.html';
    }, 800);
}

// ======= Init all ========
document.addEventListener('DOMContentLoaded', () => {
    initLoader();
    initCursor();
    initNavbar();
    initScrollAnimations();
    initCartSidebar();
    Cart.updateBadge();
});
