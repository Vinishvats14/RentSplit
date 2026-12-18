import { CalendarDays, Eye, Pencil, ReceiptText } from "lucide-react";
import { Link } from "react-router-dom";

const ExpenseCard = ({ expense }) => {
  const paidBy = typeof expense.paidBy === "object" ? expense.paidBy?.name : expense.paidBy;
  const expenseDate = expense.expenseDate || expense.createdAt;
  const dateParts = expenseDate ? String(expenseDate).slice(0, 10).split("-").map(Number) : [];
  const dateValue = dateParts.length === 3 ? new Date(dateParts[0], dateParts[1] - 1, dateParts[2]) : null;
  const formattedDate = dateValue && !Number.isNaN(dateValue.getTime())
    ? new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(dateValue)
    : "Date unavailable";
  const category = expense.category || "other";

  return (
    <article className="flex flex-col gap-4 border-b border-slate-100 px-4 py-4 transition last:border-b-0 hover:bg-slate-50/80 sm:flex-row sm:items-center sm:px-5">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600">
        <ReceiptText size={19} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="truncate text-sm font-semibold text-slate-900">{expense.description}</h3>
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${expense.isSettled ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>
            {expense.isSettled ? "Settled" : "Pending"}
          </span>
        </div>
        <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500">
          <span>{category[0].toUpperCase() + category.slice(1)}</span>
          <span aria-hidden="true">·</span>
          <span>Paid by {paidBy || "Unknown"}</span>
          <span aria-hidden="true">·</span>
          <CalendarDays size={13} aria-hidden="true" />
          <time dateTime={dateValue && !Number.isNaN(dateValue.getTime()) ? dateValue.toISOString() : undefined}>{formattedDate}</time>
        </p>
      </div>
      <div className="flex items-center justify-between gap-3 sm:justify-end">
        <p className="mr-auto text-base font-semibold tabular-nums text-slate-900 sm:mr-3">₹{Number(expense.amount || 0).toLocaleString("en-IN")}</p>
        {expense.receipt && (
          <a href={expense.receipt} target="_blank" rel="noopener noreferrer" aria-label="View receipt" title="View receipt" className="rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900">
            <ReceiptText size={17} aria-hidden="true" />
          </a>
        )}
        <Link
          to={`/expense/${expense._id}`}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-white"
        >
          <Eye size={15} aria-hidden="true" />
          <span className="hidden md:inline">Details</span>
        </Link>
        <Link
          to={`/expenses/${expense._id}/edit`}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-white"
        >
          <Pencil size={15} aria-hidden="true" />
          <span className="hidden md:inline">Edit</span>
        </Link>
      </div>
    </article>
  );
};

export default ExpenseCard;
