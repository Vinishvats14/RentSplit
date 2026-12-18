import { useEffect, useMemo, useState, useContext } from "react";
import { Link } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import { getExpensesByHouse } from "../api";
import Loader from "../components/Loader";
import ExpenseCard from "../components/ExpenseCard";
import { Search } from "lucide-react";

const Expenses = () => {
  const { user } = useContext(AuthContext);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all"); // all, pending, settled
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("newest");

  useEffect(() => {
    const fetchExpenses = async () => {
      try {
        if (user?.house?._id) {
          const response = await getExpensesByHouse(user.house._id);
          setExpenses(response.data || []);
        } else {
          setExpenses([]);
        }
      } catch {
        setExpenses([]);
      } finally {
        setLoading(false);
      }
    };
    fetchExpenses();
  }, [user?.house?._id]);

  const filteredExpenses = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return expenses
      .filter((expense) => {
        if (filter === "pending" && expense.isSettled) return false;
        if (filter === "settled" && !expense.isSettled) return false;
        if (category !== "all" && expense.category !== category) return false;
        if (normalizedQuery) {
          const paidBy = typeof expense.paidBy === "object" ? expense.paidBy?.name : expense.paidBy;
          const searchText = `${expense.description} ${expense.category} ${paidBy}`.toLowerCase();
          if (!searchText.includes(normalizedQuery)) return false;
        }
        return true;
      })
      .sort((left, right) => {
        const leftDate = new Date(left.expenseDate || left.createdAt);
        const rightDate = new Date(right.expenseDate || right.createdAt);
        if (sort === "oldest") return leftDate - rightDate;
        if (sort === "amount-high") return Number(right.amount) - Number(left.amount);
        if (sort === "amount-low") return Number(left.amount) - Number(right.amount);
        return rightDate - leftDate;
      });
  }, [expenses, filter, category, query, sort]);

  if (loading) return <Loader />;

  return (
    <div className="space-y-5 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="inline-flex w-fit rounded-lg bg-slate-200/70 p-1" role="group" aria-label="Filter expenses by status">
          {[
            ["all", `All (${expenses.length})`],
            ["pending", `Pending (${expenses.filter((expense) => !expense.isSettled).length})`],
            ["settled", `Settled (${expenses.filter((expense) => expense.isSettled).length})`],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
              className={`rounded-md px-3 py-2 text-xs font-semibold transition sm:px-4 sm:text-sm ${filter === value ? "bg-indigo-600 text-white shadow-sm" : "text-slate-600 hover:bg-white/70"}`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(180px,1fr)_160px_160px] xl:w-auto xl:min-w-[620px]">
          <label className="relative">
            <span className="sr-only">Search expenses</span>
            <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search expenses..." className="pl-9" />
          </label>
          <label>
            <span className="sr-only">Filter by category</span>
            <select value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="all">All categories</option>
              <option value="rent">Rent</option>
              <option value="utilities">Utilities</option>
              <option value="groceries">Groceries</option>
              <option value="internet">Internet</option>
              <option value="cleaning">Cleaning</option>
              <option value="maintenance">Maintenance</option>
              <option value="other">Other</option>
            </select>
          </label>
          <label>
            <span className="sr-only">Sort expenses</span>
            <select value={sort} onChange={(event) => setSort(event.target.value)}>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="amount-high">Amount: high to low</option>
              <option value="amount-low">Amount: low to high</option>
            </select>
          </label>
        </div>
      </div>

      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm" aria-label="Expense results">
        {filteredExpenses.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <h2 className="text-base font-semibold text-slate-900">No expenses match these filters</h2>
            <p className="mt-1 text-sm text-slate-500">Try another search or add your first household expense.</p>
            {expenses.length === 0 && (
              <Link to="/add-expense" className="mt-4 inline-flex rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">Add an expense</Link>
            )}
          </div>
        ) : (
          filteredExpenses.map((expense) => <ExpenseCard key={expense._id} expense={expense} />)
        )}
      </section>
      <p className="text-center text-xs text-slate-500">Showing {filteredExpenses.length} {filteredExpenses.length === 1 ? "expense" : "expenses"} · Filtered by {filter}</p>
    </div>
  );
};

export default Expenses;
