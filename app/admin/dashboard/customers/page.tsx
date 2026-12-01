"use client";

import { useEffect, useMemo, useState } from "react";
import { Users, Mail, Phone, MapPin, Search } from "lucide-react";

interface OrderRecord {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  grandTotal: number | string;
  createdAt: string;
  shippingAddress?: {
    city: string;
    state: string;
  };
}

export default function AdminCustomersPage() {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch("/api/admin/orders")
      .then((r) => r.json())
      .then((d) => {
        if (d.success) setOrders(d.orders || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const buyers = useMemo(() => {
    const map = new Map<
      string,
      {
        name: string;
        email: string;
        phone: string;
        location: string;
        ordersCount: number;
        lifetimeSpend: number;
        lastOrderDate: string;
      }
    >();

    for (const o of orders) {
      const key = o.customerEmail.toLowerCase().trim();
      const existing = map.get(key);
      const loc = o.shippingAddress
        ? `${o.shippingAddress.city}, ${o.shippingAddress.state}`
        : "United States";

      if (existing) {
        existing.ordersCount += 1;
        existing.lifetimeSpend += Number(o.grandTotal);
      } else {
        map.set(key, {
          name: o.customerName,
          email: o.customerEmail,
          phone: o.customerPhone || "—",
          location: loc,
          ordersCount: 1,
          lifetimeSpend: Number(o.grandTotal),
          lastOrderDate: o.createdAt,
        });
      }
    }

    return Array.from(map.values()).filter(
      (b) =>
        !search.trim() ||
        b.name.toLowerCase().includes(search.toLowerCase()) ||
        b.email.toLowerCase().includes(search.toLowerCase())
    );
  }, [orders, search]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-[#b52e32]">
          Guest Checkout Directory
        </p>
        <h1 className="text-2xl font-extrabold font-heading text-[#101418]">
          Customers & Lifetime Spend
        </h1>
        <p className="text-xs text-zinc-500 mt-0.5">
          Aggregated automatically from guest checkout orders (no customer account login required).
        </p>
      </div>

      <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs">
        <div className="mb-5 max-w-sm relative">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            aria-label="Search customers"
            placeholder="Search buyer name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-zinc-200 bg-[#f7f8fa] pl-9 pr-3.5 py-2 text-xs text-[#101418] outline-none focus:bg-white focus:border-[#101418]"
          />
        </div>

        {loading ? (
          <p className="py-12 text-center text-xs text-zinc-500">Loading customers...</p>
        ) : buyers.length === 0 ? (
          <div className="py-12 text-center">
            <Users size={36} className="mx-auto text-zinc-300" />
            <p className="mt-2 text-xs text-zinc-500">No guest orders placed yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-200 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  <th className="pb-3 pr-4">Customer</th>
                  <th className="pb-3 pr-4">Contact</th>
                  <th className="pb-3 pr-4">Location</th>
                  <th className="pb-3 pr-4">Orders</th>
                  <th className="pb-3 pr-4">Lifetime Spend</th>
                  <th className="pb-3 text-right">Last Order</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {buyers.map((b) => (
                  <tr key={b.email} className="hover:bg-[#f8f9fa] transition">
                    <td className="py-3.5 pr-4 font-bold text-[#101418]">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#101418] text-[11px] font-extrabold text-white">
                          {b.name.charAt(0).toUpperCase()}
                        </div>
                        <span>{b.name}</span>
                      </div>
                    </td>
                    <td className="py-3.5 pr-4 space-y-0.5 text-zinc-600">
                      <div className="flex items-center gap-1.5">
                        <Mail size={12} className="text-[#b52e32]" /> {b.email}
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                        <Phone size={11} /> {b.phone}
                      </div>
                    </td>
                    <td className="py-3.5 pr-4 text-zinc-600">
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={12} className="text-zinc-400" /> {b.location}
                      </span>
                    </td>
                    <td className="py-3.5 pr-4 font-bold text-[#101418]">{b.ordersCount}</td>
                    <td className="py-3.5 pr-4 font-extrabold text-[#b52e32]">
                      ${b.lifetimeSpend.toFixed(2)}
                    </td>
                    <td className="py-3.5 text-right text-zinc-500">
                      {new Date(b.lastOrderDate).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
