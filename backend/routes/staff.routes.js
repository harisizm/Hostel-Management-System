/**
 * ============================================================================
 * STAFF ROSTER DIRECTORY ROUTE HANDLERS (MySQL + Express.js)
 * ============================================================================
 * 
 * --- CONCEPT EXPLANATION FOR BEGINNERS ---
 * 
 * 1. BASIC CRUD WITH RAW SQL:
 *    CRUD stands for Create, Read, Update, and Delete. In this file, we implement the 
 *    simplest form of relational CRUD operations:
 *    - CREATE: `INSERT INTO staff (...) VALUES (...)`
 *    - READ: `SELECT * FROM staff ORDER BY ...`
 *    - UPDATE: `UPDATE staff SET ... WHERE id = ?`
 *    - DELETE: `DELETE FROM staff WHERE id = ?`
 * 
 * 2. PARAMETERIZED DATA SAFETY:
 *    Just like all other SQL queries, we pass user inputs inside the parameters array 
 *    to guarantee security against SQL injection.
 */

const express = require('express');
const router = express.Router();
const { query } = require('../config/db');
const { dataMapper } = require('../config/dbHelpers');
const { protect, authorize } = require('../middleware/authMiddleware');

/**
 * @route   GET /api/staff
 * @desc    Fetch all staff employee directory listings
 * @access  Private
 */
router.get('/', protect, async (req, res) => {
  try {
    // SQL Read: Pull all rows ordered by newest
    const [rows] = await query('SELECT * FROM staff ORDER BY createdAt DESC');
    const formattedStaff = rows.map(dataMapper.staff);
    res.json({ success: true, count: formattedStaff.length, data: formattedStaff });
  } catch (error) {
    console.error('Fetch Staff Error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @route   POST /api/staff
 * @desc    Register a new staff member profile
 * @access  Private (Managers only)
 */
router.post('/', protect, authorize('manager'), async (req, res) => {
  try {
    const { name, role, phone, shift, salary } = req.body;

    // SQL Write: Write record to table. joiningDate defaults to NOW() in database but set explicitly.
    const [result] = await query(
      'INSERT INTO staff (name, role, phone, shift, salary, joiningDate) VALUES (?, ?, ?, ?, ?, NOW())',
      [name, role, phone, shift || 'Day', salary]
    );

    // Fetch the newly inserted record
    const [newStaffRows] = await query('SELECT * FROM staff WHERE id = ? LIMIT 1', [result.insertId]);

    // Automatically create a notification/announcement
    await query(
      `INSERT INTO announcements (title, content, targetRole, createdByUserId) 
       VALUES (?, ?, 'all', ?)`,
      [
        'New Staff Registered',
        `${name} has been registered as the new ${role} (${shift} shift) for Paradise Hostel. Contact: ${phone}.`,
        req.user.id
      ]
    ).catch(err => console.error('Failed to log staff add announcement:', err.message));

    res.status(201).json({ 
      success: true, 
      message: 'Staff member added successfully', 
      data: dataMapper.staff(newStaffRows[0]) 
    });
  } catch (error) {
    console.error('Create Staff Error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @route   PUT /api/staff/:id
 * @desc    Update staff profile details
 * @access  Private (Managers only)
 */
router.put('/:id', protect, authorize('manager'), async (req, res) => {
  try {
    const staffId = req.params.id;
    const { name, role, phone, shift, salary } = req.body;

    // 1. Verify employee exists
    const [existsRows] = await query('SELECT * FROM staff WHERE id = ? LIMIT 1', [staffId]);
    if (!existsRows || existsRows.length === 0) {
      return res.status(404).json({ success: false, error: 'Staff profile not found' });
    }

    // 2. Prepare dynamic SQL updates
    const updates = [];
    const params = [];

    if (name) { updates.push('name = ?'); params.push(name); }
    if (role) { updates.push('role = ?'); params.push(role); }
    if (phone) { updates.push('phone = ?'); params.push(phone); }
    if (shift) { updates.push('shift = ?'); params.push(shift); }
    if (salary !== undefined) { updates.push('salary = ?'); params.push(Number(salary)); }

    if (updates.length > 0) {
      params.push(staffId);
      await query(
        `UPDATE staff SET ${updates.join(', ')} WHERE id = ?`,
        params
      );
    }

    // Fetch updated row to return
    const [updatedRows] = await query('SELECT * FROM staff WHERE id = ? LIMIT 1', [staffId]);

    res.json({ 
      success: true, 
      message: 'Staff profile updated successfully', 
      data: dataMapper.staff(updatedRows[0]) 
    });
  } catch (error) {
    console.error('Update Staff Error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @route   DELETE /api/staff/:id
 * @desc    Remove a staff member record
 * @access  Private (Managers only)
 */
router.delete('/:id', protect, authorize('manager'), async (req, res) => {
  try {
    const staffId = req.params.id;

    // Verify employee exists
    const [exists] = await query('SELECT name, role FROM staff WHERE id = ? LIMIT 1', [staffId]);
    if (!exists || exists.length === 0) {
      return res.status(404).json({ success: false, error: 'Staff profile not found' });
    }

    const staffMember = exists[0];

    // Delete record
    await query('DELETE FROM staff WHERE id = ?', [staffId]);

    // Automatically create a notification/announcement
    await query(
      `INSERT INTO announcements (title, content, targetRole, createdByUserId) 
       VALUES (?, ?, 'all', ?)`,
      [
        'Staff Member Removed',
        `${staffMember.name} (${staffMember.role}) has been removed from the Paradise Hostel staff roster.`,
        req.user.id
      ]
    ).catch(err => console.error('Failed to log staff delete announcement:', err.message));

    res.json({ success: true, message: 'Staff record deleted successfully' });
  } catch (error) {
    console.error('Delete Staff Error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
