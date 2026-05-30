/**
 * ============================================================================
 * NOTICE BOARD & BULLETIN ROUTE HANDLERS (MySQL + Express.js)
 * ============================================================================
 * 
 * --- CONCEPT EXPLANATION FOR BEGINNERS ---
 * 
 * 1. THE SQL "IN" OPERATOR:
 *    To filter notices, we want to allow students to view announcements where `targetRole` 
 *    is either 'all' or 'student'. 
 *    Instead of writing multiple `OR` queries (`targetRole = 'all' OR targetRole = 'student'`), 
 *    we use the cleaner, standardized SQL `IN` operator:
 *    `WHERE a.targetRole IN ('all', 'student')`
 * 
 * 2. PARAMETER MATCHING WITH ROUTE CONTEXT:
 *    When creating notices, the system logs which manager posted them. We retrieve the manager's 
 *    user ID dynamically from `req.user.id` (attached by `protect` middleware) and bind it as a 
 *    foreign key `createdByUserId`.
 * 
 * 3. STUDENT-SPECIFIC NOTIFICATIONS (targetUserId):
 *    System actions like fee generation, bed allocation, and late gate entries trigger 
 *    targeted notifications inserted directly into the announcements table with a 
 *    `targetUserId` foreign key. Students only see their own targeted notifications 
 *    in addition to broadcast announcements.
 */

const express = require('express');
const router = express.Router();
const { query } = require('../config/db');
const { dataMapper } = require('../config/dbHelpers');
const { protect, authorize } = require('../middleware/authMiddleware');

/**
 * Internal helper: Insert a targeted student notification directly.
 * Called from fee, allocation, and attendance routes after key actions.
 * 
 * @param {number} targetUserId - The student's user ID to notify
 * @param {string} title - Notification title (short)
 * @param {string} content - Notification message body
 * @param {number} createdByUserId - Manager/system user ID creating the record
 */
const insertStudentNotification = async (targetUserId, title, content, createdByUserId) => {
  try {
    await query(
      'INSERT INTO announcements (title, content, targetRole, targetUserId, createdByUserId) VALUES (?, ?, ?, ?, ?)',
      [title, content, 'student', targetUserId, createdByUserId]
    );
  } catch (err) {
    console.error('[Notification Error]', err.message);
  }
};

/**
 * @route   GET /api/announcements
 * @desc    Fetch active announcements for the noticeboard (Filtered by target role)
 *          Students see broadcast announcements + their own targeted notifications.
 * @access  Private
 */
router.get('/', protect, async (req, res) => {
  try {
    let sql = `
      SELECT 
        a.id, a.title, a.content, a.targetRole, a.targetUserId, a.createdByUserId, a.createdAt, a.updatedAt,
        u.name AS creator_name, u.role AS creator_role
      FROM announcements a
      INNER JOIN users u ON a.createdByUserId = u.id
      WHERE 1=1
    `;
    const params = [];

    // Role Enforcement: Students see announcements targeted for 'all', 'student' (broadcast),
    // OR specifically targeted at their user ID (personal notifications)
    if (req.user.role === 'student') {
      sql += ` AND (
        (a.targetRole IN ('all', 'student') AND (a.targetUserId IS NULL OR a.targetUserId = 0))
        OR a.targetUserId = ?
      )`;
      params.push(req.user.id);
    }

    sql += ' ORDER BY a.createdAt DESC';

    const [rows] = await query(sql, params);

    const formattedNotices = rows.map(dataMapper.announcement);

    res.json({ success: true, count: formattedNotices.length, data: formattedNotices });
  } catch (error) {
    console.error('Fetch notices error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @route   POST /api/announcements
 * @desc    Create a notice board announcement
 * @access  Private (Managers only)
 */
router.post('/', protect, authorize('manager'), async (req, res) => {
  try {
    const { title, content, targetRole } = req.body;
    const managerId = req.user.id; // From authenticated token session

    // SQL Write: Write notice row to MySQL
    const [result] = await query(
      'INSERT INTO announcements (title, content, targetRole, createdByUserId) VALUES (?, ?, ?, ?)',
      [title, content, targetRole || 'all', managerId]
    );

    // Fetch and populate the newly created row to return
    const [newAnnRows] = await query(
      `SELECT 
        a.id, a.title, a.content, a.targetRole, a.targetUserId, a.createdByUserId, a.createdAt, a.updatedAt,
        u.name AS creator_name, u.role AS creator_role
      FROM announcements a
      INNER JOIN users u ON a.createdByUserId = u.id
      WHERE a.id = ? LIMIT 1`,
      [result.insertId]
    );

    res.status(201).json({ 
      success: true, 
      message: 'Notice posted successfully', 
      data: dataMapper.announcement(newAnnRows[0]) 
    });
  } catch (error) {
    console.error('Post announcement error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @route   POST /api/announcements/notify
 * @desc    Send a targeted notification to a specific student (manager or system use)
 * @access  Private (Managers only)
 */
router.post('/notify', protect, authorize('manager'), async (req, res) => {
  try {
    const { title, content, targetUserId } = req.body;
    const managerId = req.user.id;

    if (!targetUserId) {
      return res.status(400).json({ success: false, error: 'targetUserId is required' });
    }

    await insertStudentNotification(targetUserId, title, content, managerId);

    res.status(201).json({ success: true, message: 'Student notification sent' });
  } catch (error) {
    console.error('Send notification error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @route   DELETE /api/announcements/:id
 * @desc    Remove an announcement notice
 * @access  Private (Managers only)
 */
router.delete('/:id', protect, authorize('manager'), async (req, res) => {
  try {
    const noticeId = req.params.id;

    // Verify notice exists
    const [exists] = await query('SELECT id FROM announcements WHERE id = ? LIMIT 1', [noticeId]);
    if (!exists || exists.length === 0) {
      return res.status(404).json({ success: false, error: 'Announcement not found' });
    }

    // Delete
    await query('DELETE FROM announcements WHERE id = ?', [noticeId]);

    res.json({ success: true, message: 'Notice removed successfully' });
  } catch (error) {
    console.error('Delete notice error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = { router, insertStudentNotification };
