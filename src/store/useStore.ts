import { create } from 'zustand';
import type { CartItem, Product, UserProfile } from '../types/index.ts';

export interface ToastMessage {
  id: string;
  title: string;
  variant: 'success' | 'error' | 'info';
}

const CART_STORAGE_KEY = 'flako_univers_cart_v1';
const WISHLIST_STORAGE_KEY = 'flako_univers_wishlist_v1';

function readLocalJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocalJson<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

interface FlakoStore {
  cart: CartItem[];
  wishlist: number[];
  cartOpen: boolean;
  quickViewProduct: Product | null;
  toasts: ToastMessage[];

  // In-memory auth tokens (never stored in localStorage/sessionStorage)
  customerToken: string | null;
  customerUser: UserProfile | null;
  adminToken: string | null;
  adminUser: UserProfile | null;

  setCartOpen: (open: boolean) => void;
  setQuickViewProduct: (product: Product | null) => void;
  addToast: (title: string, variant?: ToastMessage['variant']) => void;
  removeToast: (id: string) => void;

  addToCart: (product: Product, finish?: string, quantity?: number, openDrawer?: boolean) => void;
  updateCartQuantity: (productId: number, finish: string, quantity: number) => void;
  removeFromCart: (productId: number, finish: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: number, productName?: string) => void;

  setCustomerSession: (token: string, user: UserProfile, serverCart?: CartItem[], serverWishlist?: number[]) => void;
  clearCustomerSession: () => void;
  setAdminSession: (token: string, user: UserProfile) => void;
  clearAdminSession: () => void;
}

async function syncCustomerState(token: string | null, cart: CartItem[], wishlist: number[]) {
  if (!token) return;
  try {
    await fetch('/api/auth/sync', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ cart, wishlist }),
    });
  } catch {
    // Best-effort DB sync
  }
}

export const useFlakoStore = create<FlakoStore>((set, get) => ({
  cart: readLocalJson<CartItem[]>(CART_STORAGE_KEY, []),
  wishlist: readLocalJson<number[]>(WISHLIST_STORAGE_KEY, []),
  cartOpen: false,
  quickViewProduct: null,
  toasts: [],
  customerToken: null,
  customerUser: null,
  adminToken: null,
  adminUser: null,

  setCartOpen: (open) => set({ cartOpen: open }),
  setQuickViewProduct: (product) => set({ quickViewProduct: product }),

  addToast: (title, variant = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((s) => ({ toasts: [...s.toasts, { id, title, variant }] }));
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 3200);
  },
  removeToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  addToCart: (product, finish, quantity = 1, openDrawer = true) => {
    if (product.stock <= 0) {
      get().addToast(`${product.name} is currently out of stock.`, 'error');
      return;
    }
    const chosenFinish = finish || product.finishes[0] || 'Standard';
    const currentCart = get().cart;
    const idx = currentCart.findIndex(
      (i) => i.productId === product.id && i.finish === chosenFinish
    );
    let nextCart: CartItem[];
    if (idx > -1) {
      nextCart = currentCart.map((item, i) =>
        i === idx
          ? { ...item, quantity: Math.min(product.stock, item.quantity + quantity) }
          : item
      );
    } else {
      nextCart = [
        ...currentCart,
        {
          productId: product.id,
          slug: product.slug,
          sku: product.sku,
          name: product.name,
          price: product.price,
          oldPrice: product.oldPrice,
          image: product.images[0] || '',
          finish: chosenFinish,
          quantity: Math.min(product.stock, quantity),
          stock: product.stock,
        },
      ];
    }
    writeLocalJson(CART_STORAGE_KEY, nextCart);
    set({ cart: nextCart, cartOpen: openDrawer });
    syncCustomerState(get().customerToken, nextCart, get().wishlist);
    get().addToast(`Added ${product.name} to cart`, 'success');
  },

  updateCartQuantity: (productId, finish, quantity) => {
    const nextCart =
      quantity <= 0
        ? get().cart.filter((i) => !(i.productId === productId && i.finish === finish))
        : get().cart.map((i) =>
            i.productId === productId && i.finish === finish
              ? { ...i, quantity: Math.min(i.stock, Math.max(1, quantity)) }
              : i
          );
    writeLocalJson(CART_STORAGE_KEY, nextCart);
    set({ cart: nextCart });
    syncCustomerState(get().customerToken, nextCart, get().wishlist);
  },

  removeFromCart: (productId, finish) => {
    const nextCart = get().cart.filter(
      (i) => !(i.productId === productId && i.finish === finish)
    );
    writeLocalJson(CART_STORAGE_KEY, nextCart);
    set({ cart: nextCart });
    syncCustomerState(get().customerToken, nextCart, get().wishlist);
  },

  clearCart: () => {
    writeLocalJson(CART_STORAGE_KEY, []);
    set({ cart: [] });
    syncCustomerState(get().customerToken, [], get().wishlist);
  },

  toggleWishlist: (productId, productName) => {
    const prev = get().wishlist;
    const exists = prev.includes(productId);
    const next = exists ? prev.filter((id) => id !== productId) : [...prev, productId];
    writeLocalJson(WISHLIST_STORAGE_KEY, next);
    set({ wishlist: next });
    syncCustomerState(get().customerToken, get().cart, next);
    get().addToast(
      exists
        ? `Removed ${productName || 'item'} from wishlist`
        : `Saved ${productName || 'item'} to wishlist`,
      'info'
    );
  },

  setCustomerSession: (token, user, serverCart, serverWishlist) => {
    const mergedCart = serverCart && serverCart.length > 0 ? serverCart : get().cart;
    const mergedWishlist = Array.from(
      new Set([...(serverWishlist || []), ...get().wishlist])
    );
    writeLocalJson(CART_STORAGE_KEY, mergedCart);
    writeLocalJson(WISHLIST_STORAGE_KEY, mergedWishlist);
    set({
      customerToken: token,
      customerUser: user,
      cart: mergedCart,
      wishlist: mergedWishlist,
    });
    syncCustomerState(token, mergedCart, mergedWishlist);
  },

  clearCustomerSession: () => set({ customerToken: null, customerUser: null }),

  setAdminSession: (token, user) => set({ adminToken: token, adminUser: user }),
  clearAdminSession: () => set({ adminToken: null, adminUser: null }),
}));
