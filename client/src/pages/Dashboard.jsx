import { useEffect, useState, useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import { useLocation, useNavigate } from "react-router-dom";

import {
  getRecentExpenses,
  getMonthlySummary,
  getBalanceSheet,
  getRecentPayments,
} from "../api";
import Loader from "../components/Loader";
import ExpenseCard from "../components/ExpenseCard";
import Payment from "./Payment";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { ArrowLeftRight, BarChart3, CalendarDays, Check, CreditCard, History, Users, Wallet, X } from "lucide-react";
import { Link } from "react-router-dom";

const Dashboard = () => {
  const { user, setUser } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();

  const [recentExpenses, setRecentExpenses] = useState([]);
  const [summary, setSummary] = useState([]);
  const [balance, setBalance] = useState({});
  const [loading, setLoading] = useState(true);
  const [paymentHistoryOpen, setPaymentHistoryOpen] = useState(false);
  const [recentPayments, setRecentPayments] = useState([]);
  const [paymentsLoading, setPaymentsLoading] = useState(false);
  const [paymentsError, setPaymentsError] = useState("");
  const [selectedPayment, setSelectedPayment] = useState(null);

  // Normalize helpers
  const normalizeBalance = (b) => {
    if (!b) return { totalYouOwe: 0, totalOthersOweYou: 0, netBalance: 0, youOweList: [], othersOweYouList: [] };

    const youOweList = b.youOweList || b.you_owe_list || b.you_owes || b.you_ows || [];
    const othersOweYouList = b.othersOweYouList || b.others_owe_you || b.others_owes || [];

    const sumList = (list) =>
      (list || []).reduce((s, item) => s + Number(item?.amount ?? item?.amt ?? 0), 0);

    const totalYouOwe = Number(b.totalYouOwe ?? b.total_you_owe ?? sumList(youOweList) ?? 0);
    const totalOthersOweYou = Number(b.totalOthersOweYou ?? b.total_others_owe_you ?? sumList(othersOweYouList) ?? 0);
    const netBalance = Number(b.netBalance ?? b.net_balance ?? (totalOthersOweYou - totalYouOwe));

    const normList = (list) =>
      (list || []).map((it) => ({
        amount: Number(it?.amount ?? it?.amt ?? 0),
        from: it.from || it.fromName || it.paidBy || it.payer,
        to: it.to || it.toName || it.payee,
        expenseId: it.expenseId || it.expense_id || it._id,
        paidTo: it.paidTo || it.paid_to,
        ...it,
      }));

    return {
      ...b,
      totalYouOwe,
      totalOthersOweYou,
      netBalance,
      youOweList: normList(youOweList),
      othersOweYouList: normList(othersOweYouList),
    };
  };

  const normalizeSummary = (s) => {
    const arr = s?.summary ?? s ?? [];
    if (!Array.isArray(arr)) return [];
    if (arr.every((v) => typeof v === "number")) {
      return arr.map((amt, idx) => ({
        month: new Date(0, idx).toLocaleString("default", { month: "short" }),
        amount: Number(amt || 0),
      }));
    }
    return arr.map((v, idx) => ({
      month: v.month || v.name || new Date(0, idx).toLocaleString("default", { month: "short" }),
      amount: Number(v.amount ?? v.total ?? v.value ?? 0),
    }));
  };

  useEffect(() => {
    // only depend on houseId and search param — avoids re-run on full user object changes
    const houseId = user?.house?._id ?? null;
    let mounted = true;

    const fetchData = async () => {
      if (!houseId) {
        setLoading(false);
        return;
      }

      try {
        const [recentRes, summaryRes, balanceRes] = await Promise.all([
          getRecentExpenses(houseId),
          getMonthlySummary(houseId),
          getBalanceSheet(houseId),
        ]);

        if (!mounted) return;

        setRecentExpenses(recentRes?.recentExpenses || recentRes || []);
        setSummary(normalizeSummary(summaryRes));

        const normBalance = normalizeBalance(balanceRes);
        setBalance(normBalance);

        // update AuthContext only when totals change (avoid creating new user object every time)
        if (typeof setUser === "function") {
          setUser((prev = {}) => {
            if (prev?.youOwe === normBalance.totalYouOwe && prev?.owedToYou === normBalance.totalOthersOweYou) {
              return prev;
            }
            return { ...prev, youOwe: normBalance.totalYouOwe, owedToYou: normBalance.totalOthersOweYou };
          });
        } else {
          localStorage.setItem("youOwe", String(normBalance.totalYouOwe));
          localStorage.setItem("owedToYou", String(normBalance.totalOthersOweYou));
        }
      } catch {
        setRecentExpenses([]);
        setSummary([]);
        setBalance({});
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    // Fetch when houseId exists OR when search param changes (payment success)
    if (houseId) {
      fetchData();
    } else {
      // If no houseId, stop loading immediately
      setLoading(false);
    }

    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.house?._id, location.search]); // minimal deps

  // Failsafe: If loading takes too long, force it off
  useEffect(() => {
    const timer = setTimeout(() => {
      if (loading) {
        setLoading(false);
      }
    }, 5000);
    return () => clearTimeout(timer);
  }, [loading]);

  if (loading) return <Loader />;

  if (!user) {
    return (
      <div className="p-6 text-center text-gray-600">
        ⚠️ No user data found. Try logging in again.
      </div>
    );
  }

  if (!user.house) {
    return (
      <div className="mx-auto max-w-xl p-6">
        <section className="rounded border border-gray-200 bg-white p-8 text-center shadow-sm">
          <h2 className="text-xl font-semibold text-gray-900">Set up your household</h2>
          <p className="mt-2 text-sm text-gray-600">
            Create a house or join one to start tracking shared expenses.
          </p>
          <button
            onClick={() => navigate("/house")}
            className="mt-5 rounded bg-emerald-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-800"
          >
            Go to house setup
          </button>
        </section>
      </div>
    );
  }

  const formatCurrency = (amount) => `₹${Number(amount || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
  const monthTotal = summary[new Date().getMonth()]?.amount || 0;
  const openPayment = (item) => {
    setSelectedPayment({
      ...item,
      to: item.to || "Housemate",
      from: item.from || user.name,
      paidTo: item.paidTo?._id || item.paidTo,
      expenseId: item.expenseId?._id || item.expenseId,
    });
  };
  const openPaymentHistory = async () => {
    setPaymentHistoryOpen(true);
    setPaymentsLoading(true);
    setPaymentsError("");
    try {
      const response = await getRecentPayments();
      setRecentPayments(response.payments || []);
    } catch (error) {
      setPaymentsError(error.response?.data?.message || "Could not load payment history.");
    } finally {
      setPaymentsLoading(false);
    }
  };

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Household balances">
        {[
          { title: "You Owe", value: balance.totalYouOwe, icon: <Wallet size={18} aria-hidden="true" />, tone: "rose", note: balance.youOweList?.length ? `${balance.youOweList.length} pending ${balance.youOweList.length === 1 ? "payment" : "payments"}` : "No dues right now" },
          { title: "Others Owe You", value: balance.totalOthersOweYou, icon: <Users size={18} aria-hidden="true" />, tone: "emerald", note: balance.othersOweYouList?.length ? `${balance.othersOweYouList.length} ${balance.othersOweYouList.length === 1 ? "person owes" : "people owe"} you` : "All settled up" },
          { title: "Net Balance", value: balance.netBalance, icon: <ArrowLeftRight size={18} aria-hidden="true" />, tone: "indigo", note: Number(balance.netBalance || 0) >= 0 ? "You're in the clear" : "You owe more than you're owed" },
          { title: "Total Spent · This Month", value: monthTotal, icon: <BarChart3 size={18} aria-hidden="true" />, tone: "amber", note: `${new Date().toLocaleString("en", { month: "long" })} household spending` },
        ].map(({ title, value, icon, tone, note }) => (
          <article key={title} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-slate-600">{title}</p>
                <p className="mt-2 text-2xl font-semibold tabular-nums text-slate-900">{formatCurrency(value)}</p>
              </div>
              <span className={`grid size-9 place-items-center rounded-lg ${tone === "rose" ? "bg-rose-50 text-rose-700" : tone === "emerald" ? "bg-emerald-50 text-emerald-700" : tone === "amber" ? "bg-amber-50 text-amber-700" : "bg-indigo-50 text-indigo-700"}`}>
                {icon}
              </span>
            </div>
            <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">{note}</p>
          </article>
        ))}
      </section>

      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm" aria-labelledby="payments-to-make-title">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-5">
          <div className="flex items-center gap-2.5">
            <CreditCard size={18} className="text-rose-600" aria-hidden="true" />
            <h2 id="payments-to-make-title" className="text-base font-semibold text-slate-900">Payments to make</h2>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold tabular-nums text-slate-700">{formatCurrency(balance.totalYouOwe)}</span>
            <button type="button" onClick={openPaymentHistory} className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50">
              <History size={15} aria-hidden="true" /> Recent payments
            </button>
          </div>
        </div>
        {balance.youOweList?.length ? (
          <ul className="divide-y divide-slate-100">
            {balance.youOweList.map((item, index) => (
              <li key={`${item.expenseId || "due"}-${index}`} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:px-5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900">{item.description || "Shared household expense"}</p>
                  <p className="mt-1 text-xs text-slate-500">Pay {item.to || "your housemate"}</p>
                </div>
                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <span className="text-sm font-semibold tabular-nums text-slate-900">{formatCurrency(item.amount)}</span>
                  <button type="button" onClick={() => openPayment(item)} className="inline-flex items-center gap-2 rounded-md bg-indigo-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700">
                    <CreditCard size={15} aria-hidden="true" /> Pay now
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 py-5 text-sm text-slate-500">You're all caught up. No payments are due.</p>
        )}
      </section>

      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm" aria-labelledby="monthly-summary-title">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-5">
          <div className="flex items-center gap-2.5">
            <CalendarDays size={18} className="text-indigo-600" aria-hidden="true" />
            <h2 id="monthly-summary-title" className="text-base font-semibold text-slate-900">Monthly Expense Summary</h2>
          </div>
          <span className="inline-flex items-center gap-2 text-xs text-slate-500">
            <span className="size-2 rounded-full bg-indigo-600" /> Expense trend over 12 months
          </span>
        </div>
        <div className="p-3 sm:p-5">
          {summary.some((month) => Number(month.amount) > 0) ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={summary.map((month, index) => ({ month: month.month || new Date(0, index).toLocaleString("en", { month: "short" }), amount: Number(month.amount || 0) }))} margin={{ top: 16, right: 12, left: 8, bottom: 0 }}>
                <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fill: "#64748b", fontSize: 12 }} />
                <YAxis tickLine={false} axisLine={false} width={62} tick={{ fill: "#64748b", fontSize: 12 }} tickFormatter={(value) => `₹${new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 }).format(value)}`} />
                <Tooltip formatter={(value) => [formatCurrency(value), "Spent"]} cursor={{ fill: "#eef2ff" }} />
                <Bar dataKey="amount" fill="#4f46e5" radius={[5, 5, 0, 0]} maxBarSize={38} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-[260px] flex-col items-center justify-center text-center">
              <span className="grid size-11 place-items-center rounded-full bg-slate-100 text-slate-500"><BarChart3 size={20} aria-hidden="true" /></span>
              <p className="mt-3 text-sm font-medium text-slate-700">No expenses recorded this year yet</p>
              <p className="mt-1 text-xs text-slate-500">Your monthly activity will show up here.</p>
            </div>
          )}
        </div>
      </section>

      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm" aria-labelledby="recent-expenses-title">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-5">
          <h2 id="recent-expenses-title" className="text-base font-semibold text-slate-900">Recent Expenses</h2>
          <Link to="/expenses" className="text-sm font-medium text-indigo-700 hover:text-indigo-900">View all</Link>
        </div>
        {recentExpenses.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <p className="text-sm font-medium text-slate-700">No recent expenses</p>
            <p className="mt-1 text-xs text-slate-500">Add a shared expense to get started.</p>
          </div>
        ) : (
          recentExpenses.map((expense) => <ExpenseCard key={expense._id || expense.id} expense={expense} />)
        )}
      </section>

      {paymentHistoryOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setPaymentHistoryOpen(false);
          }}
        >
          <section role="dialog" aria-modal="true" aria-labelledby="payment-history-title" className="flex max-h-[min(80vh,680px)] w-full max-w-xl flex-col overflow-hidden rounded-lg bg-white shadow-xl">
            <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
              <div>
                <h2 id="payment-history-title" className="text-lg font-semibold text-slate-900">Recent payments</h2>
                <p className="mt-1 text-sm text-slate-500">Verified successful payments</p>
              </div>
              <button type="button" onClick={() => setPaymentHistoryOpen(false)} aria-label="Close payment history" className="rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900">
                <X size={18} aria-hidden="true" />
              </button>
            </header>
            <div className="overflow-y-auto">
              {paymentsLoading ? (
                <p role="status" className="px-5 py-10 text-center text-sm text-slate-500">Loading payment history...</p>
              ) : paymentsError ? (
                <p role="alert" className="m-5 rounded-md bg-rose-50 px-4 py-3 text-sm text-rose-700">{paymentsError}</p>
              ) : recentPayments.length === 0 ? (
                <div className="px-5 py-12 text-center">
                  <History size={22} className="mx-auto text-slate-400" aria-hidden="true" />
                  <p className="mt-3 text-sm font-medium text-slate-800">No successful payments yet</p>
                  <p className="mt-1 text-xs text-slate-500">Completed payments will appear here.</p>
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {recentPayments.map((payment) => {
                    const paymentDate = payment.updatedAt || payment.createdAt;
                    const isSentByUser = String(payment.paidBy?._id || payment.paidBy) === String(user._id || user.id);
                    return (
                      <li key={payment._id} className="flex items-start gap-3 px-5 py-4">
                        <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-700">
                          <Check size={17} aria-hidden="true" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                            <p className="truncate text-sm font-semibold text-slate-900">{payment.expenseId?.description || "Household payment"}</p>
                            <p className="shrink-0 text-sm font-semibold tabular-nums text-slate-900">{formatCurrency(payment.amount)}</p>
                          </div>
                          <p className="mt-1 text-xs text-slate-500">
                            {isSentByUser ? `Paid to ${payment.paidTo?.name || "housemate"}` : `Received from ${payment.paidBy?.name || "housemate"}`}
                            {payment.expenseId?.category ? ` · ${payment.expenseId.category}` : ""}
                          </p>
                          <time dateTime={paymentDate} className="mt-1 block text-xs text-slate-500">
                            {paymentDate ? new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(paymentDate)) : "Date unavailable"}
                          </time>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            <footer className="border-t border-slate-100 px-5 py-3 text-right">
              <button type="button" onClick={() => setPaymentHistoryOpen(false)} className="rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Close</button>
            </footer>
          </section>
        </div>
      )}
      {selectedPayment && (
        <Payment payment={selectedPayment} onClose={() => setSelectedPayment(null)} />
      )}
    </div>
  );
};

export default Dashboard;