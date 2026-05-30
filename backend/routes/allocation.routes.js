/**
 * ============================================================================
 * BED ALLOCATION & VACATE ROUTE HANDLERS (MySQL + Express.js)
 * ============================================================================
 * 
 * --- CONCEPT EXPLANATION FOR BEGINNERS ---
 * 
 * 1. MULTI-TABLE VALIDATION FLOW:
 *    Allocating a room requires checking states across 4 different areas:
 *    - User exists and is actually a student.
 *    - Student does not already have an active bed allocation (prevents double booking).
 *    - Hostel gender matches the student's gender (enforces curfew building restrictions).
 *    - Bed exists and is currently vacant.
 *    In raw SQL, we run separate, highly readable `SELECT` queries for each check.
 * 
 * 2. TRANSACTIONAL STATE CHANGES (Sequential DB Updates):
 *    When the checks pass, we must update the state of the database across multiple tables:
 *    - Step 1: Update the `beds` table to mark the bed as occupied and link it to the student.
 *    - Step 2: Create a history row in the `allocations` table logging who allocated it and when.
 *    - Step 3: Update the `students` profile status to 'assigned'.
 *    - Step 4: Re-calculate the room's overall occupancy status. If all beds in the room are now occupied, 
 *      we set the room's status to 'Occupied' in the `rooms` table.
 * 
 * 3. MASTER SQL JOIN (Merging 5 Tables):
 *    To return populated allocation history logs (including student names, hostel details, room numbers, 
 *    and bed identifiers), we write a majestic SQL query joining 5 distinct tables together:
 *    `allocations` INNER JOIN `users` INNER JOIN `hostels` INNER JOIN `rooms` INNER JOIN `beds`
 *    This combines separate columns into a single flat result row, which we then easily map into nested 
 *    JSON models.
 */

const express = require('express');
const router = express.Router();
const { query } = require('../config/db');
const { dataMapper } = require('../config/dbHelpers');
const { protect, authorize } = require('../middleware/authMiddleware');
const { insertStudentNotification } = require('./announcement.routes');

/**
 * @route   POST /api/allocations
 * @desc    Allocate a bed to a student (Validates gender, capacity, and current student allocation status)
 * @access  Private (Managers only)
 */
router.post('/', protect, authorize('manager'), async (req, res) => {
  try {
    const { studentId, hostelId, roomId, bedId } = req.body;

    // 1. Validate student exists
    const [studentUserRows] = await query('SELECT * FROM users WHERE id = ? AND role = "student" LIMIT 1', [studentId]);
    if (!studentUserRows || studentUserRows.length === 0) {
      return res.status(404).json({ success: false, error: 'Student user not found' });
    }
    const studentUser = studentUserRows[0];

    // 2. Prevent overbooking: Check if student already holds an active bed allocation
    const [existingAlloc] = await query(
      `SELECT a.*, r.roomNumber 
       FROM allocations a
       INNER JOIN rooms r ON a.roomId = r.id
       WHERE a.studentId = ? AND a.status = 'active' LIMIT 1`,
      [studentId]
    );
    if (existingAlloc && existingAlloc.length > 0) {
      return res.status(400).json({
        success: false,
        error: `Student ${studentUser.name} already holds an active allocation in Room ${existingAlloc[0].roomNumber}`,
      });
    }

    // 3. Validate Hostel and enforce Gender Restriction
    const [hostelRows] = await query('SELECT * FROM hostels WHERE id = ? LIMIT 1', [hostelId]);
    if (!hostelRows || hostelRows.length === 0) {
      return res.status(404).json({ success: false, error: 'Hostel building not found' });
    }
    const hostel = hostelRows[0];

    if (hostel.type !== studentUser.gender) {
      return res.status(400).json({
        success: false,
        error: `Gender Mismatch: Student is ${studentUser.gender.toUpperCase()} but this hostel building is exclusively for ${hostel.type.toUpperCase()}`,
      });
    }

    // 4. Validate Room exists
    const [roomRows] = await query('SELECT * FROM rooms WHERE id = ? LIMIT 1', [roomId]);
    if (!roomRows || roomRows.length === 0) {
      return res.status(404).json({ success: false, error: 'Room not found' });
    }
    const room = roomRows[0];

    // 5. Validate Bed is empty
    const [bedRows] = await query('SELECT * FROM beds WHERE id = ? LIMIT 1', [bedId]);
    if (!bedRows || bedRows.length === 0) {
      return res.status(404).json({ success: false, error: 'Bed not found' });
    }
    const bed = bedRows[0];
    if (bed.isOccupied) {
      return res.status(400).json({ success: false, error: 'This specific bed is already occupied' });
    }

    // ==========================================
    // ALL CHECKS PASSED - EXECUTE STATE CHANGES
    // ==========================================

    // A. Update Bed details
    await query(
      'UPDATE beds SET isOccupied = TRUE, occupiedByUserId = ? WHERE id = ?',
      [studentId, bedId]
    );

    // B. Create Allocation history record
    const [allocResult] = await query(
      `INSERT INTO allocations (studentId, hostelId, roomId, bedId, allocatedByUserId, status, allocationDate) 
       VALUES (?, ?, ?, ?, ?, 'active', NOW())`,
      [studentId, hostelId, roomId, bedId, req.user.id]
    );

    // C. Update Student academic profile status
    await query(
      'UPDATE students SET hostelStatus = "assigned" WHERE userId = ?',
      [studentId]
    );

    // D. Update Room occupancy state
    // Count total beds and occupied beds in this room to check if room is completely full
    const [totalBedsRows] = await query('SELECT COUNT(*) AS total FROM beds WHERE roomId = ?', [roomId]);
    const [occupiedBedsRows] = await query('SELECT COUNT(*) AS occupied FROM beds WHERE roomId = ? AND isOccupied = TRUE', [roomId]);

    const totalBedsCount = totalBedsRows[0].total;
    const occupiedBedsCount = occupiedBedsRows[0].occupied;

    let nextRoomStatus = 'Available';
    if (occupiedBedsCount >= totalBedsCount) {
      nextRoomStatus = 'Occupied';
    }

    await query('UPDATE rooms SET status = ? WHERE id = ?', [nextRoomStatus, roomId]);

    // E. Trigger student notification: room/bed allocated
    await insertStudentNotification(
      studentId,
      `🏠 Bed Allocated — Room ${room.roomNumber}`,
      `You have been successfully allocated to Bed ${bed.bedNumber} in Room ${room.roomNumber} (${hostel.name}). Welcome to your new accommodation!`,
      req.user.id
    );

    res.status(201).json({
      success: true,
      message: 'Bed allocated successfully',
      data: {
        _id: allocResult.insertId,
        id: allocResult.insertId,
        studentId,
        hostelId,
        roomId,
        bedId,
        status: 'active'
      },
    });
  } catch (error) {
    console.error('Allocation Error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @route   POST /api/allocations/vacate
 * @desc    Vacate a student from their allocated bed
 * @access  Private (Managers only)
 */
router.post('/vacate', protect, authorize('manager'), async (req, res) => {
  try {
    const { studentId } = req.body;

    // Find the student's active allocation record
    const [allocRows] = await query(
      'SELECT * FROM allocations WHERE studentId = ? AND status = "active" LIMIT 1',
      [studentId]
    );
    if (!allocRows || allocRows.length === 0) {
      return res.status(404).json({ success: false, error: 'No active room allocation found for this student' });
    }
    const allocation = allocRows[0];

    // 1. Mark bed as empty
    await query(
      'UPDATE beds SET isOccupied = FALSE, occupiedByUserId = NULL WHERE id = ?',
      [allocation.bedId]
    );

    // 2. Mark allocation history record as vacated
    await query(
      'UPDATE allocations SET status = "vacated", vacatedDate = NOW() WHERE id = ?',
      [allocation.id]
    );

    // 3. Update Student profile status
    await query(
      'UPDATE students SET hostelStatus = "vacated" WHERE userId = ?',
      [studentId]
    );

    // 4. Mark Room as Available (since a bed just opened up)
    await query(
      'UPDATE rooms SET status = "Available" WHERE id = ?',
      [allocation.roomId]
    );

    // 5. Trigger student notification: vacated
    await insertStudentNotification(
      studentId,
      `🛏️ Room Vacated`,
      `Your bed allocation has been vacated by the administration. If you believe this is an error, please contact the hostel admin immediately.`,
      req.user.id
    );

    res.json({
      success: true,
      message: 'Student vacated from bed successfully',
      data: {
        _id: allocation.id,
        id: allocation.id,
        status: 'vacated'
      },
    });
  } catch (error) {
    console.error('Vacate Bed Error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @route   GET /api/allocations
 * @desc    Fetch all allocations (with role-based access filtering and deep joins)
 * @access  Private
 */
router.get('/', protect, async (req, res) => {
  try {
    let sql = `
      SELECT 
        a.id, a.studentId, a.hostelId, a.roomId, a.bedId, a.allocatedByUserId, a.status, a.allocationDate, a.vacatedDate, a.createdAt, a.updatedAt,
        u.name AS student_name, u.email AS student_email, u.registrationNo AS student_regNo, u.phone AS student_phone, u.gender AS student_gender,
        h.name AS hostel_name, h.type AS hostel_type, h.address AS hostel_address,
        r.roomNumber AS room_number, r.roomType AS room_type, r.washroomType AS room_washroom, r.status AS room_status,
        b.bedNumber AS bed_number, b.isOccupied AS bed_occupied
      FROM allocations a
      INNER JOIN users u ON a.studentId = u.id
      INNER JOIN hostels h ON a.hostelId = h.id
      INNER JOIN rooms r ON a.roomId = r.id
      INNER JOIN beds b ON a.bedId = b.id
      WHERE 1=1
    `;
    const params = [];

    // Role Enforcement: Students can only query their own allocations, managers can view all
    if (req.user.role === 'student') {
      sql += ' AND a.studentId = ?';
      params.push(req.user.id);
    } else {
      const { status, student } = req.query;
      if (status) {
        sql += ' AND a.status = ?';
        params.push(status);
      }
      if (student) {
        sql += ' AND a.studentId = ?';
        params.push(student);
      }
    }

    sql += ' ORDER BY a.createdAt DESC';

    const [rows] = await query(sql, params);

    // Map query results to deeply populated objects
    const formattedAllocations = rows.map(dataMapper.allocation);

    res.json({ success: true, count: formattedAllocations.length, data: formattedAllocations });
  } catch (error) {
    console.error('Fetch Allocations Error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
