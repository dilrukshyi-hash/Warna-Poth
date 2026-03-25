const DB_NAME = 'VarnaPothDB';
const DB_VERSION = 1;

let db;

const initDB = () => {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onerror = (event) => reject(event.target.error);

        request.onsuccess = (event) => {
            db = event.target.result;
            resolve(db);
        };

        request.onupgradeneeded = (event) => {
            db = event.target.result;
            
            if (!db.objectStoreNames.contains('products')) {
                const productStore = db.createObjectStore('products', { keyPath: 'id', autoIncrement: true });
            }

            if (!db.objectStoreNames.contains('settings')) {
                const settingsStore = db.createObjectStore('settings', { keyPath: 'key' });
            }
        };
    });
};

const populateInitialData = async () => {
    const products = await getAllProducts();
    if (products.length === 0) {
        const initialProducts = [
            { name: 'ලංකා විසිතුරු (Sri Lankan Patterns)', price: 1500, category: 'Coloring', description: 'Intricate traditional Sri Lankan patterns for adult coloring.', image: 'https://images.unsplash.com/photo-1513364776144-60967b0f800f?q=80&w=600&auto=format&fit=crop' },
            { name: 'සිතුවම් කලාව (Art Fundamentals)', price: 2200, category: 'Painting', description: 'Learn the beautiful art of painting with step-by-step guides.', image: 'https://images.unsplash.com/photo-1460661419201-fd4cecdf8a8b?q=80&w=600&auto=format&fit=crop' },
            { name: 'සොබාදහම (Nature Secrets)', price: 1200, category: 'Coloring', description: 'Coloring book featuring majestic Sri Lankan wildlife.', image: 'https://images.unsplash.com/photo-1544520935-7cda2fce9181?q=80&w=600&auto=format&fit=crop' },
            { name: 'වර්ණ ලෝකය (Colors of Ceylon)', price: 3500, category: 'Art', description: 'Premium artbook for professional painters.', image: 'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?q=80&w=600&auto=format&fit=crop' }
        ];
        for (const p of initialProducts) {
            await addProduct(p);
        }
    }

    const agencyName = await getSetting('agencyName');
    if (!agencyName) {
        await saveSetting('agencyName', 'වර්ණ Poth - Art & Colors');
        await saveSetting('heroSubtitle', 'Discover the magic of Sri Lankan art and coloring.');
        await saveSetting('contactPhone', '+94 77 000 0000');
        await saveSetting('contactEmail', 'hello@varnapoth.lk');
        await saveSetting('aboutText', 'මෙය ශ්‍රී ලංකාවේ අද්විතීය කලාව හා වර්ණ ගන්වන පොත් ඔබ වෙත ගෙන එන ප්‍රමුඛතම ව්‍යාපාරයකි. අපගේ අරමුණ වන්නේ සෑම කෙනෙකුගේම සිතුවම් සහ කලා කුසලතා වර්ධනය කිරීමයි.');
    }
};

const addProduct = (product) => {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['products'], 'readwrite');
        const store = transaction.objectStore('products');
        const request = store.add(product);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
};

const updateProduct = (product) => {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['products'], 'readwrite');
        const store = transaction.objectStore('products');
        const request = store.put(product);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
};

const deleteProduct = (id) => {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['products'], 'readwrite');
        const store = transaction.objectStore('products');
        // id might be string or number, let's parse as int
        const request = store.delete(parseInt(id));
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });
};

const getAllProducts = () => {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['products'], 'readonly');
        const store = transaction.objectStore('products');
        const request = store.getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
};

const saveSetting = (key, value) => {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['settings'], 'readwrite');
        const store = transaction.objectStore('settings');
        const request = store.put({ key, value });
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });
};

const getSetting = (key) => {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['settings'], 'readonly');
        const store = transaction.objectStore('settings');
        const request = store.get(key);
        request.onsuccess = () => resolve(request.result ? request.result.value : null);
        request.onerror = () => reject(request.error);
    });
};
