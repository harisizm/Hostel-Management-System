/**
 * ============================================================================
 * WEEKLY MESS SCHEDULE ROUTE HANDLERS (MySQL + Express.js)
 * ============================================================================
 * 
 * --- CONCEPT EXPLANATION FOR BEGINNERS ---
 * 
 * 1. CHRONOLOGICAL SORTING IN SQL (CASE STATEMENTS):
 *    If we did a standard alphabetical sort (`ORDER BY day ASC`), the list of week days 
 *    would load as Friday, Monday, Saturday, Sunday, Thursday, Tuesday, Wednesday. 
 *    This is extremely disorienting!
 *    To display a proper calendar schedule (Monday through Sunday), we write a custom `CASE` sort:
 *    `ORDER BY CASE day WHEN 'Monday' THEN 1 WHEN 'Tuesday' THEN 2 ... END`
 *    This assigns a numeric weight to each text string, sorting them chronologically in the output.
 * 
 * 2. DATA INTEGRITY CHECKS:
 *    We must prevent duplicate daily schedules (e.g. entering two different menus for Monday).
 *    We query the database first before inserting to ensure that specific day doesn't already exist.
 */

const express = require('express');
const router = express.Router();
const { query } = require('../config/db');
const { dataMapper } = require('../config/dbHelpers');
const { protect, authorize } = require('../middleware/authMiddleware');

/**
 * @route   GET /api/mess
 * @desc    Fetch the complete weekly food schedule/menu (Chronologically sorted)
 * @access  Private
 */
router.get('/', protect, async (req, res) => {
  try {
    // Custom SQL CASE sort forces chronological calendar ordering (Monday -> Sunday)
    const [rows] = await query(`
      SELECT * FROM mess 
      ORDER BY 
        CASE day 
          WHEN 'Monday' THEN 1 
          WHEN 'Tuesday' THEN 2 
          WHEN 'Wednesday' THEN 3 
          WHEN 'Thursday' THEN 4 
          WHEN 'Friday' THEN 5 
          WHEN 'Saturday' THEN 6 
          WHEN 'Sunday' THEN 7 
        END ASC
    `);

    const formattedMenu = rows.map(dataMapper.mess);

    res.json({ success: true, count: formattedMenu.length, data: formattedMenu });
  } catch (error) {
    console.error('Fetch Mess Menu Error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @route   POST /api/mess
 * @desc    Create daily food schedule item (Called by seeder or manager)
 * @access  Private (Managers only)
 */
router.post('/', protect, authorize('manager'), async (req, res) => {
  try {
    const { day, breakfast, lunch, dinner, charges } = req.body;

    // 1. Validation: Prevent duplicate menu entries for the same day
    const [dayExists] = await query('SELECT id FROM mess WHERE day = ? LIMIT 1', [day]);
    if (dayExists && dayExists.length > 0) {
      return res.status(400).json({ success: false, error: `Food plan for ${day} already exists` });
    }

    // 2. SQL Insert: Write day schedule to table
    const [result] = await query(
      'INSERT INTO mess (day, breakfast, lunch, dinner, charges) VALUES (?, ?, ?, ?, ?)',
      [day, breakfast, lunch, dinner, charges || 150]
    );

    res.status(201).json({
      success: true,
      data: {
        _id: result.insertId,
        id: result.insertId,
        day,
        breakfast,
        lunch,
        dinner,
        charges: charges || 150
      }
    });
  } catch (error) {
    console.error('Create Food Plan Error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @route   PUT /api/mess/:id
 * @desc    Update food details for a specific day menu
 * @access  Private (Managers only)
 */
router.put('/:id', protect, authorize('manager'), async (req, res) => {
  try {
    const dayId = req.params.id;
    const { breakfast, lunch, dinner, charges } = req.body;

    // 1. Verify daily plan exists
    const [existsRows] = await query('SELECT * FROM mess WHERE id = ? LIMIT 1', [dayId]);
    if (!existsRows || existsRows.length === 0) {
      return res.status(404).json({ success: false, error: 'Daily food plan not found' });
    }
    const currentMenu = existsRows[0];

    // 2. Formulate target updates
    const updates = [];
    const params = [];

    if (breakfast) { updates.push('breakfast = ?'); params.push(breakfast); }
    if (lunch) { updates.push('lunch = ?'); params.push(lunch); }
    if (dinner) { updates.push('dinner = ?'); params.push(dinner); }
    if (charges !== undefined) { updates.push('charges = ?'); params.push(Number(charges)); }

    if (updates.length > 0) {
      params.push(dayId);
      await query(
        `UPDATE mess SET ${updates.join(', ')} WHERE id = ?`,
        params
      );
    }

    // Fetch updated row to return
    const [updatedRows] = await query('SELECT * FROM mess WHERE id = ? LIMIT 1', [dayId]);

    res.json({ 
      success: true, 
      message: 'Catering menu updated successfully', 
      data: dataMapper.mess(updatedRows[0]) 
    });
  } catch (error) {
    console.error('Update Menu Error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @route   DELETE /api/mess/:id
 * @desc    Delete a specific daily food schedule item
 * @access  Private (Managers only)
 */
router.delete('/:id', protect, authorize('manager'), async (req, res) => {
  try {
    const dayId = req.params.id;

    // 1. Verify daily plan exists
    const [existsRows] = await query('SELECT id FROM mess WHERE id = ? LIMIT 1', [dayId]);
    if (!existsRows || existsRows.length === 0) {
      return res.status(404).json({ success: false, error: 'Daily food plan not found' });
    }

    // 2. Perform SQL Delete
    await query('DELETE FROM mess WHERE id = ?', [dayId]);

    res.json({
      success: true,
      message: 'Catering menu item deleted successfully'
    });
  } catch (error) {
    console.error('Delete Menu Error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
