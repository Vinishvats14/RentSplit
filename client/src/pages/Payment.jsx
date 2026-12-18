import { useSearchParams, useNavigate } from "react-router-dom";
import { useState, useContext } from "react";
import { createOrder, verifyPayment, settleExpense, getBalanceSheet } from "../api";
import { AuthContext } from "../context/AuthContext";

export default function Payment({ payment, onClose }) {
  const { user, setUser } = useContext(AuthContext);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const amount = payment?.amount ?? searchParams.get("amount");
  const to = payment?.to ?? searchParams.get("to");
  const from = payment?.from ?? searchParams.get("from");
  const expenseId = payment?.expenseId ?? searchParams.get("expenseId");
  const paidTo = payment?.paidTo ?? searchParams.get("paidTo");

  const [loading, setLoading] = useState(false);

  const loadRazorpayScript = () =>
    new Promise((resolve) => {
      if (window.Razorpay) return resolve(true);
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  const startPayment = async () => {
    if (!amount || Number(amount) <= 0) {
      alert("Invalid amount");
      return;
    }

    setLoading(true);
    const scriptLoaded = await loadRazorpayScript();
    if (!scriptLoaded) {
      alert("⚠️ Razorpay failed to load. Check your connection.");
      setLoading(false);
      return;
    }

    try {
      const orderData = await createOrder({
        amount,
        paidBy: user?._id,
        paidTo,
        expenseId,
      });

      const { order, paymentId: dbPaymentId } = orderData || {};

      if (!order || !order.id) {
        throw new Error("Invalid order returned from server");
      }

      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: order.amount,
        currency: "INR",
        name: "RentSplit",
        description: `Payment to ${to}`,
        order_id: order.id,
        handler: async function (response) {
          try {
            const verificationRes = await verifyPayment({
              orderId: response.razorpay_order_id,
              paymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature,
              dbPaymentId,
            });

            if (!verificationRes?.success) {
              alert("❌ Payment verification failed!");
              return;
            }

            if (expenseId) {
              await settleExpense(expenseId);
            }

            // Refresh balance and update AuthContext only if totals changed
            try {
              if (user?.house?._id) {
                const balanceRes = await getBalanceSheet(user.house._id);
                const totalYouOwe = Number(balanceRes?.totalYouOwe ?? balanceRes?.total_you_owe ?? 0);
                const totalOthersOweYou = Number(balanceRes?.totalOthersOweYou ?? balanceRes?.total_others_owe_you ?? 0);

                if (typeof setUser === "function") {
                  setUser((prev = {}) => {
                    if (prev?.youOwe === totalYouOwe && prev?.owedToYou === totalOthersOweYou) return prev;
                    return { ...prev, youOwe: totalYouOwe, owedToYou: totalOthersOweYou };
                  });
                } else {
                  localStorage.setItem("youOwe", String(totalYouOwe));
                  localStorage.setItem("owedToYou", String(totalOthersOweYou));
                }
              }
            } catch (balanceErr) {
              console.error("Failed to refresh balance after payment:", balanceErr);
            }

            onClose?.();
            navigate("/dashboard?success=true", { replace: true });
          } catch (err) {
            console.error("Settlement error:", err);
            alert("Payment done but failed to mark as settled. Try refreshing.");
          }
        },
        prefill: {
          name: user?.name,
          email: user?.email,
          contact: user?.phone,
        },
        theme: { color: "#4f46e5" },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      console.error("❌ Payment initiation failed:", err);
      alert("Something went wrong while starting payment.");
    } finally {
      setLoading(false);
    }
  };

  const content = (
      <div className="w-full max-w-lg">
      <header className="mb-4 flex items-center justify-between gap-4">
        <h1 id="payment-modal-title" className="text-2xl font-bold text-slate-900">Payment</h1>
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Close payment" className="rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900">
            <span aria-hidden="true">×</span>
          </button>
        )}
      </header>

      <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-gray-700 text-lg mb-2">
          <b>{from}</b> has to pay <b>{to}</b>
        </p>

        {payment?.description && <p className="mb-2 text-sm text-slate-500">{payment.description}</p>}
        <p className="mb-4 text-3xl font-bold text-blue-600">₹{Number(amount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>

        <button
          onClick={startPayment}
          disabled={loading}
          className="w-full bg-blue-600 text-white py-3 rounded-lg text-lg disabled:bg-gray-400"
        >
          {loading ? "Processing..." : "Pay Now"}
        </button>
      </div>
      </div>
  );

  if (onClose) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4" onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}>
        <section role="dialog" aria-modal="true" aria-labelledby="payment-modal-title" className="w-full max-w-lg rounded-lg bg-slate-50 p-5 shadow-xl sm:p-6">
          {content}
        </section>
      </div>
    );
  }

  return <div className="mx-auto max-w-lg p-4 sm:p-8">{content}</div>;
}
