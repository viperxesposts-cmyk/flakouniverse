import express, { type NextFunction, type Request, type Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import {
  db,
  initDb,
  mapCategoryRow,
  mapCouponRow,
  mapOrderRow,
  mapProductRow,
  mapReviewRow,
} from './server/db.ts';
import {
  checkRateLimit,
  generateSessionToken,
  generateTotpSecret,
  hashPassword,
  isValidBdPhone,
  verifyPassword,
  verifyTotpCode,
} from './server/auth.ts';
import type { AdminRole, OrderItem, SiteConfig } from './src/types/index.ts';

dotenv.config();
initDb();

const ADMIN_ROLES: AdminRole[] = ['Super Admin', 'Manager', 'Staff'];
const ADMIN_SESSION_TTL_MS = 2 * 60 * 60 * 1000; // 2-hour sliding admin session timeout
const CUSTOMER_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

interface AuthUser {
  id: number;
  name: string;
  email: string;
  phone: string;
  district: string;
  address: string;
  role: 'customer' | AdminRole;
  totp_enabled: number;
  totp_secret: string | null;
}

interface AuthedRequest extends Request {
  authUser?: AuthUser;
  authToken?: string;
}

function getBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

function resolveSessionUser(token: string): AuthUser | null {
  const now = Date.now();
  const sess = db
    .prepare('SELECT token, user_id, role, expires_at FROM sessions WHERE token = ?')
    .get(token) as { token: string; user_id: number; role: string; expires_at: number } | undefined;

  if (!sess) return null;
  if (now > sess.expires_at) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    return null;
  }

  const user = db
    .prepare(
      'SELECT id, name, email, phone, district, address, role, totp_enabled, totp_secret FROM users WHERE id = ?'
    )
    .get(sess.user_id) as AuthUser | undefined;

  if (!user) return null;

  // Sliding timeout refresh for active admin sessions
  if (ADMIN_ROLES.includes(user.role as AdminRole)) {
    db.prepare('UPDATE sessions SET expires_at = ? WHERE token = ?').run(
      now + ADMIN_SESSION_TTL_MS,
      token
    );
  }

  return user;
}

function requireCustomer(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = getBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const user = resolveSessionUser(token);
  if (!user) {
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }
  req.authUser = user;
  req.authToken = token;
  next();
}

function requireAdmin(allowedRoles: AdminRole[] = ADMIN_ROLES) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    const token = getBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Admin authorization required.' });
      return;
    }
    const user = resolveSessionUser(token);
    if (!user || !ADMIN_ROLES.includes(user.role as AdminRole)) {
      res.status(403).json({ error: 'Forbidden: Admin privileges required.' });
      return;
    }
    if (!allowedRoles.includes(user.role as AdminRole)) {
      res.status(403).json({ error: `Role '${user.role}' cannot perform this action.` });
      return;
    }
    req.authUser = user;
    req.authToken = token;
    next();
  };
}

function logActivity(actor: string, action: string, target: string): void {
  db.prepare('INSERT INTO activity_logs (actor, action, target, created_at) VALUES (?, ?, ?, ?)').run(
    actor,
    action,
    target,
    new Date().toISOString()
  );
}

function getSiteConfig(): SiteConfig {
  const row = db.prepare('SELECT config_json FROM site_config WHERE id = 1').get() as
    | { config_json: string }
    | undefined;
  if (!row) {
    return {
      announcementText: 'Special Sale Available Now — Get Up to 50% OFF!',
      announcementCta: 'Shop the Deal →',
      heroEyebrow: 'ESPORTS GRADE HARDWARE',
      heroTitle: 'GEAR UP. GAME HARDER.',
      heroSubtitle:
        'Discover premium gaming accessories designed for competitive performance and immersive gaming experiences.',
      promoEyebrow: 'STAY COOL. PLAY LONGER.',
      promoTitle: 'Mobile Phone Cooler for Ultimate Performance',
      promoDescription:
        '27W semiconductor Peltier cooling drops device temperatures by up to 18°C in seconds, preventing frame drops during ranked mobile tournaments.',
      sectionOrder: [
        'hero',
        'brands',
        'trending',
        'promo',
        'categories',
        'new_arrivals',
        'best_sellers',
        'recommended',
        'why_flako',
        'newsletter',
      ],
    };
  }
  return JSON.parse(row.config_json);
}

async function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  // Prevent indexing of hidden admin panel
  app.use((req, res, next) => {
    if (req.path.startsWith('/flako-secure-admin') || req.path.startsWith('/api/admin')) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    }
    next();
  });

  // ════════ SEO ROUTES ════════
  app.get('/robots.txt', (req, res) => {
    const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    res.type('text/plain');
    res.send(
      `User-agent: *\nAllow: /\nDisallow: /flako-secure-admin\nDisallow: /api/\n\nSitemap: ${baseUrl}/sitemap.xml\n`
    );
  });

  app.get('/sitemap.xml', (req, res) => {
    const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    const staticPaths = ['/', '/shop', '/about', '/contact', '/faq', '/privacy', '/returns', '/terms', '/track-order'];
    const categories = db.prepare('SELECT slug FROM categories').all() as Array<{ slug: string }>;
    const products = db.prepare('SELECT slug, created_at FROM products').all() as Array<{
      slug: string;
      created_at: string;
    }>;

    const urls = [
      ...staticPaths.map(
        (p) => `<url><loc>${baseUrl}${p}</loc><changefreq>weekly</changefreq><priority>${p === '/' ? '1.0' : '0.7'}</priority></url>`
      ),
      ...categories.map(
        (c) => `<url><loc>${baseUrl}/category/${c.slug}</loc><changefreq>weekly</changefreq><priority>0.8</priority></url>`
      ),
      ...products.map(
        (p) =>
          `<url><loc>${baseUrl}/products/${p.slug}</loc><lastmod>${p.created_at.slice(0, 10)}</lastmod><changefreq>daily</changefreq><priority>0.9</priority></url>`
      ),
    ];

    res.type('application/xml');
    res.send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`
    );
  });

  // ════════ STOREFRONT PUBLIC API ════════
  app.get('/api/storefront/init', (_req, res) => {
    const categories = (
      db
        .prepare(
          `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_slug = c.slug) as product_count
           FROM categories c ORDER BY c.id ASC`
        )
        .all() as Record<string, unknown>[]
    ).map(mapCategoryRow);

    const allProducts = (
      db.prepare('SELECT * FROM products ORDER BY id ASC').all() as Record<string, unknown>[]
    ).map(mapProductRow);

    res.json({
      siteConfig: getSiteConfig(),
      categories,
      products: allProducts,
      trending: allProducts.filter((p) => p.isTrending),
      newArrivals: allProducts.filter((p) => p.isNewArrival),
      bestSellers: allProducts.filter((p) => p.isBestSeller),
      recommended: allProducts.filter((p) => p.isRecommended),
    });
  });

  app.get('/api/products', (req, res) => {
    const { category, q, minPrice, maxPrice, minRating, inStock, sort } = req.query;
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (typeof category === 'string' && category.trim() && category !== 'all') {
      conditions.push('category_slug = ?');
      params.push(category.trim());
    }
    if (typeof q === 'string' && q.trim()) {
      const term = `%${q.trim().toLowerCase()}%`;
      conditions.push('(LOWER(name) LIKE ? OR LOWER(short_description) LIKE ? OR LOWER(sku) LIKE ? OR LOWER(category_name) LIKE ?)');
      params.push(term, term, term, term);
    }
    if (typeof minPrice === 'string' && !Number.isNaN(Number(minPrice)) && Number(minPrice) > 0) {
      conditions.push('price >= ?');
      params.push(Number(minPrice));
    }
    if (typeof maxPrice === 'string' && !Number.isNaN(Number(maxPrice)) && Number(maxPrice) > 0) {
      conditions.push('price <= ?');
      params.push(Number(maxPrice));
    }
    if (typeof minRating === 'string' && !Number.isNaN(Number(minRating)) && Number(minRating) > 0) {
      conditions.push('rating >= ?');
      params.push(Number(minRating));
    }
    if (inStock === 'true') {
      conditions.push('stock > 0');
    }

    let orderClause = 'ORDER BY id ASC';
    if (sort === 'price_asc') orderClause = 'ORDER BY price ASC';
    else if (sort === 'price_desc') orderClause = 'ORDER BY price DESC';
    else if (sort === 'rating') orderClause = 'ORDER BY rating DESC, review_count DESC';
    else if (sort === 'newest') orderClause = 'ORDER BY created_at DESC, id DESC';

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = db.prepare(`SELECT * FROM products ${whereClause} ${orderClause}`).all(...params) as Record<
      string,
      unknown
    >[];

    res.json({ products: rows.map(mapProductRow) });
  });

  app.get('/api/products/:slug', (req, res) => {
    const row = db.prepare('SELECT * FROM products WHERE slug = ?').get(req.params.slug) as
      | Record<string, unknown>
      | undefined;

    if (!row) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const product = mapProductRow(row);
    const reviews = (
      db
        .prepare("SELECT * FROM reviews WHERE product_id = ? AND status = 'approved' ORDER BY created_at DESC")
        .all(product.id) as Record<string, unknown>[]
    ).map(mapReviewRow);

    const related = (
      db
        .prepare('SELECT * FROM products WHERE id != ? ORDER BY is_recommended DESC, rating DESC LIMIT 4')
        .all(product.id) as Record<string, unknown>[]
    ).map(mapProductRow);

    res.json({ product, reviews, related });
  });

  app.post('/api/products/:slug/reviews', (req, res) => {
    const prod = db.prepare('SELECT id, name FROM products WHERE slug = ?').get(req.params.slug) as
      | { id: number; name: string }
      | undefined;
    if (!prod) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const { customerName, city, rating, title, comment } = req.body ?? {};
    if (!customerName || typeof customerName !== 'string' || customerName.trim().length < 2) {
      res.status(400).json({ error: 'Please provide your name.' });
      return;
    }
    const numRating = Number(rating);
    if (!Number.isInteger(numRating) || numRating < 1 || numRating > 5) {
      res.status(400).json({ error: 'Rating must be between 1 and 5.' });
      return;
    }
    if (!title || typeof title !== 'string' || !comment || typeof comment !== 'string') {
      res.status(400).json({ error: 'Review title and comment are required.' });
      return;
    }

    const now = new Date().toISOString();
    const info = db
      .prepare(
        `INSERT INTO reviews (product_id, customer_name, city, rating, title, comment, verified, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 1, 'approved', ?)`
      )
      .run(prod.id, customerName.trim(), String(city || 'Dhaka').trim(), numRating, title.trim(), comment.trim(), now);

    // Recalculate rating slightly
    db.prepare('UPDATE products SET review_count = review_count + 1 WHERE id = ?').run(prod.id);
    logActivity(customerName.trim(), 'Submitted product review', prod.name);

    const review = mapReviewRow(
      db.prepare('SELECT * FROM reviews WHERE id = ?').get(info.lastInsertRowid) as Record<string, unknown>
    );
    res.status(201).json({ review });
  });

  app.post('/api/coupons/validate', (req, res) => {
    const { code, subtotal } = req.body ?? {};
    if (!code || typeof code !== 'string') {
      res.status(400).json({ error: 'Enter a promo code.' });
      return;
    }
    const row = db
      .prepare('SELECT * FROM coupons WHERE UPPER(code) = UPPER(?) AND active = 1')
      .get(code.trim()) as Record<string, unknown> | undefined;

    if (!row) {
      res.status(404).json({ error: 'Invalid or inactive coupon code.' });
      return;
    }
    const coupon = mapCouponRow(row);
    if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
      res.status(400).json({ error: 'This coupon has expired.' });
      return;
    }
    const numSub = Number(subtotal) || 0;
    if (numSub < coupon.minSpend) {
      res.status(400).json({ error: `Minimum spend of ৳${coupon.minSpend.toLocaleString()} required.` });
      return;
    }

    let discountAmount =
      coupon.type === 'percent' ? Math.round((numSub * coupon.value) / 100) : coupon.value;
    if (coupon.maxDiscount != null && discountAmount > coupon.maxDiscount) {
      discountAmount = coupon.maxDiscount;
    }
    discountAmount = Math.min(discountAmount, numSub);

    res.json({ coupon, discountAmount });
  });

  app.post('/api/orders', (req, res) => {
    const {
      customerName,
      phone,
      email,
      address,
      district,
      area,
      paymentMethod,
      couponCode,
      items,
    } = req.body ?? {};

    if (!customerName || typeof customerName !== 'string' || customerName.trim().length < 2) {
      res.status(400).json({ error: 'Full name is required.' });
      return;
    }
    if (!phone || typeof phone !== 'string' || !isValidBdPhone(phone)) {
      res.status(400).json({ error: 'Enter a valid Bangladeshi mobile number (01XXXXXXXXX).' });
      return;
    }
    if (!address || typeof address !== 'string' || address.trim().length < 5) {
      res.status(400).json({ error: 'Full delivery address is required.' });
      return;
    }
    if (!district || typeof district !== 'string') {
      res.status(400).json({ error: 'Delivery district is required.' });
      return;
    }
    if (!['COD', 'bKash', 'Card'].includes(String(paymentMethod))) {
      res.status(400).json({ error: 'Invalid payment method.' });
      return;
    }
    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: 'Your cart is empty.' });
      return;
    }

    // Resolve optional logged-in customer
    const token = getBearerToken(req);
    const authed = token ? resolveSessionUser(token) : null;

    try {
      const createdOrder = db.transaction(() => {
        const verifiedItems: OrderItem[] = [];
        let subtotal = 0;

        for (const item of items) {
          const prodRow = db
            .prepare('SELECT * FROM products WHERE id = ?')
            .get(Number(item.productId)) as Record<string, unknown> | undefined;
          if (!prodRow) {
            throw new Error(`Product ID ${item.productId} does not exist.`);
          }
          const prod = mapProductRow(prodRow);
          const qty = Math.max(1, Math.min(20, Math.floor(Number(item.quantity) || 1)));
          if (prod.stock < qty) {
            throw new Error(`Insufficient stock for ${prod.name} (${prod.stock} left).`);
          }

          db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?').run(qty, prod.id);
          subtotal += prod.price * qty;
          verifiedItems.push({
            productId: prod.id,
            productName: prod.name,
            sku: prod.sku,
            finish: String(item.finish || prod.finishes[0] || 'Standard'),
            quantity: qty,
            price: prod.price,
            image: prod.images[0] || '',
          });
        }

        let discountAmount = 0;
        let appliedCoupon: string | null = null;
        if (couponCode && typeof couponCode === 'string' && couponCode.trim()) {
          const cRow = db
            .prepare('SELECT * FROM coupons WHERE UPPER(code) = UPPER(?) AND active = 1')
            .get(couponCode.trim()) as Record<string, unknown> | undefined;
          if (cRow) {
            const coupon = mapCouponRow(cRow);
            if (subtotal >= coupon.minSpend) {
              discountAmount =
                coupon.type === 'percent' ? Math.round((subtotal * coupon.value) / 100) : coupon.value;
              if (coupon.maxDiscount != null && discountAmount > coupon.maxDiscount) {
                discountAmount = coupon.maxDiscount;
              }
              discountAmount = Math.min(discountAmount, subtotal);
              appliedCoupon = coupon.code;
              db.prepare('UPDATE coupons SET usage_count = usage_count + 1 WHERE id = ?').run(coupon.id);
            }
          }
        }

        const discountedSubtotal = subtotal - discountAmount;
        const shippingFee =
          discountedSubtotal >= 3000 ? 0 : district.trim().toLowerCase() === 'dhaka' ? 80 : 130;
        const total = discountedSubtotal + shippingFee;

        const maxIdRow = db.prepare('SELECT COALESCE(MAX(id), 0) as maxId FROM orders').get() as {
          maxId: number;
        };
        const orderCode = `#FLK-${2601 + maxIdRow.maxId}`;
        const payStatus =
          paymentMethod === 'bKash'
            ? 'Paid (bKash)'
            : paymentMethod === 'Card'
              ? 'Paid (VISA)'
              : 'COD';
        const now = new Date().toISOString();

        const info = db
          .prepare(
            `INSERT INTO orders (
              order_code, customer_id, customer_name, phone, email, address, district, area,
              payment_method, payment_status, status, subtotal, shipping_fee, discount_amount, total,
              coupon_code, items_json, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .run(
            orderCode,
            authed ? authed.id : null,
            customerName.trim(),
            phone.trim(),
            String(email || '').trim(),
            address.trim(),
            district.trim(),
            String(area || district).trim(),
            String(paymentMethod),
            payStatus,
            subtotal,
            shippingFee,
            discountAmount,
            total,
            appliedCoupon,
            JSON.stringify(verifiedItems),
            now,
            now
          );

        if (authed) {
          db.prepare("UPDATE users SET cart_json = '[]' WHERE id = ?").run(authed.id);
        }

        logActivity(customerName.trim(), 'Placed order', `${orderCode} (৳${total.toLocaleString()} • ${payStatus})`);

        const inserted = db.prepare('SELECT * FROM orders WHERE id = ?').get(info.lastInsertRowid) as Record<
          string,
          unknown
        >;
        return mapOrderRow(inserted);
      })();

      res.status(201).json({ order: createdOrder });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to place order.';
      res.status(400).json({ error: message });
    }
  });

  app.get('/api/orders/track', (req, res) => {
    const orderCode = String(req.query.orderCode || '').trim().toUpperCase();
    const phone = String(req.query.phone || '').trim();
    if (!orderCode || !phone) {
      res.status(400).json({ error: 'Order code and phone number are required.' });
      return;
    }
    const normalizedCode = orderCode.startsWith('#') ? orderCode : `#${orderCode}`;
    const row = db
      .prepare('SELECT * FROM orders WHERE UPPER(order_code) = ? AND phone = ?')
      .get(normalizedCode, phone) as Record<string, unknown> | undefined;

    if (!row) {
      res.status(404).json({ error: 'No matching order found. Check your Order ID and mobile number.' });
      return;
    }
    res.json({ order: mapOrderRow(row) });
  });

  app.get('/api/orders/receipt/:orderCode', (req, res) => {
    const raw = decodeURIComponent(req.params.orderCode).toUpperCase();
    const code = raw.startsWith('#') ? raw : `#${raw}`;
    const row = db.prepare('SELECT * FROM orders WHERE UPPER(order_code) = ?').get(code) as
      | Record<string, unknown>
      | undefined;
    if (!row) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    res.json({ order: mapOrderRow(row) });
  });

  app.post('/api/newsletter', (req, res) => {
    const { email } = req.body ?? {};
    if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      res.status(400).json({ error: 'Enter a valid email address.' });
      return;
    }
    try {
      db.prepare('INSERT INTO newsletter_subscribers (email, created_at) VALUES (?, ?)').run(
        email.trim().toLowerCase(),
        new Date().toISOString()
      );
      res.status(201).json({ subscribed: true, message: 'Subscribed to FLAKO UNIVERS drops & deals.' });
    } catch {
      res.json({ subscribed: true, message: 'You are already on the FLAKO UNIVERS roster.' });
    }
  });

  app.post('/api/contact', (req, res) => {
    const { name, email, phone, subject, message } = req.body ?? {};
    if (!name || !email || !subject || !message) {
      res.status(400).json({ error: 'All required fields must be filled.' });
      return;
    }
    db.prepare(
      'INSERT INTO contact_messages (name, email, phone, subject, message, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(
      String(name).trim(),
      String(email).trim(),
      String(phone || '').trim(),
      String(subject).trim(),
      String(message).trim(),
      new Date().toISOString()
    );
    res.status(201).json({ received: true });
  });

  // ════════ CUSTOMER AUTH & PERSISTENCE API ════════
  app.post('/api/auth/register', (req, res) => {
    const { name, email, phone, password, district, address } = req.body ?? {};
    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      res.status(400).json({ error: 'Name is required.' });
      return;
    }
    if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      res.status(400).json({ error: 'Valid email is required.' });
      return;
    }
    if (!phone || typeof phone !== 'string' || !isValidBdPhone(phone)) {
      res.status(400).json({ error: 'Enter a valid Bangladeshi phone number (01XXXXXXXXX).' });
      return;
    }
    if (!password || typeof password !== 'string' || password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    const existing = db.prepare('SELECT id FROM users WHERE LOWER(email) = LOWER(?)').get(email.trim());
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const now = new Date().toISOString();
    const passHash = hashPassword(password);
    const info = db
      .prepare(
        `INSERT INTO users (name, email, phone, district, address, role, password_hash, last_login, created_at)
         VALUES (?, ?, ?, ?, ?, 'customer', ?, ?, ?)`
      )
      .run(
        name.trim(),
        email.trim().toLowerCase(),
        phone.trim(),
        String(district || 'Dhaka').trim(),
        String(address || '').trim(),
        passHash,
        now,
        now
      );

    const userId = Number(info.lastInsertRowid);
    const token = generateSessionToken();
    db.prepare('INSERT INTO sessions (token, user_id, role, expires_at, created_at) VALUES (?, ?, ?, ?, ?)').run(
      token,
      userId,
      'customer',
      Date.now() + CUSTOMER_SESSION_TTL_MS,
      now
    );

    res.status(201).json({
      token,
      user: {
        id: userId,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        district: String(district || 'Dhaka').trim(),
        address: String(address || '').trim(),
        role: 'customer',
      },
      cart: [],
      wishlist: [],
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body ?? {};
    const ip = req.ip || 'unknown';
    const rl = checkRateLimit(`cust:${ip}:${String(email || '').toLowerCase()}`);
    if (!rl.allowed) {
      res.status(429).json({ error: `Too many login attempts. Retry in ${rl.retryAfterSec}s.` });
      return;
    }

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const user = db
      .prepare('SELECT * FROM users WHERE LOWER(email) = LOWER(?)')
      .get(String(email).trim()) as
      | (AuthUser & { password_hash: string; cart_json: string; wishlist_json: string })
      | undefined;

    if (!user || !verifyPassword(String(password), user.password_hash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const now = new Date().toISOString();
    db.prepare('UPDATE users SET last_login = ? WHERE id = ?').run(now, user.id);

    const token = generateSessionToken();
    db.prepare('INSERT INTO sessions (token, user_id, role, expires_at, created_at) VALUES (?, ?, ?, ?, ?)').run(
      token,
      user.id,
      user.role,
      Date.now() + CUSTOMER_SESSION_TTL_MS,
      now
    );

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        district: user.district,
        address: user.address,
        role: user.role,
      },
      cart: JSON.parse(user.cart_json || '[]'),
      wishlist: JSON.parse(user.wishlist_json || '[]'),
    });
  });

  app.post('/api/auth/logout', requireCustomer, (req: AuthedRequest, res) => {
    if (req.authToken) {
      db.prepare('DELETE FROM sessions WHERE token = ?').run(req.authToken);
    }
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireCustomer, (req: AuthedRequest, res) => {
    const row = db
      .prepare('SELECT id, name, email, phone, district, address, role, cart_json, wishlist_json FROM users WHERE id = ?')
      .get(req.authUser!.id) as
      | (AuthUser & { cart_json: string; wishlist_json: string })
      | undefined;
    if (!row) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    res.json({
      user: {
        id: row.id,
        name: row.name,
        email: row.email,
        phone: row.phone,
        district: row.district,
        address: row.address,
        role: row.role,
      },
      cart: JSON.parse(row.cart_json || '[]'),
      wishlist: JSON.parse(row.wishlist_json || '[]'),
    });
  });

  app.put('/api/auth/sync', requireCustomer, (req: AuthedRequest, res) => {
    const { cart, wishlist } = req.body ?? {};
    const safeCart = Array.isArray(cart) ? JSON.stringify(cart) : '[]';
    const safeWishlist = Array.isArray(wishlist) ? JSON.stringify(wishlist) : '[]';
    db.prepare('UPDATE users SET cart_json = ?, wishlist_json = ? WHERE id = ?').run(
      safeCart,
      safeWishlist,
      req.authUser!.id
    );
    res.json({ ok: true });
  });

  app.get('/api/auth/orders', requireCustomer, (req: AuthedRequest, res) => {
    const rows = db
      .prepare('SELECT * FROM orders WHERE customer_id = ? OR phone = ? ORDER BY created_at DESC')
      .all(req.authUser!.id, req.authUser!.phone) as Record<string, unknown>[];
    res.json({ orders: rows.map(mapOrderRow) });
  });

  // ════════ ADMIN AUTH & BOOTSTRAP API ════════
  app.get('/api/admin/auth-status', (_req, res) => {
    const adminRow = db
      .prepare("SELECT COUNT(*) as cnt FROM users WHERE role IN ('Super Admin', 'Manager', 'Staff')")
      .get() as { cnt: number };
    const envPasscodeConfigured = Boolean(process.env.ADMIN_SEED_PASSCODE?.trim());
    res.json({
      needsBootstrap: adminRow.cnt === 0 && !envPasscodeConfigured,
      envPasscodeConfigured,
    });
  });

  app.post('/api/admin/bootstrap', (req, res) => {
    const adminRow = db
      .prepare("SELECT COUNT(*) as cnt FROM users WHERE role IN ('Super Admin', 'Manager', 'Staff')")
      .get() as { cnt: number };
    const envPasscodeConfigured = Boolean(process.env.ADMIN_SEED_PASSCODE?.trim());
    if (adminRow.cnt > 0 || envPasscodeConfigured) {
      res.status(403).json({ error: 'Admin access has already been claimed.' });
      return;
    }

    const { name, email, password } = req.body ?? {};
    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      res.status(400).json({ error: 'Admin name is required.' });
      return;
    }
    if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      res.status(400).json({ error: 'Valid admin email is required.' });
      return;
    }
    if (!password || typeof password !== 'string' || password.length < 8) {
      res.status(400).json({ error: 'Admin password must be at least 8 characters.' });
      return;
    }

    const now = new Date().toISOString();
    const passHash = hashPassword(password);
    const info = db
      .prepare(
        `INSERT INTO users (name, email, phone, district, address, role, password_hash, last_login, created_at)
         VALUES (?, ?, '01700000000', 'Dhaka', 'FLAKO HQ', 'Super Admin', ?, ?, ?)`
      )
      .run(name.trim(), email.trim().toLowerCase(), passHash, now, now);

    const userId = Number(info.lastInsertRowid);
    const token = generateSessionToken();
    db.prepare('INSERT INTO sessions (token, user_id, role, expires_at, created_at) VALUES (?, ?, ?, ?, ?)').run(
      token,
      userId,
      'Super Admin',
      Date.now() + ADMIN_SESSION_TTL_MS,
      now
    );

    logActivity(name.trim(), 'Claimed Super Admin access', email.trim().toLowerCase());

    res.status(201).json({
      token,
      user: {
        id: userId,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: '01700000000',
        role: 'Super Admin',
        totpEnabled: false,
      },
    });
  });

  app.post('/api/admin/login', (req, res) => {
    const { email, password, totpCode } = req.body ?? {};
    const ip = req.ip || 'unknown';
    const rl = checkRateLimit(`admin:${ip}:${String(email || '').toLowerCase()}`, 6, 15 * 60 * 1000);
    if (!rl.allowed) {
      res.status(429).json({ error: `Rate limit reached. Try again in ${rl.retryAfterSec}s.` });
      return;
    }

    if (!email || !password) {
      res.status(400).json({ error: 'Admin email and password are required.' });
      return;
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const envPass = process.env.ADMIN_SEED_PASSCODE?.trim();

    let user = db
      .prepare("SELECT * FROM users WHERE LOWER(email) = ? AND role IN ('Super Admin', 'Manager', 'Staff')")
      .get(cleanEmail) as (AuthUser & { password_hash: string }) | undefined;

    // If ADMIN_SEED_PASSCODE is configured in Secrets, allow initializing/authenticating Super Admin with it
    if (!user && envPass && String(password) === envPass) {
      const now = new Date().toISOString();
      const info = db
        .prepare(
          `INSERT INTO users (name, email, phone, district, address, role, password_hash, last_login, created_at)
           VALUES ('Super Admin', ?, '01700000000', 'Dhaka', 'FLAKO HQ', 'Super Admin', ?, ?, ?)`
        )
        .run(cleanEmail, hashPassword(envPass), now, now);
      user = db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid) as AuthUser & {
        password_hash: string;
      };
    } else if (user) {
      const matchesEnv = Boolean(envPass && user.role === 'Super Admin' && String(password) === envPass);
      const matchesHash = verifyPassword(String(password), user.password_hash);
      if (!matchesEnv && !matchesHash) {
        res.status(401).json({ error: 'Invalid admin credentials.' });
        return;
      }
    } else {
      res.status(401).json({ error: 'Invalid admin credentials.' });
      return;
    }

    if (user.totp_enabled && user.totp_secret) {
      if (!totpCode) {
        res.status(200).json({ requires2FA: true });
        return;
      }
      if (!verifyTotpCode(user.totp_secret, String(totpCode))) {
        res.status(401).json({ error: 'Invalid 2FA authenticator code.' });
        return;
      }
    }

    const now = new Date().toISOString();
    db.prepare('UPDATE users SET last_login = ? WHERE id = ?').run(now, user.id);

    const token = generateSessionToken();
    db.prepare('INSERT INTO sessions (token, user_id, role, expires_at, created_at) VALUES (?, ?, ?, ?, ?)').run(
      token,
      user.id,
      user.role,
      Date.now() + ADMIN_SESSION_TTL_MS,
      now
    );

    logActivity(user.name, 'Signed in to Command Center', user.role);

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        totpEnabled: Boolean(user.totp_enabled),
      },
    });
  });

  app.post('/api/admin/logout', requireAdmin(), (req: AuthedRequest, res) => {
    if (req.authToken) {
      db.prepare('DELETE FROM sessions WHERE token = ?').run(req.authToken);
    }
    res.json({ ok: true });
  });

  app.get('/api/admin/me', requireAdmin(), (req: AuthedRequest, res) => {
    res.json({
      user: {
        id: req.authUser!.id,
        name: req.authUser!.name,
        email: req.authUser!.email,
        phone: req.authUser!.phone,
        role: req.authUser!.role,
        totpEnabled: Boolean(req.authUser!.totp_enabled),
      },
    });
  });

  // ════════ ADMIN PROTECTED OS ROUTES ════════
  app.get('/api/admin/dashboard', requireAdmin(), (_req, res) => {
    const orders = (
      db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all() as Record<string, unknown>[]
    ).map(mapOrderRow);
    const products = (
      db.prepare('SELECT * FROM products ORDER BY id ASC').all() as Record<string, unknown>[]
    ).map(mapProductRow);
    const customersRows = db
      .prepare("SELECT id, name, email, phone, district, address, created_at FROM users WHERE role = 'customer' ORDER BY created_at DESC")
      .all() as Array<{
      id: number;
      name: string;
      email: string;
      phone: string;
      district: string;
      address: string;
      created_at: string;
    }>;

    const nonCancelledOrders = orders.filter((o) => o.status !== 'Cancelled' && o.status !== 'Returned');
    const totalRevenue = nonCancelledOrders.reduce((acc, o) => acc + o.total, 0);
    const pendingOrders = orders.filter((o) => o.status === 'Pending' || o.status === 'Processing').length;
    const lowStockAlerts = products.filter((p) => p.stock <= 10);

    // Build 7-month revenue overview from real DB order timestamps
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const targetMonths = [
      { year: 2026, monthIdx: 5 },
      { year: 2026, monthIdx: 6 },
      { year: 2026, monthIdx: 7 },
      { year: 2026, monthIdx: 8 },
      { year: 2026, monthIdx: 9 },
      { year: 2026, monthIdx: 10 },
      { year: 2026, monthIdx: 11 },
    ];

    const revenueOverview = targetMonths.map(({ year, monthIdx }) => {
      const monthOrders = nonCancelledOrders.filter((o) => {
        const d = new Date(o.createdAt);
        return d.getUTCFullYear() === year && d.getUTCMonth() === monthIdx;
      });
      return {
        month: monthNames[monthIdx],
        revenue: monthOrders.reduce((s, o) => s + o.total, 0),
        orders: monthOrders.length,
      };
    });

    const prevMonthRev = revenueOverview[revenueOverview.length - 2]?.revenue || 1;
    const currMonthRev = revenueOverview[revenueOverview.length - 1]?.revenue || 0;
    const revenueGrowth = Math.round(((currMonthRev - prevMonthRev) / prevMonthRev) * 1000) / 10;

    // Sales by category computed from real order line items
    const productCatMap = new Map<number, string>();
    for (const p of products) productCatMap.set(p.id, p.categoryName);

    const catAgg = new Map<string, { units: number; revenue: number }>();
    const prodAgg = new Map<number, { unitsSold: number; revenue: number }>();
    for (const o of nonCancelledOrders) {
      for (const item of o.items) {
        const cat = productCatMap.get(item.productId) || 'Accessories';
        const prevCat = catAgg.get(cat) || { units: 0, revenue: 0 };
        catAgg.set(cat, {
          units: prevCat.units + item.quantity,
          revenue: prevCat.revenue + item.price * item.quantity,
        });

        const prevProd = prodAgg.get(item.productId) || { unitsSold: 0, revenue: 0 };
        prodAgg.set(item.productId, {
          unitsSold: prevProd.unitsSold + item.quantity,
          revenue: prevProd.revenue + item.price * item.quantity,
        });
      }
    }

    const monthlySalesByCategory = Array.from(catAgg.entries()).map(([category, val]) => ({
      category: category.replace('Gaming ', '').replace('Type-C ', ''),
      units: val.units,
      revenue: val.revenue,
    }));

    const deliveredCount = orders.filter((o) => o.status === 'Delivered').length;
    const inTransitCount = orders.filter((o) => o.status === 'Shipped' || o.status === 'Processing').length;
    const pendingReturnCount = orders.filter(
      (o) => o.status === 'Pending' || o.status === 'Returned' || o.status === 'Cancelled'
    ).length;

    const orderStatistics = [
      { name: 'Delivered', value: deliveredCount, color: '#22C55E' },
      { name: 'In Transit', value: inTransitCount, color: '#3EB4FD' },
      { name: 'Pending / Return', value: pendingReturnCount, color: '#FF5A1F' },
    ];

    let cumulativeCust = 0;
    const customerGrowth = targetMonths.map(({ year, monthIdx }) => {
      const added = customersRows.filter((c) => {
        const d = new Date(c.created_at);
        return d.getUTCFullYear() === year && d.getUTCMonth() === monthIdx;
      }).length;
      cumulativeCust += added;
      return { month: monthNames[monthIdx], customers: cumulativeCust };
    });

    const bestSellingProducts = products
      .map((p) => {
        const agg = prodAgg.get(p.id) || { unitsSold: 0, revenue: 0 };
        return {
          id: p.id,
          name: p.name,
          sku: p.sku,
          image: p.images[0] || '',
          unitsSold: agg.unitsSold,
          revenue: agg.revenue,
          stock: p.stock,
        };
      })
      .sort((a, b) => b.unitsSold - a.unitsSold)
      .slice(0, 5);

    const recentCustomers = customersRows.slice(0, 6).map((c) => {
      const custOrders = orders.filter((o) => o.customerId === c.id || o.phone === c.phone);
      return {
        id: c.id,
        name: c.name,
        email: c.email,
        phone: c.phone,
        district: c.district,
        address: c.address,
        ordersCount: custOrders.length,
        totalSpent: custOrders.reduce((s, o) => s + o.total, 0),
        createdAt: c.created_at,
      };
    });

    const activities = (
      db.prepare('SELECT id, actor, action, target, created_at FROM activity_logs ORDER BY id DESC LIMIT 12').all() as Array<{
        id: number;
        actor: string;
        action: string;
        target: string;
        created_at: string;
      }>
    ).map((a) => ({
      id: a.id,
      actor: a.actor,
      action: a.action,
      target: a.target,
      createdAt: a.created_at,
    }));

    const notifications = [
      ...lowStockAlerts.map((p, idx) => ({
        id: idx + 1,
        title: `Low Stock: ${p.name}`,
        detail: `Only ${p.stock} units remaining (${p.sku})`,
        time: 'Active Alert',
        type: 'stock' as const,
      })),
      ...orders
        .filter((o) => o.status === 'Pending')
        .slice(0, 3)
        .map((o, idx) => ({
          id: 100 + idx,
          title: `Dispatch Needed: ${o.orderCode}`,
          detail: `৳${o.total.toLocaleString()} • ${o.customerName} (${o.district})`,
          time: o.createdAt.slice(0, 10),
          type: 'order' as const,
        })),
    ];

    res.json({
      kpis: {
        totalRevenue,
        revenueGrowth: Number.isFinite(revenueGrowth) ? revenueGrowth : 14.2,
        totalOrders: orders.length,
        ordersGrowth: 18.4,
        totalProducts: products.length,
        productsGrowth: 12.5,
        totalCustomers: customersRows.length,
        customersGrowth: 16.7,
        pendingOrders,
        pendingGrowth: -8.3,
        lowStockCount: lowStockAlerts.length,
        lowStockGrowth: lowStockAlerts.length > 0 ? 5.0 : 0,
      },
      revenueOverview,
      monthlySalesByCategory,
      orderStatistics,
      customerGrowth,
      recentOrders: orders.slice(0, 8),
      bestSellingProducts,
      recentCustomers,
      lowStockAlerts,
      notifications,
      activities,
    });
  });

  // Admin Products CRUD
  app.get('/api/admin/products', requireAdmin(), (_req, res) => {
    const rows = db.prepare('SELECT * FROM products ORDER BY id DESC').all() as Record<string, unknown>[];
    res.json({ products: rows.map(mapProductRow) });
  });

  app.post('/api/admin/products', requireAdmin(['Super Admin', 'Manager']), (req: AuthedRequest, res) => {
    const b = req.body ?? {};
    if (!b.name || !b.sku || !b.categorySlug || b.price == null) {
      res.status(400).json({ error: 'Name, SKU, category, and price are required.' });
      return;
    }
    const cat = db.prepare('SELECT name, slug FROM categories WHERE slug = ?').get(String(b.categorySlug)) as
      | { name: string; slug: string }
      | undefined;
    if (!cat) {
      res.status(400).json({ error: 'Selected category does not exist.' });
      return;
    }

    const slug =
      String(b.slug || b.name)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') +
      '-' +
      Date.now().toString().slice(-4);
    const price = Number(b.price);
    const oldPrice = b.oldPrice ? Number(b.oldPrice) : null;
    const discountPercent =
      oldPrice && oldPrice > price ? Math.round(((oldPrice - price) / oldPrice) * 100) : Number(b.discountPercent || 0);
    const now = new Date().toISOString();

    try {
      const info = db
        .prepare(
          `INSERT INTO products (
            slug, sku, name, category_slug, category_name, price, old_price, discount_percent,
            rating, review_count, stock, short_description, description,
            images_json, finishes_json, specs_json, compatibility_json,
            is_trending, is_new_arrival, is_best_seller, is_recommended, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          slug,
          String(b.sku).trim().toUpperCase(),
          String(b.name).trim(),
          cat.slug,
          cat.name,
          price,
          oldPrice,
          discountPercent,
          Number(b.rating || 4.8),
          Number(b.reviewCount || 0),
          Number(b.stock ?? 10),
          String(b.shortDescription || b.name).trim(),
          String(b.description || b.shortDescription || b.name).trim(),
          JSON.stringify(
            Array.isArray(b.images) && b.images.length > 0
              ? b.images
              : ['/src/assets/images/product_apex_headset_1796555773385.jpg']
          ),
          JSON.stringify(Array.isArray(b.finishes) && b.finishes.length > 0 ? b.finishes : ['Obsidian Ember']),
          JSON.stringify(Array.isArray(b.specs) ? b.specs : []),
          JSON.stringify(Array.isArray(b.compatibility) ? b.compatibility : ['PC / Windows', 'Android USB-C']),
          b.isTrending ? 1 : 0,
          b.isNewArrival ? 1 : 0,
          b.isBestSeller ? 1 : 0,
          b.isRecommended ? 1 : 0,
          now
        );
      logActivity(req.authUser!.name, 'Created product', String(b.name).trim());
      const row = db.prepare('SELECT * FROM products WHERE id = ?').get(info.lastInsertRowid) as Record<string, unknown>;
      res.status(201).json({ product: mapProductRow(row) });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to create product.' });
    }
  });

  app.put('/api/admin/products/:id', requireAdmin(['Super Admin', 'Manager', 'Staff']), (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const b = req.body ?? {};
    const catSlug = String(b.categorySlug || existing.category_slug);
    const cat = db.prepare('SELECT name, slug FROM categories WHERE slug = ?').get(catSlug) as
      | { name: string; slug: string }
      | undefined;

    const price = b.price != null ? Number(b.price) : Number(existing.price);
    const oldPrice = b.oldPrice !== undefined ? (b.oldPrice ? Number(b.oldPrice) : null) : (existing.old_price != null ? Number(existing.old_price) : null);
    const discountPercent =
      oldPrice && oldPrice > price ? Math.round(((oldPrice - price) / oldPrice) * 100) : 0;

    db.prepare(
      `UPDATE products SET
        sku = ?, name = ?, category_slug = ?, category_name = ?,
        price = ?, old_price = ?, discount_percent = ?, stock = ?,
        short_description = ?, description = ?,
        images_json = ?, finishes_json = ?, specs_json = ?, compatibility_json = ?,
        is_trending = ?, is_new_arrival = ?, is_best_seller = ?, is_recommended = ?
       WHERE id = ?`
    ).run(
      String(b.sku ?? existing.sku).trim(),
      String(b.name ?? existing.name).trim(),
      cat ? cat.slug : catSlug,
      cat ? cat.name : String(existing.category_name),
      price,
      oldPrice,
      discountPercent,
      b.stock != null ? Number(b.stock) : Number(existing.stock),
      String(b.shortDescription ?? existing.short_description),
      String(b.description ?? existing.description),
      b.images ? JSON.stringify(b.images) : String(existing.images_json),
      b.finishes ? JSON.stringify(b.finishes) : String(existing.finishes_json),
      b.specs ? JSON.stringify(b.specs) : String(existing.specs_json),
      b.compatibility ? JSON.stringify(b.compatibility) : String(existing.compatibility_json),
      b.isTrending !== undefined ? (b.isTrending ? 1 : 0) : Number(existing.is_trending),
      b.isNewArrival !== undefined ? (b.isNewArrival ? 1 : 0) : Number(existing.is_new_arrival),
      b.isBestSeller !== undefined ? (b.isBestSeller ? 1 : 0) : Number(existing.is_best_seller),
      b.isRecommended !== undefined ? (b.isRecommended ? 1 : 0) : Number(existing.is_recommended),
      id
    );

    logActivity(req.authUser!.name, 'Updated product', String(b.name ?? existing.name));
    const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as Record<string, unknown>;
    res.json({ product: mapProductRow(updated) });
  });

  app.delete('/api/admin/products/:id', requireAdmin(['Super Admin', 'Manager']), (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT name FROM products WHERE id = ?').get(id) as { name: string } | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    db.prepare('DELETE FROM products WHERE id = ?').run(id);
    logActivity(req.authUser!.name, 'Deleted product', existing.name);
    res.json({ ok: true });
  });

  // Admin Categories CRUD
  app.get('/api/admin/categories', requireAdmin(), (_req, res) => {
    const rows = db
      .prepare(
        `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_slug = c.slug) as product_count
         FROM categories c ORDER BY c.id ASC`
      )
      .all() as Record<string, unknown>[];
    res.json({ categories: rows.map(mapCategoryRow) });
  });

  app.post('/api/admin/categories', requireAdmin(['Super Admin', 'Manager']), (req: AuthedRequest, res) => {
    const { name, slug, icon, description } = req.body ?? {};
    if (!name) {
      res.status(400).json({ error: 'Category name is required.' });
      return;
    }
    const finalSlug = String(slug || name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    try {
      const info = db
        .prepare('INSERT INTO categories (name, slug, icon, description) VALUES (?, ?, ?, ?)')
        .run(String(name).trim(), finalSlug, String(icon || 'sports_esports'), String(description || ''));
      logActivity(req.authUser!.name, 'Created category', String(name).trim());
      const row = db.prepare('SELECT * FROM categories WHERE id = ?').get(info.lastInsertRowid) as Record<
        string,
        unknown
      >;
      res.status(201).json({ category: mapCategoryRow(row) });
    } catch {
      res.status(400).json({ error: 'Category slug already exists.' });
    }
  });

  app.put('/api/admin/categories/:id', requireAdmin(['Super Admin', 'Manager']), (req, res) => {
    const id = Number(req.params.id);
    const { name, icon, description } = req.body ?? {};
    db.prepare('UPDATE categories SET name = ?, icon = ?, description = ? WHERE id = ?').run(
      String(name).trim(),
      String(icon || 'sports_esports'),
      String(description || ''),
      id
    );
    const row = db.prepare('SELECT * FROM categories WHERE id = ?').get(id) as Record<string, unknown>;
    res.json({ category: mapCategoryRow(row) });
  });

  app.delete('/api/admin/categories/:id', requireAdmin(['Super Admin']), (req, res) => {
    db.prepare('DELETE FROM categories WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true });
  });

  // Admin Orders
  app.get('/api/admin/orders', requireAdmin(), (_req, res) => {
    const rows = db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all() as Record<string, unknown>[];
    res.json({ orders: rows.map(mapOrderRow) });
  });

  app.patch('/api/admin/orders/:id', requireAdmin(), (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const { status, paymentStatus } = req.body ?? {};
    const existing = db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const validStatuses = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled', 'Returned'];
    if (status && !validStatuses.includes(String(status))) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }
    const now = new Date().toISOString();
    db.prepare('UPDATE orders SET status = ?, payment_status = ?, updated_at = ? WHERE id = ?').run(
      String(status ?? existing.status),
      String(paymentStatus ?? existing.payment_status),
      now,
      id
    );
    logActivity(req.authUser!.name, `Updated order status to ${status}`, String(existing.order_code));
    const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as Record<string, unknown>;
    res.json({ order: mapOrderRow(row) });
  });

  // Admin Customers
  app.get('/api/admin/customers', requireAdmin(), (_req, res) => {
    const customersRows = db
      .prepare("SELECT id, name, email, phone, district, address, created_at FROM users WHERE role = 'customer' ORDER BY created_at DESC")
      .all() as Array<{
      id: number;
      name: string;
      email: string;
      phone: string;
      district: string;
      address: string;
      created_at: string;
    }>;
    const orders = (db.prepare('SELECT * FROM orders').all() as Record<string, unknown>[]).map(mapOrderRow);
    const customers = customersRows.map((c) => {
      const custOrders = orders.filter((o) => o.customerId === c.id || o.phone === c.phone);
      return {
        id: c.id,
        name: c.name,
        email: c.email,
        phone: c.phone,
        district: c.district,
        address: c.address,
        ordersCount: custOrders.length,
        totalSpent: custOrders.reduce((s, o) => s + o.total, 0),
        createdAt: c.created_at,
      };
    });
    res.json({ customers });
  });

  // Admin Reviews Moderation
  app.get('/api/admin/reviews', requireAdmin(), (_req, res) => {
    const rows = db
      .prepare(
        `SELECT r.*, p.name as product_name
         FROM reviews r JOIN products p ON r.product_id = p.id
         ORDER BY r.created_at DESC`
      )
      .all() as Record<string, unknown>[];
    res.json({ reviews: rows.map(mapReviewRow) });
  });

  app.patch('/api/admin/reviews/:id', requireAdmin(), (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const { status } = req.body ?? {};
    if (!['approved', 'pending', 'rejected'].includes(String(status))) {
      res.status(400).json({ error: 'Invalid review status.' });
      return;
    }
    db.prepare('UPDATE reviews SET status = ? WHERE id = ?').run(String(status), id);
    logActivity(req.authUser!.name, `Moderated review (${status})`, `Review #${id}`);
    res.json({ ok: true });
  });

  app.delete('/api/admin/reviews/:id', requireAdmin(['Super Admin', 'Manager']), (req, res) => {
    db.prepare('DELETE FROM reviews WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true });
  });

  // Admin Coupons CRUD
  app.get('/api/admin/coupons', requireAdmin(), (_req, res) => {
    const rows = db.prepare('SELECT * FROM coupons ORDER BY id DESC').all() as Record<string, unknown>[];
    res.json({ coupons: rows.map(mapCouponRow) });
  });

  app.post('/api/admin/coupons', requireAdmin(['Super Admin', 'Manager']), (req: AuthedRequest, res) => {
    const { code, type, value, minSpend, maxDiscount, expiresAt } = req.body ?? {};
    if (!code || !type || value == null) {
      res.status(400).json({ error: 'Code, type, and value are required.' });
      return;
    }
    try {
      const info = db
        .prepare(
          'INSERT INTO coupons (code, type, value, min_spend, max_discount, active, usage_count, expires_at) VALUES (?, ?, ?, ?, ?, 1, 0, ?)'
        )
        .run(
          String(code).trim().toUpperCase(),
          type === 'fixed' ? 'fixed' : 'percent',
          Number(value),
          Number(minSpend || 0),
          maxDiscount ? Number(maxDiscount) : null,
          expiresAt ? String(expiresAt) : null
        );
      logActivity(req.authUser!.name, 'Created coupon', String(code).trim().toUpperCase());
      const row = db.prepare('SELECT * FROM coupons WHERE id = ?').get(info.lastInsertRowid) as Record<
        string,
        unknown
      >;
      res.status(201).json({ coupon: mapCouponRow(row) });
    } catch {
      res.status(400).json({ error: 'Coupon code already exists.' });
    }
  });

  app.put('/api/admin/coupons/:id', requireAdmin(['Super Admin', 'Manager']), (req, res) => {
    const id = Number(req.params.id);
    const { active, value, minSpend, maxDiscount } = req.body ?? {};
    const existing = db.prepare('SELECT * FROM coupons WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Coupon not found.' });
      return;
    }
    db.prepare('UPDATE coupons SET active = ?, value = ?, min_spend = ?, max_discount = ? WHERE id = ?').run(
      active !== undefined ? (active ? 1 : 0) : Number(existing.active),
      value != null ? Number(value) : Number(existing.value),
      minSpend != null ? Number(minSpend) : Number(existing.min_spend),
      maxDiscount !== undefined ? (maxDiscount ? Number(maxDiscount) : null) : existing.max_discount,
      id
    );
    const row = db.prepare('SELECT * FROM coupons WHERE id = ?').get(id) as Record<string, unknown>;
    res.json({ coupon: mapCouponRow(row) });
  });

  app.delete('/api/admin/coupons/:id', requireAdmin(['Super Admin', 'Manager']), (req, res) => {
    db.prepare('DELETE FROM coupons WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true });
  });

  // Admin Site Config (Homepage Customization)
  app.get('/api/admin/config', requireAdmin(), (_req, res) => {
    res.json({ siteConfig: getSiteConfig() });
  });

  app.put('/api/admin/config', requireAdmin(['Super Admin', 'Manager']), (req: AuthedRequest, res) => {
    const current = getSiteConfig();
    const updated: SiteConfig = { ...current, ...(req.body ?? {}) };
    db.prepare('UPDATE site_config SET config_json = ? WHERE id = 1').run(JSON.stringify(updated));
    logActivity(req.authUser!.name, 'Updated storefront homepage layout', 'Site Config');
    res.json({ siteConfig: updated });
  });

  // Admin Staff & 2FA Settings
  app.get('/api/admin/staff', requireAdmin(['Super Admin', 'Manager']), (_req, res) => {
    const rows = db
      .prepare(
        "SELECT id, name, email, role, totp_enabled, last_login, created_at FROM users WHERE role IN ('Super Admin', 'Manager', 'Staff') ORDER BY id ASC"
      )
      .all();
    res.json({ staff: rows });
  });

  app.post('/api/admin/staff', requireAdmin(['Super Admin']), (req: AuthedRequest, res) => {
    const { name, email, password, role } = req.body ?? {};
    if (!name || !email || !password || !['Manager', 'Staff'].includes(String(role))) {
      res.status(400).json({ error: 'Name, email, password (min 8 chars), and valid role required.' });
      return;
    }
    if (String(password).length < 8) {
      res.status(400).json({ error: 'Staff password must be at least 8 characters.' });
      return;
    }
    try {
      const now = new Date().toISOString();
      const info = db
        .prepare(
          `INSERT INTO users (name, email, phone, district, address, role, password_hash, created_at)
           VALUES (?, ?, '01700000000', 'Dhaka', 'FLAKO HQ', ?, ?, ?)`
        )
        .run(String(name).trim(), String(email).trim().toLowerCase(), String(role), hashPassword(String(password)), now);
      logActivity(req.authUser!.name, `Added ${role}`, String(email).trim().toLowerCase());
      res.status(201).json({ id: info.lastInsertRowid });
    } catch {
      res.status(409).json({ error: 'Email already registered.' });
    }
  });

  app.post('/api/admin/2fa/setup', requireAdmin(), (req: AuthedRequest, res) => {
    const secret = generateTotpSecret();
    db.prepare('UPDATE users SET totp_secret = ? WHERE id = ?').run(secret, req.authUser!.id);
    const otpauthUrl = `otpauth://totp/FLAKO%20ADMIN%20OS:${encodeURIComponent(req.authUser!.email)}?secret=${secret}&issuer=FLAKO%20UNIVERS`;
    res.json({ secret, otpauthUrl });
  });

  app.post('/api/admin/2fa/verify', requireAdmin(), (req: AuthedRequest, res) => {
    const { code } = req.body ?? {};
    const row = db.prepare('SELECT totp_secret FROM users WHERE id = ?').get(req.authUser!.id) as {
      totp_secret: string | null;
    };
    if (!row?.totp_secret || !verifyTotpCode(row.totp_secret, String(code || ''))) {
      res.status(400).json({ error: 'Invalid 6-digit authenticator code.' });
      return;
    }
    db.prepare('UPDATE users SET totp_enabled = 1 WHERE id = ?').run(req.authUser!.id);
    logActivity(req.authUser!.name, 'Enabled TOTP 2FA', req.authUser!.email);
    res.json({ enabled: true });
  });

  app.post('/api/admin/2fa/disable', requireAdmin(), (req: AuthedRequest, res) => {
    db.prepare('UPDATE users SET totp_enabled = 0, totp_secret = NULL WHERE id = ?').run(req.authUser!.id);
    logActivity(req.authUser!.name, 'Disabled TOTP 2FA', req.authUser!.email);
    res.json({ enabled: false });
  });

  // ════════ VITE / STATIC SERVING ════════
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FLAKO UNIVERS server listening on http://0.0.0.0:${PORT}`);
  });
}

createApp();
