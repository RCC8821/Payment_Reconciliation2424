
const express = require("express");

const {
  sheets,
  Summary_ID,
  OUTSTANDING_ID,
  SPREADSHEET_LASER_ID,
} = require("../config/googleSheet");

const router = express.Router();

// ─────────────────────────────────────────────────────────────
// GET /Summary-main
// ─────────────────────────────────────────────────────────────
router.get("/Summary-main", async (req, res) => {
  try {
    if (!Summary_ID) {
      return res.status(500).json({
        success: false,
        error: "Summary_ID is not configured",
      });
    }

    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: Summary_ID,
      range: "All_Bank_Summary!A3:G",
      valueRenderOption: "FORMATTED_VALUE",
    });

    const rows = response.data.values || [];

    if (rows.length < 2) {
      return res.json({
        success: true,
        message: "Not enough data found in sheet",
        inTotal: null,
        outTotal: null,
        transactions: [],
      });
    }

    const totalRow = rows[0] || [];

    let inTotal = totalRow[5] || null;
    let outTotal = totalRow[6] || null;

    if (!inTotal && totalRow[4]) inTotal = totalRow[4];
    if (!outTotal && totalRow[5]) outTotal = totalRow[5];

    let balanceDiff = null;
    if (inTotal && outTotal) {
      const inClean = parseFloat(inTotal.toString().replace(/,/g, "")) || 0;
      const outClean = parseFloat(outTotal.toString().replace(/,/g, "")) || 0;
      balanceDiff = (inClean - outClean).toFixed(2);
    }

    const transactions = rows
      .slice(1)
      .filter((row) => {
        return (
          row &&
          row.length >= 5 &&
          row[0] &&
          row[0].trim() !== "" &&
          !row[0].toLowerCase().includes("total")
        );
      })
      .map((row) => ({
        date: row[0] || "",
        siteName: row[1] || "",
        vendorName: row[2] || "",
        bankName: row[3] || "",
        expHead: row[4] || "",
        inAmount: row[5] || "0.00",
        outAmount: row[6] || "0.00",
      }))
      .reverse();

    res.json({
      success: true,
      inTotal: inTotal,
      outTotal: outTotal,
      netBalance: balanceDiff,
      totalTransactions: transactions.length,
      transactions: transactions,
      debug: {
        rowsFetched: rows.length,
        firstRow: totalRow.slice(0, 7),
        sampleTx: transactions[0] ? transactions[0] : null,
      },
    });
  } catch (error) {
    console.error("Error in /Summary-main:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch bank summary data",
      details: error.message || "Unknown error",
    });
  }
});

// ─────────────────────────────────────────────────────────────
// GET /Bank-Balance
// ─────────────────────────────────────────────────────────────
router.get("/Bank-Balance", async (req, res) => {
  try {
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: Summary_ID,
      range: "Bank Balance!A2:B",
    });

    let rows = response.data.values || [];

    if (rows.length === 0) {
      return res.json({ success: true, data: [] });
    }

    const filteredData = rows.map((row) => ({
      BankName: (row[0] || "").toString().trim(),
      Balance: (row[1] || "").toString().trim(),
    }));

    res.json({ success: true, data: filteredData });
  } catch (error) {
    console.error("GET /Bank-Balance:", error);
    res.status(500).json({ success: false, error: "Failed to fetch data" });
  }
});

// ─────────────────────────────────────────────────────────────
// GET /outStanding
// ─────────────────────────────────────────────────────────────
router.get("/outStanding", async (req, res) => {
  try {
    if (!OUTSTANDING_ID) {
      return res.status(500).json({
        success: false,
        error: "OUTSTANDING_ID is not configured",
      });
    }

    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: OUTSTANDING_ID,
      range: "Out_Standing_Data!A3:J",
      valueRenderOption: "FORMATTED_VALUE",
    });

    const rows = response.data.values || [];

    if (rows.length === 0) {
      return res.json({
        success: true,
        message: "No data found in sheet",
        totalOutstanding: "0.00",
        totalNetAmount: "0.00",
        totalPaidAmount: "0.00",
        transactions: [],
      });
    }

    const transactions = rows
      .filter((row) => {
        if (!row || row.length < 6) return false;
        const date = (row[0] || "").toString().trim();
        return date !== "" && !date.toLowerCase().includes("total");
      })
      .map((row) => ({
        date: row[0] || "",
        siteName: row[1] || "",
        vendorName: row[2] || "",
        billNo: row[3] || "",
        billDate: row[4] || "",
        billPDF: row[5] || "",
        expHead: row[6] || "",
        netAmount: row[7] || "0.00",
        paidAmount: row[8] || "0.00",
        balance: row[9] || "0.00",
      }))
      .reverse();

    let totalNet = 0;
    let totalPaid = 0;
    let totalOut = 0;

    transactions.forEach((tx) => {
      const net = parseFloat(tx.netAmount.toString().replace(/,/g, "")) || 0;
      const paid = parseFloat(tx.paidAmount.toString().replace(/,/g, "")) || 0;
      const bal = parseFloat(tx.balance.toString().replace(/,/g, "")) || 0;

      totalNet += net;
      totalPaid += paid;
      totalOut += bal;
    });

    const format = (num) =>
      Number(num).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });

    res.json({
      success: true,
      totalNetAmount: format(totalNet),
      totalPaidAmount: format(totalPaid),
      totalOutstanding: format(totalOut),
      totalTransactions: transactions.length,
      transactions,
      debug: {
        rowsFetched: rows.length,
        firstRowSample: rows[0] || null,
        lastRowSample: rows[rows.length - 1] || null,
      },
    });
  } catch (error) {
    console.error("Error in /outStanding:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch outstanding data",
      details: error.message || "Unknown error",
    });
  }
});





router.get("/laser-data", async (req, res) => {
  try {
    if (!SPREADSHEET_LASER_ID) {
      return res.status(500).json({
        success: false,
        error: "SPREADSHEET_LASER_ID is not configured",
      });
    }

    // A से S (19 कॉलम) रेंज से डेटा फेच करें
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_LASER_ID,
      range: "Lazer Data!A2:S",
      valueRenderOption: "FORMATTED_VALUE",
    });

    const rows = response.data.values || [];

    if (rows.length === 0) {
      return res.json({
        success: true,
        message: "No data found in Lazer Data sheet",
        totalBillAmount5  : "0.00",
        totalOtherDebit   : "0.00",
        totalMaterialDebit: "0.00",
        totalNetAmount    : "0.00",
        totalSDAmount     : "0.00",
        totalTDSAmount    : "0.00",
        totalActualPayable: "0.00",
        totalPaidAmount   : "0.00",
        totalBalance      : "0.00",
        totalTransactions : 0,
        transactions      : [],
      });
    }

    // ── Column Index Map (Actual Sheet A2:S) ───────────────────
    // A=0  Date
    // B=1  Project_Name
    // C=2  Vendor_Contractor_Name
    // D=3  Exp. Head
    // E=4  BILL_AMOUNT_5              ← [NEW]
    // F=5  OTHER_DEBIT_AMOUNT_5       ← [NEW]
    // G=6  MATERIAL_DEBIT_AMOUNT_5    ← [NEW]
    // H=7  Basic_Value                ← (Shifted +3)
    // I=8  CGST
    // J=9  SGST
    // K=10 IGST
    // L=11 Net_Amount (Total Billed)
    // M=12 Transport Without GST
    // N=13 Transport GST
    // O=14 SD_Amount
    // P=15 Acutual_ Payble_Amount
    // Q=16 TDS_Amount
    // R=17 Net_Amount (ACTUAL PAYABLE) ✅ (Column R)
    // S=18 Paid_Amount                 ✅ (Column S)

    const transactions = rows
      .filter((row) => {
        if (!row || row.length < 1) return false;
        const date = (row[0] || "").toString().trim();
        return date !== "" && !date.toLowerCase().includes("total");
      })
      .map((row) => ({
        date                : (row[0]  || "").toString().trim(),
        projectName         : (row[1]  || "").toString().trim(),
        vendorName          : (row[2]  || "").toString().trim(),
        expHead             : (row[3]  || "").toString().trim(),
        billAmount5         : (row[4]  || "0.00").toString().trim(), // E
        otherDebitAmount5   : (row[5]  || "0.00").toString().trim(), // F
        materialDebitAmount5: (row[6]  || "0.00").toString().trim(), // G
        basicValue          : (row[7]  || "0.00").toString().trim(), // H
        cgst                : (row[8]  || "0.00").toString().trim(), // I
        sgst                : (row[9]  || "0.00").toString().trim(), // J
        igst                : (row[10] || "0.00").toString().trim(), // K
        netAmount           : (row[11] || "0.00").toString().trim(), // L
        transportWithout    : (row[12] || "0.00").toString().trim(), // M
        transportGST        : (row[13] || "0.00").toString().trim(), // N
        sdAmount            : (row[14] || "0.00").toString().trim(), // O
        actualPayableAmt    : (row[15] || "0.00").toString().trim(), // P
        tdsAmount           : (row[16] || "0.00").toString().trim(), // Q
        actualPayable       : (row[17] || "0.00").toString().trim(), // R ✅
        paidAmount          : (row[18] || "0.00").toString().trim(), // S
      }))
      .reverse();

    // ── Aggregates ────────────────────────────────────────────
    let totalBill5  = 0;
    let totalOther5 = 0;
    let totalMat5   = 0;
    let totalNet    = 0;
    let totalSD     = 0;
    let totalTDS    = 0;
    let totalActual = 0;
    let totalPaid   = 0;

    transactions.forEach((tx) => {
      totalBill5  += parseFloat(tx.billAmount5.replace(/,/g, ""))         || 0;
      totalOther5 += parseFloat(tx.otherDebitAmount5.replace(/,/g, ""))   || 0;
      totalMat5   += parseFloat(tx.materialDebitAmount5.replace(/,/g, ""))|| 0;
      totalNet    += parseFloat(tx.netAmount.replace(/,/g, ""))           || 0;
      totalSD     += parseFloat(tx.sdAmount.replace(/,/g, ""))            || 0;
      totalTDS    += parseFloat(tx.tdsAmount.replace(/,/g, ""))           || 0;
      totalActual += parseFloat(tx.actualPayable.replace(/,/g, ""))       || 0;
      totalPaid   += parseFloat(tx.paidAmount.replace(/,/g, ""))          || 0;
    });

    // Balance = Actual Payable (R) - Paid Amount (S)
    const totalBalance = totalActual - totalPaid;

    const format = (num) =>
      Number(num).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });

    res.json({
      success            : true,
      totalBillAmount5   : format(totalBill5),
      totalOtherDebit    : format(totalOther5),
      totalMaterialDebit : format(totalMat5),
      totalNetAmount     : format(totalNet),     // L col
      totalSDAmount      : format(totalSD),      // O col
      totalTDSAmount     : format(totalTDS),     // Q col
      totalActualPayable : format(totalActual),  // R col ✅
      totalPaidAmount    : format(totalPaid),    // S col
      totalBalance       : format(totalBalance), // Balance
      totalTransactions  : transactions.length,
      transactions,
      debug: {
        rowsFetched    : rows.length,
        firstRowSample : rows[0]               || null,
        lastRowSample  : rows[rows.length - 1] || null,
        sampleTx       : transactions[0]       || null,
      },
    });

  } catch (error) {
    console.error("Error in /laser-data:", error);
    res.status(500).json({
      success: false,
      error  : "Failed to fetch Lazer Data",
      details: error.message || "Unknown error",
    });
  }
});


module.exports = router;