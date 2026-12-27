
import mongoose from "mongoose";
import MaintenanceTransaction from "../models/MaintenanceTransaction.js";
import Report from "../models/Report.js";

const INCOME_CATEGORIES = [
  "maintenance_fee",
  "government_grant",
  "donation",
];

const EXPENSE_CATEGORIES = [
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

const isAdmin = (req) => req.user?.role === "admin";

function parseAmountToPaise(value) {
  const amount = String(value ?? "").trim();

  // Accept positive amounts with at most two decimal places.
  if (!/^\d+(\.\d{1,2})?$/.test(amount)) {
    return null;
  }

  const [rupees, paise = ""] = amount.split(".");
  const result =
    Number(rupees) * 100 + Number(paise.padEnd(2, "0"));

  if (!Number.isSafeInteger(result) || result <= 0) {
    return null;
  }

  return result;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// GET /api/maintenance/dashboard
export async function getFinanceDashboard(req, res) {
  try {
    const now = new Date();

    const startDate = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1)
    );

    const [
      totals,
      pendingExpense,
      monthlyResults,
      categoryResults,
      recentTransactions,
      transactionCount,
    ] = await Promise.all([
      MaintenanceTransaction.aggregate([
        { $match: { status: "approved" } },
        {
          $group: {
            _id: "$type",
            totalPaise: { $sum: "$amountPaise" },
            count: { $sum: 1 },
          },
        },
      ]),

      MaintenanceTransaction.aggregate([
        {
          $match: {
            type: "expense",
            status: "pending",
          },
        },
        {
          $group: {
            _id: null,
            totalPaise: { $sum: "$amountPaise" },
            count: { $sum: 1 },
          },
        },
      ]),

      MaintenanceTransaction.aggregate([
        {
          $match: {
            status: "approved",
            transactionDate: { $gte: startDate },
          },
        },
        {
          $group: {
            _id: {
              month: {
                $dateToString: {
                  format: "%Y-%m",
                  date: "$transactionDate",
                  timezone: "Asia/Kolkata",
                },
              },
              type: "$type",
            },
            totalPaise: { $sum: "$amountPaise" },
          },
        },
        { $sort: { "_id.month": 1 } },
      ]),

      MaintenanceTransaction.aggregate([
        {
          $match: {
            type: "expense",
            status: "approved",
          },
        },
        {
          $group: {
            _id: "$category",
            totalPaise: { $sum: "$amountPaise" },
            count: { $sum: 1 },
          },
        },
        { $sort: { totalPaise: -1 } },
      ]),

      MaintenanceTransaction.find({
        status: "approved",
      })
        .populate("createdBy", "name")
        .populate("approvedBy", "name")
        .populate("linkedReport", "category description")
        .sort({ transactionDate: -1 })
        .limit(5)
        .lean(),

      MaintenanceTransaction.countDocuments({
        status: "approved",
      }),
    ]);

    const incomePaise =
      totals.find((item) => item._id === "income")?.totalPaise || 0;

    const expensePaise =
      totals.find((item) => item._id === "expense")?.totalPaise || 0;

    const pendingPaise =
      pendingExpense[0]?.totalPaise || 0;

    const pendingCount =
      pendingExpense[0]?.count || 0;

    const monthlyMap = new Map();

    for (const item of monthlyResults) {
      const month = item._id.month;

      if (!monthlyMap.has(month)) {
        monthlyMap.set(month, {
          month,
          incomePaise: 0,
          expensePaise: 0,
        });
      }

      const entry = monthlyMap.get(month);

      if (item._id.type === "income") {
        entry.incomePaise = item.totalPaise;
      } else {
        entry.expensePaise = item.totalPaise;
      }
    }

    const monthlyTrend = [];

    for (let i = 0; i < 6; i++) {
      const date = new Date(
        Date.UTC(
          startDate.getUTCFullYear(),
          startDate.getUTCMonth() + i,
          1
        )
      );

      const key = date.toISOString().slice(0, 7);

      const entry = monthlyMap.get(key) || {
        incomePaise: 0,
        expensePaise: 0,
      };

      monthlyTrend.push({
        month: key,
        label: date.toLocaleString("en-IN", {
          month: "short",
          year: "numeric",
          timeZone: "UTC",
        }),
        income: entry.incomePaise / 100,
        expenditure: entry.expensePaise / 100,
      });
    }

    const availablePaise = incomePaise - expensePaise;

    return res.status(200).json({
      success: true,

      summary: {
        totalIncome: incomePaise / 100,
        totalExpenditure: expensePaise / 100,
        availableBalance: availablePaise / 100,
        pendingExpenses: pendingPaise / 100,
        pendingExpenseCount: pendingCount,
        approvedTransactionCount: transactionCount,
        expenditurePercentage:
          incomePaise > 0
            ? Number(
                ((expensePaise / incomePaise) * 100).toFixed(1)
              )
            : 0,
      },

      monthlyTrend,

      expenseCategories: categoryResults.map((item) => ({
        category: item._id,
        total: item.totalPaise / 100,
        count: item.count,
      })),

      recentTransactions: recentTransactions.map((item) => ({
        ...item,
        amount: item.amountPaise / 100,
      })),
    });
  } catch (error) {
    console.error("Finance dashboard error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load financial dashboard.",
    });
  }
}

// GET /api/maintenance/transactions
export async function getTransactions(req, res) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));

    const filter = {};

    if (req.query.type && ["income", "expense"].includes(req.query.type)) {
      filter.type = req.query.type;
    }

    if (req.query.category) {
      filter.category = req.query.category;
    }

    if (isAdmin(req)) {
      if (
        req.query.status &&
        ["pending", "approved", "rejected"].includes(req.query.status)
      ) {
        filter.status = req.query.status;
      }
    } else {
      // Residents can only see approved financial records.
      filter.status = "approved";
    }

    if (req.query.search) {
      const search = escapeRegex(String(req.query.search).slice(0, 100));

      filter.$or = [
        { description: { $regex: search, $options: "i" } },
        { vendor: { $regex: search, $options: "i" } },
      ];
    }

    const [transactions, total] = await Promise.all([
      MaintenanceTransaction.find(filter)
        .populate("createdBy", "name")
        .populate("approvedBy", "name")
        .populate("linkedReport", "category description")
        .sort({ transactionDate: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      MaintenanceTransaction.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      transactions: transactions.map((item) => ({
        ...item,
        amount: item.amountPaise / 100,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Transaction list error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load transactions.",
    });
  }
}

// POST /api/maintenance/transactions
export async function createTransaction(req, res) {
  try {
    const {
      type,
      category,
      amount,
      description,
      transactionDate,
      vendor,
      receiptUrl,
      linkedReport,
    } = req.body;

    if (!["income", "expense"].includes(type)) {
      return res.status(400).json({
        message: "Select a valid transaction type.",
      });
    }

    const allowedCategories =
      type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

    if (!allowedCategories.includes(category)) {
      return res.status(400).json({
        message: "Select a category valid for this transaction type.",
      });
    }

    const amountPaise = parseAmountToPaise(amount);

    if (!amountPaise) {
      return res.status(400).json({
        message: "Enter a valid positive amount with up to two decimal places.",
      });
    }

    if (
      typeof description !== "string" ||
      !description.trim() ||
      description.trim().length > 1000
    ) {
      return res.status(400).json({
        message: "Description is required and must be under 1000 characters.",
      });
    }

    const date = transactionDate
      ? new Date(transactionDate)
      : new Date();

    if (Number.isNaN(date.getTime())) {
      return res.status(400).json({
        message: "Enter a valid transaction date.",
      });
    }

    let reportId = null;

    if (linkedReport) {
      if (!mongoose.isValidObjectId(linkedReport)) {
        return res.status(400).json({
          message: "Invalid linked report ID.",
        });
      }

      const reportExists = await Report.exists({ _id: linkedReport });

      if (!reportExists) {
        return res.status(404).json({
          message: "Linked community report was not found.",
        });
      }

      reportId = linkedReport;
    }

    const transaction = await MaintenanceTransaction.create({
      type,
      category,
      amountPaise,
      description: description.trim(),
      transactionDate: date,
      vendor: String(vendor || "").trim().slice(0, 200),
      receiptUrl: String(receiptUrl || "").trim(),
      linkedReport: reportId,
      createdBy: req.user.id,
      status: "pending",
    });

    return res.status(201).json({
      success: true,
      message: "Transaction submitted for approval.",
      transaction: {
        ...transaction.toObject(),
        amount: transaction.amountPaise / 100,
      },
    });
  } catch (error) {
    console.error("Create transaction error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create transaction.",
    });
  }
}

// PATCH /api/maintenance/transactions/:id/approve
export async function approveTransaction(req, res) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid transaction ID.",
      });
    }

    const transaction = await MaintenanceTransaction.findOneAndUpdate(
      {
        _id: id,
        status: "pending",
      },
      {
        $set: {
          status: "approved",
          approvedBy: req.user.id,
          approvedAt: new Date(),
          rejectionReason: "",
        },
      },
      { new: true, runValidators: true }
    );

    if (!transaction) {
      return res.status(404).json({
        message: "Pending transaction not found or already processed.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Transaction approved successfully.",
      transaction: {
        ...transaction.toObject(),
        amount: transaction.amountPaise / 100,
      },
    });
  } catch (error) {
    console.error("Approve transaction error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to approve transaction.",
    });
  }
}

// PATCH /api/maintenance/transactions/:id/reject
export async function rejectTransaction(req, res) {
  try {
    const { id } = req.params;
    const reason = String(req.body.reason || "").trim();

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid transaction ID.",
      });
    }

    if (!reason || reason.length > 500) {
      return res.status(400).json({
        message: "Provide a rejection reason of up to 500 characters.",
      });
    }

    const transaction = await MaintenanceTransaction.findOneAndUpdate(
      {
        _id: id,
        status: "pending",
      },
      {
        $set: {
          status: "rejected",
          approvedBy: req.user.id,
          approvedAt: new Date(),
          rejectionReason: reason,
        },
      },
      { new: true, runValidators: true }
    );

    if (!transaction) {
      return res.status(404).json({
        message: "Pending transaction not found or already processed.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Transaction rejected.",
      transaction: {
        ...transaction.toObject(),
        amount: transaction.amountPaise / 100,
      },
    });
  } catch (error) {
    console.error("Reject transaction error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to reject transaction.",
    });
  }
}
