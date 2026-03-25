document.addEventListener('DOMContentLoaded', async () => {
    // Hide preloader smoothly
    setTimeout(() => {
        const preloader = document.getElementById('preloader');
        if (preloader) {
            preloader.style.opacity = '0';
            preloader.style.visibility = 'hidden';
            setTimeout(() => preloader.remove(), 800);
        }
    }, 1200);

    // Add custom cursor
    if (window.innerWidth > 768) {
        const cursor = document.createElement('div');
        cursor.classList.add('custom-cursor');
        document.body.appendChild(cursor);

        document.addEventListener('mousemove', (e) => {
            cursor.style.left = e.clientX + 'px';
            cursor.style.top = e.clientY + 'px';
        });

        document.querySelectorAll('a, button, input, textarea, .card-hover').forEach(el => {
            el.addEventListener('mouseenter', () => cursor.classList.add('hover'));
            el.addEventListener('mouseleave', () => cursor.classList.remove('hover'));
        });
    } else {
        document.body.style.cursor = 'auto'; // Disable custom cursor on mobile
    }

    // Mobile Menu logic
    const menuBtn = document.getElementById('mobile-menu-btn');
    const menuClose = document.getElementById('mobile-menu-close');
    const mobileMenu = document.getElementById('mobile-menu');

    if (menuBtn && menuClose && mobileMenu) {
        menuBtn.addEventListener('click', () => {
            mobileMenu.classList.remove('translate-x-full');
            document.body.style.overflow = 'hidden'; // prevent scrolling when menu is open
        });
        menuClose.addEventListener('click', () => {
            mobileMenu.classList.add('translate-x-full');
            document.body.style.overflow = '';
        });
    }

    try {
        await initDB();
        await populateInitialData();
        await loadDynamicContent();
    } catch (e) {
        console.error("Failed to load DB", e);
    }
});

const loadDynamicContent = async () => {
    // Load common settings
    const agencyName = await getSetting('agencyName');
    const elements = document.querySelectorAll('.dynamic-agency-name');
    elements.forEach(el => el.textContent = agencyName);

    const contactPhone = await getSetting('contactPhone');
    document.querySelectorAll('.dynamic-phone').forEach(el => {
        el.textContent = contactPhone;
        if(el.tagName === 'A') el.href = `tel:${contactPhone.replace(/\\s/g, '')}`;
    });

    const contactEmail = await getSetting('contactEmail');
    document.querySelectorAll('.dynamic-email').forEach(el => {
        el.textContent = contactEmail;
        if(el.tagName === 'A') el.href = `mailto:${contactEmail}`;
    });

    // Page-specific loading
    const path = window.location.pathname;
    
    if (path.endsWith('/') || path.endsWith('index.html')) {
        const subtitle = await getSetting('heroSubtitle');
        const el = document.querySelector('#hero-subtitle');
        if (el) el.textContent = subtitle;

        await renderProducts('#featured-products', 3);
    } else if (path.includes('shop.html')) {
        await renderProducts('#all-products');
    } else if (path.includes('about.html')) {
        const aboutText = await getSetting('aboutText');
        const el = document.querySelector('#about-text');
        if (el) el.textContent = aboutText;
    } else if (path.includes('admin.html')) {
        initAdminPanel();
    }
};

const renderProducts = async (selector, limit = null) => {
    const container = document.querySelector(selector);
    if (!container) return;

    let products = await getAllProducts();
    if (limit) {
        products = products.slice(0, limit);
    }

    if (products.length === 0) {
        container.innerHTML = '<p class="text-gray-400 text-center col-span-full">No products found.</p>';
        return;
    }

    container.innerHTML = products.map((p, i) => `
        <div class="glass rounded-2xl overflow-hidden card-hover animate-fade-in" data-tilt data-tilt-max="10" data-tilt-speed="400" data-tilt-glare="true" data-tilt-max-glare="0.3" style="animation-delay: ${0.1 * (i%4)}s; opacity:0; cursor:none; transform-style: preserve-3d;">
            <div class="h-64 overflow-hidden relative group" style="transform: translateZ(30px);">
                <img src="${p.image}" alt="${p.name}" class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                <div class="absolute top-4 right-4 bg-gradient-to-r from-[#800000] to-red-800 text-white text-xs px-3 py-1 rounded-full font-semibold px-2 py-1 shadow-[0_0_15px_rgba(128,0,0,0.8)]" style="transform: translateZ(40px);">${p.category}</div>
            </div>
            <div class="p-6" style="transform: translateZ(20px);">
                <h3 class="text-2xl font-bold mb-3 text-[#FFB300] sinhala-text" style="transform: translateZ(30px);">${p.name}</h3>
                <p class="text-gray-300 text-sm mb-5 line-clamp-2">${p.description}</p>
                <div class="flex justify-between items-center border-t border-gray-700 pt-4" style="transform: translateZ(30px);">
                    <span class="text-2xl font-bold text-white tracking-widest drop-shadow-[0_0_8px_rgba(255,255,255,0.3)]">Rs. ${p.price}</span>
                    <button class="bg-gradient-to-r from-[#800000] to-red-600 hover:from-[#FFB300] hover:to-yellow-500 text-white hover:text-black font-semibold py-2 px-5 rounded-lg transition-all duration-300 shadow-[0_0_15px_rgba(128,0,0,0.6)] hover:shadow-[0_0_20px_rgba(255,179,0,0.8)] transform hover:scale-105" style="cursor:none;">
                        Buy Now
                    </button>
                </div>
            </div>
        </div>
    `).join('');

    // Re-initialize vanilla-tilt for newly added elements
    if(window.VanillaTilt) {
        window.VanillaTilt.init(document.querySelectorAll("[data-tilt]"));
    }
};

const initAdminPanel = async () => {
    // Fill settings form
    document.getElementById('set-name').value = await getSetting('agencyName') || '';
    document.getElementById('set-subtitle').value = await getSetting('heroSubtitle') || '';
    document.getElementById('set-phone').value = await getSetting('contactPhone') || '';
    document.getElementById('set-email').value = await getSetting('contactEmail') || '';
    document.getElementById('set-about').value = await getSetting('aboutText') || '';

    document.getElementById('settings-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        await saveSetting('agencyName', document.getElementById('set-name').value);
        await saveSetting('heroSubtitle', document.getElementById('set-subtitle').value);
        await saveSetting('contactPhone', document.getElementById('set-phone').value);
        await saveSetting('contactEmail', document.getElementById('set-email').value);
        await saveSetting('aboutText', document.getElementById('set-about').value);
        
        // Show success notification
        const notif = document.getElementById('notification');
        notif.textContent = 'Settings Saved Successfully!';
        notif.classList.remove('hidden');
        notif.classList.add('bg-green-600');
        setTimeout(() => { notif.classList.add('hidden'); }, 3000);
        
        loadDynamicContent(); // Refresh UI names
    });

    renderAdminProducts();

    document.getElementById('product-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = document.getElementById('prod-id').value;
        const product = {
            name: document.getElementById('prod-name').value,
            price: document.getElementById('prod-price').value,
            category: document.getElementById('prod-category').value,
            description: document.getElementById('prod-desc').value,
            image: document.getElementById('prod-image').value
        };

        if (id) {
            product.id = parseInt(id);
            await updateProduct(product);
        } else {
            await addProduct(product);
        }
        
        const notif = document.getElementById('notification');
        notif.textContent = id ? 'Product Updated!' : 'Product Added!';
        notif.classList.remove('hidden', 'bg-red-600');
        notif.classList.add('bg-green-600');
        setTimeout(() => { notif.classList.add('hidden'); }, 3000);

        document.getElementById('product-form').reset();
        document.getElementById('prod-id').value = '';
        document.getElementById('form-title').textContent = 'Add New Product';
        document.getElementById('btn-submit-prod').textContent = 'Add Product';
        renderAdminProducts();
    });
};

const renderAdminProducts = async () => {
    const list = document.getElementById('admin-product-list');
    if(!list) return;
    const products = await getAllProducts();
    
    list.innerHTML = products.map(p => `
        <div class="glass p-4 rounded-xl flex justify-between items-center mb-4 border-l-4 border-[#800000]">
            <div class="flex items-center gap-4">
                <img src="${p.image}" class="w-16 h-16 md:w-20 md:h-20 object-cover rounded shadow-md border border-gray-700" />
                <div>
                    <h4 class="font-bold text-lg text-white sinhala-text">${p.name}</h4>
                    <p class="text-sm text-gray-400 font-mono mt-1">Rs. ${p.price} <span class="mx-2 text-gray-600 text-xs">|</span> <span class="text-[#FFB300]">${p.category}</span></p>
                </div>
            </div>
            <div class="flex gap-2">
                <button onclick="editProduct(${p.id})" class="bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded transition-colors text-sm font-semibold" style="cursor:none;">Edit</button>
                <button onclick="removeProduct(${p.id})" class="bg-red-700 hover:bg-red-600 text-white px-3 py-1.5 rounded transition-colors text-sm font-semibold" style="cursor:none;">Delete</button>
            </div>
        </div>
    `).join('');
};

window.editProduct = async (id) => {
    const products = await getAllProducts();
    const p = products.find(x => x.id === id);
    if(p) {
        document.getElementById('prod-id').value = p.id;
        document.getElementById('prod-name').value = p.name;
        document.getElementById('prod-price').value = p.price;
        document.getElementById('prod-category').value = p.category;
        document.getElementById('prod-desc').value = p.description;
        document.getElementById('prod-image').value = p.image;
        
        document.getElementById('form-title').textContent = 'Edit Product';
        document.getElementById('btn-submit-prod').textContent = 'Update Product';
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
};

window.removeProduct = async (id) => {
    // Custom styled confirm could be implemented, using native for simplicity
    if(confirm('Are you certain you want to delete this exquisite product?')) {
        await deleteProduct(id);
        const notif = document.getElementById('notification');
        notif.textContent = 'Product Deleted!';
        notif.classList.remove('hidden', 'bg-green-600');
        notif.classList.add('bg-red-600');
        setTimeout(() => { notif.classList.add('hidden'); }, 3000);
        renderAdminProducts();
    }
};
