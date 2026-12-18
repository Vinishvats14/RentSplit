import { useContext, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeftRight, FileUp, House, Users } from "lucide-react";
import { AuthContext } from "../context/AuthContext";
import { getExpenseById, updateExpense } from "../api";
import Loader from "../components/Loader";

export default function EditExpense() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useContext(AuthContext);
  const [loading, setLoading] = useState(true);
  const [expense, setExpense] = useState(null);
  const [formData, setFormData] = useState({
    description: "",
    amount: "",
    expenseDate: "",
    category: "rent",
    splitType: "equal",
    paidBy: "",
  });
  const [customSplit, setCustomSplit] = useState([]);
  const [receiptFile, setReceiptFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const goBack = (fallback = `/expense/${id}`) => {
    if (location.key !== "default") {
      navigate(-1);
      return;
    }
    navigate(fallback);
  };

  useEffect(() => {
    async function fetchExpense() {
      try {
        const response = await getExpenseById(id);
        const existingExpense = response.data;
        setExpense(existingExpense);
        setFormData({
          description: existingExpense.description || "",
          amount: existingExpense.amount || "",
          expenseDate: String(existingExpense.expenseDate || existingExpense.createdAt || "").slice(0, 10),
          category: existingExpense.category || "rent",
          splitType: existingExpense.splitType || "equal",
          paidBy: existingExpense.paidBy?._id || existingExpense.paidBy || "",
        });

        const members = existingExpense.splitBetween || [];
        const savedShares = new Map(
          (existingExpense.customSplit || []).map((split) => [
            split.user?._id || split.user,
            Number(split.amount),
          ])
        );
        const totalCents = Math.round(Number(existingExpense.amount) * 100);
        const baseCents = members.length ? Math.floor(totalCents / members.length) : 0;
        const remainder = members.length ? totalCents % members.length : 0;
        setCustomSplit(members.map((member, index) => {
          const memberId = member._id || member;
          const shareCents = savedShares.has(memberId)
            ? Math.round(savedShares.get(memberId) * 100)
            : baseCents + (index < remainder ? 1 : 0);
          return {
            user: memberId,
            name: member.name || "House member",
            amount: (shareCents / 100).toFixed(2),
          };
        }));
      } catch (fetchError) {
        console.error("Failed to fetch expense:", fetchError);
        setError("Could not load this expense. Please return to the expense list and try again.");
      } finally {
        setLoading(false);
      }
    }
    fetchExpense();
  }, [id]);

  const handleChange = (event) => {
    setFormData((previous) => ({ ...previous, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    const totalCents = Math.round(Number(formData.amount) * 100);
    if (!Number.isFinite(totalCents) || totalCents <= 0) {
      setError("Enter an amount greater than zero.");
      return;
    }
    const splitTotalCents = customSplit.reduce(
      (total, split) => total + Math.round(Number(split.amount || 0) * 100),
      0
    );
    if (formData.splitType === "custom" && splitTotalCents !== totalCents) {
      setError("Custom shares must add up to the expense total.");
      return;
    }

    setSubmitting(true);
    try {
      const data = new FormData();
      data.append("description", formData.description);
      data.append("amount", formData.amount);
      data.append("expenseDate", formData.expenseDate);
      data.append("category", formData.category);
      data.append("splitType", formData.splitType);
      data.append("paidBy", formData.paidBy);
      data.append("splitBetween", JSON.stringify(customSplit.map((split) => split.user)));
      if (formData.splitType === "custom") {
        data.append("customSplit", JSON.stringify(customSplit.map((split) => ({
          user: split.user,
          amount: Number(split.amount),
        }))));
      }
      if (receiptFile) data.append("receipt", receiptFile);

      await updateExpense(id, data);
      navigate(`/expense/${id}`);
    } catch (submitError) {
      console.error("Error updating expense:", submitError);
      setError(submitError.response?.data?.message || "Could not update this expense. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Loader />;
  if (!expense) {
    return (
      <div className="mx-auto max-w-xl p-4 sm:p-8">
        <p role="alert" className="rounded-md bg-rose-50 px-4 py-3 text-sm text-rose-700">{error || "Expense not found."}</p>
        <button type="button" onClick={() => goBack("/expenses")} className="mt-4 inline-flex text-sm font-medium text-indigo-700 hover:text-indigo-900">Back</button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl p-4 sm:p-6 lg:p-8">
      <form onSubmit={handleSubmit} className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-5 sm:px-7">
          <div className="mb-2">
            <button type="button" onClick={goBack} className="text-sm font-medium text-indigo-700 hover:text-indigo-900">Back</button>
          </div>
          <h1 className="text-lg font-semibold text-slate-900">Edit Expense</h1>
          <p className="mt-1 text-sm text-slate-500">Update the shared household expense details.</p>
        </div>

        <div className="space-y-5 px-5 py-6 sm:px-7">
          <div>
            <label htmlFor="edit-expense-description" className="mb-2 block text-sm font-medium text-slate-800">Description</label>
            <input id="edit-expense-description" type="text" name="description" placeholder="What was this expense for?" value={formData.description} onChange={handleChange} required />
          </div>

          <div>
            <label htmlFor="edit-expense-amount" className="mb-2 block text-sm font-medium text-slate-800">Amount (₹)</label>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center border-r border-slate-200 px-3 text-sm font-semibold text-slate-500">₹</span>
              <input id="edit-expense-amount" type="number" name="amount" min="0.01" step="0.01" inputMode="decimal" placeholder="0.00" value={formData.amount} onChange={handleChange} className="pl-12 text-lg font-semibold tabular-nums" required />
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {[500, 1000, 2000, 5000].map((preset) => (
                <button key={preset} type="button" onClick={() => setFormData((previous) => ({ ...previous, amount: String(preset) }))} className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700">₹{preset.toLocaleString("en-IN")}</button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="edit-expense-date" className="mb-2 block text-sm font-medium text-slate-800">Expense date</label>
            <input id="edit-expense-date" type="date" name="expenseDate" value={formData.expenseDate} onChange={handleChange} required />
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="edit-expense-category" className="mb-2 block text-sm font-medium text-slate-800">Category</label>
              <select id="edit-expense-category" name="category" value={formData.category} onChange={handleChange}>
                <option value="rent">Rent</option><option value="utilities">Utilities</option><option value="groceries">Groceries</option><option value="internet">Internet</option><option value="cleaning">Cleaning</option><option value="maintenance">Maintenance</option><option value="other">Other</option>
              </select>
            </div>
            <div>
              <label htmlFor="edit-expense-split-type" className="mb-2 block text-sm font-medium text-slate-800">Split type</label>
              <select id="edit-expense-split-type" name="splitType" value={formData.splitType} onChange={handleChange}>
                <option value="equal">Split equally</option><option value="custom">Custom split</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5"><House size={13} aria-hidden="true" />{user?.house?.name || "Household"}</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5"><Users size={13} aria-hidden="true" />Split between {customSplit.length} {customSplit.length === 1 ? "person" : "people"}</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5"><ArrowLeftRight size={13} aria-hidden="true" />Paid by {expense.paidBy?.name || user?.name || "House member"}</span>
          </div>

          {formData.splitType === "custom" && (
            <fieldset className="space-y-3 rounded-md border border-slate-200 p-4">
              <legend className="px-1 text-sm font-medium text-slate-800">Custom shares</legend>
              {customSplit.map((split, index) => (
                <label key={split.user} className="flex items-center justify-between gap-4 text-sm">
                  <span className="min-w-0 truncate text-slate-700">{split.name}</span>
                  <input type="number" min="0" step="0.01" aria-label={`Share for ${split.name}`} value={split.amount} onChange={(event) => {
                    const updated = [...customSplit];
                    updated[index] = { ...updated[index], amount: event.target.value };
                    setCustomSplit(updated);
                  }} className="w-32 text-right tabular-nums" />
                </label>
              ))}
              <p className="border-t border-slate-100 pt-3 text-xs text-slate-500">Total shares: ₹{customSplit.reduce((total, split) => total + (Number(split.amount) || 0), 0).toFixed(2)} / ₹{(Number(formData.amount) || 0).toFixed(2)}</p>
            </fieldset>
          )}

          <div>
            <label htmlFor="edit-expense-receipt" className="mb-2 block text-sm font-medium text-slate-800">Receipt <span className="font-normal text-slate-500">(optional)</span></label>
            {expense.receipt && (
              <p className="mb-2 text-sm text-slate-600">Current receipt: <a href={expense.receipt} target="_blank" rel="noopener noreferrer" className="font-medium text-indigo-700 hover:text-indigo-900">View receipt</a></p>
            )}
            <label htmlFor="edit-expense-receipt" className="flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center transition hover:border-indigo-400 hover:bg-indigo-50/40">
              <FileUp size={21} className="text-slate-500" aria-hidden="true" />
              <span className="mt-2 text-sm text-slate-700">{receiptFile ? receiptFile.name : "Choose a replacement receipt"}</span>
              <span className="mt-1 text-xs text-slate-500">PDF, JPEG or PNG</span>
            </label>
            <input id="edit-expense-receipt" type="file" accept="image/*,application/pdf" onChange={(event) => setReceiptFile(event.target.files?.[0] || null)} className="sr-only" />
          </div>

          {error && <p role="alert" className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
          <button type="button" onClick={goBack} className="rounded-md border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50">Cancel</button>
          <button type="submit" disabled={submitting} className="rounded-md bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-60">{submitting ? "Updating expense..." : "Update Expense"}</button>
        </div>
      </form>
    </div>
  );
}