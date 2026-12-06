import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { Order } from '../types/index.ts';
import { formatBDT } from '../lib/format.ts';
import { useDocumentMeta } from '../hooks/useDocumentMeta.ts';
import { StoreHeader } from '../components/storefront/StoreHeader.tsx';
import { StoreFooter } from '../components/storefront/StoreFooter.tsx';
import { MaterialIcon } from '../components/ui/MaterialIcon.tsx';

export const OrderConfirmationPage: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  useDocumentMeta({
    title: 'Order Confirmed — FLAKO UNIVERS',
    description: 'Your FLAKO UNIVERS order confirmation and dispatch receipt.',
  });

  useEffect(() => {
    fetch(`/api/orders/receipt/${encodeURIComponent(orderId || '')}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setOrder(d?.order || null))
      .finally(() => setLoading(false));
  }, [orderId]);

  return (
    <div className="min-h-screen flex flex-col bg-[#0C0D10] text-[#F3F4F6]">
      <StoreHeader />
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-12">
        {loading ? (
          <div className="h-64 rounded-[12px] bg-[#13151A] border border-[#262A34] animate-pulse" />
        ) : !order ? (
          <div className="p-10 rounded-[12px] bg-[#13151A] border border-[#262A34] text-center space-y-4">
            <h1 className="font-headline-ops text-[24px]">Receipt Not Found</h1>
            <Link to="/shop" className="inline-flex h-10 px-6 items-center rounded-[6px] bg-[#FF5A1F] text-[#121318] font-bold">
              Return to Store
            </Link>
          </div>
        ) : (
          <div className="p-6 sm:p-8 rounded-[12px] bg-[#13151A] border border-[#262A34] space-y-6">
            <div className="flex items-center gap-3 pb-5 border-b border-[#262A34]">
              <div className="w-11 h-11 rounded-full bg-[#22C55E]/15 text-[#22C55E] flex items-center justify-center">
                <MaterialIcon name="check_circle" size={26} filled />
              </div>
              <div>
                <p className="font-headline-ops text-[12px] uppercase tracking-[0.8px] text-[#22C55E]">
                  ORDER CONFIRMED
                </p>
                <h1 className="font-display-bitcount text-[26px] sm:text-[32px] text-[#F3F4F6] tabular-nums">
                  {order.orderCode} — Preparing Dispatch
                </h1>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[15px]">
              <div className="p-4 rounded-[8px] bg-[#0C0D10] border border-[#262A34] space-y-1">
                <p className="font-headline-ops text-[11px] text-[#9CA3AF]">DELIVERY TO</p>
                <p className="font-semibold text-[#F3F4F6]">{order.customerName}</p>
                <p className="text-[#9CA3AF] tabular-nums">{order.phone}</p>
                <p className="text-[#9CA3AF]">
                  {order.address}, {order.area}, {order.district}
                </p>
              </div>
              <div className="p-4 rounded-[8px] bg-[#0C0D10] border border-[#262A34] space-y-1">
                <p className="font-headline-ops text-[11px] text-[#9CA3AF]">PAYMENT &amp; STATUS</p>
                <p className="font-semibold text-[#F3F4F6]">{order.paymentStatus}</p>
                <p className="text-[#FF5A1F] font-semibold">Status: {order.status}</p>
                <p className="text-[#9CA3AF] text-[13px] tabular-nums">
                  Placed: {new Date(order.createdAt).toLocaleString()}
                </p>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <h2 className="font-headline-ops text-[14px] text-[#F3F4F6]">Items</h2>
              {order.items.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-4 py-2.5 border-b border-[#262A34]/70 text-[15px]"
                >
                  <div>
                    <p className="font-semibold text-[#F3F4F6]">{item.productName}</p>
                    <p className="text-[13px] text-[#9CA3AF] tabular-nums">
                      {item.finish} · Qty {item.quantity}
                    </p>
                  </div>
                  <span className="font-bold text-[#F3F4F6] tabular-nums">
                    {formatBDT(item.price * item.quantity)}
                  </span>
                </div>
              ))}
              <div className="flex justify-between pt-2 font-bold text-[20px] tabular-nums">
                <span>Total Paid / Due</span>
                <span className="text-[#FF5A1F]">{formatBDT(order.total)}</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/track-order"
                className="h-10 px-5 rounded-[6px] bg-[#FF5A1F] text-[#121318] font-bold inline-flex items-center"
              >
                Track Dispatch Status
              </Link>
              <Link
                to="/shop"
                className="h-10 px-5 rounded-[6px] bg-[#242730] border border-[#262A34] text-[#F3F4F6] font-semibold inline-flex items-center"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        )}
      </main>
      <StoreFooter />
    </div>
  );
};
