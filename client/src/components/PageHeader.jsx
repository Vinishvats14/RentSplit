import { CalendarDays, Plus, WalletCards } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

const PageHeader = () => {
  const { pathname } = useLocation();
  const title = pathname === "/expenses"
    ? "All Expenses"
    : pathname === "/house"
      ? "House / Group Details"
      : pathname === "/add-expense"
        ? "Add New Expense"
        : pathname.startsWith("/expense/")
          ? "Expense Details"
          : "Dashboard";
  const currentMonth = new Intl.DateTimeFormat("en", { month: "short", year: "numeric" }).format(new Date());

  return (
    <header className="sticky top-0 z-30 flex min-h-[72px] items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-7 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-indigo-600 text-white lg:hidden">
          <WalletCards size={19} aria-hidden="true" />
        </span>
        <h1 className="truncate text-lg font-semibold text-slate-900 sm:text-xl">{title}</h1>
        {pathname === "/" && (
          <span className="hidden items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-600 sm:flex">
            <CalendarDays size={16} aria-hidden="true" />
            This Month · {currentMonth}
          </span>
        )}
      </div>

      {pathname !== "/add-expense" && pathname !== "/house" && !pathname.startsWith("/expense/") && (
        <Link
          to="/add-expense"
          className="inline-flex shrink-0 items-center gap-2 rounded-md bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 sm:px-4"
        >
          <Plus size={17} aria-hidden="true" />
          <span className="hidden sm:inline">Add Expense</span>
          <span className="sm:hidden">Add</span>
        </Link>
      )}
    </header>
  );
};

export default PageHeader;