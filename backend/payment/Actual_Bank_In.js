const express = require('express');
const { sheets, spreadsheetId } = require('../config/googleSheet');
const router = express.Router();


router.get('/GET-Actual-Bank-In', async (req, res) => {
  try {
    // Fetch columns A to L starting from row 7 (A7:L)
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: 'Client_Payment_In_FMS!A7:N',
    });

    let rows = response.data.values || [];

    if (rows.length === 0) {
      return res.json({ success: true, data: [] });
    }

  
    const filteredData = rows
     .filter(row => row[12] && !row[13])
      .map(row => ({
        // timestamp: (row[0] || '').toString().trim(),
        uid: (row[1] || '').toString().trim(),
        SiteName: (row[2] || '').toString().trim(),
        Amount: (row[3] || '').toString().trim(),
        CGST: (row[4] || '').toString().trim(),
        SGST: (row[5] || '').toString().trim(),
        NetAmount: (row[6] || '').toString().trim(),
        RccCreditAccountName: (row[7] || '').toString().trim(),
        PaymentMode: (row[8] || '').toString().trim(),
        ChequeNo: (row[9] || '').toString().trim(),
        ChequeDate: (row[10] || '').toString().trim(),
        ChequePhoto: (row[11] || '').toString().trim(),
        planned2: (row[12] || '').toString().trim(),
        actual2: (row[13] || '').toString().trim(),
      }));

    res.json({ success: true, data: filteredData });
  } catch (error) {
    console.error('GET /payment-Reconsilation:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch data' });
  }
});








router.post('/update-Actual-Bank-In', async (req, res) => {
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

    // ── Format Payment Date (YYYY-MM-DD → DD/MM/YYYY) for S Column ──────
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
    console.log('📅 Payment Date (S column):', formattedPaymentDate);

    // ── Fetch UID column ────────────────────────────────────────────────
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: 'Client_Payment_In_FMS!B7:B',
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

    // ── Batch Update - O (Status), Q (Remark), S (Payment Date) ─────────
    await sheets.spreadsheets.values.batchUpdate({
      spreadsheetId,
      resource: {
        valueInputOption: 'USER_ENTERED',
        data: [
          {
            range: `Client_Payment_In_FMS!O${sheetRowNumber}`,
            values: [[status || '']],
          },
          {
            range: `Client_Payment_In_FMS!Q${sheetRowNumber}`,
            values: [[remark || '']],
          },
          {
            range: `Client_Payment_In_FMS!S${sheetRowNumber}`, // ✅ NEW - Date
            values: [[formattedPaymentDate]],
          },
        ],
      },
    });

    console.log('✅ Updated successfully');

    res.json({
      success: true,
      message: 'Actual Bank In updated successfully',
      updatedUID: UID,
      row: sheetRowNumber,
      updatedData: {
        O_Status:      status,
        Q_Remark:      remark,
        S_PaymentDate: formattedPaymentDate,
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