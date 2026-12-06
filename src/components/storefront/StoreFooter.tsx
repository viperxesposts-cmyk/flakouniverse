import React from 'react';
import { Link } from 'react-router-dom';

export const StoreFooter: React.FC = () => {
  return (
    <footer className="bg-[#08090B] border-t border-[#262A34] text-[#9CA3AF] pt-14 pb-8 px-4 md:px-5 lg:px-6">
      <div className="max-w-[1320px] mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-[#262A34]">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-4">
            <Link to="/" className="inline-flex flex-col leading-none">
              <span className="font-display-bitcount text-[26px] font-semibold tracking-tight text-[#F3F4F6]">
                FLAKO
              </span>
              <span className="font-headline-ops text-[12px] tracking-[0.24em] text-[#FF5A1F]">
                UNIVERS
              </span>
            </Link>
            <p className="font-headline-ops text-[14px] tracking-[0.08em] text-[#F3F4F6]">
              LEVEL UP YOUR GAME.
            </p>
            <p className="text-[15px] text-[#9CA3AF] max-w-sm leading-relaxed">
              Competitive-grade acoustics, active Peltier cooling, and precision esports controllers engineered for gamers across Bangladesh.
            </p>
            <div className="flex items-center gap-2 text-[13px] text-[#E3E1E9]">
              <span className="inline-block w-2 h-2 rounded-full bg-[#22C55E]" />
              <span>256-bit SSL Encrypted</span>
            </div>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-4 grid grid-cols-2 gap-6">
            <div>
              <h3 className="font-headline-ops text-[12px] uppercase tracking-[0.8px] text-[#F3F4F6] mb-4">
                Quick Links
              </h3>
              <ul className="space-y-2.5 text-[15px]">
                <li><Link to="/" className="hover:text-[#FF5A1F] transition-colors duration-120">Home</Link></li>
                <li><Link to="/shop" className="hover:text-[#FF5A1F] transition-colors duration-120">Shop All</Link></li>
                <li><Link to="/about" className="hover:text-[#FF5A1F] transition-colors duration-120">About Us</Link></li>
                <li><Link to="/contact" className="hover:text-[#FF5A1F] transition-colors duration-120">Contact Us</Link></li>
                <li><Link to="/privacy" className="hover:text-[#FF5A1F] transition-colors duration-120">Privacy Policy</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="font-headline-ops text-[12px] uppercase tracking-[0.8px] text-[#F3F4F6] mb-4">
                Support
              </h3>
              <ul className="space-y-2.5 text-[15px]">
                <li><Link to="/contact" className="hover:text-[#FF5A1F] transition-colors duration-120">Customer Support</Link></li>
                <li><Link to="/faq" className="hover:text-[#FF5A1F] transition-colors duration-120">FAQs</Link></li>
                <li><Link to="/track-order" className="hover:text-[#FF5A1F] transition-colors duration-120">Track Order</Link></li>
                <li><Link to="/returns" className="hover:text-[#FF5A1F] transition-colors duration-120">Return &amp; Refund</Link></li>
                <li><Link to="/terms" className="hover:text-[#FF5A1F] transition-colors duration-120">Terms &amp; Conditions</Link></li>
              </ul>
            </div>
          </div>

          {/* Categories & Payments */}
          <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <h3 className="font-headline-ops text-[12px] uppercase tracking-[0.8px] text-[#F3F4F6] mb-4">
                Categories
              </h3>
              <ul className="space-y-2.5 text-[15px]">
                <li><Link to="/category/gaming-headsets" className="hover:text-[#FF5A1F] transition-colors duration-120">Gaming Headsets</Link></li>
                <li><Link to="/category/type-c-earphones" className="hover:text-[#FF5A1F] transition-colors duration-120">Type-C Earphones</Link></li>
                <li><Link to="/category/phone-coolers" className="hover:text-[#FF5A1F] transition-colors duration-120">Phone Coolers</Link></li>
                <li><Link to="/category/controllers" className="hover:text-[#FF5A1F] transition-colors duration-120">Controllers</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="font-headline-ops text-[12px] uppercase tracking-[0.8px] text-[#F3F4F6] mb-4">
                Secure Payments
              </h3>
              <div className="flex flex-wrap gap-2">
                <span className="px-3 py-1.5 rounded-[4px] bg-[#13151A] border border-[#262A34] text-[12px] font-semibold tracking-wider text-[#F3F4F6]">
                  VISA
                </span>
                <span className="px-3 py-1.5 rounded-[4px] bg-[#13151A] border border-[#262A34] text-[12px] font-semibold tracking-wider text-[#F3F4F6]">
                  MASTERCARD
                </span>
                <span className="px-3 py-1.5 rounded-[4px] bg-[#13151A] border border-[#262A34] text-[12px] font-semibold tracking-wider text-[#FF5A1F]">
                  bKash
                </span>
              </div>
              <p className="text-[13px] text-[#6B7280] mt-3">
                Cash on Delivery available nationwide across all 64 districts of Bangladesh.
              </p>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[13px] text-[#6B7280]">
          <p>© 2025 FLAKO UNIVERS. All rights reserved.</p>
          <p className="font-headline-ops text-[11px] tracking-[0.8px] text-[#9CA3AF]">
            DESIGNED FOR GAMERS. BUILT FOR CHAMPIONS.
          </p>
        </div>
      </div>
    </footer>
  );
};
