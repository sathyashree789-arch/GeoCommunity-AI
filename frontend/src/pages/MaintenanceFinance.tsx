
import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../services/api";

type Summary = {
  totalIncome: number;
  totalExpenditure: number;
  availableBalance: number;
  pendingExpenses: number;
  pendingExpenseCount: number;
  approvedTransactionCount: number;
  expenditurePercentage: number;
};

type MonthlyItem = {
  month: string;
  label: string;
  income: number;
  expenditure: number;
};

type CategoryItem = {
  category: string;
  total: number;
  count: number;
};

type Transaction = {
  _id: string;
  type: "income" | "expense";
  category: string;
  amount: number;
  description: string;
  vendor?: string;
  receiptUrl?: string;
  transactionDate: string;
  status: "pending" | "approved" | "rejected";
  rejectionReason?: string;
  createdBy?: { name?: string };
  approvedBy?: { name?: string };
  reviewedBy?: { name?: string };
  linkedReport?: {
    _id: string;
    category: string;
    description: string;
  };
};

const incomeCategories = [
  "maintenance_fee",
  "government_grant",
  "donation",
];

const expenseCategories = [
  "road_repair",
  "pothole_repair",
  "streetlight",
  "drainage",
  "water_supply",
  "waste_management",
  "labour",
  "materials",
  "equipment",
  "utilities",
  "cleaning",
  "other",
];

const formatLabel = (value: string) =>
  value.replaceAll("_", " ").replace(/\b\w/g, (letter) =>
    letter.toUpperCase()
  );

const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value || 0);

export default function MaintenanceFinance() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [monthlyTrend, setMonthlyTrend] = useState<MonthlyItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [type, setType] = useState<"income" | "expense">("expense");
  const [category, setCategory] = useState("road_repair");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [vendor, setVendor] = useState("");
  const [transactionDate, setTransactionDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [receiptUrl, setReceiptUrl] = useState("");
  const [linkedReport, setLinkedReport] = useState("");

  const [reviewingId, setReviewingId] = useState<string | null>(null);

  const currentUser = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("geo_user") || "{}");
    } catch {
      return {};
    }
  }, []);

  const isAdmin = currentUser.role === "admin";

  const loadFinance = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [dashboardResponse, transactionsResponse] =
        await Promise.all([
          api.get("/maintenance/dashboard"),
          api.get("/maintenance/transactions", {
            params: { page: 1, limit: 50 },
          }),
        ]);

      const dashboard = dashboardResponse.data;

      setSummary(dashboard.summary);
      setMonthlyTrend(dashboard.monthlyTrend || []);
      setCategories(dashboard.expenseCategories || []);

      setTransactions(
        transactionsResponse.data.transactions || []
      );
    } catch (err: any) {
      console.error("Finance loading error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load financial information."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFinance();
  }, [loadFinance]);

  const resetForm = () => {
    setType("expense");
    setCategory("road_repair");
    setAmount("");
    setDescription("");
    setVendor("");
    setTransactionDate(new Date().toISOString().slice(0, 10));
    setReceiptUrl("");
    setLinkedReport("");
  };

  const handleTypeChange = (value: "income" | "expense") => {
    setType(value);
    setCategory(
      value === "income" ? "maintenance_fee" : "road_repair"
    );
  };

  const handleCreateTransaction = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!amount || Number(amount) <= 0) {
      setError("Enter a valid transaction amount.");
      return;
    }

    if (!description.trim()) {
      setError("Enter a transaction description.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      await api.post("/maintenance/transactions", {
        type,
        category,
        amount,
        description: description.trim(),
        vendor: vendor.trim(),
        transactionDate,
        receiptUrl: receiptUrl.trim(),
        linkedReport: linkedReport.trim() || undefined,
      });

      setMessage(
        "Transaction submitted successfully. It is awaiting administrator approval."
      );

      resetForm();
      setShowForm(false);
      await loadFinance();
    } catch (err: any) {
      console.error("Transaction creation error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to submit transaction."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleApprove = async (id: string) => {
    if (!window.confirm("Approve this financial transaction?")) {
      return;
    }

    try {
      setReviewingId(id);
      setError("");
      setMessage("");

      await api.patch(
        `/maintenance/transactions/${id}/approve`
      );

      setMessage("Transaction approved successfully.");
      await loadFinance();
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          "Unable to approve transaction."
      );
    } finally {
      setReviewingId(null);
    }
  };

  const handleReject = async (id: string) => {
    const reason = window.prompt(
      "Enter the reason for rejecting this transaction:"
    );

    if (reason === null) return;

    if (!reason.trim()) {
      setError("A rejection reason is required.");
      return;
    }

    try {
      setReviewingId(id);
      setError("");
      setMessage("");

      await api.patch(
        `/maintenance/transactions/${id}/reject`,
        { reason: reason.trim() }
      );

      setMessage("Transaction rejected.");
      await loadFinance();
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          "Unable to reject transaction."
      );
    } finally {
      setReviewingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
          <p className="mt-4 text-sm text-slate-500">
            Loading maintenance finances...
          </p>
        </div>
      </div>
    );
  }

  if (error && !summary) {
    return (
      <div className="p-6">
        <div className="rounded-xl border border-red-200 bg-red-50 p-5">
          <p className="font-semibold text-red-700">{error}</p>
          <button
            onClick={loadFinance}
            className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-white"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!summary) return null;

  const maxMonthly = Math.max(
    ...monthlyTrend.map((item) =>
      Math.max(item.income, item.expenditure)
    ),
    1
  );

  const maxCategory = Math.max(
    ...categories.map((item) => item.total),
    1
  );

  const statCards = [
    {
      label: "Total Funds Received",
      value: money(summary.totalIncome),
      icon: "↓",
      color: "text-green-700 bg-green-50",
    },
    {
      label: "Total Expenditure",
      value: money(summary.totalExpenditure),
      icon: "↑",
      color: "text-red-700 bg-red-50",
    },
    {
      label: "Available Balance",
      value: money(summary.availableBalance),
      icon: "₹",
      color: "text-blue-700 bg-blue-50",
    },
    {
      label: "Pending Expenses",
      value: money(summary.pendingExpenses),
      icon: "…",
      color: "text-amber-700 bg-amber-50",
    },
  ];

  const displayedTransactions = transactions;

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 md:px-8">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">
              Maintenance Finance
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Transparent tracking of community funds and
              infrastructure maintenance expenses.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={loadFinance}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              ↻ Refresh
            </button>

            {isAdmin && (
              <button
                onClick={() => {
                  setShowForm(!showForm);
                  setError("");
                  setMessage("");
                }}
                className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
              >
                + Add Transaction
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            {message}
          </div>
        )}

        {/* Add Transaction Form */}
        {isAdmin && showForm && (
          <form
            onSubmit={handleCreateTransaction}
            className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <h2 className="mb-5 text-xl font-bold text-slate-900">
              Add Financial Transaction
            </h2>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Transaction Type
                </label>

                <select
                  value={type}
                  onChange={(e) =>
                    handleTypeChange(
                      e.target.value as "income" | "expense"
                    )
                  }
                  className="w-full rounded-xl border p-3"
                >
                  <option value="income">Income / Funds Received</option>
                  <option value="expense">Expense / Money Spent</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Category
                </label>

                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border p-3"
                  required
                >
                  {(type === "income"
                    ? incomeCategories
                    : expenseCategories
                  ).map((item) => (
                    <option key={item} value={item}>
                      {formatLabel(item)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Amount (₹)
                </label>

                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Enter amount"
                  className="w-full rounded-xl border p-3"
                  required
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Transaction Date
                </label>

                <input
                  type="date"
                  value={transactionDate}
                  onChange={(e) =>
                    setTransactionDate(e.target.value)
                  }
                  className="w-full rounded-xl border p-3"
                  required
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Vendor / Source
                </label>

                <input
                  value={vendor}
                  onChange={(e) => setVendor(e.target.value)}
                  placeholder="Contractor, supplier or funding source"
                  className="w-full rounded-xl border p-3"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Linked Community Report ID (optional)
                </label>

                <input
                  value={linkedReport}
                  onChange={(e) =>
                    setLinkedReport(e.target.value)
                  }
                  placeholder="Paste MongoDB report ID"
                  className="w-full rounded-xl border p-3"
                />
              </div>

              <div className="md:col-span-2">
                <label className="mb-2 block text-sm font-semibold">
                  Description
                </label>

                <textarea
                  value={description}
                  onChange={(e) =>
                    setDescription(e.target.value)
                  }
                  placeholder="Explain the reason for this transaction..."
                  rows={3}
                  maxLength={1000}
                  className="w-full rounded-xl border p-3"
                  required
                />
              </div>

              <div className="md:col-span-2">
                <label className="mb-2 block text-sm font-semibold">
                  Receipt URL (optional)
                </label>

                <input
                  type="url"
                  value={receiptUrl}
                  onChange={(e) => setReceiptUrl(e.target.value)}
                  placeholder="Paste an uploaded receipt URL"
                  className="w-full rounded-xl border p-3"
                />
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? "Submitting..." : "Submit for Approval"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                }}
                className="rounded-xl border px-6 py-3 font-semibold text-slate-600"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Financial Summary */}
        <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {statCards.map((card) => (
            <div
              key={card.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500">
                  {card.label}
                </p>

                <span className={`rounded-xl px-3 py-2 text-xl font-bold ${card.color}`}>
                  {card.icon}
                </span>
              </div>

              <p className="mt-4 break-words text-2xl font-bold text-slate-900">
                {card.value}
              </p>
            </div>
          ))}
        </div>

        {/* Budget Utilization */}
        <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Fund Utilization
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Approved expenditure compared with approved income.
              </p>
            </div>

            <span className="text-3xl font-bold text-blue-700">
              {summary.expenditurePercentage}%
            </span>
          </div>

          <div className="mt-5 h-4 overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full ${
                summary.expenditurePercentage > 100
                  ? "bg-red-500"
                  : "bg-blue-600"
              }`}
              style={{
                width: `${Math.min(summary.expenditurePercentage, 100)}%`,
              }}
            />
          </div>

          <div className="mt-3 flex flex-wrap justify-between gap-2 text-sm text-slate-500">
            <span>Spent: {money(summary.totalExpenditure)}</span>
            <span>Received: {money(summary.totalIncome)}</span>
          </div>

          {summary.availableBalance < 0 && (
            <p className="mt-3 text-sm font-semibold text-red-600">
              Expenditure exceeds approved income. Review the accounts.
            </p>
          )}
        </div>

        {/* Monthly Income and Expense */}
        <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">
            Monthly Financial Analysis
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Compare approved income and expenditure for the last six months.
          </p>

          <div className="mt-6 flex flex-wrap gap-5 text-sm">
            <span className="flex items-center gap-2">
              <span className="h-3 w-3 rounded bg-green-500" />
              Income
            </span>

            <span className="flex items-center gap-2">
              <span className="h-3 w-3 rounded bg-red-500" />
              Expenditure
            </span>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-4 sm:grid-cols-6">
            {monthlyTrend.map((item) => (
              <div key={item.month} className="text-center">
                <div className="flex h-48 items-end justify-center gap-2 border-b border-slate-200 pb-2">
                  <div
                    className="w-5 rounded-t bg-green-500"
                    style={{
                      height: `${Math.max((item.income / maxMonthly) * 100, item.income > 0 ? 3 : 0)}%`,
                    }}
                    title={`Income: ${money(item.income)}`}
                  />

                  <div
                    className="w-5 rounded-t bg-red-500"
                    style={{
                      height: `${Math.max((item.expenditure / maxMonthly) * 100, item.expenditure > 0 ? 3 : 0)}%`,
                    }}
                    title={`Expenditure: ${money(item.expenditure)}`}
                  />
                </div>

                <p className="mt-2 text-xs text-slate-500">
                  {item.label}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Expense Categories */}
        <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">
            Expenditure by Category
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Understand which maintenance activities use the most funds.
          </p>

          {categories.length === 0 ? (
            <p className="mt-5 text-sm text-slate-500">
              No approved expense records yet.
            </p>
          ) : (
            <div className="mt-6 space-y-5">
              {categories.map((item) => (
                <div key={item.category}>
                  <div className="mb-2 flex flex-wrap justify-between gap-2">
                    <span className="text-sm font-medium text-slate-700">
                      {formatLabel(item.category)}
                    </span>

                    <span className="text-sm font-bold text-slate-800">
                      {money(item.total)}
                    </span>
                  </div>

                  <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-blue-500"
                      style={{
                        width: `${(item.total / maxCategory) * 100}%`,
                      }}
                    />
                  </div>

                  <p className="mt-1 text-xs text-slate-400">
                    {item.count} approved transaction(s)
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Transaction History */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b p-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Financial Transactions
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                {isAdmin
                  ? "Review and manage community financial records."
                  : "View approved community financial records."}
              </p>
            </div>

            <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
              {displayedTransactions.length} records
            </span>
          </div>

          {displayedTransactions.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No financial transactions found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Transaction</th>
                    <th className="px-5 py-4">Category</th>
                    <th className="px-5 py-4">Date</th>
                    <th className="px-5 py-4">Amount</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Receipt</th>
                    {isAdmin && (
                      <th className="px-5 py-4">Actions</th>
                    )}
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {displayedTransactions.map((item) => (
                    <tr key={item._id} className="hover:bg-slate-50">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-800">
                          {item.description}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          {item.vendor || "No vendor/source"}
                        </p>

                        {item.linkedReport && (
                          <p className="mt-1 text-xs text-blue-600">
                            Linked: {formatLabel(item.linkedReport.category)}
                          </p>
                        )}
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {formatLabel(item.category)}
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {new Date(item.transactionDate).toLocaleDateString("en-IN")}
                      </td>

                      <td
                        className={`px-5 py-4 font-bold ${
                          item.type === "income"
                            ? "text-green-700"
                            : "text-red-700"
                        }`}
                      >
                        {item.type === "income" ? "+" : "-"}
                        {money(item.amount)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            item.status === "approved"
                              ? "bg-green-100 text-green-700"
                              : item.status === "pending"
                              ? "bg-amber-100 text-amber-700"
                              : "bg-red-100 text-red-700"
                          }`}
                        >
                          {formatLabel(item.status)}
                        </span>

                        {item.status === "rejected" &&
                          item.rejectionReason && (
                            <p className="mt-1 max-w-40 text-xs text-red-600">
                              {item.rejectionReason}
                            </p>
                          )}
                      </td>

                      <td className="px-5 py-4">
                        {item.receiptUrl ? (
                          <a
                            href={item.receiptUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="font-semibold text-blue-600 hover:underline"
                          >
                            View receipt
                          </a>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      {isAdmin && (
                        <td className="px-5 py-4">
                          {item.status === "pending" ? (
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleApprove(item._id)}
                                disabled={reviewingId === item._id}
                                className="rounded-lg bg-green-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                              >
                                Approve
                              </button>

                              <button
                                onClick={() => handleReject(item._id)}
                                disabled={reviewingId === item._id}
                                className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                              >
                                Reject
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">
                              Reviewed
                            </span>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <p className="mt-5 text-xs leading-5 text-slate-400">
          Financial totals are calculated from approved transactions only.
          Pending and rejected transactions are excluded from the available balance.
        </p>
      </div>
    </div>
  );
}
