import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import type {
  Category,
  Coupon,
  Order,
  OrderItem,
  Product,
  Review,
  SiteConfig,
} from '../src/types/index.ts';
import { hashPassword } from './auth.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'flako.db');
export const db = new Database(DB_PATH);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initDb(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      icon TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      sku TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      category_slug TEXT NOT NULL,
      category_name TEXT NOT NULL,
      price INTEGER NOT NULL,
      old_price INTEGER,
      discount_percent INTEGER NOT NULL DEFAULT 0,
      rating REAL NOT NULL DEFAULT 4.8,
      review_count INTEGER NOT NULL DEFAULT 0,
      stock INTEGER NOT NULL DEFAULT 0,
      short_description TEXT NOT NULL,
      description TEXT NOT NULL,
      images_json TEXT NOT NULL,
      finishes_json TEXT NOT NULL,
      specs_json TEXT NOT NULL,
      compatibility_json TEXT NOT NULL,
      is_trending INTEGER NOT NULL DEFAULT 0,
      is_new_arrival INTEGER NOT NULL DEFAULT 0,
      is_best_seller INTEGER NOT NULL DEFAULT 0,
      is_recommended INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      customer_name TEXT NOT NULL,
      city TEXT NOT NULL DEFAULT 'Dhaka',
      rating INTEGER NOT NULL,
      title TEXT NOT NULL,
      comment TEXT NOT NULL,
      verified INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'approved',
      created_at TEXT NOT NULL,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL DEFAULT '',
      district TEXT NOT NULL DEFAULT 'Dhaka',
      address TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL DEFAULT 'customer',
      password_hash TEXT NOT NULL,
      totp_secret TEXT,
      totp_enabled INTEGER NOT NULL DEFAULT 0,
      cart_json TEXT NOT NULL DEFAULT '[]',
      wishlist_json TEXT NOT NULL DEFAULT '[]',
      last_login TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      role TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_code TEXT NOT NULL UNIQUE,
      customer_id INTEGER,
      customer_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL,
      district TEXT NOT NULL,
      area TEXT NOT NULL DEFAULT '',
      payment_method TEXT NOT NULL,
      payment_status TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Pending',
      subtotal INTEGER NOT NULL,
      shipping_fee INTEGER NOT NULL,
      discount_amount INTEGER NOT NULL DEFAULT 0,
      total INTEGER NOT NULL,
      coupon_code TEXT,
      items_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS coupons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      type TEXT NOT NULL,
      value INTEGER NOT NULL,
      min_spend INTEGER NOT NULL DEFAULT 0,
      max_discount INTEGER,
      active INTEGER NOT NULL DEFAULT 1,
      usage_count INTEGER NOT NULL DEFAULT 0,
      expires_at TEXT
    );

    CREATE TABLE IF NOT EXISTS site_config (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      config_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor TEXT NOT NULL,
      action TEXT NOT NULL,
      target TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  seedInitialData();
}

function seedInitialData(): void {
  const categoryCount = (db.prepare('SELECT COUNT(*) as cnt FROM categories').get() as { cnt: number }).cnt;
  if (categoryCount === 0) {
    const insertCat = db.prepare(
      'INSERT INTO categories (name, slug, icon, description) VALUES (?, ?, ?, ?)'
    );
    const categories: Array<[string, string, string, string]> = [
      ['Gaming Headsets', 'gaming-headsets', 'headphones', 'Low-latency wireless and tournament-tuned acoustic headsets.'],
      ['Type-C Earphones', 'type-c-earphones', 'earbuds', 'Zero-lag Hi-Res DAC in-ear monitors built for mobile esports.'],
      ['Phone Coolers', 'phone-coolers', 'ac_unit', '27W Peltier semiconductor thermal modules for sustained FPS.'],
      ['Controllers', 'controllers', 'sports_esports', 'Hall-effect wireless pro gamepads with 1000Hz polling.'],
      ['Mobile Gamepads', 'mobile-gamepads', 'stadia_controller', 'Telescopic USB-C passthrough grips for competitive mobile play.'],
      ['Triggers & Grips', 'triggers-grips', 'smartphone', 'CNC alloy mechanical L1/R1 triggers and tactile micro-grips.'],
      ['Tournament Gear', 'tournament-gear', 'trophy', 'Pro travel cases, finger sleeves, and stage-ready accessories.'],
      ['Streaming Mics', 'streaming-mics', 'mic', 'Cardioid studio condensers for crystal-clear team comms.'],
    ];
    for (const c of categories) insertCat.run(...c);
  }

  const productCount = (db.prepare('SELECT COUNT(*) as cnt FROM products').get() as { cnt: number }).cnt;
  if (productCount === 0) {
    const insertProd = db.prepare(`
      INSERT INTO products (
        slug, sku, name, category_slug, category_name, price, old_price, discount_percent,
        rating, review_count, stock, short_description, description,
        images_json, finishes_json, specs_json, compatibility_json,
        is_trending, is_new_arrival, is_best_seller, is_recommended, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const now = '2026-11-15T10:00:00.000Z';
    const seedProducts = [
      {
        slug: 'flako-apex-7-1-wireless-gaming-headset',
        sku: 'FLK-HS-710',
        name: 'FLAKO Apex 7.1 Wireless Gaming Headset',
        categorySlug: 'gaming-headsets',
        categoryName: 'Gaming Headsets',
        price: 3990,
        oldPrice: 4990,
        discountPercent: 20,
        rating: 4.8,
        reviewCount: 2540,
        stock: 42,
        shortDescription: 'Dual-mode 2.4GHz + Bluetooth 5.3 with custom-tuned 50mm Neodymium drivers and detachable ENC cardioid boom mic.',
        description: 'Engineered for competitive FPS precision, the FLAKO Apex 7.1 delivers sub-18ms wireless audio through a dedicated 2.4GHz USB-C dongle. Custom 50mm Neodymium acoustic chambers separate footsteps from explosive bass while the 275g memory-alloy headband eliminates clamp fatigue across 10-hour ranked sessions.',
        images: [
          '/src/assets/images/product_apex_headset_1796555773385.jpg',
          '/src/assets/images/hero_esports_gear_1796555773117.jpg',
          '/src/assets/images/product_aerolite_headset_1796555774237.jpg',
        ],
        finishes: ['Obsidian Ember', 'Pearl Silver'],
        specs: [
          { label: 'DRIVER', value: '50mm Neodymium' },
          { label: 'WIRELESS LATENCY', value: '18ms (2.4GHz Dongle)' },
          { label: 'BATTERY', value: '48 Hours (RGB Off)' },
          { label: 'WEIGHT', value: '275g Memory Alloy' },
        ],
        compatibility: ['PC / Windows', 'PlayStation 5', 'Android USB-C', 'Nintendo Switch'],
        isTrending: 1,
        isNewArrival: 0,
        isBestSeller: 1,
        isRecommended: 1,
      },
      {
        slug: 'flako-pulse-x1-type-c-earphones',
        sku: 'FLK-EP-X10',
        name: 'FLAKO Pulse X1 Type-C Earphones',
        categorySlug: 'type-c-earphones',
        categoryName: 'Type-C Earphones',
        price: 1990,
        oldPrice: 2450,
        discountPercent: 18,
        rating: 4.7,
        reviewCount: 1840,
        stock: 58,
        shortDescription: 'Integrated 24-bit/96kHz digital DAC chip, 90-degree ergonomic USB-C connector, and Kevlar-reinforced anti-tangle cable.',
        description: 'Built for mobile and handheld tournaments, the Pulse X1 bypasses noisy phone audio stages with a built-in 24-bit/96kHz Hi-Res DAC. Its CNC-milled acoustic shells and 90-degree low-profile USB-C plug stay completely out of your palm grip during claw-style gameplay.',
        images: [
          '/src/assets/images/product_pulse_earphones_1796555773706.jpg',
          '/src/assets/images/hero_esports_gear_1796555773117.jpg',
        ],
        finishes: ['Obsidian Matte', 'Titanium Grey'],
        specs: [
          { label: 'DAC CHIPSET', value: '24-bit / 96kHz Hi-Res' },
          { label: 'CONNECTOR', value: '90° Gold-Plated USB-C' },
          { label: 'DRIVER', value: '10mm Dual-Chamber' },
          { label: 'CABLE', value: '1.2m Kevlar Braided' },
        ],
        compatibility: ['iPhone 15 / 16 (USB-C)', 'ROG Phone / RedMagic', 'iPad Pro / Steam Deck', 'Android Gaming Phones'],
        isTrending: 1,
        isNewArrival: 1,
        isBestSeller: 1,
        isRecommended: 0,
      },
      {
        slug: 'flako-cryocore-x27-cooler-pro',
        sku: 'FLK-CL-X27',
        name: 'FLAKO CryoCore X27 Cooler Pro',
        categorySlug: 'phone-coolers',
        categoryName: 'Phone Coolers',
        price: 2490,
        oldPrice: 3190,
        discountPercent: 22,
        rating: 4.9,
        reviewCount: 1210,
        stock: 34,
        shortDescription: '7-blade silent turbine fan with 27W semiconductor Peltier cooling that drops phone surface temperature by up to 18°C in 15 seconds.',
        description: 'Eliminate thermal throttling and sudden FPS drops in PUBG Mobile, BGMI, and Genshin Impact. CryoCore X27 pairs an oversized 27W TEC Peltier plate with CNC copper-anodized fins and a <28 dB whisper turbine fan that never bleeds into your voice comms.',
        images: [
          '/src/assets/images/promo_cryocore_cooler_1796555772790.jpg',
          '/src/assets/images/hero_esports_gear_1796555773117.jpg',
        ],
        finishes: ['Gunmetal Copper', 'Obsidian Black'],
        specs: [
          { label: 'COOLING OUTPUT', value: '27W TEC Peltier' },
          { label: 'ACOUSTIC NOISE', value: '<28 dB Whisper Mode' },
          { label: 'MOUNTING', value: 'MagSafe + Universal Clip' },
          { label: 'POWER INPUT', value: 'USB-C PD 9V / 3A' },
        ],
        compatibility: ['iPhone 12–16 (MagSafe)', 'All Android Phones (68–92mm)', 'iPad Mini'],
        isTrending: 1,
        isNewArrival: 1,
        isBestSeller: 1,
        isRecommended: 1,
      },
      {
        slug: 'flako-aero-lite-esports-headset',
        sku: 'FLK-HS-520',
        name: 'FLAKO Aero Lite Esports Headset',
        categorySlug: 'gaming-headsets',
        categoryName: 'Gaming Headsets',
        price: 4990,
        oldPrice: 5850,
        discountPercent: 15,
        rating: 4.8,
        reviewCount: 640,
        stock: 19,
        shortDescription: 'Featherweight 218g tournament headset with 45mm graphene drivers and broadcast-grade cardioid microphone.',
        description: 'Designed in collaboration with Dhaka Valorant LAN rosters, the Aero Lite strips every unnecessary gram without sacrificing spatial accuracy. Breathable acoustic weave earpads prevent heat buildup during extended brackets.',
        images: [
          '/src/assets/images/product_aerolite_headset_1796555774237.jpg',
          '/src/assets/images/product_apex_headset_1796555773385.jpg',
        ],
        finishes: ['Pearl Silver', 'Graphite Matte'],
        specs: [
          { label: 'DRIVER', value: '45mm Graphene Pro' },
          { label: 'WEIGHT', value: '218g Ultra-Light' },
          { label: 'CONNECTIVITY', value: '2.4GHz + 3.5mm Aux' },
          { label: 'MICROPHONE', value: 'Broadcast Cardioid' },
        ],
        compatibility: ['PC / Windows', 'PlayStation 5', 'Xbox Series X|S', 'LAN Tournament Audio'],
        isTrending: 0,
        isNewArrival: 1,
        isBestSeller: 0,
        isRecommended: 1,
      },
      {
        slug: 'flako-viper-usb-c-dual-driver',
        sku: 'FLK-EP-V20',
        name: 'FLAKO Viper USB-C Dual Driver',
        categorySlug: 'type-c-earphones',
        categoryName: 'Type-C Earphones',
        price: 1790,
        oldPrice: 2050,
        discountPercent: 12,
        rating: 4.6,
        reviewCount: 920,
        stock: 6,
        shortDescription: 'Dual dynamic + balanced armature hybrid drivers with zero-latency wired USB-C DAC and inline tactical mute.',
        description: 'Tuned specifically for directional midrange clarity, the Viper Dual Driver makes enemy reloads and distant footsteps unmistakable in loud tournament halls.',
        images: [
          '/src/assets/images/product_pulse_earphones_1796555773706.jpg',
        ],
        finishes: ['Obsidian Carbon', 'Ember Accent'],
        specs: [
          { label: 'ARCHITECTURE', value: 'Dual 8mm Dynamic + BA' },
          { label: 'LATENCY', value: '0ms Direct Wired DAC' },
          { label: 'CONNECTOR', value: '90° Reinforced USB-C' },
          { label: 'ISOLATION', value: '-26 dB Passive Seal' },
        ],
        compatibility: ['Android USB-C', 'iPhone 15 / 16', 'Steam Deck', 'Laptop USB-C'],
        isTrending: 0,
        isNewArrival: 1,
        isBestSeller: 1,
        isRecommended: 0,
      },
      {
        slug: 'flako-titan-pro-wireless-controller',
        sku: 'FLK-CT-900',
        name: 'FLAKO Titan Pro Wireless Controller',
        categorySlug: 'controllers',
        categoryName: 'Controllers',
        price: 4290,
        oldPrice: 4990,
        discountPercent: 14,
        rating: 4.9,
        reviewCount: 780,
        stock: 27,
        shortDescription: 'Zero-drift Hall-Effect thumbsticks, 1000Hz polling rate, mechanical tactile face buttons, and 4 alloy back paddles.',
        description: 'Zero deadzone, zero stick drift. Titan Pro uses aerospace Hall-Effect magnetic sensors paired with micro-switch triggers that toggle between analog racing travel and instant hair-trigger FPS actuation.',
        images: [
          '/src/assets/images/product_pro_controller_1796555774524.jpg',
          '/src/assets/images/hero_esports_gear_1796555773117.jpg',
        ],
        finishes: ['Obsidian Ember', 'Stealth Slate'],
        specs: [
          { label: 'THUMBSTICKS', value: 'Zero-Drift Hall Effect' },
          { label: 'POLLING RATE', value: '1000Hz Wired / 2.4GHz' },
          { label: 'BACK PADDLES', value: '4 Remappable Alloy' },
          { label: 'BATTERY', value: '36 Hours Fast Charge' },
        ],
        compatibility: ['PC / Windows', 'Android & iOS', 'Nintendo Switch', 'SteamOS'],
        isTrending: 1,
        isNewArrival: 0,
        isBestSeller: 1,
        isRecommended: 1,
      },
      {
        slug: 'flako-alloy-triggers-l1-r1',
        sku: 'FLK-TR-101',
        name: 'FLAKO Alloy Triggers L1/R1',
        categorySlug: 'triggers-grips',
        categoryName: 'Triggers & Grips',
        price: 890,
        oldPrice: 1190,
        discountPercent: 25,
        rating: 4.7,
        reviewCount: 1560,
        stock: 4,
        shortDescription: 'CNC-machined zinc alloy mechanical triggers with Omron mouse-grade micro switches and zero screen obstruction.',
        description: 'Upgrade any touchscreen into a 4-finger or 6-finger competitive layout instantly. Crisp tactile click feedback rated for 5 million actuations with silicone-padded clamps.',
        images: [
          '/src/assets/images/hero_esports_gear_1796555773117.jpg',
        ],
        finishes: ['CNC Titanium', 'Matte Black'],
        specs: [
          { label: 'SWITCHES', value: 'Omron Mechanical Micro' },
          { label: 'CHASSIS', value: 'CNC Anodized Alloy' },
          { label: 'CLAMP RANGE', value: '6.0mm – 11.5mm Devices' },
          { label: 'ACTUATION', value: '<0.3mm Hair-Trigger' },
        ],
        compatibility: ['PUBG Mobile', 'COD Mobile', 'Free Fire MAX', 'iPhone & Android'],
        isTrending: 0,
        isNewArrival: 0,
        isBestSeller: 0,
        isRecommended: 1,
      },
      {
        slug: 'flako-striker-mobile-gamepad',
        sku: 'FLK-MG-310',
        name: 'FLAKO Striker Mobile Gamepad',
        categorySlug: 'mobile-gamepads',
        categoryName: 'Mobile Gamepads',
        price: 3490,
        oldPrice: 4100,
        discountPercent: 15,
        rating: 4.8,
        reviewCount: 410,
        stock: 15,
        shortDescription: 'Direct USB-C telescopic mobile controller with pass-through 27W charging and Hall-Effect linear triggers.',
        description: 'Turn your flagship phone into a zero-latency handheld rig. Direct USB-C connection eliminates Bluetooth input lag while pass-through charging powers your device and cooler simultaneously.',
        images: [
          '/src/assets/images/product_pro_controller_1796555774524.jpg',
        ],
        finishes: ['Obsidian Matte'],
        specs: [
          { label: 'CONNECTION', value: 'Direct USB-C 1ms' },
          { label: 'CHARGING', value: '27W PD Pass-Through' },
          { label: 'TRIGGERS', value: 'Hall-Effect Linear' },
          { label: 'FIT SPAN', value: 'Up to 178mm Phones' },
        ],
        compatibility: ['Android USB-C', 'iPhone 15 / 16 Series', 'Xbox Cloud / GeForce Now'],
        isTrending: 0,
        isNewArrival: 1,
        isBestSeller: 0,
        isRecommended: 1,
      },
    ];

    for (const p of seedProducts) {
      insertProd.run(
        p.slug,
        p.sku,
        p.name,
        p.categorySlug,
        p.categoryName,
        p.price,
        p.oldPrice,
        p.discountPercent,
        p.rating,
        p.reviewCount,
        p.stock,
        p.shortDescription,
        p.description,
        JSON.stringify(p.images),
        JSON.stringify(p.finishes),
        JSON.stringify(p.specs),
        JSON.stringify(p.compatibility),
        p.isTrending,
        p.isNewArrival,
        p.isBestSeller,
        p.isRecommended,
        now
      );
    }

    // Seed verified reviews
    const insertReview = db.prepare(`
      INSERT INTO reviews (product_id, customer_name, city, rating, title, comment, verified, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 1, 'approved', ?)
    `);
    const sampleReviews: Array<[number, string, string, number, string, string, string]> = [
      [1, 'Tanvir Hasan', 'Dhaka', 5, 'Pinpoint Valorant footsteps in Mirpur LAN', 'Zero noticeable wireless delay on the 2.4GHz dongle. Switched from wired and my K/D went up immediately.', '2026-11-28T14:20:00Z'],
      [1, 'Rafid Rahman', 'Chattogram', 5, 'Insane battery + super light clamp', 'Wore it for 7 hours straight during tournament qualifiers. Obsidian Ember finish looks premium on desk.', '2026-11-22T09:15:00Z'],
      [2, 'Nafis Chowdhury', 'Sylhet', 5, 'Best Type-C IEM under 2,000 BDT', 'The 90-degree connector makes claw grip comfortable on my ROG Phone. Audio separation is crystal clear.', '2026-11-29T18:00:00Z'],
      [3, 'Sajidul Islam', 'Dhaka', 5, 'Drops 17°C in seconds during PUBG scrims', 'Used it on iPhone 15 Pro Max with MagSafe. Zero thermal throttling even at 120fps.', '2026-12-01T11:30:00Z'],
      [6, 'Mehedi Karim', 'Rajshahi', 5, 'Hall-Effect sticks are flawless', '1000Hz polling feels ultra snappy in Rocket League and FIFA. Back paddles click cleanly.', '2026-11-25T16:45:00Z'],
    ];
    for (const r of sampleReviews) insertReview.run(...r);
  }

  // Seed customers & orders across last 7 months (Jun–Dec 2026) if empty
  const orderCount = (db.prepare('SELECT COUNT(*) as cnt FROM orders').get() as { cnt: number }).cnt;
  if (orderCount === 0) {
    const demoPass = hashPassword('FlakoDemoCustomer!2026');
    const insertUser = db.prepare(`
      INSERT INTO users (name, email, phone, district, address, role, password_hash, created_at)
      VALUES (?, ?, ?, ?, ?, 'customer', ?, ?)
    `);

    const customersSeed: Array<[string, string, string, string, string, string]> = [
      ['Arafat Hossain', 'arafat@example.com', '01711223344', 'Dhaka', 'House 14, Road 6, Dhanmondi', '2026-06-12T10:00:00Z'],
      ['Zarin Tasnim', 'zarin@example.com', '01819334455', 'Dhaka', 'Block C, Bashundhara R/A', '2026-07-04T12:00:00Z'],
      ['Mahmudul Hasan', 'mahmud@example.com', '01912445566', 'Chattogram', 'Nasirabad Housing Society, Gate 2', '2026-08-19T15:00:00Z'],
      ['Farhan Sadiq', 'farhan@example.com', '01611556677', 'Sylhet', 'Zindabazar Main Road, Apt 4B', '2026-09-09T11:30:00Z'],
      ['Nabil Ahmed', 'nabil@example.com', '01755667788', 'Dhaka', 'Sector 11, Uttara', '2026-10-14T16:20:00Z'],
      ['Tahmidul Islam', 'tahmid@example.com', '01844778899', 'Khulna', 'Sonadanga R/A Phase 2', '2026-11-08T09:10:00Z'],
      ['Raisa Rahman', 'raisa@example.com', '01799887766', 'Dhaka', 'Banani Road 11, Floor 3', '2026-12-02T14:00:00Z'],
    ];

    const customerIds: number[] = [];
    for (const c of customersSeed) {
      const info = insertUser.run(c[0], c[1], c[2], c[3], c[4], demoPass, c[5]);
      customerIds.push(Number(info.lastInsertRowid));
    }

    const insertOrder = db.prepare(`
      INSERT INTO orders (
        order_code, customer_id, customer_name, phone, email, address, district, area,
        payment_method, payment_status, status, subtotal, shipping_fee, discount_amount, total,
        coupon_code, items_json, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const sampleOrders: Array<{
      code: string;
      custIdx: number;
      method: string;
      payStatus: string;
      status: string;
      items: OrderItem[];
      date: string;
    }> = [
      {
        code: '#FLK-2601',
        custIdx: 0,
        method: 'bKash',
        payStatus: 'Paid (bKash)',
        status: 'Delivered',
        items: [{ productId: 1, productName: 'FLAKO Apex 7.1 Wireless Gaming Headset', sku: 'FLK-HS-710', finish: 'Obsidian Ember', quantity: 2, price: 3990, image: '/src/assets/images/product_apex_headset_1796555773385.jpg' }],
        date: '2026-06-18T14:10:00Z',
      },
      {
        code: '#FLK-2602',
        custIdx: 1,
        method: 'Card',
        payStatus: 'Paid (VISA)',
        status: 'Delivered',
        items: [{ productId: 3, productName: 'FLAKO CryoCore X27 Cooler Pro', sku: 'FLK-CL-X27', finish: 'Gunmetal Copper', quantity: 3, price: 2490, image: '/src/assets/images/promo_cryocore_cooler_1796555772790.jpg' }],
        date: '2026-07-21T16:45:00Z',
      },
      {
        code: '#FLK-2603',
        custIdx: 2,
        method: 'bKash',
        payStatus: 'Paid (bKash)',
        status: 'Delivered',
        items: [
          { productId: 6, productName: 'FLAKO Titan Pro Wireless Controller', sku: 'FLK-CT-900', finish: 'Obsidian Ember', quantity: 2, price: 4290, image: '/src/assets/images/product_pro_controller_1796555774524.jpg' },
          { productId: 2, productName: 'FLAKO Pulse X1 Type-C Earphones', sku: 'FLK-EP-X10', finish: 'Obsidian Matte', quantity: 2, price: 1990, image: '/src/assets/images/product_pulse_earphones_1796555773706.jpg' },
        ],
        date: '2026-08-24T11:20:00Z',
      },
      {
        code: '#FLK-2604',
        custIdx: 3,
        method: 'COD',
        payStatus: 'COD',
        status: 'Delivered',
        items: [{ productId: 4, productName: 'FLAKO Aero Lite Esports Headset', sku: 'FLK-HS-520', finish: 'Pearl Silver', quantity: 3, price: 4990, image: '/src/assets/images/product_aerolite_headset_1796555774237.jpg' }],
        date: '2026-09-15T19:00:00Z',
      },
      {
        code: '#FLK-2605',
        custIdx: 4,
        method: 'bKash',
        payStatus: 'Paid (bKash)',
        status: 'Delivered',
        items: [
          { productId: 1, productName: 'FLAKO Apex 7.1 Wireless Gaming Headset', sku: 'FLK-HS-710', finish: 'Pearl Silver', quantity: 3, price: 3990, image: '/src/assets/images/product_apex_headset_1796555773385.jpg' },
          { productId: 3, productName: 'FLAKO CryoCore X27 Cooler Pro', sku: 'FLK-CL-X27', finish: 'Obsidian Black', quantity: 2, price: 2490, image: '/src/assets/images/promo_cryocore_cooler_1796555772790.jpg' },
        ],
        date: '2026-10-20T13:30:00Z',
      },
      {
        code: '#FLK-2606',
        custIdx: 5,
        method: 'Card',
        payStatus: 'Paid (VISA)',
        status: 'Delivered',
        items: [
          { productId: 6, productName: 'FLAKO Titan Pro Wireless Controller', sku: 'FLK-CT-900', finish: 'Obsidian Ember', quantity: 3, price: 4290, image: '/src/assets/images/product_pro_controller_1796555774524.jpg' },
          { productId: 2, productName: 'FLAKO Pulse X1 Type-C Earphones', sku: 'FLK-EP-X10', finish: 'Titanium Grey', quantity: 4, price: 1990, image: '/src/assets/images/product_pulse_earphones_1796555773706.jpg' },
        ],
        date: '2026-11-18T17:15:00Z',
      },
      {
        code: '#FLK-2607',
        custIdx: 6,
        method: 'bKash',
        payStatus: 'Paid (bKash)',
        status: 'Shipped',
        items: [{ productId: 1, productName: 'FLAKO Apex 7.1 Wireless Gaming Headset', sku: 'FLK-HS-710', finish: 'Obsidian Ember', quantity: 1, price: 3990, image: '/src/assets/images/product_apex_headset_1796555773385.jpg' }],
        date: '2026-12-03T10:45:00Z',
      },
      {
        code: '#FLK-2608',
        custIdx: 0,
        method: 'COD',
        payStatus: 'COD',
        status: 'Pending',
        items: [{ productId: 3, productName: 'FLAKO CryoCore X27 Cooler Pro', sku: 'FLK-CL-X27', finish: 'Gunmetal Copper', quantity: 1, price: 2490, image: '/src/assets/images/promo_cryocore_cooler_1796555772790.jpg' }],
        date: '2026-12-05T08:20:00Z',
      },
      {
        code: '#FLK-2609',
        custIdx: 2,
        method: 'Card',
        payStatus: 'Paid (VISA)',
        status: 'Shipped',
        items: [{ productId: 4, productName: 'FLAKO Aero Lite Esports Headset', sku: 'FLK-HS-520', finish: 'Pearl Silver', quantity: 2, price: 4990, image: '/src/assets/images/product_aerolite_headset_1796555774237.jpg' }],
        date: '2026-12-05T15:50:00Z',
      },
      {
        code: '#FLK-2610',
        custIdx: 4,
        method: 'bKash',
        payStatus: 'Paid (bKash)',
        status: 'Pending',
        items: [
          { productId: 2, productName: 'FLAKO Pulse X1 Type-C Earphones', sku: 'FLK-EP-X10', finish: 'Obsidian Matte', quantity: 2, price: 1990, image: '/src/assets/images/product_pulse_earphones_1796555773706.jpg' },
          { productId: 7, productName: 'FLAKO Alloy Triggers L1/R1', sku: 'FLK-TR-101', finish: 'CNC Titanium', quantity: 1, price: 890, image: '/src/assets/images/hero_esports_gear_1796555773117.jpg' },
        ],
        date: '2026-12-06T02:30:00Z',
      },
    ];

    for (const o of sampleOrders) {
      const cust = customersSeed[o.custIdx];
      const subtotal = o.items.reduce((acc, it) => acc + it.price * it.quantity, 0);
      const shipping = subtotal >= 3000 ? 0 : cust[3] === 'Dhaka' ? 80 : 130;
      const total = subtotal + shipping;
      insertOrder.run(
        o.code,
        customerIds[o.custIdx],
        cust[0],
        cust[2],
        cust[1],
        cust[4],
        cust[3],
        cust[3],
        o.method,
        o.payStatus,
        o.status,
        subtotal,
        shipping,
        0,
        total,
        null,
        JSON.stringify(o.items),
        o.date,
        o.date
      );
    }
  }

  const couponCount = (db.prepare('SELECT COUNT(*) as cnt FROM coupons').get() as { cnt: number }).cnt;
  if (couponCount === 0) {
    const insertCoupon = db.prepare(`
      INSERT INTO coupons (code, type, value, min_spend, max_discount, active, usage_count, expires_at)
      VALUES (?, ?, ?, ?, ?, 1, ?, ?)
    `);
    insertCoupon.run('FLAKO10', 'percent', 10, 1500, 1000, 24, '2027-06-30');
    insertCoupon.run('ESPORTS20', 'percent', 20, 4000, 1200, 12, '2027-03-31');
    insertCoupon.run('DHAKA200', 'fixed', 200, 1800, null, 19, '2027-12-31');
  }

  const configCount = (db.prepare('SELECT COUNT(*) as cnt FROM site_config').get() as { cnt: number }).cnt;
  if (configCount === 0) {
    const defaultConfig: SiteConfig = {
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
    db.prepare('INSERT INTO site_config (id, config_json) VALUES (1, ?)').run(
      JSON.stringify(defaultConfig)
    );
  }

  const activityCount = (db.prepare('SELECT COUNT(*) as cnt FROM activity_logs').get() as { cnt: number }).cnt;
  if (activityCount === 0) {
    const insertAct = db.prepare(
      'INSERT INTO activity_logs (actor, action, target, created_at) VALUES (?, ?, ?, ?)'
    );
    insertAct.run('System', 'Inventory low-stock alert triggered', 'FLAKO Alloy Triggers L1/R1 (4 left)', '2026-12-06T01:40:00Z');
    insertAct.run('Order Engine', 'New verified order received', '#FLK-2610 (৳4,870 • bKash)', '2026-12-06T02:30:00Z');
    insertAct.run('Dispatch Desk', 'Courier manifest dispatched via Steadfast', '#FLK-2609 (Chattogram)', '2026-12-05T16:10:00Z');
  }
}

export function mapProductRow(row: Record<string, unknown>): Product {
  return {
    id: Number(row.id),
    slug: String(row.slug),
    sku: String(row.sku),
    name: String(row.name),
    categorySlug: String(row.category_slug),
    categoryName: String(row.category_name),
    price: Number(row.price),
    oldPrice: row.old_price != null ? Number(row.old_price) : null,
    discountPercent: Number(row.discount_percent),
    rating: Number(row.rating),
    reviewCount: Number(row.review_count),
    stock: Number(row.stock),
    shortDescription: String(row.short_description),
    description: String(row.description),
    images: JSON.parse(String(row.images_json)),
    finishes: JSON.parse(String(row.finishes_json)),
    specs: JSON.parse(String(row.specs_json)),
    compatibility: JSON.parse(String(row.compatibility_json)),
    isTrending: Boolean(row.is_trending),
    isNewArrival: Boolean(row.is_new_arrival),
    isBestSeller: Boolean(row.is_best_seller),
    isRecommended: Boolean(row.is_recommended),
    createdAt: String(row.created_at),
  };
}

export function mapOrderRow(row: Record<string, unknown>): Order {
  return {
    id: Number(row.id),
    orderCode: String(row.order_code),
    customerId: row.customer_id != null ? Number(row.customer_id) : null,
    customerName: String(row.customer_name),
    phone: String(row.phone),
    email: String(row.email || ''),
    address: String(row.address),
    district: String(row.district),
    area: String(row.area || ''),
    paymentMethod: String(row.payment_method) as Order['paymentMethod'],
    paymentStatus: String(row.payment_status),
    status: String(row.status) as Order['status'],
    subtotal: Number(row.subtotal),
    shippingFee: Number(row.shipping_fee),
    discountAmount: Number(row.discount_amount),
    total: Number(row.total),
    couponCode: row.coupon_code ? String(row.coupon_code) : null,
    items: JSON.parse(String(row.items_json)),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function mapCategoryRow(row: Record<string, unknown>): Category {
  return {
    id: Number(row.id),
    name: String(row.name),
    slug: String(row.slug),
    icon: String(row.icon),
    description: String(row.description || ''),
    productCount: row.product_count != null ? Number(row.product_count) : undefined,
  };
}

export function mapReviewRow(row: Record<string, unknown>): Review {
  return {
    id: Number(row.id),
    productId: Number(row.product_id),
    productName: row.product_name ? String(row.product_name) : undefined,
    customerName: String(row.customer_name),
    city: row.city ? String(row.city) : 'Dhaka',
    rating: Number(row.rating),
    title: String(row.title),
    comment: String(row.comment),
    verified: Boolean(row.verified),
    status: String(row.status) as Review['status'],
    createdAt: String(row.created_at),
  };
}

export function mapCouponRow(row: Record<string, unknown>): Coupon {
  return {
    id: Number(row.id),
    code: String(row.code),
    type: String(row.type) as Coupon['type'],
    value: Number(row.value),
    minSpend: Number(row.min_spend),
    maxDiscount: row.max_discount != null ? Number(row.max_discount) : null,
    active: Boolean(row.active),
    usageCount: Number(row.usage_count),
    expiresAt: row.expires_at ? String(row.expires_at) : null,
  };
}
