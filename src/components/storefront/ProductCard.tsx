import React from 'react';
import { Link } from 'react-router-dom';
import type { Product } from '../../types/index.ts';
import { formatBDT, formatReviewCount } from '../../lib/format.ts';
import { useFlakoStore } from '../../store/useStore.ts';
import { MaterialIcon } from '../ui/MaterialIcon.tsx';
import { ResilientImage } from '../ui/ResilientImage.tsx';

interface ProductCardProps {
  product: Product;
  compact?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, compact = false }) => {
  const addToCart = useFlakoStore((s) => s.addToCart);
  const toggleWishlist = useFlakoStore((s) => s.toggleWishlist);
  const wishlist = useFlakoStore((s) => s.wishlist);
  const setQuickViewProduct = useFlakoStore((s) => s.setQuickViewProduct);

  const isWishlisted = wishlist.includes(product.id);
  const inStock = product.stock > 0;

  return (
    <article className="group relative flex flex-col bg-[#13151A] border border-[#262A34] hover:border-[#FF5A1F] rounded-[8px] overflow-hidden transition-colors duration-200">
      {/* Studio Media Container */}
      <div className="relative aspect-[4/3] bg-[#0C0D10] overflow-hidden border-b border-[#262A34]">
        <Link to={`/products/${product.slug}`} className="block w-full h-full">
          <ResilientImage
            src={product.images[0] || ''}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200 flako-drawer-ease"
          />
        </Link>

        {/* Discount Badge (Ember) */}
        {product.discountPercent > 0 && (
          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-[#FF5A1F] text-[#121318] text-[11px] font-bold tracking-wide tabular-nums">
            -{product.discountPercent}%
          </span>
        )}

        {/* Hover Quick Actions */}
        <div className="absolute top-2.5 right-2.5 flex flex-col gap-1.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-150">
          <button
            type="button"
            onClick={() => setQuickViewProduct(product)}
            aria-label={`Quick view ${product.name}`}
            className="w-8 h-8 rounded-[6px] bg-[#08090B]/90 border border-[#262A34] hover:border-[#FF5A1F] text-[#F3F4F6] flex items-center justify-center transition-colors duration-120"
          >
            <MaterialIcon name="visibility" size={17} />
          </button>
          <button
            type="button"
            onClick={() => toggleWishlist(product.id, product.name)}
            aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
            className={`w-8 h-8 rounded-[6px] bg-[#08090B]/90 border border-[#262A34] hover:border-[#FF5A1F] flex items-center justify-center transition-colors duration-120 ${
              isWishlisted ? 'text-[#FF5A1F]' : 'text-[#F3F4F6]'
            }`}
          >
            <MaterialIcon name="favorite" size={17} filled={isWishlisted} />
          </button>
        </div>
      </div>

      {/* Product Info */}
      <div className={`flex flex-col flex-1 justify-between ${compact ? 'p-2.5 sm:p-4' : 'p-3.5 sm:p-4'}`}>
        <div>
          <p className="font-headline-ops text-[10px] sm:text-[11px] uppercase tracking-[0.8px] text-[#9CA3AF] truncate">
            {product.categoryName}
          </p>
          <Link to={`/products/${product.slug}`} className="block mt-1">
            <h3
              className={`font-semibold text-[#F3F4F6] group-hover:text-[#FFB59E] transition-colors duration-120 line-clamp-2 ${
                compact ? 'text-[14px] sm:text-[17px] leading-snug' : 'text-[16px] sm:text-[18px] leading-snug'
              }`}
            >
              {product.name}
            </h3>
          </Link>

          {/* Rating & Reviews */}
          <div className="flex items-center gap-1.5 mt-1.5 text-[13px] text-[#9CA3AF] tabular-nums">
            <MaterialIcon name="star" size={14} className="text-[#F59E0B]" filled />
            <span className="text-[#F3F4F6] font-semibold">{product.rating.toFixed(1)}</span>
            <span className="text-[#6B7280]">({formatReviewCount(product.reviewCount)})</span>
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-[#262A34]/70 space-y-2.5">
          {/* Price + Stock */}
          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className={`font-bold text-[#F3F4F6] ${compact ? 'text-[16px] sm:text-[20px]' : 'text-[19px] sm:text-[21px]'}`}>
                {formatBDT(product.price)}
              </span>
              {product.oldPrice && (
                <span className="text-[13px] text-[#6B7280] line-through">
                  {formatBDT(product.oldPrice)}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-[12px] font-medium whitespace-nowrap">
              <span
                className={`w-2 h-2 rounded-full ${inStock ? 'bg-[#22C55E]' : 'bg-[#EF4444]'}`}
                aria-hidden="true"
              />
              <span className={inStock ? 'text-[#22C55E]' : 'text-[#EF4444]'}>
                {inStock ? 'In Stock' : 'Sold Out'}
              </span>
            </div>
          </div>

          {/* Add to Cart Button */}
          <button
            type="button"
            disabled={!inStock}
            onClick={() => addToCart(product)}
            className="w-full h-9 sm:h-10 px-3 rounded-[6px] bg-[#FF5A1F] hover:bg-[#FFB59E] disabled:bg-[#242730] disabled:text-[#6B7280] text-[#121318] font-semibold text-[14px] sm:text-[15px] flex items-center justify-center gap-1.5 transition-colors duration-120 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
          >
            <MaterialIcon name="add_shopping_cart" size={16} />
            <span className={compact ? 'hidden sm:inline' : 'inline'}>Add to Cart</span>
            {compact && <span className="sm:hidden">Add</span>}
          </button>
        </div>
      </div>
    </article>
  );
};
