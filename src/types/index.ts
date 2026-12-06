export interface Category {
  id: number;
  name: string;
  slug: string;
  icon: string;
  description: string;
  productCount?: number;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Product {
  id: number;
  slug: string;
  sku: string;
  name: string;
  categorySlug: string;
  categoryName: string;
  price: number;
  oldPrice: number | null;
  discountPercent: number;
  rating: number;
  reviewCount: number;
  stock: number;
  shortDescription: string;
  description: string;
  images: string[];
  finishes: string[];
  specs: ProductSpec[];
  compatibility: string[];
  isTrending: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  isRecommended: boolean;
  createdAt: string;
}

export interface Review {
  id: number;
  productId: number;
  productName?: string;
  customerName: string;
  city?: string;
  rating: number;
  title: string;
  comment: string;
  verified: boolean;
  status: 'approved' | 'pending' | 'rejected';
  createdAt: string;
}

export interface OrderItem {
  productId: number;
  productName: string;
  sku: string;
  finish: string;
  quantity: number;
  price: number;
  image: string;
}

export type OrderStatus =
  | 'Pending'
  | 'Processing'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled'
  | 'Returned';

export type PaymentMethod = 'COD' | 'bKash' | 'Card';

export interface Order {
  id: number;
  orderCode: string;
  customerId: number | null;
  customerName: string;
  phone: string;
  email?: string;
  address: string;
  district: string;
  area: string;
  paymentMethod: PaymentMethod;
  paymentStatus: string;
  status: OrderStatus;
  subtotal: number;
  shippingFee: number;
  discountAmount: number;
  total: number;
  couponCode: string | null;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
}

export interface Customer {
  id: number;
  name: string;
  email: string;
  phone: string;
  district: string;
  address: string;
  ordersCount: number;
  totalSpent: number;
  createdAt: string;
}

export interface Coupon {
  id: number;
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  minSpend: number;
  maxDiscount: number | null;
  active: boolean;
  usageCount: number;
  expiresAt: string | null;
}

export interface SiteConfig {
  announcementText: string;
  announcementCta: string;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  promoEyebrow: string;
  promoTitle: string;
  promoDescription: string;
  sectionOrder: string[];
}

export type AdminRole = 'Super Admin' | 'Manager' | 'Staff';

export interface UserProfile {
  id: number;
  name: string;
  email: string;
  phone: string;
  district?: string;
  address?: string;
  role: 'customer' | AdminRole;
  totpEnabled?: boolean;
}

export interface CartItem {
  productId: number;
  slug: string;
  sku: string;
  name: string;
  price: number;
  oldPrice: number | null;
  image: string;
  finish: string;
  quantity: number;
  stock: number;
}

export interface AdminDashboardData {
  kpis: {
    totalRevenue: number;
    revenueGrowth: number;
    totalOrders: number;
    ordersGrowth: number;
    totalProducts: number;
    productsGrowth: number;
    totalCustomers: number;
    customersGrowth: number;
    pendingOrders: number;
    pendingGrowth: number;
    lowStockCount: number;
    lowStockGrowth: number;
  };
  revenueOverview: Array<{ month: string; revenue: number; orders: number }>;
  monthlySalesByCategory: Array<{ category: string; units: number; revenue: number }>;
  orderStatistics: Array<{ name: string; value: number; color: string }>;
  customerGrowth: Array<{ month: string; customers: number }>;
  recentOrders: Order[];
  bestSellingProducts: Array<{
    id: number;
    name: string;
    sku: string;
    image: string;
    unitsSold: number;
    revenue: number;
    stock: number;
  }>;
  recentCustomers: Customer[];
  lowStockAlerts: Product[];
  notifications: Array<{ id: number; title: string; detail: string; time: string; type: 'order' | 'stock' | 'review' }>;
  activities: Array<{ id: number; actor: string; action: string; target: string; createdAt: string }>;
}
