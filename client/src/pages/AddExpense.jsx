import { useState, useContext, useMemo } from "react";
import { AuthContext } from "../context/AuthContext";
import { createExpense, uploadReceipt } from "../api";
import Loader from "../components/Loader";
import { useNavigate } from "react-router-dom";
import { ArrowLeftRight, FileUp, House, ReceiptText, Users } from "lucide-react";

const AddExpense = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [expenseDate, setExpenseDate] = useState(() => {
    const today = new Date();
    today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
    return today.toISOString().slice(0, 10);
  });
  const [category, setCategory] = useState("rent");
  const [splitType, setSplitType] = useState("equal");
  const [customSplit, setCustomSplit] = useState([]);
  const [receiptFile, setReceiptFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const [receiptWarning, setReceiptWarning] = useState("");

  const members = useMemo(() => user?.house?.members || [], [user?.house?.members]);

  const buildEqualSplit = (total, householdMembers) => {
    const cents = Math.round((Number(total) || 0) * 100);
    const baseCents = householdMembers.length ? Math.floor(cents / householdMembers.length) : 0;
    const remainder = householdMembers.length ? cents % householdMembers.length : 0;
    return householdMembers.map((member, index) => ({
      user: member._id,
      name: member.name,
      amount: ((baseCents + (index < remainder ? 1 : 0)) / 100).toFixed(2),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setReceiptWarning("");

    const totalCents = Math.round(Number(amount) * 100);
    const splitTotalCents = customSplit.reduce(
      (total, split) => total + Math.round(Number(split.amount || 0) * 100),
      0
    );
    if (!description.trim()) {
      setFormError("Add a short description for this expense.");
      return;
    }
    if (!Number.isFinite(totalCents) || totalCents <= 0) {
      setFormError("Enter an amount greater than zero.");
      return;
    }
    if (splitType === "custom" && splitTotalCents !== totalCents) {
      setFormError("Custom shares must add up to the expense total.");
      return;
    }

    setLoading(true);

    try {
      let receiptUrl = null;

      if (receiptFile) {
        try {
          const uploadRes = await uploadReceipt(receiptFile);
          receiptUrl = uploadRes.url || uploadRes.secure_url || null;
        } catch {
          setReceiptWarning("Receipt upload failed. The expense will still be saved without it.");
        }
      }

      const expenseData = {
        description,
        amount: parseFloat(amount),
        expenseDate,
        category,
        house: user?.house?._id,
        paidBy: user._id,
        splitBetween: members.map((m) => m._id),
        splitType,
        customSplit:
          splitType === "custom"
            ? customSplit.map((c) => ({ user: c.user, amount: parseFloat(c.amount) || 0 }))
            : [],
        receipt: receiptUrl,
      };

      await createExpense(expenseData);
      navigate("/");
    } catch (error) {
      setFormError(error.response?.data?.message || "Could not save this expense. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return loading ? (
    <Loader />
  ) : !user?.house ? (
    <div className="mx-auto max-w-xl p-4 sm:p-8">
      <div className="rounded-lg border border-amber-200 bg-white p-6 text-center shadow-sm">
        <span className="mx-auto grid size-11 place-items-center rounded-full bg-amber-50 text-amber-700"><House size={21} aria-hidden="true" /></span>
        <h2 className="mt-3 font-semibold text-slate-900">No house found</h2>
        <p className="mt-1 text-sm text-slate-600">Create or join a house before adding shared expenses.</p>
        <button
          onClick={() => navigate("/house")}
          className="mt-4 rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Go to House
        </button>
      </div>
    </div>
  ) : (
    <div className="mx-auto max-w-3xl p-4 sm:p-6 lg:p-8">
      <form onSubmit={handleSubmit} className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-5 sm:px-7">
          <h2 className="text-lg font-semibold text-slate-900">Add New Expense</h2>
          <p className="mt-1 text-sm text-slate-500">Split a household cost with your house members.</p>
        </div>

        <div className="space-y-5 px-5 py-6 sm:px-7">
          <div>
            <label htmlFor="expense-description" className="mb-2 block text-sm font-medium text-slate-800">Description</label>
            <input id="expense-description" type="text" placeholder="What did you pay for? (e.g. rent, groceries, dinner)" value={description} onChange={(event) => setDescription(event.target.value)} required />
          </div>

          <div>
            <label htmlFor="expense-amount" className="mb-2 block text-sm font-medium text-slate-800">Amount (₹)</label>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center border-r border-slate-200 px-3 text-sm font-semibold text-slate-500">₹</span>
              <input id="expense-amount" type="number" min="0.01" step="0.01" inputMode="decimal" placeholder="0.00" value={amount} onChange={(event) => setAmount(event.target.value)} className="pl-12 text-lg font-semibold tabular-nums" required />
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {[500, 1000, 2000, 5000].map((preset) => (
                <button key={preset} type="button" onClick={() => setAmount(String(preset))} className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700">₹{preset.toLocaleString("en-IN")}</button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="expense-date" className="mb-2 block text-sm font-medium text-slate-800">Expense date</label>
            <input id="expense-date" type="date" value={expenseDate} onChange={(event) => setExpenseDate(event.target.value)} required />
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="expense-category" className="mb-2 block text-sm font-medium text-slate-800">Category</label>
              <select id="expense-category" value={category} onChange={(event) => setCategory(event.target.value)}>
                <option value="rent">Rent</option><option value="utilities">Utilities</option><option value="groceries">Groceries</option><option value="internet">Internet</option><option value="cleaning">Cleaning</option><option value="maintenance">Maintenance</option><option value="other">Other</option>
              </select>
            </div>
            <div>
              <label htmlFor="expense-split-type" className="mb-2 block text-sm font-medium text-slate-800">Split type</label>
              <select id="expense-split-type" value={splitType} onChange={(event) => {
                const nextSplitType = event.target.value;
                setSplitType(nextSplitType);
                if (nextSplitType === "custom") setCustomSplit(buildEqualSplit(amount, members));
              }}>
                <option value="equal">Split equally</option><option value="custom">Custom split</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5"><House size={13} aria-hidden="true" />{user.house.name}</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5"><Users size={13} aria-hidden="true" />Split between {members.length} {members.length === 1 ? "person" : "people"}</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5"><ArrowLeftRight size={13} aria-hidden="true" />Paid by {user.name}</span>
          </div>

          {splitType === "custom" && (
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
              <p className="border-t border-slate-100 pt-3 text-xs text-slate-500">Total shares: ₹{customSplit.reduce((total, split) => total + (Number(split.amount) || 0), 0).toFixed(2)} / ₹{(Number(amount) || 0).toFixed(2)}</p>
            </fieldset>
          )}

          <div>
            <label htmlFor="expense-receipt" className="mb-2 block text-sm font-medium text-slate-800">Receipt <span className="font-normal text-slate-500">(optional)</span></label>
            <label htmlFor="expense-receipt" className="flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center transition hover:border-indigo-400 hover:bg-indigo-50/40">
              <FileUp size={21} className="text-slate-500" aria-hidden="true" />
              <span className="mt-2 text-sm text-slate-700">{receiptFile ? receiptFile.name : "Choose a receipt to upload"}</span>
              <span className="mt-1 text-xs text-slate-500">PDF, JPEG or PNG</span>
            </label>
            <input id="expense-receipt" type="file" accept="image/*,application/pdf" onChange={(event) => setReceiptFile(event.target.files?.[0] || null)} className="sr-only" />
            {receiptWarning && <p role="status" className="mt-2 text-xs text-amber-700">{receiptWarning}</p>}
          </div>

          {formError && <p role="alert" className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700">{formError}</p>}
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
          <button type="button" onClick={() => navigate(-1)} className="rounded-md border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50">Cancel</button>
          <button type="submit" disabled={loading} className="rounded-md bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-60">{loading ? "Adding expense..." : "Add Expense"}</button>
        </div>
      </form>
    </div>
  );
};

export default AddExpense;
