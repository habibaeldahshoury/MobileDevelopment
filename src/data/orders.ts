export type OrderStatus = "Delivered" | "Processing" | "Cancelled";

export type OrderItem = { name: string; quantity: number };

export type OrderRecord = {
  id: string;
  createdAt: string;
  status: OrderStatus;
  items: OrderItem[];
  total: string;
  address: string;
  paymentMethod: string;
};

export type Order = OrderRecord & { date: string };

export type CartItem = { id: string; quantity: number };

export type UserProfile = { name: string; email: string };

export const DEFAULT_PROFILE: UserProfile = {
  name: "Tasneem",
  email: "tasneem@gmail.com",
};

export const SEED_ORDERS: OrderRecord[] = [
  {
    id: "333",
    createdAt: "2026-10-27T10:00:00.000Z",
    status: "Delivered",
    items: [
      { name: "T-shirt", quantity: 1 },
      { name: "Orbit Bluetooth Speaker", quantity: 1 },
    ],
    total: "350 EGP",
    address: "Cairo, Obour, Egypt",
    paymentMethod: "VISA",
  },
  {
    id: "535",
    createdAt: "2026-10-26T10:00:00.000Z",
    status: "Processing",
    items: [{ name: "Black Skirt", quantity: 1 }],
    total: "200 EGP",
    address: "Cairo, Obour, Egypt",
    paymentMethod: "Cash on Delivery",
  },
  {
    id: "552",
    createdAt: "2026-10-23T10:00:00.000Z",
    status: "Delivered",
    items: [{ name: "White Skirt", quantity: 1 }],
    total: "400 EGP",
    address: "Giza, Egypt",
    paymentMethod: "InstaPay",
  },
  {
    id: "889",
    createdAt: "2026-10-22T10:00:00.000Z",
    status: "Cancelled",
    items: [{ name: "Pink Dress", quantity: 1 }],
    total: "1699 EGP",
    address: "Madinaty, Egypt",
    paymentMethod: "Vodafone Cash",
  },
  {
    id: "529",
    createdAt: "2026-10-20T10:00:00.000Z",
    status: "Cancelled",
    items: [{ name: "Black Dress", quantity: 1 }],
    total: "1500 EGP",
    address: "Alexandria, Egypt",
    paymentMethod: "VISA",
  },
  {
    id: "520",
    createdAt: "2026-09-26T10:00:00.000Z",
    status: "Cancelled",
    items: [{ name: "Black Dress", quantity: 1 }],
    total: "1500 EGP",
    address: "Alexandria, Egypt",
    paymentMethod: "VISA",
  },
];
