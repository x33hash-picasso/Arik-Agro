const express = require('express');
const multer = require('multer');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const app = express();
const PORT = process.env.PORT || 3080;

// Ensure uploads and static folders exist (safely handled on Vercel read-only filesystem)
try {
  const uploadsDir = path.join(__dirname, 'public', 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  ['css', 'js', 'images'].forEach(dir => {
    const p = path.join(__dirname, 'public', dir);
    if (!fs.existsSync(p)) {
      fs.mkdirSync(p, { recursive: true });
    }
  });

  const rootLogo = path.join(__dirname, 'Logo.png');
  const targetLogo = path.join(__dirname, 'public', 'images', 'logo.png');
  if (fs.existsSync(rootLogo) && !fs.existsSync(targetLogo)) {
    fs.copyFileSync(rootLogo, targetLogo);
  }
} catch (e) {
  console.warn("Static directory initialization warning:", e.message);
}

// -------------------------------------------------------------
// Database Setup & Initialization (Vercel & Local compatible)
// -------------------------------------------------------------
const isVercel = !!process.env.VERCEL;
let dbPath = path.join(__dirname, 'database.db');

if (isVercel) {
  const tmpDbPath = path.join('/tmp', 'database.db');
  try {
    if (!fs.existsSync(tmpDbPath) && fs.existsSync(dbPath)) {
      fs.copyFileSync(dbPath, tmpDbPath);
    }
    dbPath = tmpDbPath;
  } catch (err) {
    console.warn("Vercel DB copy warning, using /tmp/database.db:", err.message);
    dbPath = tmpDbPath;
  }
}

const db = new DatabaseSync(dbPath);

// Helper to hash passwords
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

// Helper to verify passwords
function verifyPassword(password, storedPassword) {
  if (!storedPassword || !storedPassword.includes(':')) return false;
  const [salt, hash] = storedPassword.split(':');
  const checkHash = crypto.scryptSync(password, salt, 64).toString('hex');
  return hash === checkHash;
}

// Initialize tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password TEXT
  );

  CREATE TABLE IF NOT EXISTS slider (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT,
    subtitle TEXT,
    badge TEXT,
    button_text_1 TEXT,
    button_link_1 TEXT,
    button_text_2 TEXT,
    button_link_2 TEXT,
    image_path TEXT,
    sort_order INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS about_stats (
    key TEXT PRIMARY KEY,
    val TEXT
  );

  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE,
    slug TEXT UNIQUE
  );

  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category_id INTEGER REFERENCES categories(id) ON DELETE CASCADE,
    title TEXT,
    slug TEXT UNIQUE,
    description TEXT,
    specifications TEXT,
    images TEXT,
    is_featured INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS process_steps (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    step_number INTEGER UNIQUE,
    title TEXT,
    description TEXT,
    icon TEXT
  );

  CREATE TABLE IF NOT EXISTS certifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    logo_path TEXT
  );

  CREATE TABLE IF NOT EXISTS inquiries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    email TEXT,
    phone TEXT,
    company TEXT,
    subject TEXT,
    message TEXT,
    type TEXT,
    product_interest TEXT,
    status TEXT DEFAULT 'new',
    created_at TEXT
  );
`);

// Seed default data if empty
// 1. Seed user
const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
if (userCount === 0) {
  const insertUser = db.prepare('INSERT INTO users (username, password) VALUES (?, ?)');
  insertUser.run('admin', hashPassword('admin123'));
  console.log('Seeded default admin user: admin / admin123');
}

// 2. Seed slider
const slideCount = db.prepare('SELECT COUNT(*) as count FROM slider').get().count;
if (slideCount === 0) {
  const insertSlide = db.prepare(`
    INSERT INTO slider (title, subtitle, badge, button_text_1, button_link_1, button_text_2, button_link_2, image_path, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertSlide.run(
    'Preserving Nature. Delivering Excellence.',
    'At ARIK AGRO, we transform farm-fresh ingredients into premium dehydrated food products. Powered by our proprietary Purenutrilock™ Technology, we preserve natural taste, nutrients, and colors.',
    'POWERED BY PURENUTRILOCK™',
    'Explore Products', '#products',
    'Request a Quote', '#contact',
    '/uploads/slide1.jpg',
    1
  );
  insertSlide.run(
    'Dehydrated Fruits & Vegetables',
    'From Pakistan to the World. Delivering premium quality dehydrated onions, garlic, tomatoes, and natural powders with advanced processing and strict quality standards.',
    'PREMIUM QUALITY ASSURED',
    'View Catalog', '#catalog-section',
    'Request a Quote', '#contact',
    '/uploads/slide2.jpg',
    2
  );
  console.log('Seeded default slides');
}

// 3. Seed about_stats
const insertStat = db.prepare('INSERT OR IGNORE INTO about_stats (key, val) VALUES (?, ?)');
const defaultStats = {
  'about_title': "From Pakistan's Fertile Fields to Global Markets",
  'about_subtitle': "Committed to Quality. Dedicated to Nature.",
  'about_text_1': "ARIK AGRO PVT. LTD. is a leading manufacturer, supplier, and exporter of high-grade dehydrated vegetables, vegetable powders, fruits, fruit powders, herbs, and spices.",
  'about_text_2': "With our state-of-the-art facility in Karachi and our innovative Purenutrilock™ drying technology, we capture nature at its peak. We serve food manufacturers, snack brands, spice compounders, and pharmaceutical companies globally, providing clean-label ingredients that are 100% natural, pathogen-free, and nutrient-rich.",
  'stat_exp_num': "10+",
  'stat_exp_label': "Years of Experience",
  'stat_countries_num': "50+",
  'stat_countries_label': "Countries Exported",
  'stat_products_num': "500+",
  'stat_products_label': "Products Offered",
  'stat_clients_num': "1000+",
  'stat_clients_label': "Happy Clients",
  'contact_phone': "+92 300 1234567",
  'contact_email': "info@arikagro.com",
  'contact_address': "Plot # 1, Sector X, Korangi Industrial Area, Karachi, Pakistan",
  'contact_whatsapp': "923001234567",
  'contact_facebook': "#",
  'contact_linkedin': "#",
  'contact_instagram': "#",
  'contact_youtube': "#",
  'about_image_1': "/uploads/facility.jpg",
  'about_image_2': "/uploads/facility2.jpg",
  'site_logo': "/images/logo.png",
  'purenutrilock_title': "Innovation That Preserves Nature",
  'purenutrilock_subtitle': "Purenutrilock™ Technology",
  'purenutrilock_desc': "Purenutrilock™ is our proprietary dehydration process engineered to protect what matters most—nature's original goodness. Unlike conventional high-heat drying methods which damage flavor and color, our low-temperature system locks in nutritional compounds while securing stable moisture levels.",
  'purenutrilock_image': "/uploads/purenutrilock.jpg",
  'purenutrilock_feat1_title': "Maximum Nutrient Retention",
  'purenutrilock_feat1_desc': "Saves up to 98% of natural vitamins, enzymes, and antioxidants.",
  'purenutrilock_feat2_title': "Vibrant Natural Color",
  'purenutrilock_feat2_desc': "Keeps products looking fresh and colorful without artificial dyes.",
  'purenutrilock_feat3_title': "Rich Original Flavor",
  'purenutrilock_feat3_desc': "Concentrates natural oils and sugars for a deep, authentic taste.",
  'purenutrilock_feat4_title': "Extended Shelf Life",
  'purenutrilock_feat4_desc': "Low water activity enables storage of up to 2 years without preservatives.",
  'badge_1_text': "100% Natural",
  'badge_2_text': "Premium Quality",
  'badge_3_text': "Global Export",
  'badge_4_text': "Food Safety Assured",
  'badge_5_text': "Sustainable Processing",
  'badge_6_text': "Customer Satisfaction"
};
for (const [key, val] of Object.entries(defaultStats)) {
  insertStat.run(key, val);
}

// Copy default image for purenutrilock if not existing
const defaultPnlImg = path.join(__dirname, 'public', 'uploads', 'purenutrilock.jpg');
if (!fs.existsSync(defaultPnlImg)) {
  const srcImg = path.join(__dirname, 'about_arikagro.png');
  if (fs.existsSync(srcImg)) {
    try {
      fs.copyFileSync(srcImg, defaultPnlImg);
    } catch (e) {}
  }
}

// 4. Seed categories
const catCount = db.prepare('SELECT COUNT(*) as count FROM categories').get().count;
if (catCount === 0) {
  const insertCat = db.prepare('INSERT INTO categories (name, slug) VALUES (?, ?)');
  insertCat.run('Dehydrated Vegetables', 'dehydrated-vegetables');
  insertCat.run('Vegetable Powders', 'vegetable-powders');
  insertCat.run('Dehydrated Fruits', 'dehydrated-fruits');
  insertCat.run('Fruit Powders', 'fruit-powders');
  insertCat.run('Herbs', 'herbs');
  insertCat.run('Spices', 'spices');
  console.log('Seeded categories');
}

// 5. Seed products
const prodCount = db.prepare('SELECT COUNT(*) as count FROM products').get().count;
if (prodCount === 0) {
  const getCatId = db.prepare('SELECT id FROM categories WHERE slug = ?');
  const insertProd = db.prepare(`
    INSERT INTO products (category_id, title, slug, description, specifications, images, is_featured)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const catVeg = getCatId.get('dehydrated-vegetables').id;
  const catPow = getCatId.get('vegetable-powders').id;

  insertProd.run(catVeg, 'Dehydrated Onion Flakes', 'dehydrated-onion-flakes', 
    'Premium quality white and red onion flakes processed under strict hygienic conditions. Ideal for soups, instant noodles, and seasoning mixes.', 
    JSON.stringify({ 'Moisture': '< 5.0%', 'Total Ash': '< 4.5%', 'E.Coli': 'Negative', 'Shelf Life': '12 Months' }), 
    '/uploads/onion.jpg', 1);

  insertProd.run(catVeg, 'Dehydrated Garlic Flakes', 'dehydrated-garlic-flakes', 
    'Pathogen-free dehydrated garlic flakes with robust pungency. Widely used in food manufacturing, meats, and spice blends.', 
    JSON.stringify({ 'Moisture': '< 6.0%', 'Total Ash': '< 3.5%', 'Pungency': 'High', 'Shelf Life': '12 Months' }), 
    '/uploads/garlic.jpg', 1);

  insertProd.run(catVeg, 'Dehydrated Tomato Flakes', 'dehydrated-tomato-flakes', 
    'Tangy, flavorful dehydrated tomato flakes sourced from fresh red tomatoes. Perfect for pasta sauces and dried soups.', 
    JSON.stringify({ 'Moisture': '< 5.0%', 'Color': 'Bright Red', 'Additive': 'None', 'Shelf Life': '12 Months' }), 
    '/uploads/tomato.jpg', 1);

  insertProd.run(catPow, 'Premium Garlic Powder', 'premium-garlic-powder', 
    'Finely milled pure garlic powder with high active allicin. Free-flowing, with no anti-caking agents.', 
    JSON.stringify({ 'Mesh Size': '80-100 Mesh', 'Moisture': '< 5.0%', 'Sulfur Dioxide': '< 30 ppm', 'Shelf Life': '18 Months' }), 
    '/uploads/garlic_powder.jpg', 1);

  insertProd.run(catPow, 'Premium Onion Powder', 'premium-onion-powder', 
    '100% natural, free-flowing white onion powder. Perfect for savory spice mixes, snacks, and ready-to-eat meals.', 
    JSON.stringify({ 'Mesh Size': '100 Mesh', 'Moisture': '< 5.0%', 'Purity': '100% Pure', 'Shelf Life': '18 Months' }), 
    '/uploads/onion_powder.jpg', 1);

  insertProd.run(catVeg, 'Dehydrated Carrot Cubes', 'dehydrated-carrot-cubes', 
    'Dehydrated carrot cubes rich in beta-carotene and sweet natural flavor. Rehydrates quickly and maintains texture.', 
    JSON.stringify({ 'Size': '5x5x5mm', 'Moisture': '< 6.0%', 'Color': 'Orange-Red', 'Shelf Life': '12 Months' }), 
    '/uploads/carrot.jpg', 1);

  insertProd.run(catVeg, 'Dehydrated Green Chili Flakes', 'dehydrated-green-chili-flakes', 
    'Dehydrated green chili flakes with sharp pungency and vivid color. Standardized heat level.', 
    JSON.stringify({ 'Moisture': '< 6.0%', 'Heat Level': '15,000 - 25,000 SHU', 'E.Coli': 'Negative', 'Shelf Life': '12 Months' }), 
    '/uploads/green_chili.jpg', 1);

  insertProd.run(catVeg, 'Dehydrated Ginger Slices', 'dehydrated-ginger-slices', 
    'Dried ginger slices and powder. Intensely warm, spicy, and aromatic, processed from high-quality ginger roots.', 
    JSON.stringify({ 'Moisture': '< 8.0%', 'Volatile Oil': '> 1.5%', 'Total Ash': '< 5.0%', 'Shelf Life': '12 Months' }), 
    '/uploads/ginger.jpg', 1);

  console.log('Seeded products');
}

// 6. Seed process steps
const stepCount = db.prepare('SELECT COUNT(*) as count FROM process_steps').get().count;
if (stepCount === 0) {
  const insertStep = db.prepare(`
    INSERT INTO process_steps (step_number, title, description, icon)
    VALUES (?, ?, ?, ?)
  `);
  insertStep.run(1, 'Sourcing', 'Selecting premium crops directly from our verified partner farms across Pakistan.', 'farm');
  insertStep.run(2, 'Cleaning & Washing', 'Thorough multi-stage washing and sanitization to eliminate dirt and external residues.', 'washing');
  insertStep.run(3, 'Sorting', 'Meticulous manual and optical inspection to select only uniform, damage-free raw materials.', 'sorting');
  insertStep.run(4, 'Cutting', 'Precision slicing, dicing, or mincing to create standardized cut sizes matching client specs.', 'cutting');
  insertStep.run(5, 'Purenutrilock™ Drying', 'Gentle dehydration under controlled low temperatures to secure color, nutrients, and aroma.', 'drying');
  insertStep.run(6, 'Grinding & Powdering', 'Milling dehydrated flakes in dedicated sanitary lines to produce customized mesh size powders.', 'grinding');
  insertStep.run(7, 'Quality Inspection', 'Strict lab verification covering micro-testing, metal detection, and pesticide screening.', 'testing');
  insertStep.run(8, 'Hygienic Packaging', 'Double-barrier bags and robust carton packaging to block moisture and ensure shelf-stability.', 'packaging');
  insertStep.run(9, 'Safe Shipping', 'Certified container loading and rapid export logistics, delivering globally with full traceability.', 'shipping');
  console.log('Seeded process steps');
}

// 7. Seed certifications
const certCount = db.prepare('SELECT COUNT(*) as count FROM certifications').get().count;
if (certCount === 0) {
  const insertCert = db.prepare('INSERT INTO certifications (name, logo_path) VALUES (?, ?)');
  insertCert.run('ISO 22000', '/uploads/cert_iso.svg');
  insertCert.run('HACCP Certified', '/uploads/cert_haccp.svg');
  insertCert.run('HALAL Certified', '/uploads/cert_halal.svg');
  insertCert.run('GMP Compliant', '/uploads/cert_gmp.svg');
  console.log('Seeded certifications');
}

// -------------------------------------------------------------
// Middleware Configuration
// -------------------------------------------------------------
// Disable browser caching for all /api endpoints so website updates instantly
app.use('/api', (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(session({
  secret: 'arik-agro-super-secret-key-2026',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 24 * 60 * 60 * 1000 } // 24 hours
}));

// Serve Admin and Login Pages
app.get('/admin', (req, res) => {
  if (req.session && req.session.isAdmin) {
    res.sendFile(path.join(__dirname, 'public', 'admin.html'));
  } else {
    res.redirect('/login');
  }
});

app.get('/login', (req, res) => {
  if (req.session && req.session.isAdmin) {
    res.redirect('/admin');
  } else {
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
  }
});

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Authentication middleware
function requireAdmin(req, res, next) {
  if (req.session && req.session.isAdmin) {
    next();
  } else {
    res.status(401).json({ error: 'Unauthorized. Admin session required.' });
  }
}

// -------------------------------------------------------------
// Multer Upload Configuration
// -------------------------------------------------------------
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({ storage: storage });

// -------------------------------------------------------------
// API Routes: Public facing
// -------------------------------------------------------------

// Auth Check
app.get('/api/auth/check', (req, res) => {
  res.json({ loggedIn: !!(req.session && req.session.isAdmin) });
});

// Login
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required.' });
  }

  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  if (user && verifyPassword(password, user.password)) {
    req.session.isAdmin = true;
    return res.json({ success: true, message: 'Logged in successfully.' });
  }

  res.status(401).json({ error: 'Invalid username or password.' });
});

// Logout
app.post('/api/auth/logout', (req, res) => {
  req.session.destroy(err => {
    if (err) {
      return res.status(500).json({ error: 'Failed to log out.' });
    }
    res.clearCookie('connect.sid');
    res.json({ success: true, message: 'Logged out successfully.' });
  });
});

// Slider API
app.get('/api/slider', (req, res) => {
  const slides = db.prepare('SELECT * FROM slider ORDER BY sort_order ASC').all();
  res.json(slides);
});

// About & Stats API
app.get('/api/about', (req, res) => {
  const rows = db.prepare('SELECT * FROM about_stats').all();
  const data = {};
  rows.forEach(r => {
    data[r.key] = r.val;
  });
  res.json(data);
});

// Categories API
app.get('/api/categories', (req, res) => {
  const categories = db.prepare('SELECT * FROM categories').all();
  res.json(categories);
});

// Products API
app.get('/api/products', (req, res) => {
  const catFilter = req.query.category;
  let products;
  if (catFilter) {
    products = db.prepare(`
      SELECT p.*, c.name as category_name, c.slug as category_slug 
      FROM products p 
      JOIN categories c ON p.category_id = c.id 
      WHERE c.slug = ?
    `).all(catFilter);
  } else {
    products = db.prepare(`
      SELECT p.*, c.name as category_name, c.slug as category_slug 
      FROM products p 
      JOIN categories c ON p.category_id = c.id
    `).all();
  }
  res.json(products);
});

app.get('/api/products/:id', (req, res) => {
  const product = db.prepare(`
    SELECT p.*, c.name as category_name 
    FROM products p 
    JOIN categories c ON p.category_id = c.id 
    WHERE p.id = ?
  `).get(req.params.id);
  
  if (!product) return res.status(404).json({ error: 'Product not found.' });
  res.json(product);
});

// Process Steps API
app.get('/api/process-steps', (req, res) => {
  const steps = db.prepare('SELECT * FROM process_steps ORDER BY step_number ASC').all();
  res.json(steps);
});

// Certifications API
app.get('/api/certifications', (req, res) => {
  const certs = db.prepare('SELECT * FROM certifications').all();
  res.json(certs);
});

// Inquiries Submission API
app.post('/api/inquiries', (req, res) => {
  const { name, email, phone, company, subject, message, type, product_interest } = req.body;
  
  if (!name || !email || !message) {
    return res.status(400).json({ error: 'Name, email and message are required.' });
  }

  const createdAt = new Date().toISOString();
  
  const insert = db.prepare(`
    INSERT INTO inquiries (name, email, phone, company, subject, message, type, product_interest, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  
  insert.run(
    name,
    email,
    phone || '',
    company || '',
    subject || 'General Inquiry',
    message,
    type || 'contact',
    product_interest || '',
    createdAt
  );

  res.json({ success: true, message: 'Your request has been received. Thank you!' });
});


// -------------------------------------------------------------
// API Routes: Admin Panel CMS (requireAdmin protected)
// -------------------------------------------------------------

// 1. Slider Management
app.post('/api/admin/slider', requireAdmin, upload.single('image'), (req, res) => {
  const { title, subtitle, badge, button_text_1, button_link_1, button_text_2, button_link_2, sort_order } = req.body;
  const image_path = req.file ? `/uploads/${req.file.filename}` : '/uploads/slide1.jpg';

  const insert = db.prepare(`
    INSERT INTO slider (title, subtitle, badge, button_text_1, button_link_1, button_text_2, button_link_2, image_path, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insert.run(title, subtitle, badge, button_text_1, button_link_1, button_text_2, button_link_2, image_path, parseInt(sort_order) || 0);

  res.json({ success: true, message: 'Slide added successfully.' });
});

app.put('/api/admin/slider/:id', requireAdmin, upload.single('image'), (req, res) => {
  const { title, subtitle, badge, button_text_1, button_link_1, button_text_2, button_link_2, sort_order } = req.body;
  const slideId = req.params.id;

  const current = db.prepare('SELECT * FROM slider WHERE id = ?').get(slideId);
  if (!current) return res.status(404).json({ error: 'Slide not found.' });

  const image_path = req.file ? `/uploads/${req.file.filename}` : current.image_path;

  const update = db.prepare(`
    UPDATE slider 
    SET title = ?, subtitle = ?, badge = ?, button_text_1 = ?, button_link_1 = ?, button_text_2 = ?, button_link_2 = ?, image_path = ?, sort_order = ?
    WHERE id = ?
  `);
  update.run(title, subtitle, badge, button_text_1, button_link_1, button_text_2, button_link_2, image_path, parseInt(sort_order) || 0, slideId);

  res.json({ success: true, message: 'Slide updated successfully.' });
});

app.delete('/api/admin/slider/:id', requireAdmin, (req, res) => {
  const slideId = req.params.id;
  const slide = db.prepare('SELECT * FROM slider WHERE id = ?').get(slideId);
  if (!slide) return res.status(404).json({ error: 'Slide not found.' });

  // Delete file if possible (avoid deleting default assets)
  if (slide.image_path.startsWith('/uploads/') && !slide.image_path.includes('slide1.jpg') && !slide.image_path.includes('slide2.jpg')) {
    const fullPath = path.join(__dirname, 'public', slide.image_path);
    if (fs.existsSync(fullPath)) {
      try {
        fs.unlinkSync(fullPath);
      } catch (err) {
        console.error("Failed to delete file", fullPath, err);
      }
    }
  }

  db.prepare('DELETE FROM slider WHERE id = ?').run(slideId);
  res.json({ success: true, message: 'Slide deleted successfully.' });
});

// 2. About & Stats Management (Handles texts, contact info, and file uploads)
app.post('/api/admin/about', requireAdmin, upload.fields([
  { name: 'about_image_1', maxCount: 1 },
  { name: 'about_image_2', maxCount: 1 },
  { name: 'site_logo', maxCount: 1 },
  { name: 'purenutrilock_image', maxCount: 1 },
  { name: 'badge_image_1', maxCount: 1 },
  { name: 'badge_image_2', maxCount: 1 },
  { name: 'badge_image_3', maxCount: 1 },
  { name: 'badge_image_4', maxCount: 1 },
  { name: 'badge_image_5', maxCount: 1 },
  { name: 'badge_image_6', maxCount: 1 }
]), (req, res) => {
  try {
    const updateStat = db.prepare(`
      INSERT OR REPLACE INTO about_stats (key, val) VALUES (?, ?)
    `);

    const fileKeys = [
      'about_image_1', 'about_image_2', 'site_logo', 'purenutrilock_image',
      'badge_image_1', 'badge_image_2', 'badge_image_3', 'badge_image_4', 'badge_image_5', 'badge_image_6'
    ];

    for (const [key, val] of Object.entries(req.body)) {
      if (fileKeys.includes(key)) continue;
      updateStat.run(key, val);
    }

    // Save uploaded files paths
    if (req.files) {
      if (req.files.about_image_1 && req.files.about_image_1[0]) {
        updateStat.run('about_image_1', `/uploads/${req.files.about_image_1[0].filename}`);
      }
      if (req.files.about_image_2 && req.files.about_image_2[0]) {
        updateStat.run('about_image_2', `/uploads/${req.files.about_image_2[0].filename}`);
      }
      if (req.files.site_logo && req.files.site_logo[0]) {
        updateStat.run('site_logo', `/uploads/${req.files.site_logo[0].filename}`);
      }
      if (req.files.purenutrilock_image && req.files.purenutrilock_image[0]) {
        updateStat.run('purenutrilock_image', `/uploads/${req.files.purenutrilock_image[0].filename}`);
      }
      for (let i = 1; i <= 6; i++) {
        const fieldName = `badge_image_${i}`;
        if (req.files[fieldName] && req.files[fieldName][0]) {
          updateStat.run(fieldName, `/uploads/${req.files[fieldName][0].filename}`);
        }
      }
    }

    res.json({ success: true, message: 'Settings saved successfully.' });
  } catch (err) {
    console.error('Error saving about/badges stats:', err);
    res.status(500).json({ error: 'Server error saving settings: ' + err.message });
  }
});

// 3. Category Management
app.post('/api/admin/categories', requireAdmin, (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'Category name is required.' });

  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  try {
    const insert = db.prepare('INSERT INTO categories (name, slug) VALUES (?, ?)');
    insert.run(name, slug);
    res.json({ success: true, message: 'Category created successfully.' });
  } catch (err) {
    res.status(400).json({ error: 'Category name already exists.' });
  }
});

app.delete('/api/admin/categories/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM categories WHERE id = ?').run(req.params.id);
  res.json({ success: true, message: 'Category deleted successfully.' });
});

// 4. Product Management
app.post('/api/admin/products', requireAdmin, upload.array('images', 5), (req, res) => {
  const { category_id, title, description, specifications, is_featured } = req.body;
  if (!category_id || !title || !description) {
    return res.status(400).json({ error: 'Category, title and description are required.' });
  }

  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') + '-' + Math.round(Math.random() * 1000);
  
  // Combine uploaded image paths
  const uploadedFiles = req.files || [];
  const imagePaths = uploadedFiles.map(f => `/uploads/${f.filename}`);
  const imagesVal = imagePaths.length > 0 ? imagePaths.join(',') : '/uploads/onion.jpg';

  const insert = db.prepare(`
    INSERT INTO products (category_id, title, slug, description, specifications, images, is_featured)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  insert.run(
    parseInt(category_id),
    title,
    slug,
    description,
    specifications || '{}',
    imagesVal,
    is_featured === '1' || is_featured === 1 ? 1 : 0
  );

  res.json({ success: true, message: 'Product created successfully.' });
});

app.put('/api/admin/products/:id', requireAdmin, upload.array('images', 5), (req, res) => {
  const productId = req.params.id;
  const current = db.prepare('SELECT * FROM products WHERE id = ?').get(productId);
  if (!current) return res.status(404).json({ error: 'Product not found.' });

  const { category_id, title, description, specifications, is_featured, existing_images } = req.body;
  
  // Combine remaining existing images with new uploads
  let finalImages = [];
  if (existing_images) {
    finalImages = Array.isArray(existing_images) ? existing_images : [existing_images];
  }
  
  const uploadedFiles = req.files || [];
  const newPaths = uploadedFiles.map(f => `/uploads/${f.filename}`);
  finalImages = [...finalImages, ...newPaths];

  const imagesVal = finalImages.length > 0 ? finalImages.join(',') : current.images;

  const update = db.prepare(`
    UPDATE products 
    SET category_id = ?, title = ?, description = ?, specifications = ?, images = ?, is_featured = ?
    WHERE id = ?
  `);
  update.run(
    parseInt(category_id),
    title,
    description,
    specifications || '{}',
    imagesVal,
    is_featured === '1' || is_featured === 1 ? 1 : 0,
    productId
  );

  res.json({ success: true, message: 'Product updated successfully.' });
});

app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
  const productId = req.params.id;
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(productId);
  if (!product) return res.status(404).json({ error: 'Product not found.' });

  // Delete associated images if they aren't seed assets
  if (product.images) {
    const list = product.images.split(',');
    list.forEach(img => {
      if (img.startsWith('/uploads/') && !['onion.jpg', 'garlic.jpg', 'tomato.jpg', 'garlic_powder.jpg', 'onion_powder.jpg', 'carrot.jpg', 'green_chili.jpg', 'ginger.jpg'].some(seed => img.includes(seed))) {
        const fullPath = path.join(__dirname, 'public', img);
        if (fs.existsSync(fullPath)) {
          try {
            fs.unlinkSync(fullPath);
          } catch (e) {
            console.error("Failed to delete product image", fullPath, e);
          }
        }
      }
    });
  }

  db.prepare('DELETE FROM products WHERE id = ?').run(productId);
  res.json({ success: true, message: 'Product deleted successfully.' });
});

// 5. Process & Certifications
app.post('/api/admin/process', requireAdmin, (req, res) => {
  const { id, title, description } = req.body;
  if (!id || !title) return res.status(400).json({ error: 'ID and title are required.' });

  const update = db.prepare(`
    UPDATE process_steps SET title = ?, description = ? WHERE id = ?
  `);
  update.run(title, description, parseInt(id));

  res.json({ success: true, message: 'Process step updated.' });
});

app.post('/api/admin/certs', requireAdmin, upload.single('logo'), (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'Certification name is required.' });

  const logo_path = req.file ? `/uploads/${req.file.filename}` : '/uploads/cert_iso.svg';

  const insert = db.prepare('INSERT INTO certifications (name, logo_path) VALUES (?, ?)');
  insert.run(name, logo_path);

  res.json({ success: true, message: 'Certification added successfully.' });
});

app.delete('/api/admin/certs/:id', requireAdmin, (req, res) => {
  const certId = req.params.id;
  const cert = db.prepare('SELECT * FROM certifications WHERE id = ?').get(certId);
  if (!cert) return res.status(404).json({ error: 'Certification not found.' });

  if (cert.logo_path.startsWith('/uploads/') && !['cert_iso.svg', 'cert_haccp.svg', 'cert_halal.svg', 'cert_gmp.svg'].some(seed => cert.logo_path.includes(seed))) {
    const fullPath = path.join(__dirname, 'public', cert.logo_path);
    if (fs.existsSync(fullPath)) {
      try {
        fs.unlinkSync(fullPath);
      } catch (e) {
        console.error("Failed to delete cert logo", fullPath, e);
      }
    }
  }

  db.prepare('DELETE FROM certifications WHERE id = ?').run(certId);
  res.json({ success: true, message: 'Certification deleted.' });
});

// 6. Media Library
app.get('/api/admin/media', requireAdmin, (req, res) => {
  fs.readdir(uploadsDir, (err, files) => {
    if (err) return res.status(500).json({ error: 'Unable to read uploads directory.' });

    const mediaList = files.map(file => {
      const filePath = path.join(uploadsDir, file);
      const stat = fs.statSync(filePath);
      return {
        filename: file,
        url: `/uploads/${file}`,
        size: stat.size,
        created_at: stat.birthtime
      };
    });
    // Sort by created time descending
    mediaList.sort((a, b) => b.created_at - a.created_at);
    res.json(mediaList);
  });
});

app.post('/api/admin/media/upload', requireAdmin, upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded.' });
  res.json({
    success: true,
    url: `/uploads/${req.file.filename}`,
    filename: req.file.filename
  });
});

app.delete('/api/admin/media/:filename', requireAdmin, (req, res) => {
  const filename = req.params.filename;
  // Safety check to prevent traversing directories
  if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
    return res.status(400).json({ error: 'Invalid filename.' });
  }

  const filePath = path.join(uploadsDir, filename);
  if (fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
      res.json({ success: true, message: 'File deleted.' });
    } catch (e) {
      res.status(500).json({ error: 'Failed to delete file.' });
    }
  } else {
    res.status(404).json({ error: 'File not found.' });
  }
});

// 7. Inquiries Management
app.get('/api/admin/inquiries', requireAdmin, (req, res) => {
  const inquiries = db.prepare('SELECT * FROM inquiries ORDER BY created_at DESC').all();
  res.json(inquiries);
});

app.put('/api/admin/inquiries/:id/status', requireAdmin, (req, res) => {
  const { status } = req.body;
  if (!['new', 'read', 'archived'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status value.' });
  }

  const update = db.prepare('UPDATE inquiries SET status = ? WHERE id = ?');
  update.run(status, req.params.id);
  res.json({ success: true, message: 'Inquiry status updated.' });
});

app.delete('/api/admin/inquiries/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM inquiries WHERE id = ?').run(req.params.id);
  res.json({ success: true, message: 'Inquiry deleted successfully.' });
});

// Change Admin Password API
app.post('/api/admin/change-password', requireAdmin, (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Current and new passwords are required.' });
  }

  const user = db.prepare('SELECT * FROM users WHERE username = ?').get('admin');
  if (user && verifyPassword(currentPassword, user.password)) {
    const update = db.prepare('UPDATE users SET password = ? WHERE username = ?');
    update.run(hashPassword(newPassword), 'admin');
    return res.json({ success: true, message: 'Password changed successfully.' });
  }
  res.status(400).json({ error: 'Incorrect current password.' });
});

// -------------------------------------------------------------
// Fallback route to serve index.html
// -------------------------------------------------------------
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start Server
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

module.exports = app;
