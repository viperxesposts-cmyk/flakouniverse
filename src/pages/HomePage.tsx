import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Category, Product, SiteConfig } from '../types/index.ts';
import { useDocumentMeta } from '../hooks/useDocumentMeta.ts';
import { useFlakoStore } from '../store/useStore.ts';
import { StoreHeader } from '../components/storefront/StoreHeader.tsx';
import { StoreFooter } from '../components/storefront/StoreFooter.tsx';
import { ProductCard } from '../components/storefront/ProductCard.tsx';
import { MaterialIcon } from '../components/ui/MaterialIcon.tsx';
import { ResilientImage } from '../components/ui/ResilientImage.tsx';

const PARTNER_BRANDS = ['Logitech G', 'SteelSeries', 'Razer', 'ASUS ROG', 'MSI', 'HyperX'];

const CATEGORY_ICONS_MAP: Array<{ slug: string; icon: string; label: string }> = [
  { slug: 'gaming-headsets', icon: 'headphones', label: 'Headsets' },
  { slug: 'type-c-earphones', icon: 'earbuds', label: 'Earbuds' },
  { slug: 'phone-coolers', icon: 'ac_unit', label: 'Cooler' },
  { slug: 'controllers', icon: 'sports_esports', label: 'Controller' },
  { slug: 'mobile-gamepads', icon: 'stadia_controller', label: 'Gamepad' },
  { slug: 'triggers-grips', icon: 'smartphone', label: 'Triggers' },
  { slug: 'tournament-gear', icon: 'trophy', label: 'Pro Gear' },
  { slug: 'streaming-mics', icon: 'mic', label: 'Mic' },
];

export const HomePage: React.FC = () => {
  const addToast = useFlakoStore((s) => s.addToast);
  const [loading, setLoading] = useState(true);
  const [siteConfig, setSiteConfig] = useState<SiteConfig | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [trending, setTrending] = useState<Product[]>([]);
  const [newArrivals, setNewArrivals] = useState<Product[]>([]);
  const [bestSellers, setBestSellers] = useState<Product[]>([]);
  const [recommended, setRecommended] = useState<Product[]>([]);

  // Collapsed by default per design spec
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [whyOpen, setWhyOpen] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);

  useDocumentMeta({
    title: 'FLAKO UNIVERS — Luxury Gaming & Esports Accessories Bangladesh',
    description:
      'Shop tournament-grade gaming headsets, Hi-Res Type-C DAC earphones, 27W Peltier phone coolers, and Hall-effect controllers across Bangladesh in BDT.',
  });

  useEffect(() => {
    let active = true;
    fetch('/api/storefront/init')
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        setSiteConfig(data.siteConfig);
        setCategories(data.categories || []);
        setTrending(data.trending || []);
        setNewArrivals(data.newArrivals || []);
        setBestSellers(data.bestSellers || []);
        setRecommended(data.recommended || []);
      })
      .catch(() => {
        addToast('Failed to load storefront catalog.', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [addToast]);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubscribing(true);
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newsletterEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        addToast(data.error || 'Could not subscribe.', 'error');
      } else {
        addToast(data.message || 'Subscribed successfully.', 'success');
        setNewsletterEmail('');
      }
    } catch {
      addToast('Network error subscribing.', 'error');
    } finally {
      setSubscribing(false);
    }
  };

  const cfg: SiteConfig = siteConfig || {
    announcementText: 'Special Sale Available Now — Get Up to 50% OFF!',
    announcementCta: 'Shop the Deal →',
    heroEyebrow: 'ESPORTS GRADE HARDWARE',
    heroTitle: 'GEAR UP. GAME HARDER.',
    heroSubtitle:
      'Discover premium gaming accessories designed for competitive performance and immersive gaming experiences.',
    promoEyebrow: 'STAY COOL. PLAY LONGER.',
    promoTitle: 'Mobile Phone Cooler for Ultimate Performance',
    promoDescription:
      '27W semiconductor Peltier cooling drops device temperatures by up to 18°C in seconds, preventing frame drops during ranked mobile tournaments.',
    sectionOrder: [
      'hero',
      'brands',
      'trending',
      'promo',
      'categories',
      'new_arrivals',
      'best_sellers',
      'recommended',
      'why_flako',
      'newsletter',
    ],
  };

  const renderSkeletonGrid = (colsClass: string, count: number) => (
    <div className={`grid ${colsClass} gap-4 sm:gap-6`}>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-[#13151A] border border-[#262A34] rounded-[8px] overflow-hidden animate-pulse"
        >
          <div className="aspect-[4/3] bg-[#181B22]" />
          <div className="p-4 space-y-3">
            <div className="h-3 w-20 bg-[#20242D] rounded" />
            <div className="h-5 w-3/4 bg-[#20242D] rounded" />
            <div className="h-9 w-full bg-[#20242D] rounded" />
          </div>
        </div>
      ))}
    </div>
  );

  const sectionsMap: Record<string, React.ReactNode> = {
    hero: (
      <section key="hero" className="border-b border-[#262A34] bg-[#0C0D10]">
        <div className="max-w-[1320px] mx-auto px-4 md:px-5 lg:px-6 py-10 md:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
            <span className="font-headline-ops text-[12px] uppercase tracking-[0.8px] text-[#FF5A1F]">
              {cfg.heroEyebrow}
            </span>
            <h1 className="font-display-bitcount text-[32px] leading-[36px] md:text-[52px] md:leading-[56px] xl:text-[64px] xl:leading-[68px] font-semibold tracking-[-1px] text-[#F3F4F6] text-balance">
              {cfg.heroTitle}
            </h1>
            <p className="text-[17px] md:text-[18px] leading-[26px] text-[#9CA3AF] max-w-xl">
              {cfg.heroSubtitle}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to="/shop"
                className="h-11 px-6 rounded-[6px] bg-[#FF5A1F] hover:bg-[#FFB59E] text-[#121318] font-bold text-[15px] tracking-wide inline-flex items-center gap-2 transition-colors duration-120 whitespace-nowrap"
              >
                SHOP NOW →
              </Link>
              <Link
                to="/category/gaming-headsets"
                className="h-11 px-6 rounded-[6px] bg-[#242730] hover:bg-[#292E39] border border-[#262A34] text-[#E3E1E9] font-semibold text-[15px] inline-flex items-center transition-colors duration-120 whitespace-nowrap"
              >
                Explore More
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[240px] sm:min-h-[340px] rounded-[12px] overflow-hidden border border-[#262A34] bg-[#13151A]">
              <ResilientImage
                src="/src/assets/images/hero_esports_gear_1796555773117.jpg"
                alt="FLAKO UNIVERS esports gaming headset, mouse, and Peltier phone cooler"
                eager
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>
    ),

    brands: (
      <section key="brands" className="border-b border-[#262A34] bg-[#08090B]">
        <div className="max-w-[1320px] mx-auto px-4 md:px-5 lg:px-6 py-6 flex items-center justify-between gap-6">
          {PARTNER_BRANDS.map((brand, idx) => (
            <span
              key={brand}
              className={`font-headline-ops text-[13px] sm:text-[15px] tracking-[0.12em] uppercase text-[#6B7280] select-none whitespace-nowrap ${
                idx >= 3 ? 'hidden md:inline-block' : ''
              }`}
            >
              {brand}
            </span>
          ))}
        </div>
      </section>
    ),

    trending: (
      <section key="trending" className="max-w-[1320px] mx-auto px-4 md:px-5 lg:px-6 py-10 md:py-16">
        <div className="flex items-end justify-between gap-4 mb-6 sm:mb-8">
          <div>
            <p className="font-headline-ops text-[12px] uppercase tracking-[0.8px] text-[#FF5A1F]">
              TRENDING PRODUCTS
            </p>
            <h2 className="font-headline-ops text-[24px] sm:text-[32px] leading-tight text-[#F3F4F6] mt-1">
              Popular Choices Among Gamers
            </h2>
          </div>
          <Link
            to="/shop"
            className="text-[15px] font-semibold text-[#FFB59E] hover:text-[#FF5A1F] whitespace-nowrap shrink-0 transition-colors duration-120"
          >
            View All →
          </Link>
        </div>

        {/* ALWAYS 2 product cards per row across all screen sizes */}
        {loading
          ? renderSkeletonGrid('grid-cols-2', 4)
          : (
            <div className="grid grid-cols-2 gap-3 sm:gap-6">
              {trending.slice(0, 4).map((product) => (
                <ProductCard key={product.id} product={product} compact />
              ))}
            </div>
          )}
      </section>
    ),

    promo: (
      <section key="promo" className="max-w-[1320px] mx-auto px-4 md:px-5 lg:px-6 py-4 md:py-8">
        <div className="rounded-[12px] border border-[#262A34] bg-[#13151A] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-center space-y-4">
            <span className="font-headline-ops text-[12px] uppercase tracking-[0.8px] text-[#FF5A1F]">
              {cfg.promoEyebrow}
            </span>
            <h2 className="font-headline-ops text-[24px] sm:text-[32px] leading-[30px] sm:leading-[38px] text-[#F3F4F6]">
              {cfg.promoTitle}
            </h2>
            <p className="text-[16px] sm:text-[18px] leading-[24px] text-[#9CA3AF]">
              {cfg.promoDescription}
            </p>
            <div className="pt-2">
              <Link
                to="/products/flako-cryocore-x27-cooler-pro"
                className="h-10 px-5 rounded-[6px] bg-[#FF5A1F] hover:bg-[#FFB59E] text-[#121318] font-bold text-[15px] inline-flex items-center gap-2 transition-colors duration-120"
              >
                Explore More →
              </Link>
            </div>
          </div>
          <div className="lg:col-span-6 min-h-[220px] sm:min-h-[300px] border-t lg:border-t-0 lg:border-l border-[#262A34] bg-[#0C0D10]">
            <ResilientImage
              src="/src/assets/images/promo_cryocore_cooler_1796555772790.jpg"
              alt="FLAKO CryoCore X27 27W Peltier Phone Cooler"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>
    ),

    categories: (
      <section key="categories" className="max-w-[1320px] mx-auto px-4 md:px-5 lg:px-6 py-10 md:py-16">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-[#262A34] bg-[#13151A] rounded-[12px] p-6">
          <div>
            <p className="font-headline-ops text-[12px] uppercase tracking-[0.8px] text-[#FF5A1F]">
              FEATURED CATEGORIES
            </p>
            <h2 className="font-headline-ops text-[22px] sm:text-[28px] text-[#F3F4F6] mt-1">
              Find the Perfect Gear for Your Play
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCategoriesOpen((v) => !v)}
            aria-expanded={categoriesOpen}
            className="h-10 px-5 rounded-[6px] bg-[#242730] hover:bg-[#292E39] border border-[#262A34] text-[#F3F4F6] font-semibold text-[15px] inline-flex items-center justify-center gap-2 transition-colors duration-120 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{categoriesOpen ? 'Hide Categories' : 'Show Categories'}</span>
            <MaterialIcon
              name="expand_more"
              size={20}
              className={`transition-transform duration-220 flako-drawer-ease ${
                categoriesOpen ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>

        {/* Collapsible icon-only grid (220ms cubic-bezier) */}
        <div
          className={`grid transition-all duration-220 flako-drawer-ease overflow-hidden ${
            categoriesOpen ? 'grid-rows-[1fr] opacity-100 mt-4' : 'grid-rows-[0fr] opacity-0'
          }`}
        >
          <div className="min-h-0">
            <div className="grid grid-cols-4 md:grid-cols-8 gap-3">
              {CATEGORY_ICONS_MAP.map((item) => {
                const matched = categories.find((c) => c.slug === item.slug);
                return (
                  <Link
                    key={item.slug}
                    to={`/category/${item.slug}`}
                    aria-label={matched?.name || item.label}
                    title={matched?.name || item.label}
                    className="aspect-square flex items-center justify-center rounded-[8px] bg-[#13151A] border border-[#262A34] hover:border-[#FF5A1F] text-[#E3E1E9] hover:text-[#FF5A1F] transition-colors duration-120"
                  >
                    <MaterialIcon name={item.icon} size={30} />
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    ),

    new_arrivals: (
      <section key="new_arrivals" className="max-w-[1320px] mx-auto px-4 md:px-5 lg:px-6 py-10 md:py-14">
        <div className="flex items-end justify-between gap-4 mb-6 sm:mb-8">
          <div>
            <p className="font-headline-ops text-[12px] uppercase tracking-[0.8px] text-[#FF5A1F]">
              NEW ARRIVALS
            </p>
            <h2 className="font-headline-ops text-[24px] sm:text-[32px] leading-tight text-[#F3F4F6] mt-1">
              Discover What&apos;s New
            </h2>
          </div>
          <Link
            to="/shop?sort=newest"
            className="text-[15px] font-semibold text-[#FFB59E] hover:text-[#FF5A1F] whitespace-nowrap shrink-0 transition-colors duration-120"
          >
            View All →
          </Link>
        </div>

        {/* ALWAYS 3 product cards per row */}
        {loading
          ? renderSkeletonGrid('grid-cols-3', 3)
          : (
            <div className="grid grid-cols-3 gap-2 sm:gap-6">
              {newArrivals.slice(0, 3).map((product) => (
                <ProductCard key={product.id} product={product} compact />
              ))}
            </div>
          )}
      </section>
    ),

    best_sellers: (
      <section key="best_sellers" className="max-w-[1320px] mx-auto px-4 md:px-5 lg:px-6 py-10 md:py-14 border-t border-[#262A34]">
        <div className="flex items-end justify-between gap-4 mb-6 sm:mb-8">
          <div>
            <p className="font-headline-ops text-[12px] uppercase tracking-[0.8px] text-[#FF5A1F]">
              BEST SELLERS
            </p>
            <h2 className="font-headline-ops text-[24px] sm:text-[32px] leading-tight text-[#F3F4F6] mt-1">
              Top Rated by Gamers
            </h2>
          </div>
          <Link
            to="/shop?sort=rating"
            className="text-[15px] font-semibold text-[#FFB59E] hover:text-[#FF5A1F] whitespace-nowrap shrink-0"
          >
            View All →
          </Link>
        </div>

        {loading
          ? renderSkeletonGrid('grid-cols-1 sm:grid-cols-2 lg:grid-cols-4', 4)
          : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
              {bestSellers.slice(0, 4).map((product) => (
                <ProductCard key={product.id} product={product} compact />
              ))}
            </div>
          )}
      </section>
    ),

    recommended: (
      <section key="recommended" className="max-w-[1320px] mx-auto px-4 md:px-5 lg:px-6 py-10 md:py-14 border-t border-[#262A34]">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6 sm:mb-8">
          <div className="max-w-2xl">
            <p className="font-headline-ops text-[12px] uppercase tracking-[0.8px] text-[#FF5A1F]">
              RECOMMENDED FOR YOU
            </p>
            <h2 className="font-headline-ops text-[24px] sm:text-[32px] leading-tight text-[#F3F4F6] mt-1">
              Level Up Your Setup
            </h2>
            <p className="text-[16px] text-[#9CA3AF] mt-2">
              Handpicked tournament-grade controllers, acoustic gear, and thermal accessories tailored to your competitive loadout.
            </p>
          </div>
          <Link
            to="/shop"
            className="text-[15px] font-semibold text-[#FFB59E] hover:text-[#FF5A1F] whitespace-nowrap shrink-0"
          >
            Browse All →
          </Link>
        </div>

        {loading
          ? renderSkeletonGrid('grid-cols-2 lg:grid-cols-4', 4)
          : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
              {recommended.slice(0, 4).map((product) => (
                <ProductCard key={product.id} product={product} compact />
              ))}
            </div>
          )}
      </section>
    ),

    why_flako: (
      <section key="why_flako" className="max-w-[1320px] mx-auto px-4 md:px-5 lg:px-6 py-10 md:py-14">
        <div className="border border-[#262A34] bg-[#13151A] rounded-[12px] overflow-hidden">
          <button
            type="button"
            onClick={() => setWhyOpen((v) => !v)}
            aria-expanded={whyOpen}
            className="w-full px-6 py-5 flex items-center justify-between gap-4 text-left hover:bg-[#181B22] transition-colors duration-120 cursor-pointer"
          >
            <div>
              <p className="font-headline-ops text-[12px] uppercase tracking-[0.8px] text-[#FF5A1F]">
                ENGINEERING STANDARD
              </p>
              <h2 className="font-headline-ops text-[22px] sm:text-[26px] text-[#F3F4F6] mt-0.5">
                WHY FLAKO UNIVERS?
              </h2>
            </div>
            <MaterialIcon
              name="expand_more"
              size={24}
              className={`text-[#F3F4F6] transition-transform duration-220 flako-drawer-ease ${
                whyOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          <div
            className={`grid transition-all duration-220 flako-drawer-ease overflow-hidden ${
              whyOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
            }`}
          >
            <div className="min-h-0 border-t border-[#262A34] grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#262A34]">
              <div className="p-6 space-y-2">
                <p className="font-headline-ops text-[13px] tracking-[0.8px] text-[#FF5A1F]">
                  01 / ZERO-LATENCY ENGINEERING
                </p>
                <p className="text-[16px] text-[#E3E1E9] font-semibold">
                  Pinpoint spatial footsteps, sub-20ms response
                </p>
                <p className="text-[14px] text-[#9CA3AF]">
                  Dedicated 2.4GHz wireless dongles and integrated Hi-Res Type-C DAC chips eliminate audio lag in clutch rounds.
                </p>
              </div>
              <div className="p-6 space-y-2">
                <p className="font-headline-ops text-[13px] tracking-[0.8px] text-[#FF5A1F]">
                  02 / ACTIVE THERMAL CONTROL
                </p>
                <p className="text-[16px] text-[#E3E1E9] font-semibold">
                  CNC-machined Peltier phone coolers
                </p>
                <p className="text-[14px] text-[#9CA3AF]">
                  27W semiconductor cooling holds peak frame rates across humid Dhaka summers and marathon tournament brackets.
                </p>
              </div>
              <div className="p-6 space-y-2">
                <p className="font-headline-ops text-[13px] tracking-[0.8px] text-[#FF5A1F]">
                  03 / 1-YEAR EXPRESS WARRANTY
                </p>
                <p className="text-[16px] text-[#E3E1E9] font-semibold">
                  Verified authenticity, fast nationwide dispatch
                </p>
                <p className="text-[14px] text-[#9CA3AF]">
                  Every serialized unit ships sealed with hassle-free 1-year express replacement coverage anywhere in Bangladesh.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    ),

    newsletter: (
      <section key="newsletter" className="max-w-[1320px] mx-auto px-4 md:px-5 lg:px-6 pb-16 pt-4">
        <div className="rounded-[12px] border border-[#262A34] bg-[#181B22] p-6 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <p className="font-headline-ops text-[12px] uppercase tracking-[0.8px] text-[#FF5A1F]">
              PRIORITY HARDWARE DROPS
            </p>
            <h2 className="font-headline-ops text-[22px] sm:text-[28px] text-[#F3F4F6] mt-1">
              Get Exclusive Deals and Updates
            </h2>
            <p className="text-[15px] text-[#9CA3AF] mt-1">
              Early access to limited esports editions and tournament promo codes.
            </p>
          </div>
          <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-3 w-full md:w-auto md:min-w-[380px]">
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Enter your email address"
              aria-label="Email address for newsletter"
              className="flex-1 h-11 px-4 rounded-[6px] bg-[#0C0D10] border border-[#262A34] focus:border-[#FF5A1F] text-[#F3F4F6] placeholder-[#6B7280] text-[15px] outline-none"
            />
            <button
              type="submit"
              disabled={subscribing}
              className="h-11 px-6 rounded-[6px] bg-[#FF5A1F] hover:bg-[#FFB59E] text-[#121318] font-bold text-[15px] transition-colors duration-120 whitespace-nowrap cursor-pointer"
            >
              {subscribing ? 'Joining...' : 'Subscribe'}
            </button>
          </form>
        </div>
      </section>
    ),
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0C0D10] text-[#F3F4F6]">
      <StoreHeader announcementText={cfg.announcementText} announcementCta={cfg.announcementCta} />
      <main className="flex-1">
        {cfg.sectionOrder.map((key) => sectionsMap[key] || null)}
      </main>
      <StoreFooter />
    </div>
  );
};
