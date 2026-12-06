import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Product } from '../types/index.ts';
import { useFlakoStore } from '../store/useStore.ts';
import { useDocumentMeta } from '../hooks/useDocumentMeta.ts';
import { StoreHeader } from '../components/storefront/StoreHeader.tsx';
import { StoreFooter } from '../components/storefront/StoreFooter.tsx';
import { ProductCard } from '../components/storefront/ProductCard.tsx';
import { MaterialIcon } from '../components/ui/MaterialIcon.tsx';

export const WishlistPage: React.FC = () => {
  const wishlist = useFlakoStore((s) => s.wishlist);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useDocumentMeta({
    title: 'Saved Gear Wishlist — FLAKO UNIVERS',
    description: 'View your saved gaming headsets, earphones, phone coolers, and controllers.',
  });

  useEffect(() => {
    fetch('/api/products')
      .then((r) => r.json())
      .then((d) => setProducts(d.products || []))
      .finally(() => setLoading(false));
  }, []);

  const savedProducts = products.filter((p) => wishlist.includes(p.id));

  return (
    <div className="min-h-screen flex flex-col bg-[#0C0D10] text-[#F3F4F6]">
      <StoreHeader />
      <main className="flex-1 max-w-[1320px] w-full mx-auto px-4 md:px-5 lg:px-6 py-10">
        <div className="pb-6 border-b border-[#262A34] mb-8">
          <p className="font-headline-ops text-[12px] uppercase tracking-[0.8px] text-[#FF5A1F]">
            SAVED LOADOUT
          </p>
          <h1 className="font-display-bitcount text-[30px] sm:text-[40px] text-[#F3F4F6] mt-1">
            Wishlist ({savedProducts.length})
          </h1>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-72 bg-[#13151A] border border-[#262A34] rounded-[8px] animate-pulse" />
            ))}
          </div>
        ) : savedProducts.length === 0 ? (
          <div className="p-12 rounded-[12px] bg-[#13151A] border border-[#262A34] text-center space-y-4">
            <MaterialIcon name="favorite_border" size={44} className="text-[#6B7280]" />
            <h2 className="font-headline-ops text-[22px] text-[#F3F4F6]">Your Wishlist Is Empty</h2>
            <p className="text-[#9CA3AF]">Tap the heart icon on any product to save it for later.</p>
            <Link
              to="/shop"
              className="inline-flex h-10 px-6 items-center rounded-[6px] bg-[#FF5A1F] text-[#121318] font-bold"
            >
              Explore Hardware
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
            {savedProducts.map((p) => (
              <ProductCard key={p.id} product={p} compact />
            ))}
          </div>
        )}
      </main>
      <StoreFooter />
    </div>
  );
};
