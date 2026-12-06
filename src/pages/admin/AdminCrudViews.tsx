import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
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
  UserProfile,
} from '../../types/index.ts';
import { formatBDT } from '../../lib/format.ts';
import { MaterialIcon } from '../../components/ui/MaterialIcon.tsx';
import { ResilientImage } from '../../components/ui/ResilientImage.tsx';

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
  'Returned',
];

export const OrderDetailModal: React.FC<{
  order: Order | null;
  onClose: () => void;
  onUpdateStatus: (id: number, status: OrderStatus) => Promise<void>;
}> = ({ order, onClose, onUpdateStatus }) => {
  if (!order) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[#13151A] border border-[#262A34] rounded-[12px] p-6 space-y-5 max-h-[90vh] overflow-y-auto print:bg-white print:text-black"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-[#262A34] pb-4">
          <div>
            <p className="font-headline-ops text-[12px] text-[#FF5A1F]">FLAKO UNIVERS INVOICE</p>
            <h2 className="font-display-bitcount text-[26px] text-[#F3F4F6] tabular-nums">
              {order.orderCode}
            </h2>
          </div>
          <div className="flex items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="h-9 px-3 rounded-[6px] bg-[#242730] border border-[#262A34] text-[13px] font-semibold inline-flex items-center gap-1.5"
            >
              <MaterialIcon name="print" size={16} />
              Print Invoice
            </button>
            <button type="button" onClick={onClose} className="p-1.5 text-[#9CA3AF] hover:text-[#F3F4F6]">
              <MaterialIcon name="close" size={20} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[14px]">
          <div className="p-3.5 rounded-[8px] bg-[#0C0D10] border border-[#262A34] space-y-1">
            <p className="font-headline-ops text-[11px] text-[#9CA3AF]">CUSTOMER</p>
            <p className="font-semibold text-[#F3F4F6]">{order.customerName}</p>
            <p className="text-[#9CA3AF] tabular-nums">{order.phone}</p>
            <p className="text-[#9CA3AF]">
              {order.address}, {order.district}
            </p>
          </div>
          <div className="p-3.5 rounded-[8px] bg-[#0C0D10] border border-[#262A34] space-y-2">
            <p className="font-headline-ops text-[11px] text-[#9CA3AF]">DISPATCH STATUS</p>
            <select
              value={order.status}
              onChange={(e) => onUpdateStatus(order.id, e.target.value as OrderStatus)}
              className="w-full h-9 px-3 rounded-[6px] bg-[#181B22] border border-[#262A34] text-[#F3F4F6] text-[14px] print:hidden"
            >
              {ORDER_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <p className="text-[#9CA3AF]">Payment: {order.paymentStatus}</p>
          </div>
        </div>

        <div className="space-y-2">
          {order.items.map((item, i) => (
            <div
              key={i}
              className="flex items-center justify-between py-2 border-b border-[#262A34] text-[14px]"
            >
              <div>
                <p className="font-semibold text-[#F3F4F6]">{item.productName}</p>
                <p className="text-[12px] text-[#9CA3AF]">
                  {item.sku} · {item.finish} × {item.quantity}
                </p>
              </div>
              <span className="font-bold tabular-nums">{formatBDT(item.price * item.quantity)}</span>
            </div>
          ))}
        </div>

        <div className="space-y-1 text-[14px] tabular-nums pt-2">
          <div className="flex justify-between text-[#9CA3AF]">
            <span>Subtotal</span>
            <span>{formatBDT(order.subtotal)}</span>
          </div>
          <div className="flex justify-between text-[#9CA3AF]">
            <span>Shipping</span>
            <span>{formatBDT(order.shippingFee)}</span>
          </div>
          {order.discountAmount > 0 && (
            <div className="flex justify-between text-[#22C55E]">
              <span>Discount</span>
              <span>−{formatBDT(order.discountAmount)}</span>
            </div>
          )}
          <div className="flex justify-between text-[18px] font-bold text-[#FF5A1F] pt-2 border-t border-[#262A34]">
            <span>Total</span>
            <span>{formatBDT(order.total)}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export const ProductFormModal: React.FC<{
  open: boolean;
  editing: Product | null;
  categories: Category[];
  onClose: () => void;
  onSave: (payload: Record<string, unknown>, id?: number) => Promise<void>;
}> = ({ open, editing, categories, onClose, onSave }) => {
  const [name, setName] = useState(editing?.name || '');
  const [sku, setSku] = useState(editing?.sku || '');
  const [categorySlug, setCategorySlug] = useState(editing?.categorySlug || categories[0]?.slug || 'gaming-headsets');
  const [price, setPrice] = useState(String(editing?.price || 2990));
  const [oldPrice, setOldPrice] = useState(editing?.oldPrice ? String(editing.oldPrice) : '');
  const [stock, setStock] = useState(String(editing?.stock ?? 25));
  const [shortDescription, setShortDescription] = useState(editing?.shortDescription || '');
  const [imagesText, setImagesText] = useState(
    editing?.images.join(', ') || '/src/assets/images/product_apex_headset_1796555773385.jpg'
  );
  const [finishesText, setFinishesText] = useState(
    editing?.finishes.join(', ') || 'Obsidian Ember, Pearl Silver'
  );
  const [isTrending, setIsTrending] = useState(editing?.isTrending ?? false);
  const [isNewArrival, setIsNewArrival] = useState(editing?.isNewArrival ?? true);
  const [isBestSeller, setIsBestSeller] = useState(editing?.isBestSeller ?? false);
  const [isRecommended, setIsRecommended] = useState(editing?.isRecommended ?? false);
  const [saving, setSaving] = useState(false);

  React.useEffect(() => {
    setName(editing?.name || '');
    setSku(editing?.sku || '');
    setCategorySlug(editing?.categorySlug || categories[0]?.slug || 'gaming-headsets');
    setPrice(String(editing?.price || 2990));
    setOldPrice(editing?.oldPrice ? String(editing.oldPrice) : '');
    setStock(String(editing?.stock ?? 25));
    setShortDescription(editing?.shortDescription || '');
    setImagesText(
      editing?.images.join(', ') || '/src/assets/images/product_apex_headset_1796555773385.jpg'
    );
    setFinishesText(editing?.finishes.join(', ') || 'Obsidian Ember, Pearl Silver');
    setIsTrending(editing?.isTrending ?? false);
    setIsNewArrival(editing?.isNewArrival ?? true);
    setIsBestSeller(editing?.isBestSeller ?? false);
    setIsRecommended(editing?.isRecommended ?? false);
  }, [editing, categories, open]);

  if (!open) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await onSave(
      {
        name,
        sku,
        categorySlug,
        price: Number(price),
        oldPrice: oldPrice ? Number(oldPrice) : null,
        stock: Number(stock),
        shortDescription,
        description: shortDescription,
        images: imagesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        finishes: finishesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        isTrending,
        isNewArrival,
        isBestSeller,
        isRecommended,
      },
      editing?.id
    );
    setSaving(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl bg-[#13151A] border border-[#262A34] rounded-[12px] p-6 space-y-4 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between pb-3 border-b border-[#262A34]">
          <h2 className="font-headline-ops text-[18px] text-[#F3F4F6]">
            {editing ? `Edit ${editing.sku}` : 'Add New Hardware'}
          </h2>
          <button type="button" onClick={onClose} className="text-[#9CA3AF] hover:text-[#F3F4F6]">
            <MaterialIcon name="close" size={20} />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] text-[#9CA3AF] mb-1">Product Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-10 px-3 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[#F3F4F6] text-[14px]"
            />
          </div>
          <div>
            <label className="block text-[12px] text-[#9CA3AF] mb-1">SKU</label>
            <input
              type="text"
              required
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              className="w-full h-10 px-3 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[#F3F4F6] text-[14px] uppercase"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="col-span-2 sm:col-span-1">
            <label className="block text-[12px] text-[#9CA3AF] mb-1">Category</label>
            <select
              value={categorySlug}
              onChange={(e) => setCategorySlug(e.target.value)}
              className="w-full h-10 px-2.5 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[#F3F4F6] text-[14px]"
            >
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[12px] text-[#9CA3AF] mb-1">Price (৳)</label>
            <input
              type="number"
              required
              min={1}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full h-10 px-3 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[#F3F4F6] text-[14px] tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[12px] text-[#9CA3AF] mb-1">Old Price (৳)</label>
            <input
              type="number"
              value={oldPrice}
              onChange={(e) => setOldPrice(e.target.value)}
              className="w-full h-10 px-3 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[#F3F4F6] text-[14px] tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[12px] text-[#9CA3AF] mb-1">Stock</label>
            <input
              type="number"
              required
              min={0}
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              className="w-full h-10 px-3 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[#F3F4F6] text-[14px] tabular-nums"
            />
          </div>
        </div>

        <div>
          <label className="block text-[12px] text-[#9CA3AF] mb-1">Short Description</label>
          <textarea
            rows={2}
            value={shortDescription}
            onChange={(e) => setShortDescription(e.target.value)}
            className="w-full p-3 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[#F3F4F6] text-[14px]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] text-[#9CA3AF] mb-1">Images (comma-separated URLs)</label>
            <input
              type="text"
              value={imagesText}
              onChange={(e) => setImagesText(e.target.value)}
              className="w-full h-10 px-3 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[#F3F4F6] text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[12px] text-[#9CA3AF] mb-1">Finishes (comma-separated)</label>
            <input
              type="text"
              value={finishesText}
              onChange={(e) => setFinishesText(e.target.value)}
              className="w-full h-10 px-3 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[#F3F4F6] text-[13px]"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-4 text-[13px] pt-1">
          {[
            ['Trending', isTrending, setIsTrending],
            ['New Arrival', isNewArrival, setIsNewArrival],
            ['Best Seller', isBestSeller, setIsBestSeller],
            ['Recommended', isRecommended, setIsRecommended],
          ].map(([label, val, setter]) => (
            <label key={String(label)} className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(val)}
                onChange={(e) => (setter as React.Dispatch<React.SetStateAction<boolean>>)(e.target.checked)}
                className="accent-[#FF5A1F]"
              />
              <span>{String(label)}</span>
            </label>
          ))}
        </div>

        <div className="flex justify-end gap-3 pt-3 border-t border-[#262A34]">
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-[6px] bg-[#242730] text-[#E3E1E9] text-[14px]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="h-10 px-5 rounded-[6px] bg-[#FF5A1F] text-[#121318] font-bold text-[14px]"
          >
            {saving ? 'Saving...' : 'Save Product'}
          </button>
        </div>
      </form>
    </div>
  );
};

interface AdminSubViewProps {
  tab: string;
  searchQuery: string;
  adminToken: string;
  adminUser: UserProfile;
  dashboard: AdminDashboardData;
  products: Product[];
  categories: Category[];
  orders: Order[];
  customers: Customer[];
  reviews: Review[];
  coupons: Coupon[];
  siteConfig: SiteConfig | null;
  onRefresh: () => Promise<void>;
  onSelectOrder: (o: Order) => void;
  onEditProduct: (p: Product) => void;
  onOpenNewProduct: () => void;
  addToast: (msg: string, variant?: 'success' | 'error' | 'info') => void;
}

export const AdminCrudViews: React.FC<AdminSubViewProps> = ({
  tab,
  searchQuery,
  adminToken,
  adminUser,
  dashboard,
  products,
  categories,
  orders,
  customers,
  reviews,
  coupons,
  siteConfig,
  onRefresh,
  onSelectOrder,
  onEditProduct,
  onOpenNewProduct,
  addToast,
}) => {
  const q = searchQuery.trim().toLowerCase();
  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${adminToken}`,
  };

  // Category creation state
  const [catName, setCatName] = useState('');
  const [catIcon, setCatIcon] = useState('sports_esports');

  // Coupon creation state
  const [coupCode, setCoupCode] = useState('');
  const [coupType, setCoupType] = useState<'percent' | 'fixed'>('percent');
  const [coupValue, setCoupValue] = useState('15');
  const [coupMin, setCoupMin] = useState('1500');

  // Site config editor state
  const [cfgDraft, setCfgDraft] = useState<SiteConfig | null>(siteConfig);
  React.useEffect(() => setCfgDraft(siteConfig), [siteConfig]);

  // 2FA & Staff state
  const [totpSetup, setTotpSetup] = useState<{ secret: string; otpauthUrl: string } | null>(null);
  const [totpVerifyCode, setTotpVerifyCode] = useState('');
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [staffRole, setStaffRole] = useState<'Manager' | 'Staff'>('Manager');

  if (tab === 'orders') {
    const filtered = orders.filter(
      (o) =>
        !q ||
        o.orderCode.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.phone.includes(q)
    );
    return (
      <div className="rounded-[8px] bg-[#13151A] border border-[#262A34] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#262A34] flex items-center justify-between">
          <h2 className="font-headline-ops text-[18px]">All Orders ({filtered.length})</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[14px]">
            <thead className="bg-[#08090B] border-b border-[#262A34] text-[#9CA3AF] font-headline-ops text-[11px] uppercase">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">District</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#262A34]/70">
              {filtered.map((o) => (
                <tr key={o.id} className="hover:bg-[#181B22]">
                  <td className="px-4 py-3 font-semibold tabular-nums">{o.orderCode}</td>
                  <td className="px-4 py-3">
                    <p>{o.customerName}</p>
                    <p className="text-[12px] text-[#9CA3AF] tabular-nums">{o.phone}</p>
                  </td>
                  <td className="px-4 py-3 text-[#9CA3AF]">{o.district}</td>
                  <td className="px-4 py-3 font-bold tabular-nums">{formatBDT(o.total)}</td>
                  <td className="px-4 py-3">
                    <select
                      value={o.status}
                      onChange={async (e) => {
                        await fetch(`/api/admin/orders/${o.id}`, {
                          method: 'PATCH',
                          headers: authHeaders,
                          body: JSON.stringify({ status: e.target.value }),
                        });
                        addToast(`${o.orderCode} updated to ${e.target.value}`, 'success');
                        await onRefresh();
                      }}
                      className="h-8 px-2 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[13px]"
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => onSelectOrder(o)}
                      className="text-[#FF5A1F] font-semibold text-[13px]"
                    >
                      Invoice / View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (tab === 'products') {
    const filtered = products.filter(
      (p) => !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)
    );
    return (
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="font-headline-ops text-[18px]">Hardware Catalog ({filtered.length})</h2>
          <button
            type="button"
            onClick={onOpenNewProduct}
            className="h-9 px-4 rounded-[6px] bg-[#FF5A1F] text-[#121318] font-bold text-[14px]"
          >
            + Add Product
          </button>
        </div>
        <div className="rounded-[8px] bg-[#13151A] border border-[#262A34] overflow-x-auto">
          <table className="w-full text-left text-[14px]">
            <thead className="bg-[#08090B] border-b border-[#262A34] text-[#9CA3AF] font-headline-ops text-[11px] uppercase">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3 text-right">Price</th>
                <th className="px-4 py-3 text-right">Stock</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#262A34]/70">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-[#181B22]">
                  <td className="px-4 py-3 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-[6px] bg-[#0C0D10] overflow-hidden shrink-0">
                      <ResilientImage src={p.images[0] || ''} alt={p.name} className="w-full h-full object-cover" />
                    </div>
                    <span className="font-semibold text-[#F3F4F6]">{p.name}</span>
                  </td>
                  <td className="px-4 py-3 text-[#9CA3AF] tabular-nums">{p.sku}</td>
                  <td className="px-4 py-3 text-[#9CA3AF]">{p.categoryName}</td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatBDT(p.price)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    <span className={p.stock <= 10 ? 'text-[#EF4444] font-bold' : 'text-[#22C55E]'}>
                      {p.stock}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-3 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onEditProduct(p)}
                      className="text-[#3EB4FD] font-semibold text-[13px]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await fetch(`/api/admin/products/${p.id}`, {
                          method: 'DELETE',
                          headers: authHeaders,
                        });
                        if (res.ok) {
                          addToast(`Deleted ${p.name}`, 'info');
                          await onRefresh();
                        } else {
                          const d = await res.json();
                          addToast(d.error || 'Delete denied.', 'error');
                        }
                      }}
                      className="text-[#EF4444] font-semibold text-[13px]"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (tab === 'categories') {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const res = await fetch('/api/admin/categories', {
              method: 'POST',
              headers: authHeaders,
              body: JSON.stringify({ name: catName, icon: catIcon }),
            });
            const d = await res.json();
            if (!res.ok) return addToast(d.error || 'Error', 'error');
            setCatName('');
            addToast('Category added.', 'success');
            await onRefresh();
          }}
          className="lg:col-span-4 p-5 rounded-[8px] bg-[#13151A] border border-[#262A34] space-y-4 h-fit"
        >
          <h2 className="font-headline-ops text-[16px]">Add Category</h2>
          <input
            type="text"
            required
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
            placeholder="Category Name"
            className="w-full h-10 px-3 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[14px]"
          />
          <input
            type="text"
            value={catIcon}
            onChange={(e) => setCatIcon(e.target.value)}
            placeholder="Material icon (e.g. headphones)"
            className="w-full h-10 px-3 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[14px]"
          />
          <button
            type="submit"
            className="w-full h-10 rounded-[6px] bg-[#FF5A1F] text-[#121318] font-bold text-[14px]"
          >
            Create Category
          </button>
        </form>
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {categories.map((c) => (
            <div
              key={c.id}
              className="p-4 rounded-[8px] bg-[#13151A] border border-[#262A34] flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <MaterialIcon name={c.icon} size={24} className="text-[#FF5A1F]" />
                <div>
                  <p className="font-semibold text-[#F3F4F6]">{c.name}</p>
                  <p className="text-[12px] text-[#9CA3AF]">/{c.slug} · {c.productCount || 0} products</p>
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const res = await fetch(`/api/admin/categories/${c.id}`, {
                    method: 'DELETE',
                    headers: authHeaders,
                  });
                  if (res.ok) {
                    addToast('Category removed', 'info');
                    await onRefresh();
                  }
                }}
                className="text-[#EF4444] text-[13px]"
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (tab === 'inventory') {
    return (
      <div className="rounded-[8px] bg-[#13151A] border border-[#262A34] overflow-x-auto">
        <div className="px-5 py-4 border-b border-[#262A34]">
          <h2 className="font-headline-ops text-[18px]">Inventory Stock Control</h2>
        </div>
        <table className="w-full text-left text-[14px]">
          <thead className="bg-[#08090B] border-b border-[#262A34] text-[#9CA3AF] font-headline-ops text-[11px] uppercase">
            <tr>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Hardware</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3 text-right">Quick Restock</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#262A34]/70">
            {products.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3 text-[#9CA3AF] tabular-nums">{p.sku}</td>
                <td className="px-4 py-3 font-semibold">{p.name}</td>
                <td className="px-4 py-3 tabular-nums">
                  <span className={p.stock <= 10 ? 'text-[#EF4444] font-bold' : 'text-[#22C55E]'}>
                    {p.stock} units
                  </span>
                </td>
                <td className="px-4 py-3 text-right space-x-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`/api/admin/products/${p.id}`, {
                        method: 'PUT',
                        headers: authHeaders,
                        body: JSON.stringify({ stock: p.stock + 10 }),
                      });
                      addToast(`Added +10 stock to ${p.sku}`, 'success');
                      await onRefresh();
                    }}
                    className="px-3 py-1 rounded-[6px] bg-[#242730] hover:bg-[#FF5A1F] hover:text-[#121318] text-[13px] font-semibold"
                  >
                    +10 Units
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (tab === 'customers') {
    const filtered = customers.filter(
      (c) => !q || c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || c.phone.includes(q)
    );
    return (
      <div className="rounded-[8px] bg-[#13151A] border border-[#262A34] overflow-x-auto">
        <div className="px-5 py-4 border-b border-[#262A34]">
          <h2 className="font-headline-ops text-[18px]">Customers ({filtered.length})</h2>
        </div>
        <table className="w-full text-left text-[14px]">
          <thead className="bg-[#08090B] border-b border-[#262A34] text-[#9CA3AF] font-headline-ops text-[11px] uppercase">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">District</th>
              <th className="px-4 py-3 text-right">Orders</th>
              <th className="px-4 py-3 text-right">Total Spent</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#262A34]/70">
            {filtered.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-3">
                  <p className="font-semibold">{c.name}</p>
                  <p className="text-[12px] text-[#9CA3AF]">{c.email}</p>
                </td>
                <td className="px-4 py-3 tabular-nums">{c.phone}</td>
                <td className="px-4 py-3 text-[#9CA3AF]">{c.district}</td>
                <td className="px-4 py-3 text-right tabular-nums">{c.ordersCount}</td>
                <td className="px-4 py-3 text-right font-bold tabular-nums">{formatBDT(c.totalSpent)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (tab === 'reviews') {
    return (
      <div className="space-y-3">
        <h2 className="font-headline-ops text-[18px]">Review Moderation ({reviews.length})</h2>
        {reviews.map((r) => (
          <div
            key={r.id}
            className="p-4 rounded-[8px] bg-[#13151A] border border-[#262A34] flex flex-wrap items-center justify-between gap-4"
          >
            <div className="space-y-1 max-w-2xl">
              <p className="text-[12px] text-[#FF5A1F] font-semibold">
                {r.productName} · {r.rating}★ by {r.customerName}
              </p>
              <p className="font-semibold text-[#F3F4F6]">{r.title}</p>
              <p className="text-[14px] text-[#9CA3AF]">{r.comment}</p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={r.status}
                onChange={async (e) => {
                  await fetch(`/api/admin/reviews/${r.id}`, {
                    method: 'PATCH',
                    headers: authHeaders,
                    body: JSON.stringify({ status: e.target.value }),
                  });
                  addToast('Review moderation updated', 'success');
                  await onRefresh();
                }}
                className="h-9 px-3 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[13px]"
              >
                <option value="approved">Approved</option>
                <option value="pending">Pending</option>
                <option value="rejected">Rejected</option>
              </select>
              <button
                type="button"
                onClick={async () => {
                  await fetch(`/api/admin/reviews/${r.id}`, { method: 'DELETE', headers: authHeaders });
                  await onRefresh();
                }}
                className="h-9 px-3 rounded-[6px] bg-[#EF4444]/15 text-[#EF4444] text-[13px]"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (tab === 'coupons') {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const res = await fetch('/api/admin/coupons', {
              method: 'POST',
              headers: authHeaders,
              body: JSON.stringify({
                code: coupCode,
                type: coupType,
                value: Number(coupValue),
                minSpend: Number(coupMin),
              }),
            });
            const d = await res.json();
            if (!res.ok) return addToast(d.error || 'Error', 'error');
            setCoupCode('');
            addToast(`Coupon ${d.coupon.code} created`, 'success');
            await onRefresh();
          }}
          className="lg:col-span-4 p-5 rounded-[8px] bg-[#13151A] border border-[#262A34] space-y-3 h-fit"
        >
          <h2 className="font-headline-ops text-[16px]">Create Promo Code</h2>
          <input
            type="text"
            required
            value={coupCode}
            onChange={(e) => setCoupCode(e.target.value)}
            placeholder="Code (e.g. VALORANT15)"
            className="w-full h-10 px-3 rounded-[6px] bg-[#0C0D10] border border-[#262A34] uppercase text-[14px]"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={coupType}
              onChange={(e) => setCoupType(e.target.value as 'percent' | 'fixed')}
              className="h-10 px-2.5 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[14px]"
            >
              <option value="percent">Percent (%)</option>
              <option value="fixed">Fixed (৳)</option>
            </select>
            <input
              type="number"
              required
              value={coupValue}
              onChange={(e) => setCoupValue(e.target.value)}
              placeholder="Value"
              className="h-10 px-3 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[14px]"
            />
          </div>
          <input
            type="number"
            value={coupMin}
            onChange={(e) => setCoupMin(e.target.value)}
            placeholder="Minimum Spend (৳)"
            className="w-full h-10 px-3 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[14px]"
          />
          <button type="submit" className="w-full h-10 rounded-[6px] bg-[#FF5A1F] text-[#121318] font-bold">
            Launch Coupon
          </button>
        </form>

        <div className="lg:col-span-8 space-y-3">
          {coupons.map((c) => (
            <div
              key={c.id}
              className="p-4 rounded-[8px] bg-[#13151A] border border-[#262A34] flex items-center justify-between gap-4"
            >
              <div>
                <p className="font-headline-ops text-[16px] text-[#FF5A1F]">{c.code}</p>
                <p className="text-[13px] text-[#9CA3AF] tabular-nums">
                  {c.type === 'percent' ? `${c.value}% OFF` : `${formatBDT(c.value)} OFF`} · Min spend{' '}
                  {formatBDT(c.minSpend)} · Used {c.usageCount}×
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={async () => {
                    await fetch(`/api/admin/coupons/${c.id}`, {
                      method: 'PUT',
                      headers: authHeaders,
                      body: JSON.stringify({ active: !c.active }),
                    });
                    await onRefresh();
                  }}
                  className={`px-3 py-1 rounded-[6px] text-[12px] font-bold ${
                    c.active ? 'bg-[#22C55E]/15 text-[#22C55E]' : 'bg-[#242730] text-[#9CA3AF]'
                  }`}
                >
                  {c.active ? 'Active' : 'Paused'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await fetch(`/api/admin/coupons/${c.id}`, { method: 'DELETE', headers: authHeaders });
                    await onRefresh();
                  }}
                  className="text-[#EF4444] text-[13px]"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (tab === 'customization' && cfgDraft) {
    const moveSection = (index: number, dir: -1 | 1) => {
      const next = [...cfgDraft.sectionOrder];
      const target = index + dir;
      if (target < 0 || target >= next.length) return;
      [next[index], next[target]] = [next[target], next[index]];
      setCfgDraft({ ...cfgDraft, sectionOrder: next });
    };

    return (
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const res = await fetch('/api/admin/config', {
            method: 'PUT',
            headers: authHeaders,
            body: JSON.stringify(cfgDraft),
          });
          if (res.ok) {
            addToast('Homepage customization published live!', 'success');
            await onRefresh();
          }
        }}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6"
      >
        <div className="lg:col-span-7 p-6 rounded-[8px] bg-[#13151A] border border-[#262A34] space-y-4">
          <h2 className="font-headline-ops text-[18px]">Banners &amp; Hero Copy</h2>
          <div>
            <label className="block text-[12px] text-[#9CA3AF] mb-1">Announcement Bar</label>
            <input
              type="text"
              value={cfgDraft.announcementText}
              onChange={(e) => setCfgDraft({ ...cfgDraft, announcementText: e.target.value })}
              className="w-full h-10 px-3 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[14px]"
            />
          </div>
          <div>
            <label className="block text-[12px] text-[#9CA3AF] mb-1">Hero Eyebrow</label>
            <input
              type="text"
              value={cfgDraft.heroEyebrow}
              onChange={(e) => setCfgDraft({ ...cfgDraft, heroEyebrow: e.target.value })}
              className="w-full h-10 px-3 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[14px]"
            />
          </div>
          <div>
            <label className="block text-[12px] text-[#9CA3AF] mb-1">Hero Headline</label>
            <input
              type="text"
              value={cfgDraft.heroTitle}
              onChange={(e) => setCfgDraft({ ...cfgDraft, heroTitle: e.target.value })}
              className="w-full h-10 px-3 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[14px]"
            />
          </div>
          <div>
            <label className="block text-[12px] text-[#9CA3AF] mb-1">Hero Subtext</label>
            <textarea
              rows={2}
              value={cfgDraft.heroSubtitle}
              onChange={(e) => setCfgDraft({ ...cfgDraft, heroSubtitle: e.target.value })}
              className="w-full p-3 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[14px]"
            />
          </div>
          <div>
            <label className="block text-[12px] text-[#9CA3AF] mb-1">Promo Banner Title</label>
            <input
              type="text"
              value={cfgDraft.promoTitle}
              onChange={(e) => setCfgDraft({ ...cfgDraft, promoTitle: e.target.value })}
              className="w-full h-10 px-3 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[14px]"
            />
          </div>
          <button type="submit" className="h-10 px-6 rounded-[6px] bg-[#FF5A1F] text-[#121318] font-bold">
            Save Storefront Changes
          </button>
        </div>

        <div className="lg:col-span-5 p-6 rounded-[8px] bg-[#13151A] border border-[#262A34] space-y-3">
          <h2 className="font-headline-ops text-[18px]">Section Order</h2>
          {cfgDraft.sectionOrder.map((sec, idx) => (
            <div
              key={sec}
              className="px-3.5 py-2.5 rounded-[6px] bg-[#0C0D10] border border-[#262A34] flex items-center justify-between text-[14px]"
            >
              <span className="font-semibold uppercase tracking-wide">{sec.replace('_', ' ')}</span>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => moveSection(idx, -1)}
                  className="p-1 text-[#9CA3AF] hover:text-[#F3F4F6]"
                  aria-label="Move up"
                >
                  <MaterialIcon name="arrow_upward" size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => moveSection(idx, 1)}
                  className="p-1 text-[#9CA3AF] hover:text-[#F3F4F6]"
                  aria-label="Move down"
                >
                  <MaterialIcon name="arrow_downward" size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </form>
    );
  }

  if (tab === 'analytics') {
    return (
      <div className="space-y-6">
        <div className="p-6 rounded-[8px] bg-[#13151A] border border-[#262A34]">
          <h2 className="font-headline-ops text-[18px] mb-4">Category Revenue Breakdown (BDT)</h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dashboard.monthlySalesByCategory}>
                <CartesianGrid stroke="#262A34" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="category" stroke="#6B7280" fontSize={12} />
                <YAxis stroke="#6B7280" fontSize={12} tickFormatter={(v) => `৳${Math.round(v / 1000)}k`} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#181B22', borderColor: '#262A34', color: '#F3F4F6' }}
                  formatter={(v: unknown) => [formatBDT(Number(v)), 'Revenue']}
                />
                <Bar dataKey="revenue" fill="#FF5A1F" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    );
  }

  if (tab === 'settings') {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 2FA TOTP Card */}
        <div className="p-6 rounded-[8px] bg-[#13151A] border border-[#262A34] space-y-4">
          <h2 className="font-headline-ops text-[18px]">Two-Factor Authentication (TOTP)</h2>
          <p className="text-[14px] text-[#9CA3AF]">
            Status:{' '}
            <strong className={adminUser.totpEnabled ? 'text-[#22C55E]' : 'text-[#F59E0B]'}>
              {adminUser.totpEnabled ? 'Enabled' : 'Disabled'}
            </strong>
          </p>

          {!adminUser.totpEnabled && !totpSetup && (
            <button
              type="button"
              onClick={async () => {
                const res = await fetch('/api/admin/2fa/setup', { method: 'POST', headers: authHeaders });
                const data = await res.json();
                setTotpSetup(data);
              }}
              className="h-10 px-5 rounded-[6px] bg-[#FF5A1F] text-[#121318] font-bold text-[14px]"
            >
              Generate TOTP Secret
            </button>
          )}

          {totpSetup && (
            <div className="space-y-3 p-4 rounded-[8px] bg-[#0C0D10] border border-[#262A34]">
              <p className="text-[13px] text-[#E3E1E9]">
                Add this Base32 secret to Google Authenticator / Authy:
              </p>
              <code className="block p-2.5 rounded bg-[#181B22] text-[#FF5A1F] text-[14px] select-all">
                {totpSetup.secret}
              </code>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={totpVerifyCode}
                  onChange={(e) => setTotpVerifyCode(e.target.value)}
                  placeholder="6-digit code"
                  className="flex-1 h-10 px-3 rounded-[6px] bg-[#181B22] border border-[#262A34] text-[14px] tabular-nums"
                />
                <button
                  type="button"
                  onClick={async () => {
                    const res = await fetch('/api/admin/2fa/verify', {
                      method: 'POST',
                      headers: authHeaders,
                      body: JSON.stringify({ code: totpVerifyCode }),
                    });
                    const d = await res.json();
                    if (!res.ok) return addToast(d.error || 'Invalid code', 'error');
                    setTotpSetup(null);
                    setTotpVerifyCode('');
                    addToast('2FA enabled!', 'success');
                    await onRefresh();
                  }}
                  className="h-10 px-4 rounded-[6px] bg-[#22C55E] text-[#121318] font-bold text-[14px]"
                >
                  Verify &amp; Enable
                </button>
              </div>
            </div>
          )}

          {adminUser.totpEnabled && (
            <button
              type="button"
              onClick={async () => {
                await fetch('/api/admin/2fa/disable', { method: 'POST', headers: authHeaders });
                addToast('2FA disabled', 'info');
                await onRefresh();
              }}
              className="h-10 px-4 rounded-[6px] bg-[#242730] border border-[#262A34] text-[#EF4444] text-[14px]"
            >
              Disable 2FA
            </button>
          )}
        </div>

        {/* Role-Based Staff Creation (Super Admin) */}
        <div className="p-6 rounded-[8px] bg-[#13151A] border border-[#262A34] space-y-4">
          <h2 className="font-headline-ops text-[18px]">Role-Based Staff Access</h2>
          <p className="text-[13px] text-[#9CA3AF]">
            Signed in as <strong>{adminUser.role}</strong> ({adminUser.email}).
          </p>
          {adminUser.role === 'Super Admin' && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await fetch('/api/admin/staff', {
                  method: 'POST',
                  headers: authHeaders,
                  body: JSON.stringify({
                    name: staffName,
                    email: staffEmail,
                    password: staffPassword,
                    role: staffRole,
                  }),
                });
                const d = await res.json();
                if (!res.ok) return addToast(d.error || 'Error', 'error');
                setStaffName('');
                setStaffEmail('');
                setStaffPassword('');
                addToast(`${staffRole} account created`, 'success');
              }}
              className="space-y-3"
            >
              <input
                type="text"
                required
                value={staffName}
                onChange={(e) => setStaffName(e.target.value)}
                placeholder="Staff Name"
                className="w-full h-10 px-3 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[14px]"
              />
              <input
                type="email"
                required
                value={staffEmail}
                onChange={(e) => setStaffEmail(e.target.value)}
                placeholder="Staff Email"
                className="w-full h-10 px-3 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[14px]"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="password"
                  required
                  minLength={8}
                  value={staffPassword}
                  onChange={(e) => setStaffPassword(e.target.value)}
                  placeholder="Password (8+ chars)"
                  className="h-10 px-3 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[14px]"
                />
                <select
                  value={staffRole}
                  onChange={(e) => setStaffRole(e.target.value as 'Manager' | 'Staff')}
                  className="h-10 px-3 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[14px]"
                >
                  <option value="Manager">Manager</option>
                  <option value="Staff">Staff</option>
                </select>
              </div>
              <button type="submit" className="h-10 px-5 rounded-[6px] bg-[#FF5A1F] text-[#121318] font-bold text-[14px]">
                Add Team Member
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return null;
};
