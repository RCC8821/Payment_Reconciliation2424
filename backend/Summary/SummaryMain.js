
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

// ─────────────────────────────────────────────────────────────
// ✅ GET /laser-data  ← NEW ROUTE
// Sheet  : "Lazer Data"
// Range  : A2:G  (Date | Site Name | Vendor Name |
//                  Exp. Head | Net Amount | Paid Amount | Balance)
// ─────────────────────────────────────────────────────────────




// router.get("/laser-data", async (req, res) => {
//   try {
//     if (!SPREADSHEET_LASER_ID) {
//       return res.status(500).json({
//         success: false,
//         error: "SPREADSHEET_LASER_ID is not configured",
//       });
//     }

//     const response = await sheets.spreadsheets.values.get({
//       spreadsheetId: SPREADSHEET_LASER_ID,
//       range: "Lazer Data!A2:P",  // ✅ A to P
//       valueRenderOption: "FORMATTED_VALUE",
//     });

//     const rows = response.data.values || [];

//     if (rows.length === 0) {
//       return res.json({
//         success: true,
//         message: "No data found in Lazer Data sheet",
//         totalNetAmount    : "0.00",
//         totalSDAmount     : "0.00",
//         totalTDSAmount    : "0.00",
//         totalActualPayable: "0.00",
//         totalPaidAmount   : "0.00",
//         totalBalance      : "0.00",
//         totalTransactions : 0,
//         transactions      : [],
//       });
//     }

//     // ── Column Index Map ──────────────────────────────────────
//     // A=0  Date
//     // B=1  Project_Name
//     // C=2  Vendor_Contractor_Name
//     // D=3  Exp. Head
//     // E=4  Basic_Value
//     // F=5  CGST
//     // G=6  SGST
//     // H=7  IGST
//     // I=8  Net_Amount          ← Total Billed
//     // J=9  Transport Without GST
//     // K=10 Transport GST
//     // L=11 SD_Amount           ← SD Amount
//     // M=12 Actual_Payable_Amount ← Actual Payable
//     // N=13 TDS_Amount          ← TDS
//     // O=14 Net_Amount (Actual Paid) ← Actual Paid
//     // P=15 Paid_Amount         ← Paid Amount

//     const transactions = rows
//       .filter((row) => {
//         if (!row || row.length < 1) return false;
//         const date = (row[0] || "").toString().trim();
//         return date !== "" && !date.toLowerCase().includes("total");
//       })
//       .map((row) => ({
//         date              : (row[0]  || "").toString().trim(),  // A
//         projectName       : (row[1]  || "").toString().trim(),  // B
//         vendorName        : (row[2]  || "").toString().trim(),  // C
//         expHead           : (row[3]  || "").toString().trim(),  // D
//         basicValue        : (row[4]  || "0.00").toString().trim(), // E
//         cgst              : (row[5]  || "0.00").toString().trim(), // F
//         sgst              : (row[6]  || "0.00").toString().trim(), // G
//         igst              : (row[7]  || "0.00").toString().trim(), // H
//         netAmount         : (row[8]  || "0.00").toString().trim(), // I ← Total Billed
//         transportWithout  : (row[9]  || "0.00").toString().trim(), // J
//         transportGST      : (row[10] || "0.00").toString().trim(), // K
//         sdAmount          : (row[11] || "0.00").toString().trim(), // L ← SD Amount
//         actualPayable     : (row[12] || "0.00").toString().trim(), // M ← Actual Payable
//         tdsAmount         : (row[13] || "0.00").toString().trim(), // N ← TDS
//         actualPaid        : (row[14] || "0.00").toString().trim(), // O ← Actual Paid
//         paidAmount        : (row[15] || "0.00").toString().trim(), // P ← Paid Amount
//       }))
//       .reverse();

//     // ── Aggregates ────────────────────────────────────────────
//     let totalNet        = 0;
//     let totalSD         = 0;
//     let totalTDS        = 0;
//     let totalActual     = 0;
//     let totalPaid       = 0;

//     transactions.forEach((tx) => {
//       totalNet    += parseFloat(tx.netAmount.replace(/,/g, ""))      || 0;
//       totalSD     += parseFloat(tx.sdAmount.replace(/,/g, ""))       || 0;
//       totalTDS    += parseFloat(tx.tdsAmount.replace(/,/g, ""))      || 0;
//       totalActual += parseFloat(tx.actualPayable.replace(/,/g, ""))  || 0;
//       totalPaid   += parseFloat(tx.paidAmount.replace(/,/g, ""))     || 0;
//     });

//     // Balance = Net Amount - Paid Amount
//     const totalBalance = totalNet - totalPaid;

//     const format = (num) =>
//       Number(num).toLocaleString("en-IN", {
//         minimumFractionDigits: 2,
//         maximumFractionDigits: 2,
//       });

//     res.json({
//       success            : true,
//       totalNetAmount     : format(totalNet),     // I col total
//       totalSDAmount      : format(totalSD),      // L col total
//       totalTDSAmount     : format(totalTDS),     // N col total
//       totalActualPayable : format(totalActual),  // M col total
//       totalPaidAmount    : format(totalPaid),    // P col total
//       totalBalance       : format(totalBalance), // Net - Paid
//       totalTransactions  : transactions.length,
//       transactions,
//       debug: {
//         rowsFetched    : rows.length,
//         firstRowSample : rows[0]               || null,
//         lastRowSample  : rows[rows.length - 1] || null,
//         sampleTx       : transactions[0]       || null,
//       },
//     });

//   } catch (error) {
//     console.error("Error in /laser-data:", error);
//     res.status(500).json({
//       success: false,
//       error  : "Failed to fetch Lazer Data",
//       details: error.message || "Unknown error",
//     });
//   }
// });


router.get("/laser-data", async (req, res) => {
  try {
    if (!SPREADSHEET_LASER_ID) {
      return res.status(500).json({
        success: false,
        error: "SPREADSHEET_LASER_ID is not configured",
      });
    }

    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_LASER_ID,
      range: "Lazer Data!A2:P",
      valueRenderOption: "FORMATTED_VALUE",
    });

    const rows = response.data.values || [];

    if (rows.length === 0) {
      return res.json({
        success: true,
        message: "No data found in Lazer Data sheet",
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

    // ── Column Index Map (Actual Sheet) ───────────────────────
    // A=0  Date
    // B=1  Project_Name
    // C=2  Vendor_Contractor_Name
    // D=3  Exp. Head
    // E=4  Basic_Value
    // F=5  CGST
    // G=6  SGST
    // H=7  IGST
    // I=8  Net_Amount (Total Billed)      ← 10,64,94,510.69
    // J=9  Transport Without GST
    // K=10 Transport GST
    // L=11 SD_Amount                       ← 39,83,954.22
    // M=12 Acutual_Payble_Amount          ← 10,22,47,149.40 (IGNORE)
    // N=13 TDS_Amount                      ← 7,78,651.00
    // O=14 Net_Amount (ACTUAL PAYABLE)    ← 8,92,50,282.28 ✅
    // P=15 Paid_Amount                     ← 8,77,23,484.29

    const transactions = rows
      .filter((row) => {
        if (!row || row.length < 1) return false;
        const date = (row[0] || "").toString().trim();
        return date !== "" && !date.toLowerCase().includes("total");
      })
      .map((row) => ({
        date              : (row[0]  || "").toString().trim(),
        projectName       : (row[1]  || "").toString().trim(),
        vendorName        : (row[2]  || "").toString().trim(),
        expHead           : (row[3]  || "").toString().trim(),
        basicValue        : (row[4]  || "0.00").toString().trim(),
        cgst              : (row[5]  || "0.00").toString().trim(),
        sgst              : (row[6]  || "0.00").toString().trim(),
        igst              : (row[7]  || "0.00").toString().trim(),
        netAmount         : (row[8]  || "0.00").toString().trim(),  // I ← Total Billed
        transportWithout  : (row[9]  || "0.00").toString().trim(),  // J
        transportGST      : (row[10] || "0.00").toString().trim(),  // K
        sdAmount          : (row[11] || "0.00").toString().trim(),  // L ← SD
        acutualPaybleAmt  : (row[12] || "0.00").toString().trim(),  // M (ignore)
        tdsAmount         : (row[13] || "0.00").toString().trim(),  // N ← TDS
        actualPayable     : (row[14] || "0.00").toString().trim(),  // O ← ✅ ACTUAL PAYABLE
        paidAmount        : (row[15] || "0.00").toString().trim(),  // P ← Paid Amount
      }))
      .reverse();

    // ── Aggregates ────────────────────────────────────────────
    let totalNet    = 0;  // I column
    let totalSD     = 0;  // L column
    let totalTDS    = 0;  // N column
    let totalActual = 0;  // O column ✅
    let totalPaid   = 0;  // P column

    transactions.forEach((tx) => {
      totalNet    += parseFloat(tx.netAmount.replace(/,/g, ""))     || 0;
      totalSD     += parseFloat(tx.sdAmount.replace(/,/g, ""))      || 0;
      totalTDS    += parseFloat(tx.tdsAmount.replace(/,/g, ""))     || 0;
      totalActual += parseFloat(tx.actualPayable.replace(/,/g, "")) || 0; // ✅ O col
      totalPaid   += parseFloat(tx.paidAmount.replace(/,/g, ""))    || 0;
    });

    // Balance = Net Amount - Paid Amount
    const totalBalance = totalNet - totalPaid;

    const format = (num) =>
      Number(num).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });

    res.json({
      success            : true,
      totalNetAmount     : format(totalNet),     // I col → 10,64,94,510.69
      totalSDAmount      : format(totalSD),      // L col → 39,83,954.22
      totalTDSAmount     : format(totalTDS),     // N col → 7,78,651.00
      totalActualPayable : format(totalActual),  // O col → 8,92,50,282.28 ✅
      totalPaidAmount    : format(totalPaid),    // P col → 8,77,23,484.29
      totalBalance       : format(totalBalance), // Net - Paid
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