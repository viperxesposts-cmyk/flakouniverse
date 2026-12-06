import React, { useState } from 'react';
import type { Order } from '../types/index.ts';
import { formatBDT } from '../lib/format.ts';
import { useDocumentMeta } from '../hooks/useDocumentMeta.ts';
import { StoreHeader } from '../components/storefront/StoreHeader.tsx';
import { StoreFooter } from '../components/storefront/StoreFooter.tsx';
import { MaterialIcon } from '../components/ui/MaterialIcon.tsx';

const STEPS = ['Pending', 'Processing', 'Shipped', 'Delivered'];

export const TrackOrderPage: React.FC = () => {
  const [orderCode, setOrderCode] = useState('');
  const [phone, setPhone] = useState('');
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useDocumentMeta({
    title: 'Track Your Order — FLAKO UNIVERS',
    description: 'Track real-time nationwide courier dispatch for your FLAKO UNIVERS gaming gear order.',
  });

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setOrder(null);
    setLoading(true);
    try {
      const res = await fetch(
        `/api/orders/track?orderCode=${encodeURIComponent(orderCode)}&phone=${encodeURIComponent(phone)}`
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Order not found.');
      } else {
        setOrder(data.order);
      }
    } catch {
      setError('Unable to look up order.');
    } finally {
      setLoading(false);
    }
  };

  const activeStep = order ? Math.max(0, STEPS.indexOf(order.status)) : 0;

  return (
    <div className="min-h-screen flex flex-col bg-[#0C0D10] text-[#F3F4F6]">
      <StoreHeader />
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-12 space-y-8">
        <div>
          <p className="font-headline-ops text-[12px] uppercase tracking-[0.8px] text-[#FF5A1F]">
            NATIONWIDE COURIER TELEMETRY
          </p>
          <h1 className="font-display-bitcount text-[30px] sm:text-[40px] text-[#F3F4F6] mt-1">
            Track Your Order
          </h1>
          <p className="text-[#9CA3AF] mt-1">
            Enter your Order ID (e.g. #FLK-2607) and the Bangladeshi mobile number used at checkout.
          </p>
        </div>

        <form
          onSubmit={handleTrack}
          className="p-6 rounded-[12px] bg-[#13151A] border border-[#262A34] grid grid-cols-1 sm:grid-cols-3 gap-4"
        >
          <input
            type="text"
            required
            value={orderCode}
            onChange={(e) => setOrderCode(e.target.value)}
            placeholder="Order ID (#FLK-2607)"
            className="h-11 px-3.5 rounded-[6px] bg-[#0C0D10] border border-[#262A34] focus:border-[#FF5A1F] text-[#F3F4F6] outline-none"
          />
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone (017XXXXXXXX)"
            className="h-11 px-3.5 rounded-[6px] bg-[#0C0D10] border border-[#262A34] focus:border-[#FF5A1F] text-[#F3F4F6] tabular-nums outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="h-11 px-5 rounded-[6px] bg-[#FF5A1F] hover:bg-[#FFB59E] text-[#121318] font-bold transition-colors duration-120"
          >
            {loading ? 'Locating...' : 'Track Order'}
          </button>
        </form>

        {error && (
          <div className="p-4 rounded-[8px] bg-[#EF4444]/10 border border-[#EF4444]/40 text-[#EF4444] text-[15px]">
            {error}
          </div>
        )}

        {order && (
          <div className="p-6 rounded-[12px] bg-[#13151A] border border-[#262A34] space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#262A34]">
              <div>
                <p className="font-headline-ops text-[18px] text-[#F3F4F6] tabular-nums">
                  {order.orderCode}
                </p>
                <p className="text-[14px] text-[#9CA3AF]">
                  {order.customerName} · {order.district}
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-[#FF5A1F]/15 border border-[#FF5A1F]/40 text-[#FF5A1F] font-semibold text-[13px]">
                {order.status}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {STEPS.map((step, idx) => {
                const done = idx <= activeStep;
                return (
                  <div key={step} className="space-y-2">
                    <div
                      className={`h-1.5 rounded-full ${done ? 'bg-[#FF5A1F]' : 'bg-[#242730]'}`}
                    />
                    <div className="flex items-center gap-1.5 text-[13px]">
                      <MaterialIcon
                        name={done ? 'check_circle' : 'radio_button_unchecked'}
                        size={15}
                        className={done ? 'text-[#FF5A1F]' : 'text-[#6B7280]'}
                        filled={done}
                      />
                      <span className={done ? 'text-[#F3F4F6] font-semibold' : 'text-[#6B7280]'}>
                        {step}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-4 border-t border-[#262A34] flex justify-between text-[16px] tabular-nums">
              <span className="text-[#9CA3AF]">Order Total ({order.paymentStatus})</span>
              <span className="font-bold text-[#F3F4F6]">{formatBDT(order.total)}</span>
            </div>
          </div>
        )}
      </main>
      <StoreFooter />
    </div>
  );
};
