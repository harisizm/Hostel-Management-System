/**
 * ============================================================================
 * BILLING & LEDGER CHALLAN ROUTE HANDLERS (MySQL + Express.js)
 * ============================================================================
 * 
 * --- CONCEPT EXPLANATION FOR BEGINNERS ---
 * 
 * 1. BACKEND CALCULATIONS VS DATABASE HOOKS:
 *    In Mongoose, we used a `pre('validate')` schema hook to automatically add the 
 *    `totalAmount = hostelFee + messFee + fine`.
 *    In a raw SQL flow, we do this calculation explicitly and transparently inside our 
 *    JavaScript route handler *before* writing the query. This keeps the logic simple, 
 *    visible, and easy to debug for beginners.
 * 
 * 2. UNIQUE INVOICE GENERATION:
 *    Every ledger invoice needs a unique signature ID (e.g., `INV-1716942183921`).
 *    We generate this using a standard timestamp signature prefix: `INV-\${Date.now()}`.
 * 
 * 3. DYNAMIC CONDITIONAL UPDATES (Status transitions):
 *    When a manager updates a bill's payment status, we change the ledger state.
 *    If status transitions from 'Pending' to 'Paid', we automatically set the `paymentDate` 
 *    column to `NOW()` (the current timestamp). If it is unpaid (set back to 'Pending'), 
 *    we reset `paymentDate` back to `NULL`.
 * 
 * 4. STANDARD SQL JOIN FOR LEDGER DIRECTORY:
 *    When querying fee challans, we join `fees` with `users` to display student names, 
 *    registration details, and CNICs next to each invoice row:
 *    `FROM fees f INNER JOIN users u ON f.studentId = u.id`
 */

const express = require('express');
const router = express.Router();
const { query } = require('../config/db');
const { dataMapper } = require('../config/dbHelpers');
const { protect, authorize } = require('../middleware/authMiddleware');
const { insertStudentNotification } = require('./announcement.routes');

/**
 * @route   POST /api/fees
 * @desc    Generate and publish a new monthly fee invoice challan for a student
 * @access  Private (Managers only)
 */
router.post('/', protect, authorize('manager'), async (req, res) => {
  try {
    const { studentId, month, hostelFee, messFee, fine, services, roomDetails } = req.body;

    // 1. Validation: Ensure student exists
    const [studentExists] = await query('SELECT id FROM users WHERE id = ? AND role = "student" LIMIT 1', [studentId]);
    if (!studentExists || studentExists.length === 0) {
      return res.status(404).json({ success: false, error: 'Student resident not found in system' });
    }

    // 2. Arithmetic: Calculate the total dues sum explicitly
    const totalAmount = (hostelFee || 0) + (messFee || 0) + (fine || 0);

    // 3. Invoice signature: Generate unique timestamped invoice key
    const invoiceNumber = `INV-${Date.now()}`;

    // 4. SQL Write: Insert challan ledger row into MySQL
    const [result] = await query(
      `INSERT INTO fees (studentId, month, hostelFee, messFee, fine, totalAmount, status, paymentDate, invoiceNumber, services, roomDetails) 
       VALUES (?, ?, ?, ?, ?, ?, 'Pending', NULL, ?, ?, ?)`,
      [studentId, month, hostelFee || 0, messFee || 0, fine || 0, totalAmount, invoiceNumber, services || '', roomDetails || '']
    );

    // 5. Trigger student notification: challan generated
    await insertStudentNotification(
      studentId,
      `📄 Fee Challan Generated — ${month}`,
      `A new fee challan of Rs. ${totalAmount} has been issued for ${month}. Invoice No: ${invoiceNumber}. Please pay by the 10th of the month to avoid late fees.`,
      req.user.id
    );

    res.status(201).json({
      success: true,
      message: 'Invoice published successfully',
      data: {
        _id: result.insertId,
        id: result.insertId,
        studentId,
        month,
        totalAmount,
        invoiceNumber,
        status: 'Pending'
      }
    });
  } catch (error) {
    console.error('Create Invoice Error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @route   GET /api/fees
 * @desc    Fetch invoice history statements (Role-restricted filters applied)
 * @access  Private
 */
router.get('/', protect, async (req, res) => {
  try {
    // JOIN fees with users to capture student registration details
    let sql = `
      SELECT 
        f.id, f.studentId, f.month, f.hostelFee, f.messFee, f.fine, f.totalAmount, f.status, f.paymentDate, f.invoiceNumber, 
        f.services, f.roomDetails, f.createdAt, f.updatedAt,
        u.name AS student_name, u.email AS student_email, u.registrationNo AS student_regNo, u.cnic AS student_cnic
      FROM fees f
      INNER JOIN users u ON f.studentId = u.id
      WHERE 1=1
    `;
    const params = [];

    // Role Enforcement: Students can only retrieve their own billing invoices
    if (req.user.role === 'student') {
      sql += ' AND f.studentId = ?';
      params.push(req.user.id);
    }

    sql += ' ORDER BY f.createdAt DESC';

    const [rows] = await query(sql, params);

    // Map result rows to structured objects
    const formattedFees = rows.map(dataMapper.fee);

    res.json({ success: true, count: formattedFees.length, data: formattedFees });
  } catch (error) {
    console.error('Fetch Fees Error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @route   PUT /api/fees/:id
 * @desc    Update invoice payment status (MarksPaid / Unpaid)
 * @access  Private (Managers only)
 */
router.put('/:id', protect, authorize('manager'), async (req, res) => {
  try {
    const invoiceId = req.params.id;
    const { status } = req.body;

    // 1. Verify invoice exists
    const [invoiceRows] = await query('SELECT * FROM fees WHERE id = ? LIMIT 1', [invoiceId]);
    if (!invoiceRows || invoiceRows.length === 0) {
      return res.status(404).json({ success: false, error: 'Invoice not found' });
    }

    // 2. Set conditional variables: If status is 'Paid', capture the current timestamp
    let paymentDate = null;
    if (status === 'Paid') {
      paymentDate = new Date(); // Logs payment date
    }

    // 3. SQL Write: Update status and dynamic payment date in table
    await query(
      'UPDATE fees SET status = ?, paymentDate = ? WHERE id = ?',
      [status, paymentDate, invoiceId]
    );

    // Fetch updated row joined with student details to return
    const [updatedRows] = await query(
      `SELECT 
        f.id, f.studentId, f.month, f.hostelFee, f.messFee, f.fine, f.totalAmount, f.status, f.paymentDate, f.invoiceNumber, 
        f.services, f.roomDetails, f.createdAt, f.updatedAt,
        u.name AS student_name, u.email AS student_email, u.registrationNo AS student_regNo, u.cnic AS student_cnic
      FROM fees f
      INNER JOIN users u ON f.studentId = u.id
      WHERE f.id = ? LIMIT 1`,
      [invoiceId]
    );

    const updatedFee = dataMapper.fee(updatedRows[0]);

    // Trigger student notification on payment status change
    if (status === 'Paid') {
      await insertStudentNotification(
        updatedFee.studentId,
        `✅ Fee Payment Confirmed — ${updatedFee.month}`,
        `Your payment of Rs. ${updatedFee.totalAmount} for ${updatedFee.month} has been marked as PAID. Invoice No: ${updatedFee.invoiceNumber}. Thank you!`,
        req.user.id
      );
    }

    res.json({ success: true, data: updatedFee });
  } catch (error) {
    console.error('Update Invoice Error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @route   DELETE /api/fees/:id
 * @desc    Delete invoice challan
 * @access  Private (Managers only)
 */
router.delete('/:id', protect, authorize('manager'), async (req, res) => {
  try {
    const invoiceId = req.params.id;

    const [exists] = await query('SELECT id FROM fees WHERE id = ? LIMIT 1', [invoiceId]);
    if (!exists || exists.length === 0) {
      return res.status(404).json({ success: false, error: 'Invoice not found' });
    }

    await query('DELETE FROM fees WHERE id = ?', [invoiceId]);

    res.json({ success: true, message: 'Invoice challan deleted successfully' });
  } catch (error) {
    console.error('Delete Invoice Error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
