import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useFlakoStore } from '../../store/useStore.ts';
import { formatBDT } from '../../lib/format.ts';
import { MaterialIcon } from '../ui/MaterialIcon.tsx';
import { ResilientImage } from '../ui/ResilientImage.tsx';

export const CartDrawer: React.FC = () => {
  const navigate = useNavigate();
  const cart = useFlakoStore((s) => s.cart);
  const cartOpen = useFlakoStore((s) => s.cartOpen);
  const setCartOpen = useFlakoStore((s) => s.setCartOpen);
  const updateCartQuantity = useFlakoStore((s) => s.updateCartQuantity);
  const removeFromCart = useFlakoStore((s) => s.removeFromCart);

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const freeShippingThreshold = 3000;
  const remaining = Math.max(0, freeShippingThreshold - subtotal);
  const progress = Math.min(100, (subtotal / freeShippingThreshold) * 100);

  if (!cartOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart"
      onClick={() => setCartOpen(false)}
    >
      <div
        className="w-full max-w-md bg-[#0C0D10] border-l border-[#262A34] h-full flex flex-col transition-transform duration-220 flako-drawer-ease"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#262A34] bg-[#08090B] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MaterialIcon name="shopping_bag" size={20} className="text-[#FF5A1F]" />
            <h2 className="font-headline-ops text-[18px] tracking-wide text-[#F3F4F6]">
              YOUR LOADOUT ({cart.reduce((s, i) => s + i.quantity, 0)})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close cart drawer"
            className="w-9 h-9 rounded-[6px] flex items-center justify-center text-[#9CA3AF] hover:text-[#F3F4F6] hover:bg-[#181B22]"
          >
            <MaterialIcon name="close" size={20} />
          </button>
        </div>

        {/* Free Express Shipping Progress */}
        <div className="px-5 py-3 bg-[#13151A] border-b border-[#262A34]">
          <p className="text-[14px] text-[#E3E1E9] mb-2">
            {remaining === 0 ? (
              <span className="text-[#22C55E] font-semibold">
                Unlocked Free Express Shipping across Bangladesh!
              </span>
            ) : (
              <>
                Add <span className="text-[#FF5A1F] font-semibold tabular-nums">{formatBDT(remaining)}</span> more for Free Express Shipping
              </>
            )}
          </p>
          <div className="w-full h-1.5 rounded-full bg-[#242730] overflow-hidden">
            <div
              className="h-full bg-[#FF5A1F] transition-all duration-220"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <MaterialIcon name="sports_esports" size={44} className="text-[#6B7280] mb-3" />
              <p className="text-[18px] font-semibold text-[#F3F4F6]">Your loadout is empty</p>
              <p className="text-[14px] text-[#9CA3AF] mt-1 max-w-xs">
                Equip tournament-grade headsets, Peltier coolers, or Hall-effect controllers.
              </p>
              <Link
                to="/shop"
                onClick={() => setCartOpen(false)}
                className="mt-5 px-5 py-2.5 rounded-[6px] bg-[#FF5A1F] text-[#121318] font-semibold text-[15px]"
              >
                SHOP NOW
              </Link>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={`${item.productId}-${item.finish}`}
                className="flex gap-3.5 p-3 bg-[#13151A] border border-[#262A34] rounded-[8px]"
              >
                <Link
                  to={`/products/${item.slug}`}
                  onClick={() => setCartOpen(false)}
                  className="w-20 h-20 rounded-[6px] overflow-hidden bg-[#0C0D10] border border-[#262A34] shrink-0"
                >
                  <ResilientImage
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                </Link>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        to={`/products/${item.slug}`}
                        onClick={() => setCartOpen(false)}
                        className="text-[15px] font-semibold text-[#F3F4F6] hover:text-[#FF5A1F] line-clamp-1"
                      >
                        {item.name}
                      </Link>
                      <p className="text-[12px] text-[#9CA3AF]">Finish: {item.finish}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId, item.finish)}
                      aria-label={`Remove ${item.name}`}
                      className="text-[#6B7280] hover:text-[#EF4444]"
                    >
                      <MaterialIcon name="delete" size={18} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between mt-2">
                    <div className="flex items-center border border-[#262A34] rounded-[6px] bg-[#181B22] h-8">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.productId, item.finish, item.quantity - 1)}
                        aria-label="Decrease quantity"
                        className="px-2.5 h-full text-[#9CA3AF] hover:text-[#F3F4F6]"
                      >
                        −
                      </button>
                      <span className="px-2 text-[14px] font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.productId, item.finish, item.quantity + 1)}
                        aria-label="Increase quantity"
                        className="px-2.5 h-full text-[#9CA3AF] hover:text-[#F3F4F6]"
                      >
                        +
                      </button>
                    </div>
                    <span className="text-[16px] font-bold text-[#F3F4F6] tabular-nums">
                      {formatBDT(item.price * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {cart.length > 0 && (
          <div className="p-5 border-t border-[#262A34] bg-[#08090B] space-y-3">
            <div className="flex items-center justify-between text-[16px]">
              <span className="text-[#9CA3AF]">Subtotal</span>
              <span className="text-[22px] font-bold text-[#F3F4F6] tabular-nums">
                {formatBDT(subtotal)}
              </span>
            </div>
            <p className="text-[13px] text-[#6B7280]">
              Cash on Delivery, bKash, &amp; Card options available at checkout.
            </p>
            <button
              type="button"
              onClick={() => {
                setCartOpen(false);
                navigate('/checkout');
              }}
              className="w-full h-11 rounded-[6px] bg-[#FF5A1F] hover:bg-[#FFB59E] text-[#121318] font-bold text-[16px] transition-colors duration-120"
            >
              Proceed to Checkout →
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
