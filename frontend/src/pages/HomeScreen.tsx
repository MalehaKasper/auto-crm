import { useNavigate } from "react-router-dom";
import {
  ClipboardList, CalendarCheck, FileText, Users, Wallet,
  Package, Wrench, ShoppingCart, Clock, TrendingDown, PieChart,
  Car, Settings, type LucideIcon,
} from "lucide-react";
import { useDashboardStats, type DashboardStats } from "../api/dashboard";

interface CardDef {
  id: keyof DashboardStats;
  label: string;
  icon: LucideIcon;
  href: string;
  statLabel: (stats: DashboardStats) => string;
}

const CARDS: CardDef[] = [
  {
    id: "work_orders",
    label: "Наряди",
    icon: ClipboardList,
    href: "/work-orders",
    statLabel: (s) => s.work_orders ? `${s.work_orders.active} активних` : "",
  },
  {
    id: "incoming_bookings",
    label: "Вхідні заявки",
    icon: CalendarCheck,
    href: "/incoming-bookings",
    statLabel: (s) => s.incoming_bookings ? `${s.incoming_bookings.pending} очікують` : "",
  },
  {
    id: "invoices",
    label: "Рахунки",
    icon: FileText,
    href: "/invoices",
    statLabel: (s) => s.invoices ? `${s.invoices.awaiting_payment} до оплати` : "",
  },
  {
    id: "cash",
    label: "Каса",
    icon: Wallet,
    href: "/cash",
    statLabel: (s) => s.cash ? (s.cash.session_open ? "Сесія відкрита" : "Сесія закрита") : "",
  },
  {
    id: "inventory",
    label: "Склад",
    icon: Package,
    href: "/inventory",
    statLabel: (s) => s.inventory ? (s.inventory.low_stock_count > 0 ? `${s.inventory.low_stock_count} нема в наявності` : "Все в наявності") : "",
  },
  {
    id: "catalog",
    label: "Каталог авто",
    icon: Car,
    href: "/catalog",
    statLabel: (s) => s.catalog ? `${s.catalog.available} доступних` : "",
  },
];

const STATIC_CARDS = [
  { label: "Клієнти", icon: Users, href: "/clients" },
  { label: "Запчастини", icon: Wrench, href: "/parts" },
  { label: "Закупівлі", icon: ShoppingCart, href: "/purchase-orders" },
  { label: "Табель", icon: Clock, href: "/timesheet" },
  { label: "Витрати", icon: TrendingDown, href: "/expenses" },
  { label: "Звіти", icon: PieChart, href: "/reports" },
  { label: "Налаштування", icon: Settings, href: "/settings/company" },
];

function StatCard({
  label,
  icon: Icon,
  href,
  stat,
  loading,
}: {
  label: string;
  icon: LucideIcon;
  href: string;
  stat?: string;
  loading?: boolean;
}) {
  const navigate = useNavigate();
  return (
    <button
      onClick={() => navigate(href)}
      className="bg-white rounded-2xl border border-slate-200 p-6 text-left hover:shadow-md hover:border-blue-200 transition-all duration-150 group"
    >
      <div className="flex items-start justify-between mb-4">
        <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center group-hover:bg-blue-100 transition-colors">
          <Icon className="w-5 h-5 text-blue-600" />
        </div>
      </div>
      <div className="font-semibold text-slate-900 text-base">{label}</div>
      {loading ? (
        <div className="mt-1 h-4 w-24 bg-slate-100 rounded animate-pulse" />
      ) : stat ? (
        <div className="mt-1 text-sm text-slate-500">{stat}</div>
      ) : (
        <div className="mt-1 h-4" />
      )}
    </button>
  );
}

export function HomeScreen() {
  const { data: stats, isLoading } = useDashboardStats();

  const statCards = CARDS.filter((c) => !stats || stats[c.id] !== null);

  const isEmpty = stats && statCards.length === 0 && STATIC_CARDS.length === 0;

  return (
    <div className="max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Головна</h1>

      {isEmpty ? (
        <div className="text-center py-20 text-slate-400">
          Зверніться до адміністратора для отримання доступу
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {CARDS.map((card) => {
            if (stats && stats[card.id] === null) return null;
            return (
              <StatCard
                key={card.id}
                label={card.label}
                icon={card.icon}
                href={card.href}
                stat={stats ? card.statLabel(stats) : undefined}
                loading={isLoading}
              />
            );
          })}
          {STATIC_CARDS.map((card) => (
            <StatCard
              key={card.href}
              label={card.label}
              icon={card.icon}
              href={card.href}
            />
          ))}
        </div>
      )}
    </div>
  );
}
