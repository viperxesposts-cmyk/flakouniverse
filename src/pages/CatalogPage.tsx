import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import type { Category, Product } from '../types/index.ts';
import { useDocumentMeta } from '../hooks/useDocumentMeta.ts';
import { StoreHeader } from '../components/storefront/StoreHeader.tsx';
import { StoreFooter } from '../components/storefront/StoreFooter.tsx';
import { ProductCard } from '../components/storefront/ProductCard.tsx';
import { MaterialIcon } from '../components/ui/MaterialIcon.tsx';

export const CatalogPage: React.FC = () => {
  const { slug } = useParams<{ slug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const query = searchParams.get('q') || '';
  const sort = searchParams.get('sort') || 'featured';
  const [selectedCategory, setSelectedCategory] = useState(slug || 'all');
  const [maxPrice, setMaxPrice] = useState(6000);
  const [minRating, setMinRating] = useState(0);
  const [inStockOnly, setInStockOnly] = useState(false);

  useEffect(() => {
    setSelectedCategory(slug || 'all');
  }, [slug]);

  useEffect(() => {
    fetch('/api/storefront/init')
      .then((r) => r.json())
      .then((d) => setCategories(d.categories || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams();
    if (selectedCategory && selectedCategory !== 'all') params.set('category', selectedCategory);
    if (query) params.set('q', query);
    if (maxPrice < 6000) params.set('maxPrice', String(maxPrice));
    if (minRating > 0) params.set('minRating', String(minRating));
    if (inStockOnly) params.set('inStock', 'true');
    if (sort) params.set('sort', sort);

    fetch(`/api/products?${params.toString()}`)
      .then((r) => r.json())
      .then((data) => {
        if (active) setProducts(data.products || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedCategory, query, maxPrice, minRating, inStockOnly, sort]);

  const activeCategoryObj = categories.find((c) => c.slug === selectedCategory);
  const pageHeading = query
    ? `Search Results: "${query}"`
    : activeCategoryObj
      ? activeCategoryObj.name
      : 'All Gaming & Esports Gear';

  useDocumentMeta({
    title: `${pageHeading} — FLAKO UNIVERS`,
    description: `Browse ${pageHeading} with fast nationwide delivery across Bangladesh and 1-year express replacement warranty.`,
  });

  return (
    <div className="min-h-screen flex flex-col bg-[#0C0D10] text-[#F3F4F6]">
      <StoreHeader />
      <main className="flex-1 max-w-[1320px] w-full mx-auto px-4 md:px-5 lg:px-6 py-8 md:py-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#262A34]">
          <div>
            <p className="font-headline-ops text-[12px] uppercase tracking-[0.8px] text-[#FF5A1F]">
              ARMORY CATALOG
            </p>
            <h1 className="font-display-bitcount text-[28px] sm:text-[40px] text-[#F3F4F6] mt-1">
              {pageHeading}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <label htmlFor="sort-select" className="text-[14px] text-[#9CA3AF]">
              Sort by
            </label>
            <select
              id="sort-select"
              value={sort}
              onChange={(e) => {
                const next = new URLSearchParams(searchParams);
                next.set('sort', e.target.value);
                setSearchParams(next);
              }}
              className="h-10 px-3 rounded-[6px] bg-[#13151A] border border-[#262A34] text-[#F3F4F6] text-[15px] outline-none focus:border-[#FF5A1F]"
            >
              <option value="featured">Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
              <option value="newest">Newest Arrivals</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-8">
          {/* Filters Sidebar */}
          <aside className="lg:col-span-3 space-y-6">
            <div className="p-5 rounded-[8px] bg-[#13151A] border border-[#262A34] space-y-5">
              <div>
                <h2 className="font-headline-ops text-[12px] uppercase tracking-[0.8px] text-[#F3F4F6] mb-3">
                  Category
                </h2>
                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('all')}
                    className={`w-full text-left px-3 py-2 rounded-[6px] text-[15px] transition-colors ${
                      selectedCategory === 'all'
                        ? 'bg-[#FF5A1F] text-[#121318] font-bold'
                        : 'text-[#9CA3AF] hover:bg-[#181B22] hover:text-[#F3F4F6]'
                    }`}
                  >
                    All Hardware
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.slug}
                      type="button"
                      onClick={() => setSelectedCategory(cat.slug)}
                      className={`w-full text-left px-3 py-2 rounded-[6px] text-[15px] flex items-center justify-between transition-colors ${
                        selectedCategory === cat.slug
                          ? 'bg-[#FF5A1F] text-[#121318] font-bold'
                          : 'text-[#9CA3AF] hover:bg-[#181B22] hover:text-[#F3F4F6]'
                      }`}
                    >
                      <span>{cat.name}</span>
                      <span className="text-[12px] tabular-nums opacity-80">{cat.productCount ?? ''}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-[#262A34]">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="font-headline-ops text-[12px] uppercase tracking-[0.8px] text-[#F3F4F6]">
                    Max Price
                  </h2>
                  <span className="text-[14px] font-semibold text-[#FF5A1F] tabular-nums">
                    ৳{maxPrice.toLocaleString()}
                  </span>
                </div>
                <input
                  type="range"
                  min={1000}
                  max={6000}
                  step={250}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  aria-label="Maximum price filter"
                  className="w-full accent-[#FF5A1F]"
                />
              </div>

              <div className="pt-4 border-t border-[#262A34]">
                <h2 className="font-headline-ops text-[12px] uppercase tracking-[0.8px] text-[#F3F4F6] mb-2">
                  Minimum Rating
                </h2>
                <div className="flex flex-wrap gap-2">
                  {[0, 4.5, 4.7, 4.8].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setMinRating(r)}
                      className={`px-3 py-1 rounded-[6px] border text-[13px] tabular-nums ${
                        minRating === r
                          ? 'border-[#FF5A1F] bg-[#FF5A1F]/15 text-[#F3F4F6]'
                          : 'border-[#262A34] bg-[#0C0D10] text-[#9CA3AF]'
                      }`}
                    >
                      {r === 0 ? 'Any' : `${r}★+`}
                    </button>
                  ))}
                </div>
              </div>

              <label className="pt-4 border-t border-[#262A34] flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => setInStockOnly(e.target.checked)}
                  className="w-4 h-4 accent-[#FF5A1F]"
                />
                <span className="text-[15px] text-[#E3E1E9]">In Stock Only</span>
              </label>
            </div>
          </aside>

          {/* Product Grid */}
          <div className="lg:col-span-9">
            {loading ? (
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-80 rounded-[8px] bg-[#13151A] border border-[#262A34] animate-pulse"
                  />
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="p-12 rounded-[12px] bg-[#13151A] border border-[#262A34] text-center space-y-3">
                <MaterialIcon name="search_off" size={40} className="text-[#6B7280]" />
                <h2 className="font-headline-ops text-[20px] text-[#F3F4F6]">No Matching Gear</h2>
                <p className="text-[#9CA3AF]">Try widening your price range or resetting category filters.</p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('all');
                    setMaxPrice(6000);
                    setMinRating(0);
                    setInStockOnly(false);
                    setSearchParams({});
                  }}
                  className="px-5 py-2 rounded-[6px] bg-[#FF5A1F] text-[#121318] font-bold text-[15px]"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} compact />
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
      <StoreFooter />
    </div>
  );
};
