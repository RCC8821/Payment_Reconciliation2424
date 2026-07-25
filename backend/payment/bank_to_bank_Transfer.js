
const express = require('express');
const { sheets, spreadsheetId } = require('../config/googleSheet');
const router = express.Router();

// ══════════════════════════════════════════════════════════════════════════
// GET: Pending Bank-to-Bank Transfers
// ══════════════════════════════════════════════════════════════════════════
router.get('/GET-Actual-Transfer-In-Out', async (req, res) => {
  try {
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: 'A/C To A/C Transfer!A7:M',
    });

    let rows = response.data.values || [];

    if (rows.length === 0) {
      return res.json({ success: true, data: [] });
    }

    const filteredData = rows
      .filter((row) => row[11] && !row[12])
      .map((row) => ({
        timestamp:                  (row[0]  || '').toString().trim(),
        uid:                        (row[1]  || '').toString().trim(),
        Transfer_A_C_Name:          (row[2]  || '').toString().trim(),
        Transfer_Received_A_C_Name: (row[3]  || '').toString().trim(),
        Amount:                     (row[4]  || '').toString().trim(),
        PaymentMode:                (row[5]  || '').toString().trim(),
        PAYMENT_DETAILS:            (row[6]  || '').toString().trim(),
        PAYMENT_DATE:               (row[7]  || '').toString().trim(),
        Remark:                     (row[8]  || '').toString().trim(),
        planned2:                   (row[11] || '').toString().trim(),
        actual2:                    (row[12] || '').toString().trim(),
      }));

    res.json({ success: true, data: filteredData });
  } catch (error) {
    console.error('GET /GET-Actual-Transfer-In-Out:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch data' });
  }
});

// ══════════════════════════════════════════════════════════════════════════
// POST: Update Actual Bank-to-Bank Transfer
// Columns Updated: N (Status), P (Remark), Q (Payment Date)
// ══════════════════════════════════════════════════════════════════════════
router.post('/update-Actual-bank-To-bank', async (req, res) => {
  console.log('═══════════════════════════════════');
  console.log('📥 Received body:', JSON.stringify(req.body, null, 2));
  console.log('═══════════════════════════════════');

  try {
    const { UID, status, remark, paymentDate } = req.body;

    // ── Validation ──────────────────────────────────────────────────────
    if (!UID || !UID.trim()) {
      return res.status(400).json({
        success: false,
        message: 'UID is required',
      });
    }

    const trimmedUID = UID.trim().toUpperCase();

    // ── Format Payment Date (YYYY-MM-DD → DD/MM/YYYY) for Q Column ──────
    let formattedPaymentDate = '';
    if (paymentDate && paymentDate.trim()) {
      const rawDate = paymentDate.trim();
      if (rawDate.includes('-') && rawDate.split('-')[0].length === 4) {
        // YYYY-MM-DD → DD/MM/YYYY
        const [y, mo, d] = rawDate.split('-');
        formattedPaymentDate = `${d}/${mo}/${y}`;
      } else {
        formattedPaymentDate = rawDate;
      }
    }

    console.log('🔍 Searching UID:', trimmedUID);
    console.log('📅 Payment Date (Q column):', formattedPaymentDate);

    // ── Fetch UID column ────────────────────────────────────────────────
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: 'A/C To A/C Transfer!B7:B',
    });

    const uidRows = response.data.values || [];

    // ── Find matching row ──────────────────────────────────────────────
    const rowIndex = uidRows.findIndex((row) => {
      if (!row[0]) return false;
      return row[0].toString().trim().toUpperCase() === trimmedUID;
    });

    if (rowIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Row not found with this UID',
        searchedUID: UID,
      });
    }

    const sheetRowNumber = 7 + rowIndex;

    console.log('📍 Updating row:', sheetRowNumber);

    // ── Batch Update: N (Status), P (Remark), Q (Payment Date) ──────────
    await sheets.spreadsheets.values.batchUpdate({
      spreadsheetId,
      resource: {
        valueInputOption: 'USER_ENTERED',
        data: [
          {
            range:  `A/C To A/C Transfer!N${sheetRowNumber}`,
            values: [[status || '']],
          },
          {
            range:  `A/C To A/C Transfer!P${sheetRowNumber}`,
            values: [[remark || '']],
          },
          {
            range:  `A/C To A/C Transfer!Q${sheetRowNumber}`, // ✅ NEW - Date
            values: [[formattedPaymentDate]],
          },
        ],
      },
    });

    console.log('✅ Updated successfully');

    res.json({
      success:    true,
      message:    'Actual Bank Transfer updated successfully',
      updatedUID: UID,
      row:        sheetRowNumber,
      updatedData: {
        N_Status:      status,
        P_Remark:      remark,
        Q_PaymentDate: formattedPaymentDate,
      },
    });

  } catch (error) {
    console.error('❌ Update error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error:   error.message,
    });
  }
});

module.exports = router;