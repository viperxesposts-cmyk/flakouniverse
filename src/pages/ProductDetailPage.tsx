import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { Product, Review } from '../types/index.ts';
import { formatBDT } from '../lib/format.ts';
import { useDocumentMeta } from '../hooks/useDocumentMeta.ts';
import { useFlakoStore } from '../store/useStore.ts';
import { StoreHeader } from '../components/storefront/StoreHeader.tsx';
import { StoreFooter } from '../components/storefront/StoreFooter.tsx';
import { ProductCard } from '../components/storefront/ProductCard.tsx';
import { MaterialIcon } from '../components/ui/MaterialIcon.tsx';
import { ResilientImage } from '../components/ui/ResilientImage.tsx';

export const ProductDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const addToCart = useFlakoStore((s) => s.addToCart);
  const toggleWishlist = useFlakoStore((s) => s.toggleWishlist);
  const wishlist = useFlakoStore((s) => s.wishlist);
  const addToast = useFlakoStore((s) => s.addToast);

  const [loading, setLoading] = useState(true);
  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [related, setRelated] = useState<Product[]>([]);
  const [activeImage, setActiveImage] = useState(0);
  const [selectedFinish, setSelectedFinish] = useState('');
  const [qty, setQty] = useState(1);

  // Review form
  const [revName, setRevName] = useState('');
  const [revCity, setRevCity] = useState('Dhaka');
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');
  const [submittingRev, setSubmittingRev] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/products/${encodeURIComponent(slug || '')}`)
      .then((r) => {
        if (!r.ok) throw new Error('Not found');
        return r.json();
      })
      .then((data) => {
        if (!active) return;
        setProduct(data.product);
        setReviews(data.reviews || []);
        setRelated(data.related || []);
        setActiveImage(0);
        setSelectedFinish(data.product?.finishes?.[0] || 'Standard');
        setQty(1);
      })
      .catch(() => {
        if (active) setProduct(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  useDocumentMeta({
    title: product ? `${product.name} — FLAKO UNIVERS` : 'Product — FLAKO UNIVERS',
    description: product?.shortDescription || 'Competitive gaming hardware from FLAKO UNIVERS Bangladesh.',
    jsonLd: product
      ? {
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: product.name,
          sku: product.sku,
          description: product.shortDescription,
          offers: {
            '@type': 'Offer',
            priceCurrency: 'BDT',
            price: product.price,
            availability: product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
          },
        }
      : null,
  });

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    setSubmittingRev(true);
    try {
      const res = await fetch(`/api/products/${product.slug}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: revName,
          city: revCity,
          rating: revRating,
          title: revTitle,
          comment: revComment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        addToast(data.error || 'Could not post review.', 'error');
      } else {
        setReviews((prev) => [data.review, ...prev]);
        setRevName('');
        setRevTitle('');
        setRevComment('');
        addToast('Verified review published.', 'success');
      }
    } catch {
      addToast('Network error submitting review.', 'error');
    } finally {
      setSubmittingRev(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-[#0C0D10]">
        <StoreHeader />
        <main className="flex-1 max-w-[1320px] w-full mx-auto px-4 md:px-5 lg:px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 animate-pulse">
          <div className="lg:col-span-6 aspect-[4/3] bg-[#13151A] rounded-[12px] border border-[#262A34]" />
          <div className="lg:col-span-6 space-y-4">
            <div className="h-4 w-40 bg-[#181B22] rounded" />
            <div className="h-10 w-3/4 bg-[#181B22] rounded" />
            <div className="h-24 w-full bg-[#181B22] rounded" />
          </div>
        </main>
        <StoreFooter />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex flex-col bg-[#0C0D10]">
        <StoreHeader />
        <main className="flex-1 max-w-[1320px] w-full mx-auto px-4 py-20 text-center space-y-4">
          <MaterialIcon name="inventory_2" size={48} className="text-[#6B7280]" />
          <h1 className="font-headline-ops text-[28px] text-[#F3F4F6]">Hardware Not Found</h1>
          <p className="text-[#9CA3AF]">The requested product is unavailable or has been discontinued.</p>
          <Link
            to="/shop"
            className="inline-flex h-10 px-6 items-center rounded-[6px] bg-[#FF5A1F] text-[#121318] font-bold"
          >
            Browse All Gear
          </Link>
        </main>
        <StoreFooter />
      </div>
    );
  }

  const isWishlisted = wishlist.includes(product.id);
  const inStock = product.stock > 0;

  return (
    <div className="min-h-screen flex flex-col bg-[#0C0D10] text-[#F3F4F6]">
      <StoreHeader />
      <main className="flex-1 max-w-[1320px] w-full mx-auto px-4 md:px-5 lg:px-6 py-6 md:py-10">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[14px] text-[#9CA3AF] mb-6 flex-wrap">
          <Link to="/" className="hover:text-[#FF5A1F]">Home</Link>
          <span>/</span>
          <Link to={`/category/${product.categorySlug}`} className="hover:text-[#FF5A1F]">
            {product.categoryName}
          </Link>
          <span>/</span>
          <span className="text-[#F3F4F6] truncate">{product.name}</span>
        </nav>

        {/* Contiguous Purchase Module */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left: Studio Gallery */}
          <div className="lg:col-span-6 lg:sticky lg:top-28 space-y-3">
            <div className="aspect-[4/3] rounded-[12px] bg-[#13151A] border border-[#262A34] overflow-hidden relative">
              <ResilientImage
                src={product.images[activeImage] || product.images[0] || ''}
                alt={`${product.name} view ${activeImage + 1}`}
                eager
                className="w-full h-full object-cover"
              />
              {product.discountPercent > 0 && (
                <span className="absolute top-3.5 left-3.5 px-3 py-1 rounded-full bg-[#FF5A1F] text-[#121318] text-[12px] font-bold tabular-nums">
                  SAVE {product.discountPercent}%
                </span>
              )}
            </div>
            {product.images.length > 1 && (
              <div className="grid grid-cols-4 gap-3">
                {product.images.map((img, i) => (
                  <button
                    key={`${img}-${i}`}
                    type="button"
                    onClick={() => setActiveImage(i)}
                    className={`aspect-[4/3] rounded-[8px] overflow-hidden border transition-colors duration-120 bg-[#13151A] ${
                      activeImage === i ? 'border-[#FF5A1F]' : 'border-[#262A34] hover:border-[#6B7280]'
                    }`}
                  >
                    <ResilientImage src={img} alt={`${product.name} thumbnail ${i + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Specs & Purchase Controls */}
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-3 pb-5 border-b border-[#262A34]">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                <span className="font-headline-ops tracking-[0.8px] text-[#9CA3AF]">
                  SKU: {product.sku}
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold tabular-nums">
                  <span className={`w-2 h-2 rounded-full ${inStock ? 'bg-[#22C55E]' : 'bg-[#EF4444]'}`} />
                  <span className={inStock ? 'text-[#22C55E]' : 'text-[#EF4444]'}>
                    {inStock ? `In Stock (${product.stock} units)` : 'Out of Stock'}
                  </span>
                </span>
              </div>

              <h1 className="font-display-bitcount text-[28px] sm:text-[38px] leading-tight text-[#F3F4F6]">
                {product.name}
              </h1>

              <div className="flex items-center gap-2 text-[15px] text-[#E3E1E9] tabular-nums">
                <MaterialIcon name="star" size={18} className="text-[#F59E0B]" filled />
                <span className="font-bold">{product.rating.toFixed(1)}</span>
                <span className="text-[#9CA3AF]">
                  {product.reviewCount.toLocaleString()} Verified Gamer Reviews
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1 tabular-nums">
                <span className="text-[32px] font-bold text-[#F3F4F6]">{formatBDT(product.price)}</span>
                {product.oldPrice && (
                  <span className="text-[19px] text-[#6B7280] line-through">{formatBDT(product.oldPrice)}</span>
                )}
                {product.discountPercent > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#FF5A1F] text-[#121318] text-[12px] font-bold">
                    SAVE {product.discountPercent}%
                  </span>
                )}
              </div>

              <p className="text-[17px] leading-relaxed text-[#9CA3AF]">
                {product.shortDescription}
              </p>
            </div>

            {/* Finish Selector */}
            {product.finishes.length > 0 && (
              <div>
                <p className="font-headline-ops text-[12px] uppercase tracking-[0.8px] text-[#9CA3AF] mb-2.5">
                  FINISH: <span className="text-[#F3F4F6]">{selectedFinish}</span>
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {product.finishes.map((fin) => (
                    <button
                      key={fin}
                      type="button"
                      onClick={() => setSelectedFinish(fin)}
                      className={`px-4 py-2 rounded-[6px] border text-[15px] font-semibold transition-colors duration-120 cursor-pointer ${
                        selectedFinish === fin
                          ? 'border-[#FF5A1F] bg-[#FF5A1F]/15 text-[#F3F4F6]'
                          : 'border-[#262A34] bg-[#13151A] text-[#9CA3AF] hover:border-[#6B7280]'
                      }`}
                    >
                      {fin}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity + CTAs */}
            <div className="space-y-3">
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
                <div className="flex items-center border border-[#262A34] rounded-[6px] bg-[#13151A] h-12">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="px-4 h-full text-[#9CA3AF] hover:text-[#F3F4F6]"
                  >
                    −
                  </button>
                  <span className="px-4 text-[16px] font-bold tabular-nums">{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(product.stock || 1, q + 1))}
                    aria-label="Increase quantity"
                    className="px-4 h-full text-[#9CA3AF] hover:text-[#F3F4F6]"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!inStock}
                  onClick={() => addToCart(product, selectedFinish, qty, true)}
                  className="flex-1 h-12 px-5 rounded-[6px] bg-[#242730] hover:bg-[#292E39] border border-[#262A34] text-[#F3F4F6] font-semibold text-[16px] transition-colors duration-120 whitespace-nowrap cursor-pointer disabled:opacity-50"
                >
                  Add to Cart
                </button>

                <button
                  type="button"
                  disabled={!inStock}
                  onClick={() => {
                    addToCart(product, selectedFinish, qty, false);
                    navigate('/checkout');
                  }}
                  className="flex-1 h-12 px-5 rounded-[6px] bg-[#FF5A1F] hover:bg-[#FFB59E] text-[#121318] font-bold text-[16px] inline-flex items-center justify-center gap-1.5 transition-colors duration-120 whitespace-nowrap cursor-pointer disabled:opacity-50"
                >
                  <MaterialIcon name="bolt" size={18} filled />
                  <span>Buy Now</span>
                </button>

                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id, product.name)}
                  aria-label="Toggle wishlist"
                  className={`w-12 h-12 rounded-[6px] border flex items-center justify-center transition-colors duration-120 ${
                    isWishlisted
                      ? 'border-[#FF5A1F] text-[#FF5A1F] bg-[#FF5A1F]/10'
                      : 'border-[#262A34] bg-[#13151A] text-[#E3E1E9] hover:border-[#6B7280]'
                  }`}
                >
                  <MaterialIcon name="favorite" size={20} filled={isWishlisted} />
                </button>
              </div>
            </div>

            {/* Technical Specifications 2x2 Grid */}
            <div className="pt-2">
              <h2 className="font-headline-ops text-[13px] uppercase tracking-[0.8px] text-[#F3F4F6] mb-3">
                Technical Specifications
              </h2>
              <div className="grid grid-cols-2 gap-3">
                {product.specs.map((spec) => (
                  <div
                    key={spec.label}
                    className="p-3.5 rounded-[8px] bg-[#13151A] border border-[#262A34]"
                  >
                    <p className="font-headline-ops text-[10px] uppercase tracking-[0.8px] text-[#9CA3AF]">
                      {spec.label}
                    </p>
                    <p className="text-[16px] font-semibold text-[#F3F4F6] mt-1 tabular-nums">
                      {spec.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Device Compatibility */}
            <div>
              <h2 className="font-headline-ops text-[13px] uppercase tracking-[0.8px] text-[#F3F4F6] mb-2.5">
                Device Compatibility
              </h2>
              <div className="flex flex-wrap gap-2">
                {product.compatibility.map((dev) => (
                  <span
                    key={dev}
                    className="px-3 py-1 rounded-[6px] bg-[#181B22] border border-[#262A34] text-[14px] text-[#E3E1E9]"
                  >
                    {dev}
                  </span>
                ))}
              </div>
            </div>

            {/* Overview */}
            <div className="p-4 rounded-[8px] bg-[#13151A] border border-[#262A34] text-[15px] text-[#9CA3AF] leading-relaxed">
              {product.description}
            </div>

            {/* Warranty Footer Line */}
            <div className="flex items-center gap-2.5 pt-2 border-t border-[#262A34] font-headline-ops text-[12px] tracking-[0.8px] text-[#22C55E]">
              <MaterialIcon name="verified_user" size={18} />
              <span>1-YEAR EXPRESS REPLACEMENT WARRANTY</span>
            </div>
          </div>
        </div>

        {/* Verified Reviews Section */}
        <section className="mt-14 pt-10 border-t border-[#262A34] grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-4">
            <h2 className="font-headline-ops text-[22px] text-[#F3F4F6]">
              Verified Gamer Reviews ({reviews.length})
            </h2>
            {reviews.length === 0 ? (
              <p className="text-[#9CA3AF] bg-[#13151A] border border-[#262A34] rounded-[8px] p-6">
                No written reviews yet for this unit. Share your tournament feedback.
              </p>
            ) : (
              reviews.map((rev) => (
                <article
                  key={rev.id}
                  className="p-5 rounded-[8px] bg-[#13151A] border border-[#262A34] space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#F3F4F6]">{rev.customerName}</span>
                      <span className="text-[13px] text-[#6B7280]">· {rev.city || 'Dhaka'}</span>
                    </div>
                    <div className="flex items-center gap-0.5 text-[#F59E0B] tabular-nums">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <MaterialIcon key={idx} name="star" size={15} filled />
                      ))}
                    </div>
                  </div>
                  <h3 className="font-semibold text-[16px] text-[#E3E1E9]">{rev.title}</h3>
                  <p className="text-[15px] text-[#9CA3AF]">{rev.comment}</p>
                </article>
              ))
            )}
          </div>

          <div className="lg:col-span-5">
            <form
              onSubmit={handleReviewSubmit}
              className="p-6 rounded-[12px] bg-[#13151A] border border-[#262A34] space-y-4"
            >
              <h3 className="font-headline-ops text-[18px] text-[#F3F4F6]">Write a Review</h3>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={revName}
                  onChange={(e) => setRevName(e.target.value)}
                  placeholder="Your Name"
                  className="h-10 px-3 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[#F3F4F6] text-[15px]"
                />
                <input
                  type="text"
                  value={revCity}
                  onChange={(e) => setRevCity(e.target.value)}
                  placeholder="City (e.g. Dhaka)"
                  className="h-10 px-3 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[#F3F4F6] text-[15px]"
                />
              </div>
              <div>
                <label className="block text-[13px] text-[#9CA3AF] mb-1">Rating</label>
                <div className="flex gap-2">
                  {[5, 4, 3, 2, 1].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRevRating(n)}
                      className={`px-3 py-1 rounded-[6px] border text-[14px] tabular-nums ${
                        revRating === n
                          ? 'border-[#FF5A1F] bg-[#FF5A1F]/15 text-[#F3F4F6]'
                          : 'border-[#262A34] bg-[#0C0D10] text-[#9CA3AF]'
                      }`}
                    >
                      {n} ★
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="text"
                required
                value={revTitle}
                onChange={(e) => setRevTitle(e.target.value)}
                placeholder="Headline (e.g. Zero latency in PUBG)"
                className="w-full h-10 px-3 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[#F3F4F6] text-[15px]"
              />
              <textarea
                required
                rows={3}
                value={revComment}
                onChange={(e) => setRevComment(e.target.value)}
                placeholder="Share build quality, comfort, and performance..."
                className="w-full p-3 rounded-[6px] bg-[#0C0D10] border border-[#262A34] text-[#F3F4F6] text-[15px]"
              />
              <button
                type="submit"
                disabled={submittingRev}
                className="w-full h-10 rounded-[6px] bg-[#FF5A1F] hover:bg-[#FFB59E] text-[#121318] font-bold text-[15px] transition-colors duration-120"
              >
                {submittingRev ? 'Submitting...' : 'Submit Verified Review'}
              </button>
            </form>
          </div>
        </section>

        {/* Related Gear */}
        {related.length > 0 && (
          <section className="mt-14 pt-10 border-t border-[#262A34]">
            <h2 className="font-headline-ops text-[22px] text-[#F3F4F6] mb-6">
              Pair With Your Loadout
            </h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} compact />
              ))}
            </div>
          </section>
        )}
      </main>
      <StoreFooter />
    </div>
  );
};
