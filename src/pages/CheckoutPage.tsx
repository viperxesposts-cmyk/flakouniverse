import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BD_DISTRICTS, formatBDT, isValidBdPhone } from '../lib/format.ts';
import { useDocumentMeta } from '../hooks/useDocumentMeta.ts';
import { useFlakoStore } from '../store/useStore.ts';
import type { PaymentMethod } from '../types/index.ts';
import { StoreHeader } from '../components/storefront/StoreHeader.tsx';
import { StoreFooter } from '../components/storefront/StoreFooter.tsx';
import { MaterialIcon } from '../components/ui/MaterialIcon.tsx';
import { ResilientImage } from '../components/ui/ResilientImage.tsx';

export const CheckoutPage: React.FC = () => {
  const navigate = useNavigate();
  const cart = useFlakoStore((s) => s.cart);
  const customerUser = useFlakoStore((s) => s.customerUser);
  const customerToken = useFlakoStore((s) => s.customerToken);
  const clearCart = useFlakoStore((s) => s.clearCart);
  const addToast = useFlakoStore((s) => s.addToast);

  const [customerName, setCustomerName] = useState(customerUser?.name || '');
  const [phone, setPhone] = useState(customerUser?.phone || '');
  const [email, setEmail] = useState(customerUser?.email || '');
  const [district, setDistrict] = useState(customerUser?.district || 'Dhaka');
  const [area, setArea] = useState('');
  const [address, setAddress] = useState(customerUser?.address || '');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const [phoneError, setPhoneError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useDocumentMeta({
    title: 'Checkout — FLAKO UNIVERS Bangladesh',
    description: 'Complete your gaming gear order with Cash on Delivery, bKash, or Card across Bangladesh.',
  });

  const subtotal = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const shippingFee =
    cart.length === 0 ? 0 : discountedSubtotal >= 3000 ? 0 : district === 'Dhaka' ? 80 : 130;
  const total = discountedSubtotal + shippingFee;

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    setApplyingCoupon(true);
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: couponInput.trim(), subtotal }),
      });
      const data = await res.json();
      if (!res.ok) {
        addToast(data.error || 'Invalid coupon.', 'error');
        setAppliedCoupon(null);
        setDiscountAmount(0);
      } else {
        setAppliedCoupon(data.coupon.code);
        setDiscountAmount(data.discountAmount);
        addToast(`Applied ${data.coupon.code} (-${formatBDT(data.discountAmount)})`, 'success');
      }
    } catch {
      addToast('Failed to validate coupon.', 'error');
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      addToast('Your cart is empty.', 'error');
      return;
    }
    if (!isValidBdPhone(phone)) {
      setPhoneError('Enter a valid 11-digit Bangladeshi mobile number (01XXXXXXXXX).');
      return;
    }
    setPhoneError('');
    setSubmitting(true);

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (customerToken) headers.Authorization = `Bearer ${customerToken}`;

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          customerName,
          phone: phone.trim(),
          email,
          address,
          district,
          area: area || district,
          paymentMethod,
          couponCode: appliedCoupon,
          items: cart.map((i) => ({
            productId: i.productId,
            finish: i.finish,
            quantity: i.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        addToast(data.error || 'Order failed.', 'error');
        return;
      }

      clearCart();
      addToast(`Order ${data.order.orderCode} confirmed!`, 'success');
      navigate(`/order-confirmation/${encodeURIComponent(data.order.orderCode.replace('#', ''))}`);
    } catch {
      addToast('Network error submitting order.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0C0D10] text-[#F3F4F6]">
      <StoreHeader />
      <main className="flex-1 max-w-[1320px] w-full mx-auto px-4 md:px-5 lg:px-6 py-8 md:py-12">
        <div className="pb-6 border-b border-[#262A34] mb-8">
          <p className="font-headline-ops text-[12px] uppercase tracking-[0.8px] text-[#FF5A1F]">
            EXPRESS BANGLADESH DISPATCH
          </p>
          <h1 className="font-display-bitcount text-[30px] sm:text-[40px] text-[#F3F4F6] mt-1">
            Secure Checkout
          </h1>
        </div>

        {cart.length === 0 ? (
          <div className="p-12 rounded-[12px] bg-[#13151A] border border-[#262A34] text-center space-y-4">
            <MaterialIcon name="shopping_bag" size={44} className="text-[#6B7280]" />
            <h2 className="font-headline-ops text-[22px]">Your Cart Is Empty</h2>
            <p className="text-[#9CA3AF]">Add gear to your loadout before proceeding to checkout.</p>
            <Link
              to="/shop"
              className="inline-flex h-10 px-6 items-center rounded-[6px] bg-[#FF5A1F] text-[#121318] font-bold"
            >
              Shop All Gear
            </Link>
          </div>
        ) : (
          <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Delivery & Payment */}
            <div className="lg:col-span-7 space-y-6">
              <div className="p-6 rounded-[12px] bg-[#13151A] border border-[#262A34] space-y-4">
                <h2 className="font-headline-ops text-[18px] text-[#F3F4F6]">
                  1. Delivery Details
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[14px] text-[#9CA3AF] mb-1.5">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g. Tanvir Hasan"
                      className="w-full h-11 px-3.5 rounded-[6px] bg-[#0C0D10] border border-[#262A34] focus:border-[#FF5A1F] text-[#F3F4F6] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[14px] text-[#9CA3AF] mb-1.5">
                      Mobile Number (01XXXXXXXXX) *
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (phoneError) setPhoneError('');
                      }}
                      placeholder="017XXXXXXXX"
                      className={`w-full h-11 px-3.5 rounded-[6px] bg-[#0C0D10] border text-[#F3F4F6] tabular-nums outline-none ${
                        phoneError ? 'border-[#EF4444]' : 'border-[#262A34] focus:border-[#FF5A1F]'
                      }`}
                    />
                    {phoneError && <p className="text-[13px] text-[#EF4444] mt-1">{phoneError}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[14px] text-[#9CA3AF] mb-1.5">Email (Optional)</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="gamer@example.com"
                      className="w-full h-11 px-3.5 rounded-[6px] bg-[#0C0D10] border border-[#262A34] focus:border-[#FF5A1F] text-[#F3F4F6] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[14px] text-[#9CA3AF] mb-1.5">District *</label>
                    <select
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-[6px] bg-[#0C0D10] border border-[#262A34] focus:border-[#FF5A1F] text-[#F3F4F6] outline-none"
                    >
                      {BD_DISTRICTS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-1">
                    <label className="block text-[14px] text-[#9CA3AF] mb-1.5">Area / Thana</label>
                    <input
                      type="text"
                      value={area}
                      onChange={(e) => setArea(e.target.value)}
                      placeholder="e.g. Dhanmondi"
                      className="w-full h-11 px-3.5 rounded-[6px] bg-[#0C0D10] border border-[#262A34] focus:border-[#FF5A1F] text-[#F3F4F6] outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[14px] text-[#9CA3AF] mb-1.5">Full Street Address *</label>
                    <input
                      type="text"
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="House, Road, Block / Apartment"
                      className="w-full h-11 px-3.5 rounded-[6px] bg-[#0C0D10] border border-[#262A34] focus:border-[#FF5A1F] text-[#F3F4F6] outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Payment Method */}
              <div className="p-6 rounded-[12px] bg-[#13151A] border border-[#262A34] space-y-4">
                <h2 className="font-headline-ops text-[18px] text-[#F3F4F6]">
                  2. Payment Method
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(
                    [
                      { id: 'COD', label: 'Cash on Delivery', sub: 'Pay upon courier arrival', icon: 'local_shipping' },
                      { id: 'bKash', label: 'bKash', sub: 'Gateway integration ready', icon: 'account_balance_wallet' },
                      { id: 'Card', label: 'VISA / Mastercard', sub: 'SSLCommerz ready', icon: 'credit_card' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPaymentMethod(opt.id)}
                      className={`p-4 rounded-[8px] border text-left transition-colors duration-120 cursor-pointer ${
                        paymentMethod === opt.id
                          ? 'border-[#FF5A1F] bg-[#FF5A1F]/10'
                          : 'border-[#262A34] bg-[#0C0D10] hover:border-[#6B7280]'
                      }`}
                    >
                      <MaterialIcon
                        name={opt.icon}
                        size={22}
                        className={paymentMethod === opt.id ? 'text-[#FF5A1F]' : 'text-[#9CA3AF]'}
                      />
                      <p className="font-semibold text-[15px] text-[#F3F4F6] mt-2">{opt.label}</p>
                      <p className="text-[12px] text-[#9CA3AF]">{opt.sub}</p>
                    </button>
                  ))}
                </div>
                {paymentMethod !== 'COD' && (
                  <p className="text-[13px] text-[#9CA3AF] bg-[#181B22] border border-[#262A34] rounded-[6px] px-3.5 py-2.5">
                    Gateway Placeholder: In production, selecting {paymentMethod} redirects to the verified {paymentMethod} merchant checkout session. Your order will be recorded immediately as demo-verified.
                  </p>
                )}
              </div>
            </div>

            {/* Right: Order Summary */}
            <div className="lg:col-span-5 p-6 rounded-[12px] bg-[#13151A] border border-[#262A34] space-y-5 lg:sticky lg:top-28">
              <h2 className="font-headline-ops text-[18px] text-[#F3F4F6]">Order Summary</h2>
              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                {cart.map((item) => (
                  <div key={`${item.productId}-${item.finish}`} className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-[6px] bg-[#0C0D10] border border-[#262A34] overflow-hidden shrink-0">
                      <ResilientImage src={item.image} alt={item.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[15px] font-semibold text-[#F3F4F6] truncate">{item.name}</p>
                      <p className="text-[12px] text-[#9CA3AF] tabular-nums">
                        {item.finish} × {item.quantity}
                      </p>
                    </div>
                    <span className="text-[15px] font-bold text-[#F3F4F6] tabular-nums">
                      {formatBDT(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Coupon */}
              <div className="pt-4 border-t border-[#262A34] flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Promo code (e.g. FLAKO10)"
                  className="flex-1 h-10 px-3 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[#F3F4F6] text-[14px] uppercase outline-none focus:border-[#FF5A1F]"
                />
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  disabled={applyingCoupon}
                  className="h-10 px-4 rounded-[6px] bg-[#242730] hover:bg-[#292E39] border border-[#262A34] text-[#F3F4F6] text-[14px] font-semibold"
                >
                  Apply
                </button>
              </div>

              <div className="pt-4 border-t border-[#262A34] space-y-2 text-[15px] tabular-nums">
                <div className="flex justify-between text-[#9CA3AF]">
                  <span>Subtotal</span>
                  <span className="text-[#F3F4F6]">{formatBDT(subtotal)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-[#22C55E]">
                    <span>Discount ({appliedCoupon})</span>
                    <span>−{formatBDT(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#9CA3AF]">
                  <span>Delivery ({district})</span>
                  <span className={shippingFee === 0 ? 'text-[#22C55E] font-semibold' : 'text-[#F3F4F6]'}>
                    {shippingFee === 0 ? 'FREE' : formatBDT(shippingFee)}
                  </span>
                </div>
                <div className="flex justify-between items-baseline pt-3 border-t border-[#262A34]">
                  <span className="font-headline-ops text-[15px] text-[#F3F4F6]">Total</span>
                  <span className="text-[26px] font-bold text-[#FF5A1F]">{formatBDT(total)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-12 rounded-[6px] bg-[#FF5A1F] hover:bg-[#FFB59E] text-[#121318] font-bold text-[16px] transition-colors duration-120 cursor-pointer"
              >
                {submitting ? 'Confirming Order...' : `Confirm Order • ${formatBDT(total)}`}
              </button>
            </div>
          </form>
        )}
      </main>
      <StoreFooter />
    </div>
  );
};
