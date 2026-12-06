import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useFlakoStore } from '../../store/useStore.ts';
import { formatBDT } from '../../lib/format.ts';
import { MaterialIcon } from '../ui/MaterialIcon.tsx';
import { ResilientImage } from '../ui/ResilientImage.tsx';

export const QuickViewModal: React.FC = () => {
  const product = useFlakoStore((s) => s.quickViewProduct);
  const setQuickViewProduct = useFlakoStore((s) => s.setQuickViewProduct);
  const addToCart = useFlakoStore((s) => s.addToCart);

  const [selectedFinish, setSelectedFinish] = useState('');
  const [qty, setQty] = useState(1);

  useEffect(() => {
    if (product) {
      setSelectedFinish(product.finishes[0] || 'Standard');
      setQty(1);
    }
  }, [product]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setQuickViewProduct(null);
    };
    if (product) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [product, setQuickViewProduct]);

  if (!product) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm transition-opacity duration-220 flako-drawer-ease"
      role="dialog"
      aria-modal="true"
      aria-label={`Quick view ${product.name}`}
      onClick={() => setQuickViewProduct(null)}
    >
      <div
        className="w-full max-w-2xl bg-[#13151A] border border-[#262A34] rounded-[12px] overflow-hidden grid grid-cols-1 md:grid-cols-2 transition-transform duration-220 flako-drawer-ease"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="aspect-[4/3] md:aspect-auto bg-[#0C0D10] border-b md:border-b-0 md:border-r border-[#262A34] relative">
          <ResilientImage
            src={product.images[0] || ''}
            alt={product.name}
            className="w-full h-full object-cover"
          />
          {product.discountPercent > 0 && (
            <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-[#FF5A1F] text-[#121318] text-[12px] font-bold tabular-nums">
              -{product.discountPercent}%
            </span>
          )}
        </div>

        <div className="p-6 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-start justify-between gap-2">
              <span className="font-headline-ops text-[11px] uppercase tracking-[0.8px] text-[#9CA3AF]">
                {product.categoryName} · {product.sku}
              </span>
              <button
                type="button"
                onClick={() => setQuickViewProduct(null)}
                aria-label="Close quick view"
                className="text-[#9CA3AF] hover:text-[#F3F4F6] -mt-1 -mr-1 p-1"
              >
                <MaterialIcon name="close" size={20} />
              </button>
            </div>

            <h2 className="text-[22px] font-bold text-[#F3F4F6] mt-1 leading-tight">
              {product.name}
            </h2>

            <div className="flex items-baseline gap-2.5 mt-3 tabular-nums">
              <span className="text-[24px] font-bold text-[#F3F4F6]">
                {formatBDT(product.price)}
              </span>
              {product.oldPrice && (
                <span className="text-[15px] text-[#6B7280] line-through">
                  {formatBDT(product.oldPrice)}
                </span>
              )}
            </div>

            <p className="text-[15px] text-[#9CA3AF] mt-3 leading-relaxed">
              {product.shortDescription}
            </p>

            {/* Finish Selector */}
            {product.finishes.length > 0 && (
              <div className="mt-4">
                <p className="font-headline-ops text-[11px] uppercase tracking-[0.8px] text-[#9CA3AF] mb-2">
                  Finish
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.finishes.map((fin) => (
                    <button
                      key={fin}
                      type="button"
                      onClick={() => setSelectedFinish(fin)}
                      className={`px-3 py-1.5 rounded-[6px] text-[14px] font-medium border transition-colors duration-120 ${
                        selectedFinish === fin
                          ? 'border-[#FF5A1F] bg-[#FF5A1F]/15 text-[#F3F4F6]'
                          : 'border-[#262A34] bg-[#181B22] text-[#9CA3AF] hover:border-[#6B7280]'
                      }`}
                    >
                      {fin}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-3 pt-3 border-t border-[#262A34]">
            <div className="flex items-center gap-3">
              <div className="flex items-center border border-[#262A34] rounded-[6px] bg-[#181B22] h-10">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="px-3 h-full text-[#9CA3AF] hover:text-[#F3F4F6]"
                >
                  −
                </button>
                <span className="px-3 text-[15px] font-semibold tabular-nums">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(product.stock || 1, q + 1))}
                  aria-label="Increase quantity"
                  className="px-3 h-full text-[#9CA3AF] hover:text-[#F3F4F6]"
                >
                  +
                </button>
              </div>
              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={() => {
                  addToCart(product, selectedFinish, qty, true);
                  setQuickViewProduct(null);
                }}
                className="flex-1 h-10 px-4 rounded-[6px] bg-[#FF5A1F] hover:bg-[#FFB59E] text-[#121318] font-semibold text-[15px] transition-colors duration-120 whitespace-nowrap"
              >
                Add to Cart
              </button>
            </div>
            <Link
              to={`/products/${product.slug}`}
              onClick={() => setQuickViewProduct(null)}
              className="block text-center text-[14px] text-[#FFB59E] hover:text-[#FF5A1F] font-semibold"
            >
              View Full Technical Specs →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
