import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AdminDashboardData, Order } from '../../types/index.ts';
import { formatBDT } from '../../lib/format.ts';
import { MaterialIcon } from '../../components/ui/MaterialIcon.tsx';
import { ResilientImage } from '../../components/ui/ResilientImage.tsx';

interface OverviewProps {
  data: AdminDashboardData;
  onSelectOrder: (order: Order) => void;
  onNavigateTab: (tab: string) => void;
}

const CHART_TOOLTIP_STYLE = {
  backgroundColor: '#181B22',
  borderColor: '#262A34',
  borderRadius: '8px',
  color: '#F3F4F6',
  fontSize: '13px',
};

export const AdminOverview: React.FC<OverviewProps> = ({
  data,
  onSelectOrder,
  onNavigateTab,
}) => {
  const { kpis } = data;
  const kpiCards = [
    {
      label: 'Total Revenue',
      value: formatBDT(kpis.totalRevenue),
      growth: kpis.revenueGrowth,
      icon: 'payments',
      sub: 'vs last month',
      accent: 'text-[#FF5A1F]',
    },
    {
      label: 'Total Orders',
      value: kpis.totalOrders.toLocaleString(),
      growth: kpis.ordersGrowth,
      icon: 'receipt_long',
      sub: 'verified orders',
      accent: 'text-[#3EB4FD]',
    },
    {
      label: 'Total Products',
      value: kpis.totalProducts.toLocaleString(),
      growth: kpis.productsGrowth,
      icon: 'inventory_2',
      sub: 'active SKUs',
      accent: 'text-[#E3E1E9]',
    },
    {
      label: 'Customers',
      value: kpis.totalCustomers.toLocaleString(),
      growth: kpis.customersGrowth,
      icon: 'group',
      sub: 'registered accounts',
      accent: 'text-[#22C55E]',
    },
    {
      label: 'Pending Orders',
      value: kpis.pendingOrders.toLocaleString(),
      growth: kpis.pendingGrowth,
      icon: 'local_shipping',
      sub: 'needs dispatch',
      accent: 'text-[#F59E0B]',
    },
    {
      label: 'Low Stock',
      value: kpis.lowStockCount.toLocaleString(),
      growth: kpis.lowStockGrowth,
      icon: 'warning',
      sub: 'restock alert',
      accent: 'text-[#EF4444]',
    },
  ];

  const statusBadgeClass = (status: string) => {
    if (status === 'Delivered') return 'bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/30';
    if (status === 'Shipped' || status === 'Processing')
      return 'bg-[#3EB4FD]/15 text-[#3EB4FD] border-[#3EB4FD]/30';
    if (status === 'Cancelled' || status === 'Returned')
      return 'bg-[#EF4444]/15 text-[#EF4444] border-[#EF4444]/30';
    return 'bg-[#F59E0B]/15 text-[#F59E0B] border-[#F59E0B]/30';
  };

  return (
    <div className="space-y-6">
      {/* 6 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpiCards.map((card) => {
          const positive = card.growth >= 0;
          return (
            <div
              key={card.label}
              className="p-4 rounded-[8px] bg-[#13151A] border border-[#262A34] flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between">
                <span className="font-headline-ops text-[11px] uppercase tracking-[0.8px] text-[#9CA3AF]">
                  {card.label}
                </span>
                <MaterialIcon name={card.icon} size={18} className={card.accent} />
              </div>
              <div className="text-[26px] font-bold text-[#F3F4F6] tabular-nums leading-none">
                {card.value}
              </div>
              <div className="flex items-center justify-between text-[12px] tabular-nums">
                <span className={positive ? 'text-[#22C55E]' : 'text-[#F59E0B]'}>
                  {positive ? '+' : ''}
                  {card.growth}%
                </span>
                <span className="text-[#6B7280]">{card.sub}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Row 1: Revenue Overview + Order Statistics Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 p-5 rounded-[8px] bg-[#13151A] border border-[#262A34]">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-headline-ops text-[16px] text-[#F3F4F6]">Revenue Overview</h2>
              <p className="text-[13px] text-[#9CA3AF]">Last 7 months verified BDT revenue</p>
            </div>
            <span className="font-headline-ops text-[11px] text-[#FF5A1F] tracking-[0.8px]">
              BDT (৳)
            </span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.revenueOverview}>
                <defs>
                  <linearGradient id="flakoRevGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#FF5A1F" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#FF5A1F" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#262A34" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" stroke="#6B7280" fontSize={12} />
                <YAxis stroke="#6B7280" fontSize={12} tickFormatter={(v) => `৳${Math.round(v / 1000)}k`} />
                <Tooltip
                  contentStyle={CHART_TOOLTIP_STYLE}
                  formatter={(val: unknown) => [formatBDT(Number(val)), 'Revenue']}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#FF5A1F"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#flakoRevGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 p-5 rounded-[8px] bg-[#13151A] border border-[#262A34] flex flex-col justify-between">
          <div>
            <h2 className="font-headline-ops text-[16px] text-[#F3F4F6]">Order Statistics</h2>
            <p className="text-[13px] text-[#9CA3AF]">Fulfillment distribution</p>
          </div>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.orderStatistics}
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={78}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {data.orderStatistics.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-1.5 pt-2 border-t border-[#262A34]">
            {data.orderStatistics.map((s) => (
              <div key={s.name} className="flex items-center justify-between text-[13px] tabular-nums">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                  <span className="text-[#E3E1E9]">{s.name}</span>
                </div>
                <span className="font-semibold text-[#F3F4F6]">{s.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Charts Row 2: Monthly Sales by Category + Customer Growth */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 p-5 rounded-[8px] bg-[#13151A] border border-[#262A34]">
          <div className="mb-4">
            <h2 className="font-headline-ops text-[16px] text-[#F3F4F6]">Monthly Sales</h2>
            <p className="text-[13px] text-[#9CA3AF]">Units sold by hardware category</p>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.monthlySalesByCategory}>
                <CartesianGrid stroke="#262A34" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="category" stroke="#6B7280" fontSize={11} />
                <YAxis stroke="#6B7280" fontSize={12} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Bar dataKey="units" fill="#3EB4FD" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-6 p-5 rounded-[8px] bg-[#13151A] border border-[#262A34]">
          <div className="mb-4">
            <h2 className="font-headline-ops text-[16px] text-[#F3F4F6]">Customer Growth</h2>
            <p className="text-[13px] text-[#9CA3AF]">Cumulative registered players (7 months)</p>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.customerGrowth}>
                <CartesianGrid stroke="#262A34" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" stroke="#6B7280" fontSize={12} />
                <YAxis stroke="#6B7280" fontSize={12} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Area
                  type="monotone"
                  dataKey="customers"
                  stroke="#22C55E"
                  strokeWidth={2}
                  fill="#22C55E"
                  fillOpacity={0.18}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Orders Table */}
      <div className="rounded-[8px] bg-[#13151A] border border-[#262A34] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#262A34] flex items-center justify-between">
          <h2 className="font-headline-ops text-[16px] text-[#F3F4F6]">Recent Orders</h2>
          <button
            type="button"
            onClick={() => onNavigateTab('orders')}
            className="text-[13px] text-[#FF5A1F] hover:text-[#FFB59E] font-semibold"
          >
            View All Orders →
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[14px]">
            <thead className="bg-[#08090B] border-b border-[#262A34] text-[#9CA3AF] font-headline-ops text-[11px] uppercase tracking-[0.8px]">
              <tr>
                <th className="px-4 py-3">Order ID</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#262A34]/70">
              {data.recentOrders.map((order) => (
                <tr key={order.id} className="hover:bg-[#181B22] transition-colors">
                  <td className="px-4 py-3 font-semibold text-[#F3F4F6] tabular-nums whitespace-nowrap">
                    {order.orderCode}
                  </td>
                  <td className="px-4 py-3 text-[#E3E1E9] whitespace-nowrap">
                    {order.customerName}
                  </td>
                  <td className="px-4 py-3 text-[#9CA3AF] max-w-[220px] truncate">
                    {order.items[0]?.productName}
                    {order.items.length > 1 ? ` +${order.items.length - 1}` : ''}
                  </td>
                  <td className="px-4 py-3 text-[#9CA3AF] tabular-nums whitespace-nowrap">
                    {order.createdAt.slice(0, 10)}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-[#F3F4F6] tabular-nums whitespace-nowrap">
                    {formatBDT(order.total)}
                  </td>
                  <td className="px-4 py-3 text-[#E3E1E9] whitespace-nowrap">{order.paymentStatus}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span
                      className={`px-2.5 py-0.5 rounded-full border text-[12px] font-semibold ${statusBadgeClass(
                        order.status
                      )}`}
                    >
                      {order.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => onSelectOrder(order)}
                      className="text-[#FFB59E] hover:text-[#FF5A1F] font-semibold text-[13px]"
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom Operational Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Best Selling Products */}
        <div className="p-5 rounded-[8px] bg-[#13151A] border border-[#262A34] space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-headline-ops text-[15px] text-[#F3F4F6]">Best Selling Products</h3>
            <button
              type="button"
              onClick={() => onNavigateTab('products')}
              className="text-[12px] text-[#FF5A1F]"
            >
              Manage
            </button>
          </div>
          <div className="space-y-3">
            {data.bestSellingProducts.map((p) => (
              <div key={p.id} className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-[6px] bg-[#0C0D10] border border-[#262A34] overflow-hidden shrink-0">
                  <ResilientImage src={p.image} alt={p.name} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[14px] font-semibold text-[#F3F4F6] truncate">{p.name}</p>
                  <p className="text-[12px] text-[#9CA3AF] tabular-nums">
                    {p.unitsSold} units · Stock {p.stock}
                  </p>
                </div>
                <span className="text-[14px] font-bold text-[#F3F4F6] tabular-nums">
                  {formatBDT(p.revenue)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Low Stock Alerts & Recent Customers */}
        <div className="p-5 rounded-[8px] bg-[#13151A] border border-[#262A34] space-y-5">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-headline-ops text-[15px] text-[#F3F4F6]">Low Stock Alerts</h3>
              <button
                type="button"
                onClick={() => onNavigateTab('inventory')}
                className="text-[12px] text-[#FF5A1F]"
              >
                Restock
              </button>
            </div>
            {data.lowStockAlerts.length === 0 ? (
              <p className="text-[13px] text-[#22C55E]">All SKUs above safety threshold.</p>
            ) : (
              <div className="space-y-2">
                {data.lowStockAlerts.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between p-2.5 rounded-[6px] bg-[#EF4444]/10 border border-[#EF4444]/30 text-[13px]"
                  >
                    <span className="text-[#F3F4F6] font-medium truncate pr-2">{p.name}</span>
                    <span className="text-[#EF4444] font-bold tabular-nums shrink-0">
                      {p.stock} left
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-[#262A34]">
            <h3 className="font-headline-ops text-[15px] text-[#F3F4F6] mb-3">Recent Customers</h3>
            <div className="space-y-2.5">
              {data.recentCustomers.slice(0, 4).map((c) => (
                <div key={c.id} className="flex items-center justify-between text-[13px]">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#F3F4F6] truncate">{c.name}</p>
                    <p className="text-[#6B7280] text-[12px]">{c.district}</p>
                  </div>
                  <span className="text-[#E3E1E9] font-semibold tabular-nums">
                    {formatBDT(c.totalSpent)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Latest Notifications & Recent Activities */}
        <div className="p-5 rounded-[8px] bg-[#13151A] border border-[#262A34] space-y-5">
          <div>
            <h3 className="font-headline-ops text-[15px] text-[#F3F4F6] mb-3">Latest Notifications</h3>
            <div className="space-y-2.5">
              {data.notifications.slice(0, 4).map((n) => (
                <div key={n.id} className="text-[13px] pb-2 border-b border-[#262A34]/60 last:border-b-0">
                  <p className="font-semibold text-[#E3E1E9]">{n.title}</p>
                  <p className="text-[#9CA3AF] text-[12px]">{n.detail}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-[#262A34]">
            <h3 className="font-headline-ops text-[15px] text-[#F3F4F6] mb-3">Recent Activities</h3>
            <div className="space-y-2">
              {data.activities.slice(0, 4).map((a) => (
                <div key={a.id} className="text-[12px] text-[#9CA3AF]">
                  <span className="text-[#F3F4F6] font-semibold">{a.actor}</span> {a.action}:{' '}
                  <span className="text-[#FFB59E]">{a.target}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
