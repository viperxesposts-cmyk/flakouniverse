import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useFlakoStore } from '../../store/useStore.ts';
import { MaterialIcon } from '../ui/MaterialIcon.tsx';

interface StoreHeaderProps {
  announcementText?: string;
  announcementCta?: string;
}

export const StoreHeader: React.FC<StoreHeaderProps> = ({
  announcementText = 'Special Sale Available Now — Get Up to 50% OFF!',
  announcementCta = 'Shop the Deal →',
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const cart = useFlakoStore((s) => s.cart);
  const wishlist = useFlakoStore((s) => s.wishlist);
  const customerUser = useFlakoStore((s) => s.customerUser);
  const setCartOpen = useFlakoStore((s) => s.setCartOpen);

  const [query, setQuery] = useState('');
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const isPdp = location.pathname.startsWith('/products/');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      navigate('/shop');
    } else {
      navigate(`/search?q=${encodeURIComponent(trimmed)}`);
    }
    setMobileSearchOpen(false);
  };

  return (
    <div className="sticky top-0 z-40">
      {/* 1. Top Announcement Bar */}
      <div className="bg-[#0C0D10] border-b border-[#262A34] px-4 py-1.5 text-[13px] sm:text-[14px]">
        <div className="max-w-[1320px] mx-auto flex items-center justify-center gap-2 sm:gap-3 text-center">
          <MaterialIcon name="local_fire_department" size={16} className="text-[#FF5A1F] shrink-0" filled />
          <span className="text-[#E3E1E9] truncate">
            {isPdp ? 'Special Sale Available Now —' : announcementText}
          </span>
          {isPdp ? (
            <span className="text-[#FF5A1F] font-semibold whitespace-nowrap shrink-0">
              Free Express Shipping Over ৳ 3,000
            </span>
          ) : (
            <Link
              to="/shop"
              className="text-[#FF5A1F] hover:text-[#FFB59E] font-semibold whitespace-nowrap shrink-0 transition-colors duration-120"
            >
              {announcementCta}
            </Link>
          )}
        </div>
      </div>

      {/* 2. Sticky Header (surface-dim) */}
      <header className="bg-[#08090B]/95 backdrop-blur-md border-b border-[#262A34]">
        <div className="max-w-[1320px] mx-auto px-4 md:px-5 lg:px-6 h-16 flex items-center justify-between gap-4 lg:gap-8">
          {/* Logo */}
          <Link
            to="/"
            className="flex flex-col leading-none shrink-0 group focus-visible:outline-[#FF5A1F]"
            aria-label="FLAKO UNIVERS Home"
          >
            <span className="font-display-bitcount text-[19px] sm:text-[22px] font-semibold tracking-tight text-[#F3F4F6] group-hover:text-[#FF5A1F] transition-colors duration-120 whitespace-nowrap">
              FLAKO
            </span>
            <span className="font-headline-ops text-[10px] tracking-[0.22em] text-[#FF5A1F] whitespace-nowrap">
              UNIVERS
            </span>
          </Link>

          {/* Desktop Search Bar */}
          <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-md relative">
            <MaterialIcon
              name="search"
              size={18}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B7280] pointer-events-none"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search for gaming gear"
              aria-label="Search for gaming gear"
              className="w-full h-10 pl-10 pr-4 bg-[#13151A] border border-[#262A34] focus:border-[#FF5A1F] rounded-[8px] text-[15px] text-[#F3F4F6] placeholder-[#6B7280] outline-none transition-colors duration-120"
            />
          </form>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-6 text-[16px] font-semibold" aria-label="Primary">
            <Link
              to="/shop"
              className="text-[#E3E1E9] hover:text-[#FF5A1F] whitespace-nowrap shrink-0 transition-colors duration-120"
            >
              Products
            </Link>
            <Link
              to="/category/gaming-headsets"
              className="text-[#E3E1E9] hover:text-[#FF5A1F] whitespace-nowrap shrink-0 transition-colors duration-120"
            >
              Categories
            </Link>
            <Link
              to="/track-order"
              className="text-[#9CA3AF] hover:text-[#F3F4F6] whitespace-nowrap shrink-0 transition-colors duration-120 hidden lg:inline-block"
            >
              Track Order
            </Link>
          </nav>

          {/* Action Icons */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Mobile search toggle */}
            <button
              type="button"
              onClick={() => setMobileSearchOpen((v) => !v)}
              aria-label="Toggle search"
              className="md:hidden w-10 h-10 flex items-center justify-center rounded-[8px] text-[#E3E1E9] hover:bg-[#181B22] transition-colors duration-120"
            >
              <MaterialIcon name={mobileSearchOpen ? 'close' : 'search'} size={22} />
            </button>

            {/* Desktop account */}
            <Link
              to={customerUser ? '/account' : '/login'}
              aria-label={customerUser ? 'Customer Account' : 'Sign In'}
              className="hidden md:flex w-10 h-10 items-center justify-center rounded-[8px] text-[#E3E1E9] hover:text-[#FF5A1F] hover:bg-[#181B22] transition-colors duration-120 relative"
            >
              <MaterialIcon name="person" size={22} />
              {customerUser && (
                <span
                  className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#22C55E]"
                  title={`Signed in as ${customerUser.name}`}
                />
              )}
            </Link>

            {/* Wishlist */}
            <Link
              to="/wishlist"
              aria-label={`Wishlist (${wishlist.length} items)`}
              className="w-10 h-10 flex items-center justify-center rounded-[8px] text-[#E3E1E9] hover:text-[#FF5A1F] hover:bg-[#181B22] transition-colors duration-120 relative"
            >
              <MaterialIcon name="favorite" size={22} />
              {wishlist.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#242730] border border-[#262A34] text-[#F3F4F6] text-[11px] font-semibold tabular-nums flex items-center justify-center">
                  {wishlist.length}
                </span>
              )}
            </Link>

            {/* Cart */}
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`Open shopping cart (${cartCount} items)`}
              className="w-10 h-10 flex items-center justify-center rounded-[8px] text-[#E3E1E9] hover:text-[#FF5A1F] hover:bg-[#181B22] transition-colors duration-120 relative"
            >
              <MaterialIcon name="shopping_bag" size={22} />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF5A1F] text-[#121318] text-[11px] font-bold tabular-nums flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Mobile expandable search */}
        {mobileSearchOpen && (
          <div className="md:hidden px-4 pb-3 border-t border-[#262A34] bg-[#08090B]">
            <form onSubmit={handleSearch} className="relative pt-3">
              <MaterialIcon
                name="search"
                size={18}
                className="absolute left-3.5 top-[calc(50%+6px)] -translate-y-1/2 text-[#6B7280] pointer-events-none"
              />
              <input
                type="search"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search for gaming gear"
                aria-label="Search for gaming gear"
                className="w-full h-10 pl-10 pr-4 bg-[#13151A] border border-[#262A34] focus:border-[#FF5A1F] rounded-[8px] text-[15px] text-[#F3F4F6] placeholder-[#6B7280] outline-none"
              />
            </form>
          </div>
        )}
      </header>
    </div>
  );
};
