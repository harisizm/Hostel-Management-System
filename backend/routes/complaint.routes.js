/**
 * ============================================================================
 * COMPLAINTS & MAINTENANCE SUPPORT ROUTE HANDLERS (MySQL + Express.js)
 * ============================================================================
 * 
 * --- CONCEPT EXPLANATION FOR BEGINNERS ---
 * 
 * 1. ENUM CONSTRAINT CHECKS:
 *    When creating table structures in `db.js`, we defined specific `ENUM` values for columns:
 *    - `type`: 'Electricity', 'WiFi', 'Plumbing', 'Cleaning', 'Furniture', 'AC', 'Other'
 *    - `priority`: 'Low', 'Medium', 'High'
 *    - `status`: 'Open', 'In Progress', 'Resolved', 'Closed'
 *    If the client tries to submit a complaint with a category not defined in this ENUM list 
 *    (e.g., type = 'Catering'), the database engine rejects the insert, ensuring data safety.
 * 
 * 2. POPULATED COMPLAINTS FEED (JOIN with Submitting User):
 *    To show manager dashboard summaries of who submitted each ticket, we perform an INNER JOIN 
 *    between `complaints` and the parent `users` table:
 *    `FROM complaints c INNER JOIN users u ON c.studentId = u.id`
 * 
 * 3. ROUTE PROTECTION & SCOPING (State Filtering):
 *    - For Student Logins: They are only allowed to see tickets *they* submitted. 
 *      We enforce this by appending `AND c.studentId = ?` where we pass `req.user.id`.
 *    - For Manager Logins: They can view all maintenance tickets across all rooms.
 */

const express = require('express');
const router = express.Router();
const { query } = require('../config/db');
const { dataMapper } = require('../config/dbHelpers');
const { protect, authorize } = require('../middleware/authMiddleware');

/**
 * @route   POST /api/complaints
 * @desc    Submit a new maintenance/support ticket (Wi-Fi, electricity, plumbing)
 * @access  Private (Students only)
 */
router.post('/', protect, authorize('student'), async (req, res) => {
  try {
    const { type, title, description, priority } = req.body;
    const studentId = req.user.id; // Pull from JWT decoded payload

    // SQL Write: Insert new complaint ticket. Default status is 'Open', assigned to 'Not Assigned'.
    const [result] = await query(
      `INSERT INTO complaints (studentId, type, title, description, priority, status, assignedTo, remarks) 
       VALUES (?, ?, ?, ?, ?, 'Open', 'Not Assigned', '')`,
      [studentId, type, title, description, priority || 'Medium']
    );

    res.status(201).json({
      success: true,
      message: 'Maintenance ticket submitted successfully',
      data: {
        _id: result.insertId,
        id: result.insertId,
        studentId,
        type,
        title,
        description,
        priority: priority || 'Medium',
        status: 'Open'
      }
    });
  } catch (error) {
    console.error('Submit Complaint Error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @route   GET /api/complaints
 * @desc    Fetch all complaints (Scoped: Students view their own, Managers view all)
 * @access  Private
 */
router.get('/', protect, async (req, res) => {
  try {
    let sql = `
      SELECT 
        c.id, c.studentId, c.type, c.title, c.description, c.priority, c.status, c.assignedTo, c.remarks,
        c.statusOpenAt, c.statusInProgressAt, c.statusResolvedAt, c.statusClosedAt, c.createdAt, c.updatedAt,
        u.name AS student_name, u.registrationNo AS student_regNo
      FROM complaints c
      INNER JOIN users u ON c.studentId = u.id
      WHERE 1=1
    `;
    const params = [];

    // Role scoping
    if (req.user.role === 'student') {
      sql += ' AND c.studentId = ?';
      params.push(req.user.id);
    }

    sql += ' ORDER BY c.createdAt DESC';

    const [rows] = await query(sql, params);

    // Map result rows to structured objects
    const formattedComplaints = rows.map(dataMapper.complaint);

    res.json({ success: true, count: formattedComplaints.length, data: formattedComplaints });
  } catch (error) {
    console.error('Fetch Complaints Error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @route   PUT /api/complaints/:id
 * @desc    Update complaint ticket (Assign staff, update status, add remarks)
 * @access  Private (Managers only)
 */
router.put('/:id', protect, authorize('manager'), async (req, res) => {
  try {
    const complaintId = req.params.id;
    const { status, assignedTo, remarks } = req.body;

    // 1. Verify ticket exists
    const [exists] = await query('SELECT id FROM complaints WHERE id = ? LIMIT 1', [complaintId]);
    if (!exists || exists.length === 0) {
      return res.status(404).json({ success: false, error: 'Complaint ticket not found' });
    }

    // 2. Build SQL Update
    const updates = [];
    const params = [];

    if (status) { 
      updates.push('status = ?'); 
      params.push(status);
      
      // Update tracking timestamp dynamically based on new status
      if (status === 'Open') {
        updates.push('statusOpenAt = CURRENT_TIMESTAMP');
      } else if (status === 'In Progress') {
        updates.push('statusInProgressAt = CURRENT_TIMESTAMP');
      } else if (status === 'Resolved') {
        updates.push('statusResolvedAt = CURRENT_TIMESTAMP');
      } else if (status === 'Closed') {
        updates.push('statusClosedAt = CURRENT_TIMESTAMP');
      }
    }
    if (assignedTo !== undefined) { updates.push('assignedTo = ?'); params.push(assignedTo); }
    if (remarks !== undefined) { updates.push('remarks = ?'); params.push(remarks); }

    if (updates.length > 0) {
      params.push(complaintId);
      await query(
        `UPDATE complaints SET ${updates.join(', ')} WHERE id = ?`,
        params
      );
    }

    // Fetch updated row joined with student details
    const [updatedRows] = await query(
      `SELECT 
        c.id, c.studentId, c.type, c.title, c.description, c.priority, c.status, c.assignedTo, c.remarks, 
        c.statusOpenAt, c.statusInProgressAt, c.statusResolvedAt, c.statusClosedAt, c.createdAt, c.updatedAt,
        u.name AS student_name, u.registrationNo AS student_regNo
      FROM complaints c
      INNER JOIN users u ON c.studentId = u.id
      WHERE c.id = ? LIMIT 1`,
      [complaintId]
    );

    res.json({ success: true, data: dataMapper.complaint(updatedRows[0]) });
  } catch (error) {
    console.error('Update Complaint Error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @route   DELETE /api/complaints/:id
 * @desc    Delete complaint ticket
 * @access  Private (Managers only)
 */
router.delete('/:id', protect, authorize('manager'), async (req, res) => {
  try {
    const complaintId = req.params.id;

    const [exists] = await query('SELECT id FROM complaints WHERE id = ? LIMIT 1', [complaintId]);
    if (!exists || exists.length === 0) {
      return res.status(404).json({ success: false, error: 'Complaint ticket not found' });
    }

    await query('DELETE FROM complaints WHERE id = ?', [complaintId]);

    res.json({ success: true, message: 'Complaint ticket deleted successfully' });
  } catch (error) {
    console.error('Delete Complaint Error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
