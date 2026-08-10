// const express = require("express");
  
// const { sheets, Summary_ID,OUTSTANDING_ID , SPREADSHEET_LASER_ID} = require("../config/googleSheet");

// const router = express.Router();

// router.get("/Summary-main", async (req, res) => {
//   try {
//     if (!Summary_ID) {
//       return res.status(500).json({
//         success: false,
//         error: "Summary_ID is not configured",
//       });
//     }

//     const response = await sheets.spreadsheets.values.get({
//       spreadsheetId: Summary_ID,
//       range: "All_Bank_Summary!A3:G", // Adjust 1000 → higher if more rows expected
//       valueRenderOption: "FORMATTED_VALUE", // Keeps commas in numbers like "23,292,700.00"
//     });

//     const rows = response.data.values || [];

//     if (rows.length < 2) {
//       return res.json({
//         success: true,
//         message: "Not enough data found in sheet",
//         inTotal: null,
//         outTotal: null,
//         transactions: [],
//       });
//     }

//     // ────────────────────────────────────────────────
//     // TOTAL row → usually the very first row (index 0)
//     // IN total is in column F (index 5), OUT in G (index 6)
//     // ────────────────────────────────────────────────
//     const totalRow = rows[0] || [];

//     let inTotal = totalRow[5] || null; // F column → "IN" Amount total
//     let outTotal = totalRow[6] || null; // G column → "OUT" Expenses total

//     // Fallback: if somehow shifted, check nearby columns
//     if (!inTotal && totalRow[4]) inTotal = totalRow[4];
//     if (!outTotal && totalRow[5]) outTotal = totalRow[5]; // rare case

//     // Optional: clean numbers for calculation (remove commas)
//     let balanceDiff = null;
//     if (inTotal && outTotal) {
//       const inClean = parseFloat(inTotal.toString().replace(/,/g, "")) || 0;
//       const outClean = parseFloat(outTotal.toString().replace(/,/g, "")) || 0;
//       balanceDiff = (inClean - outClean).toFixed(2);
//     }

//     // ────────────────────────────────────────────────
//     // Transactions: start from row 1 (A4 onwards)
//     // ────────────────────────────────────────────────
//     const transactions = rows
//       .slice(1)
//       .filter((row) => {
//         // Keep only rows that have a valid date in column A
//         return (
//           row &&
//           row.length >= 5 &&
//           row[0] &&
//           row[0].trim() !== "" &&
//           !row[0].toLowerCase().includes("total")
//         );
//       })
//       .map((row) => ({
//         date: row[0] || "", // A - DATE
//         siteName: row[1] || "", // B - Site Name
//         vendorName: row[2] || "", // C - Vendor Name
//         bankName: row[3] || "", // D - Bank Name
//         expHead: row[4] || "", // E - Exp Head
//         inAmount: row[5] || "0.00", // F - "IN" Amount
//         outAmount: row[6] || "0.00", // G - "OUT" Expenses
//       })).reverse();
      

//     // Final response
//     res.json({
//       success: true,
//       inTotal: inTotal, // should now be "23,292,700.00" or similar
//       outTotal: outTotal, // "37,944,961.12"
//       netBalance: balanceDiff, // IN - OUT as string with 2 decimals
//       totalTransactions: transactions.length,
//       transactions: transactions,
//       // Optional debug (remove in production)
//       debug: {
//         rowsFetched: rows.length,
//         firstRow: totalRow.slice(0, 7), // first 7 cells of total row
//         sampleTx: transactions[0] ? transactions[0] : null,
//       },
//     });
//   } catch (error) {
//     console.error("Error in /Summary-main:", error);
//     res.status(500).json({
//       success: false,
//       error: "Failed to fetch bank summary data",
//       details: error.message || "Unknown error",
//     });
//   }
// });





// router.get("/Bank-Balance",async (req,res)=>{
//     try {

//     const response = await sheets.spreadsheets.values.get({
//       spreadsheetId:Summary_ID,
//       range: 'Bank Balance!A2:B',
//     });

//     let rows = response.data.values || [];

//     if (rows.length === 0) {
//       return res.json({ success: true, data: [] });
//     }

  
//     const filteredData = rows
//     //  .filter(row => row[12] && !row[13])
//       .map(row => ({
//         BankName: (row[0] || '').toString().trim(),
//         Balance: (row[1] || '').toString().trim(),
       
//       }));

//     res.json({ success: true, data: filteredData });
//   } catch (error) {
//     console.error('GET /Bank Balnace:', error);
//     res.status(500).json({ success: false, error: 'Failed to fetch data' });
//   }
// })





// router.get("/outStanding", async (req, res) => {
//   try {
//     if (!OUTSTANDING_ID) {
//       return res.status(500).json({
//         success: false,
//         error: "OUTSTANDING_ID is not configured",
//       });
//     }

//     const response = await sheets.spreadsheets.values.get({
//       spreadsheetId: OUTSTANDING_ID,
//       range: "Out_Standing_Data!A3:J", // ← adjust end row if needed
//       valueRenderOption: "FORMATTED_VALUE",
//     });

//     const rows = response.data.values || [];

//     if (rows.length === 0) {
//       return res.json({
//         success: true,
//         message: "No data found in sheet",
//         totalOutstanding: "0.00",
//         totalNetAmount: "0.00",
//         totalPaidAmount: "0.00",
//         transactions: [],
//       });
//     }

//     // ────────────────────────────────────────────────
//     // Map rows to meaningful objects
//     // Assuming header is already skipped (data starts A3)
//     // ────────────────────────────────────────────────
//     const transactions = rows
//       .filter((row) => {
//         // Skip completely empty rows or total rows
//         if (!row || row.length < 6) return false;
//         const date = (row[0] || "").toString().trim();
//         return date !== "" && !date.toLowerCase().includes("total");
//       })
//       .map((row) => ({
//         date       : row[0] || "",           // A - Date
//         siteName   : row[1] || "",           // B - Site Name
//         vendorName : row[2] || "",           // C - Vendor Name
//         billNo     : row[3] || "", 
//         billDate: row[4] || "",          // D - Bill. No
//         billPDF: row[5] || "",          // D - Bill. No
//         expHead    : row[6] || "",           // E - Exp. Head
//         netAmount  : row[7] || "0.00",       // F - Net Amount
//         paidAmount : row[8] || "0.00",       // G - Paid Amount
//         balance    : row[9] || "0.00",       // H - Balance (most important)
//       }))
//       .reverse(); // newest first (optional — remove if you want oldest first)

//     // ────────────────────────────────────────────────
//     // Calculate aggregates from the data itself
//     // (more reliable than depending on a "total row")
//     // ────────────────────────────────────────────────
//     let totalNet   = 0;
//     let totalPaid  = 0;
//     let totalOut   = 0;

//     transactions.forEach((tx) => {
//       const net   = parseFloat(tx.netAmount.toString().replace(/,/g, ""))   || 0;
//       const paid  = parseFloat(tx.paidAmount.toString().replace(/,/g, ""))  || 0;
//       const bal   = parseFloat(tx.balance.toString().replace(/,/g, ""))     || 0;

//       totalNet  += net;
//       totalPaid += paid;
//       totalOut  += bal;   // ← usually what you want to show as "Outstanding"
//     });

//     const format = (num) => Number(num).toLocaleString("en-IN", {
//       minimumFractionDigits: 2,
//       maximumFractionDigits: 2,
//     });

//     // Final response
//     res.json({
//       success: true,
//       totalNetAmount    : format(totalNet),
//       totalPaidAmount   : format(totalPaid),
//       totalOutstanding  : format(totalOut),      // ← most important value
//       totalTransactions : transactions.length,
//       transactions,
//       // Optional debug info (remove in production)
//       debug: {
//         rowsFetched: rows.length,
//         firstRowSample: rows[0] || null,
//         lastRowSample: rows[rows.length - 1] || null,
//       },
//     });

//   } catch (error) {
//     console.error("Error in /outStanding:", error);
//     res.status(500).json({
//       success: false,
//       error: "Failed to fetch outstanding data",
//       details: error.message || "Unknown error",
//     });
//   }
// });



// module.exports = router;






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
router.get("/laser-data", async (req, res) => {
  try {
    // ── 1. Guard: make sure the ID is configured ──────────────
    if (!SPREADSHEET_LASER_ID) {
      return res.status(500).json({
        success: false,
        error: "SPREADSHEET_LASER_ID is not configured",
      });
    }

    // ── 2. Fetch data from Google Sheet ───────────────────────
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_LASER_ID,
      range: "Lazer Data!A2:G",          // sheet name → "Lazer Data"
      valueRenderOption: "FORMATTED_VALUE", // keeps commas in numbers
    });

    const rows = response.data.values || [];

    // ── 3. Empty sheet guard ──────────────────────────────────
    if (rows.length === 0) {
      return res.json({
        success: true,
        message: "No data found in Lazer Data sheet",
        totalNetAmount: "0.00",
        totalPaidAmount: "0.00",
        totalBalance: "0.00",
        totalTransactions: 0,
        transactions: [],
      });
    }

    // ── 4. Map rows → objects ─────────────────────────────────
    const transactions = rows
      .filter((row) => {
        // Skip empty rows and any "total" summary rows
        if (!row || row.length < 1) return false;
        const date = (row[0] || "").toString().trim();
        return date !== "" && !date.toLowerCase().includes("total");
      })
      .map((row) => ({
        date       : (row[0] || "").toString().trim(),   // A - Date
        siteName   : (row[1] || "").toString().trim(),   // B - Site Name
        vendorName : (row[2] || "").toString().trim(),   // C - Vendor Name
        expHead    : (row[3] || "").toString().trim(),   // D - Exp. Head
        netAmount  : (row[4] || "0.00").toString().trim(), // E - Net Amount
        paidAmount : (row[5] || "0.00").toString().trim(), // F - Paid Amount
        balance    : (row[6] || "0.00").toString().trim(), // G - Balance
      }))
      .reverse(); // newest first — remove .reverse() if you want oldest first

    // ── 5. Aggregate totals ───────────────────────────────────
    let totalNet  = 0;
    let totalPaid = 0;
    let totalBal  = 0;

    transactions.forEach((tx) => {
      totalNet  += parseFloat(tx.netAmount.replace(/,/g, ""))  || 0;
      totalPaid += parseFloat(tx.paidAmount.replace(/,/g, "")) || 0;
      totalBal  += parseFloat(tx.balance.replace(/,/g, ""))    || 0;
    });

    // Helper: format numbers Indian style with 2 decimals
    const format = (num) =>
      Number(num).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });

    // ── 6. Send response ──────────────────────────────────────
    res.json({
      success          : true,
      totalNetAmount   : format(totalNet),   // total of Net Amount column
      totalPaidAmount  : format(totalPaid),  // total of Paid Amount column
      totalBalance     : format(totalBal),   // total outstanding balance
      totalTransactions: transactions.length,
      transactions,
      // ── optional debug info (remove in production) ──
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