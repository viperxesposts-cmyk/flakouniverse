import React, { useCallback, useEffect, useState } from 'react';
import { useDocumentMeta } from '../hooks/useDocumentMeta.ts';
import { useFlakoStore } from '../store/useStore.ts';
import type {
  AdminDashboardData,
  Category,
  Coupon,
  Customer,
  Order,
  OrderStatus,
  Product,
  Review,
  SiteConfig,
} from '../types/index.ts';
import { MaterialIcon } from '../components/ui/MaterialIcon.tsx';
import { AdminOverview } from './admin/AdminChartsAndOverview.tsx';
import {
  AdminCrudViews,
  OrderDetailModal,
  ProductFormModal,
} from './admin/AdminCrudViews.tsx';

const SIDEBAR_ITEMS = [
  { id: 'overview', label: 'Overview', icon: 'dashboard' },
  { id: 'orders', label: 'Orders', icon: 'receipt_long' },
  { id: 'products', label: 'Products', icon: 'inventory_2' },
  { id: 'categories', label: 'Categories', icon: 'category' },
  { id: 'inventory', label: 'Inventory', icon: 'warehouse' },
  { id: 'customers', label: 'Customers', icon: 'group' },
  { id: 'reviews', label: 'Reviews', icon: 'reviews' },
  { id: 'coupons', label: 'Discounts & Coupons', icon: 'local_offer' },
  { id: 'customization', label: 'Homepage Customization', icon: 'tune' },
  { id: 'analytics', label: 'Analytics', icon: 'analytics' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
];

export const AdminPage: React.FC = () => {
  const adminToken = useFlakoStore((s) => s.adminToken);
  const adminUser = useFlakoStore((s) => s.adminUser);
  const setAdminSession = useFlakoStore((s) => s.setAdminSession);
  const clearAdminSession = useFlakoStore((s) => s.clearAdminSession);
  const addToast = useFlakoStore((s) => s.addToast);

  useDocumentMeta({
    title: 'FLAKO ADMIN OS — Command Center',
    description: 'Restricted FLAKO UNIVERS internal operations console.',
    noindex: true,
  });

  // Auth gate state
  const [needsBootstrap, setNeedsBootstrap] = useState<boolean | null>(null);
  const [authName, setAuthName] = useState('Super Admin');
  const [authEmail, setAuthEmail] = useState('admin@flakounivers.com');
  const [authPassword, setAuthPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [requires2FA, setRequires2FA] = useState(false);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');

  // Shell UI state
  const [activeTab, setActiveTab] = useState('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Data state
  const [loadingData, setLoadingData] = useState(false);
  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [siteConfig, setSiteConfig] = useState<SiteConfig | null>(null);

  // Modals
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  useEffect(() => {
    fetch('/api/admin/auth-status')
      .then((r) => r.json())
      .then((d) => setNeedsBootstrap(Boolean(d.needsBootstrap)))
      .catch(() => setNeedsBootstrap(false));
  }, []);

  const loadAllAdminData = useCallback(async () => {
    if (!adminToken) return;
    setLoadingData(true);
    const headers = { Authorization: `Bearer ${adminToken}` };
    try {
      const [dashRes, prodRes, catRes, ordRes, custRes, revRes, coupRes, cfgRes, meRes] =
        await Promise.all([
          fetch('/api/admin/dashboard', { headers }),
          fetch('/api/admin/products', { headers }),
          fetch('/api/admin/categories', { headers }),
          fetch('/api/admin/orders', { headers }),
          fetch('/api/admin/customers', { headers }),
          fetch('/api/admin/reviews', { headers }),
          fetch('/api/admin/coupons', { headers }),
          fetch('/api/admin/config', { headers }),
          fetch('/api/admin/me', { headers }),
        ]);

      if (dashRes.status === 401 || dashRes.status === 403) {
        clearAdminSession();
        addToast('Admin session expired. Sign in again.', 'error');
        return;
      }

      const [dashD, prodD, catD, ordD, custD, revD, coupD, cfgD, meD] = await Promise.all([
        dashRes.json(),
        prodRes.json(),
        catRes.json(),
        ordRes.json(),
        custRes.json(),
        revRes.json(),
        coupRes.json(),
        cfgRes.json(),
        meRes.json(),
      ]);

      setDashboard(dashD);
      setProducts(prodD.products || []);
      setCategories(catD.categories || []);
      setOrders(ordD.orders || []);
      setCustomers(custD.customers || []);
      setReviews(revD.reviews || []);
      setCoupons(coupD.coupons || []);
      setSiteConfig(cfgD.siteConfig || null);
      if (meD.user) setAdminSession(adminToken, meD.user);
    } catch {
      addToast('Failed to sync admin telemetry.', 'error');
    } finally {
      setLoadingData(false);
    }
  }, [adminToken, addToast, clearAdminSession, setAdminSession]);

  useEffect(() => {
    if (adminToken) {
      loadAllAdminData();
    }
  }, [adminToken, loadAllAdminData]);

  const handleBootstrap = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/bootstrap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: authName, email: authEmail, password: authPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Could not claim admin.');
        return;
      }
      setNeedsBootstrap(false);
      setAdminSession(data.token, data.user);
      addToast('Super Admin claimed and signed in.', 'success');
    } catch {
      setAuthError('Network error.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: authEmail,
          password: authPassword,
          totpCode: requires2FA ? totpCode : undefined,
        }),
      });
      const data = await res.json();
      if (data.requires2FA) {
        setRequires2FA(true);
        setAuthSubmitting(false);
        return;
      }
      if (!res.ok) {
        setAuthError(data.error || 'Invalid credentials.');
        return;
      }
      setAdminSession(data.token, data.user);
      addToast(`Authenticated as ${data.user.role}`, 'success');
    } catch {
      setAuthError('Authentication request failed.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSaveProduct = async (payload: Record<string, unknown>, id?: number) => {
    if (!adminToken) return;
    const url = id ? `/api/admin/products/${id}` : '/api/admin/products';
    const method = id ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(payload),
    });
    const d = await res.json();
    if (!res.ok) {
      addToast(d.error || 'Failed to save product.', 'error');
      return;
    }
    setProductModalOpen(false);
    setEditingProduct(null);
    addToast(id ? 'Product updated.' : 'Product created.', 'success');
    await loadAllAdminData();
  };

  // Unauthenticated View (Bootstrap or Login)
  if (!adminToken || !adminUser) {
    return (
      <div className="min-h-screen bg-[#0C0D10] text-[#F3F4F6] flex items-center justify-center p-4">
        <div className="w-full max-w-md p-7 rounded-[12px] bg-[#13151A] border border-[#262A34] space-y-6">
          <div className="space-y-1">
            <p className="font-headline-ops text-[12px] uppercase tracking-[0.8px] text-[#FF5A1F]">
              RESTRICTED ACCESS
            </p>
            <h1 className="font-display-bitcount text-[28px] text-[#F3F4F6]">FLAKO ADMIN OS</h1>
            <p className="text-[14px] text-[#9CA3AF]">
              {needsBootstrap
                ? 'First-run setup: claim your Super Admin credentials to lock this console.'
                : 'Sign in with role-verified staff credentials.'}
            </p>
          </div>

          {authError && (
            <div className="p-3 rounded-[6px] bg-[#EF4444]/10 border border-[#EF4444]/40 text-[#EF4444] text-[14px]">
              {authError}
            </div>
          )}

          {needsBootstrap === null ? (
            <div className="h-32 bg-[#181B22] rounded-[8px] animate-pulse" />
          ) : needsBootstrap ? (
            <form onSubmit={handleBootstrap} className="space-y-4">
              <input
                type="text"
                required
                value={authName}
                onChange={(e) => setAuthName(e.target.value)}
                placeholder="Admin Name"
                className="w-full h-11 px-3.5 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[#F3F4F6]"
              />
              <input
                type="email"
                required
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="Super Admin Email"
                className="w-full h-11 px-3.5 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[#F3F4F6]"
              />
              <input
                type="password"
                required
                minLength={8}
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                placeholder="Create Password (min 8 chars)"
                className="w-full h-11 px-3.5 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[#F3F4F6]"
              />
              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full h-11 rounded-[6px] bg-[#FF5A1F] hover:bg-[#FFB59E] text-[#121318] font-bold"
              >
                {authSubmitting ? 'Initializing...' : 'Claim Super Admin Access'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleAdminLogin} className="space-y-4">
              <input
                type="email"
                required
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="Admin Email"
                className="w-full h-11 px-3.5 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[#F3F4F6]"
              />
              <input
                type="password"
                required
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                placeholder="Password"
                className="w-full h-11 px-3.5 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[#F3F4F6]"
              />
              {requires2FA && (
                <input
                  type="text"
                  required
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  placeholder="6-digit 2FA Code"
                  className="w-full h-11 px-3.5 rounded-[6px] bg-[#0C0D10] border border-[#FF5A1F] text-[#F3F4F6] tabular-nums"
                />
              )}
              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full h-11 rounded-[6px] bg-[#FF5A1F] hover:bg-[#FFB59E] text-[#121318] font-bold"
              >
                {authSubmitting ? 'Verifying...' : 'Enter Command Center'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0C0D10] text-[#F3F4F6] flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Sidebar: Collapsible Desktop, Icon-Only Tablet, Drawer Mobile */}
      <aside
        className={`fixed md:sticky top-0 left-0 z-50 h-screen bg-[#08090B] border-r border-[#262A34] flex flex-col justify-between transition-all duration-220 flako-drawer-ease ${
          mobileMenuOpen ? 'translate-x-0 w-64' : '-translate-x-full md:translate-x-0'
        } ${sidebarCollapsed ? 'md:w-[72px]' : 'md:w-[72px] lg:w-64'}`}
      >
        <div className="flex flex-col min-h-0 flex-1">
          <div className="h-16 px-4 border-b border-[#262A34] flex items-center justify-between">
            <div className={`flex flex-col leading-none ${sidebarCollapsed ? 'md:hidden' : 'md:hidden lg:flex'}`}>
              <span className="font-display-bitcount text-[18px] text-[#F3F4F6]">FLAKO</span>
              <span className="font-headline-ops text-[10px] tracking-[0.2em] text-[#FF5A1F]">
                ADMIN OS
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSidebarCollapsed((v) => !v)}
              aria-label="Toggle sidebar"
              className="hidden lg:flex w-8 h-8 items-center justify-center rounded-[6px] text-[#9CA3AF] hover:text-[#F3F4F6] hover:bg-[#13151A]"
            >
              <MaterialIcon name={sidebarCollapsed ? 'chevron_right' : 'chevron_left'} size={20} />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-1">
            {SIDEBAR_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  title={item.label}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-[6px] text-[14px] font-medium transition-colors duration-120 ${
                    active
                      ? 'bg-[#FF5A1F] text-[#121318] font-bold'
                      : 'text-[#9CA3AF] hover:bg-[#13151A] hover:text-[#F3F4F6]'
                  }`}
                >
                  <MaterialIcon name={item.icon} size={20} className="shrink-0" />
                  <span
                    className={`truncate ${
                      sidebarCollapsed ? 'md:hidden' : 'md:hidden lg:inline'
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-3 border-t border-[#262A34]">
          <div
            className={`px-2 py-1.5 rounded-[6px] bg-[#13151A] border border-[#262A34] flex items-center gap-2 text-[11px] font-headline-ops tracking-[0.6px] text-[#22C55E] ${
              sidebarCollapsed ? 'justify-center' : 'md:justify-center lg:justify-start'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-[#22C55E] shrink-0" />
            <span className={sidebarCollapsed ? 'md:hidden' : 'md:hidden lg:inline truncate'}>
              STORE STATUS: LIVE • 99.9%
            </span>
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 h-16 bg-[#08090B]/95 backdrop-blur-md border-b border-[#262A34] px-4 lg:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="md:hidden w-9 h-9 rounded-[6px] flex items-center justify-center text-[#E3E1E9] hover:bg-[#181B22]"
            >
              <MaterialIcon name="menu" size={22} />
            </button>
            <h1 className="font-headline-ops text-[18px] sm:text-[22px] text-[#F3F4F6] whitespace-nowrap">
              Command Center
            </h1>
          </div>

          <div className="hidden sm:flex flex-1 max-w-sm relative">
            <MaterialIcon
              name="search"
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7280]"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Global search (SKU, Order ID, Customer)..."
              className="w-full h-9 pl-9 pr-3 rounded-[6px] bg-[#13151A] border border-[#262A34] focus:border-[#FF5A1F] text-[14px] text-[#F3F4F6] outline-none"
            />
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setEditingProduct(null);
                setProductModalOpen(true);
              }}
              className="h-9 px-3.5 rounded-[6px] bg-[#FF5A1F] hover:bg-[#FFB59E] text-[#121318] font-bold text-[13px] whitespace-nowrap"
            >
              + Add Product
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Notifications"
                className="w-9 h-9 rounded-[6px] bg-[#13151A] border border-[#262A34] flex items-center justify-center text-[#E3E1E9] relative"
              >
                <MaterialIcon name="notifications" size={19} />
                {(dashboard?.notifications.length || 0) > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#FF5A1F] text-[#121318] text-[10px] font-bold flex items-center justify-center">
                    {dashboard?.notifications.length}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 p-3 rounded-[8px] bg-[#181B22] border border-[#262A34] shadow-xl space-y-2 z-50">
                  <p className="font-headline-ops text-[12px] text-[#9CA3AF]">ALERTS</p>
                  {dashboard?.notifications.map((n) => (
                    <div key={n.id} className="text-[13px] py-1.5 border-b border-[#262A34]/60 last:border-b-0">
                      <p className="font-semibold text-[#F3F4F6]">{n.title}</p>
                      <p className="text-[12px] text-[#9CA3AF]">{n.detail}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="hidden md:flex items-center gap-2 pl-2 border-l border-[#262A34]">
              <div className="text-right leading-tight">
                <p className="text-[13px] font-semibold text-[#F3F4F6]">{adminUser.role}</p>
                <p className="text-[11px] text-[#9CA3AF]">{adminUser.name}</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await fetch('/api/admin/logout', {
                    method: 'POST',
                    headers: { Authorization: `Bearer ${adminToken}` },
                  }).catch(() => {});
                  clearAdminSession();
                }}
                title="Sign out"
                aria-label="Sign out of Admin OS"
                className="w-8 h-8 rounded-[6px] bg-[#13151A] border border-[#262A34] hover:border-[#EF4444] text-[#9CA3AF] hover:text-[#EF4444] flex items-center justify-center"
              >
                <MaterialIcon name="logout" size={17} />
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto">
          {loadingData && !dashboard ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 animate-pulse">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-32 rounded-[8px] bg-[#13151A] border border-[#262A34]" />
              ))}
            </div>
          ) : dashboard ? (
            activeTab === 'overview' ? (
              <AdminOverview
                data={dashboard}
                onSelectOrder={setSelectedOrder}
                onNavigateTab={setActiveTab}
              />
            ) : (
              <AdminCrudViews
                tab={activeTab}
                searchQuery={searchQuery}
                adminToken={adminToken}
                adminUser={adminUser}
                dashboard={dashboard}
                products={products}
                categories={categories}
                orders={orders}
                customers={customers}
                reviews={reviews}
                coupons={coupons}
                siteConfig={siteConfig}
                onRefresh={loadAllAdminData}
                onSelectOrder={setSelectedOrder}
                onEditProduct={(p) => {
                  setEditingProduct(p);
                  setProductModalOpen(true);
                }}
                onOpenNewProduct={() => {
                  setEditingProduct(null);
                  setProductModalOpen(true);
                }}
                addToast={addToast}
              />
            )
          ) : null}
        </main>
      </div>

      {/* Order Detail + Invoice Modal */}
      <OrderDetailModal
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        onUpdateStatus={async (id: number, status: OrderStatus) => {
          await fetch(`/api/admin/orders/${id}`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${adminToken}`,
            },
            body: JSON.stringify({ status }),
          });
          addToast(`Order updated to ${status}`, 'success');
          setSelectedOrder((prev) => (prev ? { ...prev, status } : null));
          await loadAllAdminData();
        }}
      />

      {/* Product Create / Edit Modal */}
      <ProductFormModal
        open={productModalOpen}
        editing={editingProduct}
        categories={categories}
        onClose={() => {
          setProductModalOpen(false);
          setEditingProduct(null);
        }}
        onSave={handleSaveProduct}
      />
    </div>
  );
};
