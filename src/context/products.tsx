import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { Alert } from "react-native";
import { products as PRODUCTS, type Product } from "../data/products";
import {
  DEFAULT_PROFILE,
  type CartItem,
  type Order,
  type OrderStatus,
  type UserProfile,
} from "../data/orders";
import { ApiError, errorMessage } from "../services/api";
import { cartApi } from "../services/cartApi";
import { getDeviceUserId } from "../services/device";
import { ordersApi, type PlaceOrderInput } from "../services/ordersApi";
import { profileApi } from "../services/profileApi";
import { stateApi } from "../services/stateApi";
import { wishlistApi } from "../services/wishlistApi";

export type { CartItem, Order, OrderStatus, UserProfile };

export type SyncStatus = "loading" | "ready" | "error";

type ProductsValue = {
  products: Product[];
  isWishlisted: (id: string) => boolean;
  toggleWishlist: (id: string) => void;
  cart: CartItem[];
  isInCart: (id: string) => boolean;
  addToCart: (id: string) => void;
  incrementQuantity: (id: string) => void;
  decrementQuantity: (id: string) => void;
  removeFromCart: (id: string) => void;
  clearCart: () => void;
  orders: Order[];
  placeOrder: (input: PlaceOrderInput) => Promise<Order>;
  profile: UserProfile;
  updateProfile: (profile: UserProfile) => Promise<UserProfile>;
  userId: string | null;
  status: SyncStatus;
  error: string | null;
  reload: () => Promise<void>;
};

const ProductsContext = createContext<ProductsValue | null>(null);

async function loadAppState() {
  const id = await getDeviceUserId();
  const state = await stateApi.load(id);
  return { id, state };
}

let lastSyncAlertAt = 0;

function reportSyncError(what: string, syncError: unknown) {
  const now = Date.now();
  if (now - lastSyncAlertAt < 8000) return;
  lastSyncAlertAt = now;
  Alert.alert("Not saved", `Your ${what} could not be saved to the cloud. ${errorMessage(syncError)}`);
}

function createSyncQueue<T>(save: (value: T) => Promise<unknown>, onError: (error: unknown) => void) {
  let pending: { value: T } | null = null;
  let running = false;
  let synced = "";

  const run = async () => {
    if (running) return;
    running = true;
    while (pending) {
      const { value } = pending;
      pending = null;
      const key = JSON.stringify(value);
      if (key === synced) continue;
      try {
        await save(value);
        synced = key;
      } catch (error) {
        onError(error);
      }
    }
    running = false;
  };

  return {
    push(value: T) {
      pending = { value };
      void run();
    },
    markSynced(value: T) {
      pending = null;
      synced = JSON.stringify(value);
    },
  };
}

export function ProductsProvider({ children }: { children: ReactNode }) {
  const [products] = useState<Product[]>(PRODUCTS);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [userId, setUserId] = useState<string | null>(null);
  const [status, setStatus] = useState<SyncStatus>("loading");
  const [error, setError] = useState<string | null>(null);

  const [cartQueue] = useState(() =>
    createSyncQueue<{ userId: string; items: CartItem[] }>(
      ({ userId: id, items }) => cartApi.save(id, items),
      (syncError) => reportSyncError("cart", syncError),
    ),
  );
  const [wishlistQueue] = useState(() =>
    createSyncQueue<{ userId: string; productIds: string[] }>(
      ({ userId: id, productIds }) => wishlistApi.save(id, productIds),
      (syncError) => reportSyncError("wishlist", syncError),
    ),
  );

  const fetchState = useCallback(
    () =>
      loadAppState().then(
        ({ id, state }) => {
          cartQueue.markSynced({ userId: id, items: state.cart });
          wishlistQueue.markSynced({ userId: id, productIds: state.wishlist });
          setUserId(id);
          setProfile(state.profile);
          setCart(state.cart);
          setWishlist(state.wishlist);
          setOrders(state.orders);
          setStatus("ready");
        },
        (loadError) => {
          setError(errorMessage(loadError));
          setStatus("error");
        },
      ),
    [cartQueue, wishlistQueue],
  );

  useEffect(() => {
    fetchState();
  }, [fetchState]);

  const reload = useCallback(() => {
    setStatus("loading");
    setError(null);
    return fetchState();
  }, [fetchState]);

  useEffect(() => {
    if (status === "ready" && userId) cartQueue.push({ userId, items: cart });
  }, [cart, status, userId, cartQueue]);

  useEffect(() => {
    if (status === "ready" && userId) wishlistQueue.push({ userId, productIds: wishlist });
  }, [wishlist, status, userId, wishlistQueue]);

  const requireUser = () => {
    if (userId) return userId;
    throw new ApiError(
      0,
      status === "error" && error
        ? error
        : "Still connecting to the server. Please try again in a moment.",
    );
  };

  const addToCart = (id: string) => {
    setCart((prev) =>
      prev.some((item) => item.id === id)
        ? prev.map((item) =>
            item.id === id ? { ...item, quantity: Math.min(99, item.quantity + 1) } : item,
          )
        : [...prev, { id, quantity: 1 }],
    );
  };
  const incrementQuantity = (id: string) => {
    setCart((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, quantity: Math.min(99, item.quantity + 1) } : item,
      ),
    );
  };
  const decrementQuantity = (id: string) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.id === id ? { ...item, quantity: item.quantity - 1 } : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };
  const removeFromCart = (id: string) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };
  const clearCart = () => {
    setCart([]);
  };

  const placeOrder = async (input: PlaceOrderInput) => {
    const id = requireUser();
    const order = await ordersApi.place(id, input);
    setOrders((prev) => [order, ...prev]);
    setCart([]);
    return order;
  };

  const updateProfile = async (nextProfile: UserProfile) => {
    const id = requireUser();
    const saved = await profileApi.save(id, {
      name: nextProfile.name.trim(),
      email: nextProfile.email.trim(),
    });
    setProfile(saved);
    return saved;
  };

  const value: ProductsValue = {
    products,
    isWishlisted: (id) => wishlist.includes(id),
    toggleWishlist: (id) =>
      setWishlist((w) =>
        w.includes(id) ? w.filter((x) => x !== id) : [...w, id],
      ),
    cart,
    isInCart: (id) => cart.some((item) => item.id === id),
    addToCart,
    incrementQuantity,
    decrementQuantity,
    removeFromCart,
    clearCart,
    orders,
    placeOrder,
    profile,
    updateProfile,
    userId,
    status,
    error,
    reload,
  };

  return (
    <ProductsContext.Provider value={value}>
      {children}
    </ProductsContext.Provider>
  );
}

export function useProducts() {
  const value = useContext(ProductsContext);
  if (!value)
    throw new Error("useProducts() must be used inside <ProductsProvider>");
  return value;
}

export default ProductsProvider;
