import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { HomePage } from './pages/HomePage.tsx';
import { ProductDetailPage } from './pages/ProductDetailPage.tsx';
import { CatalogPage } from './pages/CatalogPage.tsx';
import { WishlistPage } from './pages/WishlistPage.tsx';
import { CheckoutPage } from './pages/CheckoutPage.tsx';
import { OrderConfirmationPage } from './pages/OrderConfirmationPage.tsx';
import { TrackOrderPage } from './pages/TrackOrderPage.tsx';
import { AccountPage } from './pages/AccountPage.tsx';
import { AboutPage, ContactPage, FaqPage, PolicyPage } from './pages/StaticPages.tsx';
import { AdminPage } from './pages/AdminPage.tsx';
import { CartDrawer } from './components/storefront/CartDrawer.tsx';
import { QuickViewModal } from './components/storefront/QuickViewModal.tsx';
import { ToastContainer } from './components/ui/ToastContainer.tsx';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/shop" element={<CatalogPage />} />
        <Route path="/search" element={<CatalogPage />} />
        <Route path="/category/:slug" element={<CatalogPage />} />
        <Route path="/products/:slug" element={<ProductDetailPage />} />
        <Route path="/wishlist" element={<WishlistPage />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/order-confirmation/:orderId" element={<OrderConfirmationPage />} />
        <Route path="/track-order" element={<TrackOrderPage />} />
        <Route path="/account" element={<AccountPage />} />
        <Route path="/login" element={<AccountPage initialMode="login" />} />
        <Route path="/register" element={<AccountPage initialMode="register" />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/faq" element={<FaqPage />} />
        <Route
          path="/privacy"
          element={
            <PolicyPage
              title="Privacy Policy"
              subtitle="How FLAKO UNIVERS protects player account and order delivery data."
              sections={[
                {
                  heading: 'Data Collection & Encryption',
                  body: 'We collect only the name, phone number, email, and delivery address required to fulfill orders across Bangladesh. All traffic is protected by 256-bit SSL encryption.',
                },
                {
                  heading: 'Payment Security',
                  body: 'Card and bKash transactions are routed through encrypted merchant gateways. FLAKO UNIVERS never stores raw card credentials.',
                },
              ]}
            />
          }
        />
        <Route
          path="/returns"
          element={
            <PolicyPage
              title="Return & Refund Policy"
              subtitle="7-day DOA replacement and 1-Year Express Replacement Warranty."
              sections={[
                {
                  heading: '7-Day Instant Exchange',
                  body: 'Unopened items or units arriving with hardware defects may be exchanged within 7 days of delivery at zero courier cost.',
                },
                {
                  heading: '1-Year Express Warranty',
                  body: 'Every serialized headset, earphone, cooler, and controller includes 12-month coverage against manufacturing faults.',
                },
              ]}
            />
          }
        />
        <Route
          path="/terms"
          element={
            <PolicyPage
              title="Terms & Conditions"
              subtitle="Conditions governing purchases and warranty claims at FLAKO UNIVERS Bangladesh."
              sections={[
                {
                  heading: 'Pricing & Currency',
                  body: 'All prices are listed in Bangladeshi Taka (BDT ৳). Promotional codes apply prior to shipping fees.',
                },
                {
                  heading: 'Nationwide Delivery',
                  body: 'Orders exceeding ৳3,000 qualify for Free Express Shipping across Bangladesh.',
                },
              ]}
            />
          }
        />
        {/* Hidden Admin OS route (not linked on storefront) */}
        <Route path="/flako-secure-admin" element={<AdminPage />} />
        <Route path="*" element={<HomePage />} />
      </Routes>
      <CartDrawer />
      <QuickViewModal />
      <ToastContainer />
    </BrowserRouter>
  );
}
