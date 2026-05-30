/**
 * ============================================================================
 * GATE SCANNER & ATTENDANCE ROUTE HANDLERS (MySQL + Express.js)
 * ============================================================================
 * 
 * --- CONCEPT EXPLANATION FOR BEGINNERS ---
 * 
 * 1. SIMULATING HARDWARE TRIGGERS (Gate Scanner logic):
 *    When a student enters or exits the hostel building, a gate scanner sweeps their ID card. 
 *    The hardware simulator posts their registration number to this API. 
 *    We query MySQL to verify the student's registration exists:
 *    `SELECT * FROM users WHERE registrationNo = ? AND role = 'student' LIMIT 1`
 * 
 * 2. CURFEW TRIGGERS (Real-time Business Logic):
 *    We write standard JavaScript curfew calculations inside our route. If a student is returning 
 *    (`status === 'In'`) and the current local system hour is 10:00 PM or later (hours >= 22), 
 *    we override their entry status to 'Late' automatically before writing the record to MySQL!
 * 
 * 3. RETRIEVING CREATED LOGS (Populated response):
 *    After inserting the attendance row, we query MySQL again using a standard `INNER JOIN` 
 *    to return the full log alongside the student's user profile details in the JSON response, 
 *    mimicking Mongoose populate.
 */

const express = require('express');
const router = express.Router();
const { query } = require('../config/db');
const { dataMapper } = require('../config/dbHelpers');
const { protect, authorize } = require('../middleware/authMiddleware');
const { insertStudentNotification } = require('./announcement.routes');

/**
 * @route   POST /api/attendance
 * @desc    Submit a gate in/out log (Simulated scanner trigger or manager input)
 * @access  Private (Managers only)
 */
router.post('/', protect, authorize('manager'), async (req, res) => {
  try {
    // Accept EITHER email OR registrationNo — flexible student identity lookup
    const { email, registrationNo, status, remarks } = req.body;

    if (!email && !registrationNo) {
      return res.status(400).json({ success: false, error: 'Provide either student email or registration number' });
    }

    // 1. Validation: Build flexible WHERE clause based on whichever identifier is supplied
    let lookupSql;
    let lookupParam;

    if (email) {
      // Email takes priority if both are somehow provided
      lookupSql = 'SELECT id, name, email, registrationNo FROM users WHERE email = ? AND role = "student" LIMIT 1';
      lookupParam = email.toLowerCase().trim();
    } else {
      lookupSql = 'SELECT id, name, email, registrationNo FROM users WHERE registrationNo = ? AND role = "student" LIMIT 1';
      lookupParam = registrationNo.trim();
    }

    const [userRows] = await query(lookupSql, [lookupParam]);

    if (!userRows || userRows.length === 0) {
      const identifier = email || registrationNo;
      return res.status(404).json({ success: false, error: `No student resident found with identifier '${identifier}'` });
    }
    const studentUser = userRows[0];

    // 2. Formatting: Get current local time string (e.g. "09:30 PM")
    const now = new Date();
    const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    // 3. Curfew Logic: If entering (In) past 10:00 PM (22:00 hours), mark as 'Late'
    let checkStatus = status || 'In';
    const hours = now.getHours();
    if (checkStatus === 'In' && hours >= 22) {
      checkStatus = 'Late';
    }

    // 4. SQL Write: Insert gate check record into MySQL
    // Explicitly coerce remarks to null (not undefined) to prevent MySQL bind parameter error
    const safeRemarks = (remarks !== undefined && remarks !== null) ? String(remarks) : null;
    const [result] = await query(
      'INSERT INTO attendances (studentId, date, status, time, remarks) VALUES (?, CURDATE(), ?, ?, ?)',
      [studentUser.id, checkStatus, timeString, safeRemarks]
    );

    // 5. SQL Fetch: Retrieve and populate the newly created row to return to client
    const [newLogRows] = await query(
      `SELECT 
        a.id, a.studentId, a.date, a.status, a.time, a.remarks, a.createdAt, a.updatedAt,
        u.name AS student_name, u.email AS student_email, u.registrationNo AS student_regNo
      FROM attendances a
      INNER JOIN users u ON a.studentId = u.id
      WHERE a.id = ? LIMIT 1`,
      [result.insertId]
    );

    // 6. Trigger late-entry notification for curfew violations
    if (checkStatus === 'Late') {
      await insertStudentNotification(
        studentUser.id,
        `⚠️ Curfew Alert — Late Entry Logged`,
        `A late curfew entry was recorded at ${timeString} on ${new Date().toLocaleDateString('en-PK')}. Repeated late entries may result in disciplinary action. Please adhere to the 10:00 PM curfew.`,
        req.user.id
      );
    }

    res.status(201).json({ 
      success: true, 
      message: `Gate ${checkStatus} logged for ${studentUser.name}`, 
      data: dataMapper.attendance(newLogRows[0]) 
    });
  } catch (error) {
    console.error('Create gate log error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @route   GET /api/attendance
 * @desc    Fetch gate logs (Students see their own logs, Managers see all)
 * @access  Private
 */
router.get('/', protect, async (req, res) => {
  try {
    let sql = `
      SELECT 
        a.id, a.studentId, a.date, a.status, a.time, a.remarks, a.createdAt, a.updatedAt,
        u.name AS student_name, u.email AS student_email, u.registrationNo AS student_regNo
      FROM attendances a
      INNER JOIN users u ON a.studentId = u.id
      WHERE 1=1
    `;
    const params = [];

    // Role scoping
    if (req.user.role === 'student') {
      sql += ' AND a.studentId = ?';
      params.push(req.user.id);
    } else {
      const { status } = req.query;
      if (status) {
        sql += ' AND a.status = ?';
        params.push(status);
      }
    }

    sql += ' ORDER BY a.createdAt DESC';

    const [rows] = await query(sql, params);

    const formattedLogs = rows.map(dataMapper.attendance);

    res.json({ success: true, count: formattedLogs.length, data: formattedLogs });
  } catch (error) {
    console.error('Fetch Logs Error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
