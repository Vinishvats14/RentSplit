import { useState, useEffect } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { CalendarDays, Check, ChevronLeft, FileText, Pencil, ReceiptText, Trash2, Users } from "lucide-react";
import { getExpenseById, deleteExpense, settleExpense } from "../api";
import Loader from "../components/Loader";

const formatCurrency = (amount) => `₹${Number(amount || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

const formatExpenseDate = (value) => {
  if (!value) return "Date unavailable";
  const [year, month, day] = String(value).slice(0, 10).split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : new Intl.DateTimeFormat("en", { month: "long", day: "numeric", year: "numeric" }).format(date);
};

const ExpenseDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [expense, setExpense] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState("");

  const goBack = () => {
    if (location.key !== "default") {
      navigate(-1);
      return;
    }
    navigate("/expenses");
  };

  useEffect(() => {
    const fetchExpense = async () => {
      try {
        const res = await getExpenseById(id);
        setExpense(res.data);
      } catch (err) {
        console.error("Failed to fetch expense:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchExpense();
  }, [id]);

  const handleSettle = async () => {
    setActionLoading(true);
    setActionError("");
    try {
      await settleExpense(id);
      setExpense((current) => ({ ...current, isSettled: true, settledOn: new Date().toISOString() }));
    } catch (err) {
      console.error("Error settling expense:", err);
      setActionError(err.response?.data?.message || "Could not update the settlement status.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Are you sure you want to delete this expense?")) return;
    setActionLoading(true);
    setActionError("");
    try {
      await deleteExpense(id);
      navigate("/expenses");
    } catch (err) {
      console.error("Error deleting expense:", err);
      setActionError(err.response?.data?.message || "Could not delete this expense.");
      setActionLoading(false);
    }
  };

  if (loading) return <Loader />;

  if (!expense) {
    return (
      <div className="mx-auto max-w-3xl p-6 text-center">
        <p className="text-sm text-slate-600">Expense not found.</p>
        <button type="button" onClick={goBack} className="mt-3 inline-flex text-sm font-medium text-indigo-700 hover:text-indigo-900">Back</button>
      </div>
    );
  }

  const splitRows = expense.splitType === "custom" && expense.customSplit?.length
    ? expense.customSplit.map((share) => ({
      id: share.user?._id || share.user,
      name: share.user?.name || "House member",
      amount: share.amount,
    }))
    : (expense.splitBetween || []).map((member, index, members) => ({
      id: member._id || member || index,
      name: member.name || "House member",
      amount: Number(expense.amount || 0) / (members.length || 1),
    }));
  const expenseDate = expense.expenseDate || expense.createdAt;
  const receiptIsPdf = expense.receipt?.toLowerCase().includes(".pdf");

  return (
    <div className="mx-auto max-w-4xl space-y-5 p-4 sm:p-6 lg:p-8">
      <button type="button" onClick={goBack} className="inline-flex items-center gap-1 text-sm font-medium text-indigo-700 hover:text-indigo-900">
        <ChevronLeft size={16} aria-hidden="true" /> Back to Expenses
      </button>

      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <header className="flex flex-col gap-4 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-start sm:justify-between sm:px-7">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{expense.category || "Other"}</p>
            <h1 className="mt-1 break-words text-xl font-semibold text-slate-900">{expense.description}</h1>
            <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-slate-500">
              <CalendarDays size={15} aria-hidden="true" />
              <time dateTime={expenseDate}>{formatExpenseDate(expenseDate)}</time>
            </p>
          </div>
          <span className={`inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${expense.isSettled ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>
            {expense.isSettled ? <Check size={14} aria-hidden="true" /> : <CalendarDays size={14} aria-hidden="true" />}
            {expense.isSettled ? "Settled" : "Pending"}
          </span>
        </header>

        <div className="grid gap-6 px-5 py-6 sm:grid-cols-[minmax(0,1fr)_minmax(260px,0.8fr)] sm:px-7">
          <div className="space-y-5">
            <div>
              <p className="text-xs font-medium text-slate-500">Total expense</p>
              <p className="mt-1 text-3xl font-semibold tabular-nums text-slate-900">{formatCurrency(expense.amount)}</p>
            </div>
            <div className="border-t border-slate-100 pt-4">
              <p className="text-xs font-medium text-slate-500">Paid by</p>
              <p className="mt-1 text-sm font-semibold text-slate-800">{expense.paidBy?.name || expense.paidBy || "Unknown"}</p>
            </div>
            <div className="border-t border-slate-100 pt-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Users size={16} className="text-indigo-600" aria-hidden="true" /> Split breakdown
                </h2>
                <span className="text-xs text-slate-500">{expense.splitType === "custom" ? "Custom split" : "Equal split"}</span>
              </div>
              {splitRows.length ? (
                <ul className="mt-3 divide-y divide-slate-100">
                  {splitRows.map((share, index) => (
                    <li key={`${share.id}-${index}`} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                      <span className="min-w-0 truncate text-slate-700">{share.name}</span>
                      <span className="shrink-0 font-medium tabular-nums text-slate-900">{formatCurrency(share.amount)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-slate-500">No members are listed for this expense.</p>
              )}
            </div>
            {expense.isSettled && (
              <p className="border-t border-slate-100 pt-4 text-xs text-emerald-700">Settled on {formatExpenseDate(expense.settledOn)}</p>
            )}
          </div>

          <aside className="space-y-4 sm:border-l sm:border-slate-100 sm:pl-6">
            {expense.receipt ? (
              <div>
                <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <ReceiptText size={16} className="text-indigo-600" aria-hidden="true" /> Receipt
                </h2>
                {receiptIsPdf ? (
                  <a href={expense.receipt} target="_blank" rel="noopener noreferrer" className="mt-3 flex items-center gap-3 rounded-md border border-slate-200 p-3 text-sm font-medium text-indigo-700 hover:bg-slate-50">
                    <FileText size={19} aria-hidden="true" /> Open receipt PDF
                  </a>
                ) : (
                  <a href={expense.receipt} target="_blank" rel="noopener noreferrer" className="mt-3 block overflow-hidden rounded-md border border-slate-200">
                    <img src={expense.receipt} alt={`Receipt for ${expense.description}`} className="max-h-72 w-full object-contain" />
                  </a>
                )}
              </div>
            ) : (
              <p className="rounded-md bg-slate-50 p-3 text-sm text-slate-500">No receipt attached.</p>
            )}

            {actionError && <p role="alert" className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700">{actionError}</p>}

            <div className="flex flex-col gap-2 border-t border-slate-100 pt-4">
              {!expense.isSettled && (
                <button type="button" onClick={handleSettle} disabled={actionLoading} className="inline-flex items-center justify-center gap-2 rounded-md bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60">
                  <Check size={16} aria-hidden="true" /> Mark as settled
                </button>
              )}
              <button type="button" onClick={() => navigate(`/expenses/${id}/edit`)} className="inline-flex items-center justify-center gap-2 rounded-md border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                <Pencil size={16} aria-hidden="true" /> Edit expense
              </button>
              <button type="button" onClick={handleDelete} disabled={actionLoading} className="inline-flex items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-60">
                <Trash2 size={16} aria-hidden="true" /> Delete expense
              </button>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
};

export default ExpenseDetails;