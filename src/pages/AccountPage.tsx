import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BD_DISTRICTS, formatBDT, isValidBdPhone } from '../lib/format.ts';
import { useDocumentMeta } from '../hooks/useDocumentMeta.ts';
import { useFlakoStore } from '../store/useStore.ts';
import type { Order } from '../types/index.ts';
import { StoreHeader } from '../components/storefront/StoreHeader.tsx';
import { StoreFooter } from '../components/storefront/StoreFooter.tsx';

export const AccountPage: React.FC<{ initialMode?: 'login' | 'register' }> = ({
  initialMode = 'login',
}) => {
  const navigate = useNavigate();
  const customerUser = useFlakoStore((s) => s.customerUser);
  const customerToken = useFlakoStore((s) => s.customerToken);
  const setCustomerSession = useFlakoStore((s) => s.setCustomerSession);
  const clearCustomerSession = useFlakoStore((s) => s.clearCustomerSession);
  const addToast = useFlakoStore((s) => s.addToast);

  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [district, setDistrict] = useState('Dhaka');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [orders, setOrders] = useState<Order[]>([]);

  useDocumentMeta({
    title: customerUser ? 'My Account — FLAKO UNIVERS' : 'Sign In — FLAKO UNIVERS',
    description: 'Manage your FLAKO UNIVERS account, synced cart & wishlist, and order history.',
  });

  useEffect(() => {
    if (!customerToken) return;
    fetch('/api/auth/orders', {
      headers: { Authorization: `Bearer ${customerToken}` },
    })
      .then((r) => (r.ok ? r.json() : { orders: [] }))
      .then((d) => setOrders(d.orders || []))
      .catch(() => {});
  }, [customerToken]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'register' && !isValidBdPhone(phone)) {
      addToast('Enter a valid Bangladeshi phone (01XXXXXXXXX).', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body =
        mode === 'login'
          ? { email, password }
          : { name, email, phone, district, address, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        addToast(data.error || 'Authentication failed.', 'error');
        return;
      }

      setCustomerSession(data.token, data.user, data.cart, data.wishlist);
      addToast(`Welcome back, ${data.user.name}!`, 'success');
      navigate('/account');
    } catch {
      addToast('Network error during authentication.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    if (customerToken) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${customerToken}` },
      }).catch(() => {});
    }
    clearCustomerSession();
    addToast('Signed out.', 'info');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0C0D10] text-[#F3F4F6]">
      <StoreHeader />
      <main className="flex-1 max-w-[1320px] w-full mx-auto px-4 md:px-5 lg:px-6 py-10">
        {!customerUser ? (
          <div className="max-w-md mx-auto p-6 sm:p-8 rounded-[12px] bg-[#13151A] border border-[#262A34] space-y-6">
            <div className="flex border-b border-[#262A34]">
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`flex-1 pb-3 font-headline-ops text-[15px] border-b-2 transition-colors ${
                  mode === 'login'
                    ? 'border-[#FF5A1F] text-[#F3F4F6]'
                    : 'border-transparent text-[#6B7280]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setMode('register')}
                className={`flex-1 pb-3 font-headline-ops text-[15px] border-b-2 transition-colors ${
                  mode === 'register'
                    ? 'border-[#FF5A1F] text-[#F3F4F6]'
                    : 'border-transparent text-[#6B7280]'
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full Name"
                    className="w-full h-11 px-3.5 rounded-[6px] bg-[#0C0D10] border border-[#262A34] focus:border-[#FF5A1F] text-[#F3F4F6] outline-none"
                  />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="BD Mobile (01XXXXXXXXX)"
                    className="w-full h-11 px-3.5 rounded-[6px] bg-[#0C0D10] border border-[#262A34] focus:border-[#FF5A1F] text-[#F3F4F6] tabular-nums outline-none"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <select
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      className="h-11 px-3 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[#F3F4F6] outline-none"
                    >
                      {BD_DISTRICTS.map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Address"
                      className="h-11 px-3 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[#F3F4F6] outline-none"
                    />
                  </div>
                </>
              )}

              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email Address"
                className="w-full h-11 px-3.5 rounded-[6px] bg-[#0C0D10] border border-[#262A34] focus:border-[#FF5A1F] text-[#F3F4F6] outline-none"
              />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min 6 chars)"
                className="w-full h-11 px-3.5 rounded-[6px] bg-[#0C0D10] border border-[#262A34] focus:border-[#FF5A1F] text-[#F3F4F6] outline-none"
              />

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 rounded-[6px] bg-[#FF5A1F] hover:bg-[#FFB59E] text-[#121318] font-bold text-[15px] transition-colors duration-120"
              >
                {submitting ? 'Authenticating...' : mode === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#262A34]">
              <div>
                <p className="font-headline-ops text-[12px] uppercase tracking-[0.8px] text-[#FF5A1F]">
                  PLAYER PROFILE
                </p>
                <h1 className="font-display-bitcount text-[30px] text-[#F3F4F6] mt-1">
                  {customerUser.name}
                </h1>
                <p className="text-[#9CA3AF] text-[15px]">
                  {customerUser.email} · {customerUser.phone}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="h-10 px-5 rounded-[6px] bg-[#242730] border border-[#262A34] hover:border-[#EF4444] text-[#F3F4F6] font-semibold"
              >
                Sign Out
              </button>
            </div>

            <div>
              <h2 className="font-headline-ops text-[20px] text-[#F3F4F6] mb-4">Order History</h2>
              {orders.length === 0 ? (
                <div className="p-8 rounded-[12px] bg-[#13151A] border border-[#262A34] text-center space-y-3">
                  <p className="text-[#9CA3AF]">No orders linked to this account yet.</p>
                  <Link
                    to="/shop"
                    className="inline-flex h-10 px-5 items-center rounded-[6px] bg-[#FF5A1F] text-[#121318] font-bold"
                  >
                    Browse Hardware
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {orders.map((o) => (
                    <div
                      key={o.id}
                      className="p-5 rounded-[8px] bg-[#13151A] border border-[#262A34] flex flex-wrap items-center justify-between gap-4"
                    >
                      <div>
                        <p className="font-headline-ops text-[16px] text-[#F3F4F6] tabular-nums">
                          {o.orderCode}
                        </p>
                        <p className="text-[14px] text-[#9CA3AF]">
                          {new Date(o.createdAt).toLocaleDateString()} · {o.items.length} item(s) · {o.paymentStatus}
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="px-3 py-1 rounded-full bg-[#181B22] border border-[#262A34] text-[13px] font-semibold">
                          {o.status}
                        </span>
                        <span className="text-[18px] font-bold text-[#FF5A1F] tabular-nums">
                          {formatBDT(o.total)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
      <StoreFooter />
    </div>
  );
};
