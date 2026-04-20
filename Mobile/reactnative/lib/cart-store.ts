import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import * as SecureStore from 'expo-secure-store';
import type { Product } from './products';

export type CartLine = {
  productId: number;
  name: string;
  imageUrl?: string | null;
  unit: string;
  unitPrice: number;
  quantity: number;
};

type CartState = {
  lines: CartLine[];
  add: (product: Product, qty?: number) => void;
  setQuantity: (productId: number, qty: number) => void;
  remove: (productId: number) => void;
  clear: () => void;
  totalQty: () => number;
  subtotal: () => number;
};

const secureStorage = {
  getItem: (name: string) => SecureStore.getItemAsync(name),
  setItem: (name: string, value: string) => SecureStore.setItemAsync(name, value),
  removeItem: (name: string) => SecureStore.deleteItemAsync(name),
};

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      lines: [],
      add: (product, qty = 1) =>
        set((s) => {
          const existing = s.lines.find((l) => l.productId === product.id);
          if (existing) {
            return {
              lines: s.lines.map((l) =>
                l.productId === product.id ? { ...l, quantity: l.quantity + qty } : l
              ),
            };
          }
          return {
            lines: [
              ...s.lines,
              {
                productId: product.id,
                name: product.name,
                imageUrl: product.imageUrl,
                unit: product.unit,
                unitPrice: product.sellingPrice,
                quantity: qty,
              },
            ],
          };
        }),
      setQuantity: (productId, qty) =>
        set((s) => ({
          lines:
            qty <= 0
              ? s.lines.filter((l) => l.productId !== productId)
              : s.lines.map((l) => (l.productId === productId ? { ...l, quantity: qty } : l)),
        })),
      remove: (productId) =>
        set((s) => ({ lines: s.lines.filter((l) => l.productId !== productId) })),
      clear: () => set({ lines: [] }),
      totalQty: () => get().lines.reduce((sum, l) => sum + l.quantity, 0),
      subtotal: () => get().lines.reduce((sum, l) => sum + l.quantity * l.unitPrice, 0),
    }),
    {
      name: 'smartmart.cart',
      storage: createJSONStorage(() => secureStorage),
    }
  )
);
