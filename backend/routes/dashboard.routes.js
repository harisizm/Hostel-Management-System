/**
 * ============================================================================
 * MANAGER DASHBOARD ANALYTICS ROUTE HANDLERS (MySQL + Express.js)
 * ============================================================================
 * 
 * --- CONCEPT EXPLANATION FOR BEGINNERS ---
 * 
 * 1. WHAT IS "Promise.all" (Parallel Asynchronous Execution)?
 *    In our dashboard, we need to fetch multiple stats (student counts, room counts, bed status, 
 *    collection totals, and recent feeds). 
 *    If we did these sequentially using `await` one after the other:
 *    `const students = await getStudents();`
 *    `const rooms = await getRooms();`
 *    The server would wait for query A to complete before starting query B. This is slow!
 *    Instead, we use `Promise.all([promiseA, promiseB, ...])`. 
 *    This fires all queries in parallel, utilizing database multi-threading. The Event Loop 
 *    waits until all queries resolve and returns their results together. This is a crucial 
 *    performance optimization!
 * 
 * 2. SQL AGGREGATIONS ("COUNT", "SUM", "GROUP BY"):
 *    Instead of pulling raw rows into Node and calculating totals using loops (which would consume 
 *    excessive RAM), we let the MySQL database engine do the math!
 *    - `COUNT(*)`: Returns the total number of matching rows.
 *    - `SUM(totalAmount)`: Calculates the sum of a numeric column.
 *    - `GROUP BY status`: Splices the sums into separate groups based on unique values in the `status` column 
 *      (e.g., 'Paid', 'Pending', 'Overdue'). This directly matches Mongoose's `$group` aggregates.
 * 
 * 3. LIMITING QUERY RESULTS ("LIMIT"):
 *    For recent activity logs, we only want to show the 5 most recent items. We sort the data 
 *    chronologically using `ORDER BY createdAt DESC` and apply a `LIMIT 5` clause to prevent loading 
 *    thousands of historical logs.
 */

const express = require('express');
const router = express.Router();
const { query } = require('../config/db');
const { dataMapper } = require('../config/dbHelpers');
const { protect, authorize } = require('../middleware/authMiddleware');

/**
 * @route   GET /api/dashboard/stats
 * @desc    Fetch statistical aggregations for Admin/Manager dashboard analytics (Raw SQL queries in parallel)
 * @access  Private (Managers only)
 */
router.get('/stats', protect, authorize('manager'), async (req, res) => {
  try {
    console.log('Calculating manager dashboard statistics in parallel...');

    // Execute multiple raw SQL statistical queries in parallel using Promise.all
    const [
      [studentCountRows],
      [roomCountRows],
      [occupiedRoomsRows],
      [availableRoomsRows],
      [bedCountRows],
      [occupiedBedsRows],
      [emptyBedsRows],
      [feeSummaryRows],
      [complaintCountRows],
      [pendingComplaintsRows],
      [resolvedComplaintsRows],
      [recentComplaintRows],
      [recentFeeRows]
    ] = await Promise.all([
      // 1. Total Student Count
      query('SELECT COUNT(*) AS count FROM users WHERE role = "student"'),
      
      // 2. Room inventories
      query('SELECT COUNT(*) AS count FROM rooms'),
      query('SELECT COUNT(*) AS count FROM rooms WHERE status = "Occupied"'),
      query('SELECT COUNT(*) AS count FROM rooms WHERE status = "Available"'),

      // 3. Bed inventories
      query('SELECT COUNT(*) AS count FROM beds'),
      query('SELECT COUNT(*) AS count FROM beds WHERE isOccupied = TRUE'),
      query('SELECT COUNT(*) AS count FROM beds WHERE isOccupied = FALSE'),

      // 4. Financial Invoice aggregates grouped by status (SUM and GROUP BY)
      query('SELECT status, SUM(totalAmount) AS totalAmount, COUNT(*) AS count FROM fees GROUP BY status'),

      // 5. Complaint ticket registries
      query('SELECT COUNT(*) AS count FROM complaints'),
      query('SELECT COUNT(*) AS count FROM complaints WHERE status IN ("Open", "In Progress")'),
      query('SELECT COUNT(*) AS count FROM complaints WHERE status = "Resolved"'),

      // 6. Recent 5 complaints joined with student registration details (LIMIT 5)
      query(`
        SELECT 
          c.id, c.studentId, c.type, c.title, c.description, c.priority, c.status, c.createdAt,
          u.name AS student_name, u.registrationNo AS student_regNo
        FROM complaints c
        INNER JOIN users u ON c.studentId = u.id
        ORDER BY c.createdAt DESC LIMIT 5
      `),

      // 7. Recent 5 payment invoice publishes (LIMIT 5)
      query(`
        SELECT 
          f.id, f.studentId, f.month, f.totalAmount, f.status, f.createdAt,
          u.name AS student_name, u.registrationNo AS student_regNo
        FROM fees f
        INNER JOIN users u ON f.studentId = u.id
        ORDER BY f.createdAt DESC LIMIT 5
      `)
    ]);

    // Format billing collections aggregates securely
    const collections = {
      paid: 0,
      pending: 0,
      overdue: 0,
      totalExpected: 0
    };

    feeSummaryRows.forEach((row) => {
      const amount = Number(row.totalAmount || 0);
      if (row.status === 'Paid') collections.paid = amount;
      if (row.status === 'Pending') collections.pending = amount;
      if (row.status === 'Overdue') collections.overdue = amount;
      collections.totalExpected += amount;
    });

    const totalBeds = bedCountRows[0].count;
    const occupiedBeds = occupiedBedsRows[0].count;
    const occupancyRate = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;

    // Map feeds using helper functions (MongoDB compatibility maintained)
    const recentComplaints = recentComplaintRows.map((row) => ({
      _id: row.id,
      id: row.id,
      title: row.title,
      type: row.type,
      status: row.status,
      createdAt: row.createdAt,
      student: {
        name: row.student_name,
        registrationNo: row.student_regNo
      }
    }));

    const recentFees = recentFeeRows.map((row) => ({
      _id: row.id,
      id: row.id,
      month: row.month,
      totalAmount: row.totalAmount,
      status: row.status,
      createdAt: row.createdAt,
      student: {
        name: row.student_name,
        registrationNo: row.student_regNo
      }
    }));

    res.json({
      success: true,
      data: {
        students: {
          total: studentCountRows[0].count,
        },
        rooms: {
          total: roomCountRows[0].count,
          occupied: occupiedRoomsRows[0].count,
          available: availableRoomsRows[0].count,
        },
        beds: {
          total: totalBeds,
          occupied: occupiedBeds,
          available: emptyBedsRows[0].count,
          occupancyPercentage: occupancyRate,
        },
        finance: {
          paid: collections.paid,
          pending: collections.pending,
          overdue: collections.overdue,
          expectedTotal: collections.totalExpected,
        },
        complaints: {
          total: complaintCountRows[0].count,
          pending: pendingComplaintsRows[0].count,
          resolved: resolvedComplaintsRows[0].count,
        },
        feed: {
          complaints: recentComplaints,
          payments: recentFees,
        },
      },
    });
  } catch (error) {
    console.error('Fetch Analytics Error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
