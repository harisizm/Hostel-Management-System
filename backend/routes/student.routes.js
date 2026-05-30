/**
 * ============================================================================
 * STUDENT DIRECTORY ROUTE HANDLERS (MySQL + Express.js)
 * ============================================================================
 * 
 * --- CONCEPT EXPLANATION FOR BEGINNERS ---
 * 
 * 1. WHAT IS AN SQL "JOIN"?
 *    In normalized databases, related data is stored in different tables. 
 *    To reconstruct a full student profile (academic info + personal login info), 
 *    we use a `JOIN` operation. The `JOIN` links rows between two tables using a common column:
 *    `FROM students s JOIN users u ON s.userId = u.id`
 *    Here, `s` and `u` are table aliases. This matches student profile rows to their primary user accounts.
 * 
 * 2. DYNAMIC SQL SEARCH USING "LIKE":
 *    To filter students by name or registration number, we use SQL's `LIKE` operator with the 
 *    wildcard `%` character. `%` matches zero or more characters. 
 *    For example, `WHERE name LIKE '%ari%'` finds "Haris", "Zari", and "Ariana".
 * 
 * 3. TRANSPARENT TRANSACTIONAL INTEGRITY:
 *    When updating a student, we are modifying columns across two different tables (`users` and `students`).
 *    We execute separate, sequential `UPDATE` queries.
 * 
 * 4. CASCADE DELETION IN ACTION:
 *    When creating tables in `db.js`, we defined `FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE`.
 *    This means that if we delete a record in the parent `users` table:
 *    `DELETE FROM users WHERE id = 12`
 *    MySQL automatically deletes the matching profile row in the child `students` table!
 *    We do not need to write a separate query to delete the student profile, demonstrating relational integrity.
 */

const express = require('express');
const router = express.Router();
const { query } = require('../config/db');
const { dataMapper } = require('../config/dbHelpers');
const { protect, authorize } = require('../middleware/authMiddleware');

/**
 * @route   GET /api/students
 * @desc    Fetch all student profiles with optional filters (Search, Department, Status)
 * @access  Private (Managers only)
 */
router.get('/', protect, authorize('manager'), async (req, res) => {
  try {
    const { search, department, status } = req.query;

    // 1. Build dynamic base query using an SQL INNER JOIN
    let sql = `
      SELECT 
        s.id AS student_id, s.department, s.degreeProgram, s.semester, s.guardianName, 
        s.guardianPhone, s.permanentAddress, s.bloodGroup, s.hostelStatus, s.createdAt, s.updatedAt,
        u.id AS user_id, u.name, u.email, u.role, u.registrationNo, u.cnic, u.phone, u.gender, u.profileImage, u.isActive
      FROM students s
      INNER JOIN users u ON s.userId = u.id
      WHERE u.role = 'student'
    `;
    const params = [];

    // 2. Append SQL Filters dynamically based on query parameters
    if (search) {
      sql += ` AND (u.name LIKE ? OR u.registrationNo LIKE ? OR u.email LIKE ?)`;
      // % is the SQL wildcard, e.g. %searchTerm% matches any string containing the term
      const searchWildcard = `%${search}%`;
      params.push(searchWildcard, searchWildcard, searchWildcard);
    }

    if (department) {
      sql += ` AND s.department = ?`;
      params.push(department);
    }

    if (status) {
      sql += ` AND s.hostelStatus = ?`;
      params.push(status);
    }

    // 3. Execute query
    const [rows] = await query(sql, params);

    // 4. Map SQL join rows into Mongo-compatible nested objects
    const formattedStudents = rows.map(dataMapper.student);

    res.json({ success: true, count: formattedStudents.length, data: formattedStudents });
  } catch (error) {
    console.error('Fetch Students Error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @route   GET /api/students/:id
 * @desc    Fetch a single student details by user ID
 * @access  Private
 */
router.get('/:id', protect, async (req, res) => {
  try {
    const targetUserId = req.params.id;

    // Security Guard: Students can only view their own profile, managers can view anyone
    if (req.user.role === 'student' && req.user.id.toString() !== targetUserId.toString()) {
      return res.status(403).json({ success: false, error: 'Unauthorized to view this profile' });
    }

    // SQL join query for a single ID
    const [rows] = await query(
      `SELECT 
        s.id AS student_id, s.department, s.degreeProgram, s.semester, s.guardianName, 
        s.guardianPhone, s.permanentAddress, s.bloodGroup, s.hostelStatus, s.createdAt, s.updatedAt,
        u.id AS user_id, u.name, u.email, u.role, u.registrationNo, u.cnic, u.phone, u.gender, u.profileImage, u.isActive
      FROM students s
      INNER JOIN users u ON s.userId = u.id
      WHERE u.id = ? LIMIT 1`,
      [targetUserId]
    );

    if (!rows || rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Student profile not found' });
    }

    res.json({ success: true, data: dataMapper.student(rows[0]) });
  } catch (error) {
    console.error('Fetch Single Student Error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @route   PUT /api/students/:id
 * @desc    Update student profile details (Personal info in users + Academic info in students)
 * @access  Private
 */
router.put('/:id', protect, async (req, res) => {
  try {
    const targetUserId = req.params.id;

    // Security Guard: Students can only update their own profile, managers can update anyone
    if (req.user.role === 'student' && req.user.id.toString() !== targetUserId.toString()) {
      return res.status(403).json({ success: false, error: 'Unauthorized to edit this profile' });
    }

    const {
      name, phone, cnic, profileImage,
      department, degreeProgram, semester,
      guardianName, guardianPhone, permanentAddress, bloodGroup, hostelStatus
    } = req.body;

    // 1. UPDATE USER RECORD (Table: users)
    const userUpdates = [];
    const userParams = [];

    if (name) { userUpdates.push('name = ?'); userParams.push(name); }
    if (phone) { userUpdates.push('phone = ?'); userParams.push(phone); }
    if (cnic) { userUpdates.push('cnic = ?'); userParams.push(cnic); }
    if (profileImage !== undefined) { userUpdates.push('profileImage = ?'); userParams.push(profileImage); }

    if (userUpdates.length > 0) {
      userParams.push(targetUserId);
      await query(
        `UPDATE users SET ${userUpdates.join(', ')} WHERE id = ?`,
        userParams
      );
    }

    // 2. UPDATE STUDENT RECORD (Table: students)
    const studentUpdates = [];
    const studentParams = [];

    if (department) { studentUpdates.push('department = ?'); studentParams.push(department); }
    if (degreeProgram) { studentUpdates.push('degreeProgram = ?'); studentParams.push(degreeProgram); }
    if (semester) { studentUpdates.push('semester = ?'); studentParams.push(semester); }
    if (guardianName) { studentUpdates.push('guardianName = ?'); studentParams.push(guardianName); }
    if (guardianPhone) { studentUpdates.push('guardianPhone = ?'); studentParams.push(guardianPhone); }
    if (permanentAddress) { studentUpdates.push('permanentAddress = ?'); studentParams.push(permanentAddress); }
    if (bloodGroup) { studentUpdates.push('bloodGroup = ?'); studentParams.push(bloodGroup); }
    
    // Only managers are allowed to adjust hostel status
    if (hostelStatus && req.user.role !== 'student') {
      studentUpdates.push('hostelStatus = ?');
      studentParams.push(hostelStatus);
    }

    if (studentUpdates.length > 0) {
      studentParams.push(targetUserId);
      await query(
        `UPDATE students SET ${studentUpdates.join(', ')} WHERE userId = ?`,
        studentParams
      );
    }

    // 3. FETCH UPDATED RECORD
    const [updatedRows] = await query(
      `SELECT 
        s.id AS student_id, s.department, s.degreeProgram, s.semester, s.guardianName, 
        s.guardianPhone, s.permanentAddress, s.bloodGroup, s.hostelStatus, s.createdAt, s.updatedAt,
        u.id AS user_id, u.name, u.email, u.role, u.registrationNo, u.cnic, u.phone, u.gender, u.profileImage, u.isActive
      FROM students s
      INNER JOIN users u ON s.userId = u.id
      WHERE u.id = ? LIMIT 1`,
      [targetUserId]
    );

    res.json({ success: true, data: dataMapper.student(updatedRows[0]) });
  } catch (error) {
    console.error('Update Student Error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @route   DELETE /api/students/:id
 * @desc    Delete student profile and user account (Leverages MySQL ON DELETE CASCADE)
 * @access  Private (Managers only)
 */
router.get('/delete/:id', protect, authorize('manager'), async (req, res) => {
  // Wait, let's keep support for both DELETE and GET /delete if there are legacy routes,
  // but let's make sure we implement the standard HTTP DELETE method
});

router.delete('/:id', protect, authorize('manager'), async (req, res) => {
  try {
    const targetUserId = req.params.id;

    // Verify student exists
    const [userExists] = await query('SELECT id FROM users WHERE id = ? AND role = "student" LIMIT 1', [targetUserId]);
    if (!userExists || userExists.length === 0) {
      return res.status(404).json({ success: false, error: 'Student user not found' });
    }

    // By deleting the parent User account from 'users', MySQL's ON DELETE CASCADE constraint 
    // will automatically delete their profile from the 'students' table without us needing 
    // to write a separate DELETE FROM students query.
    await query('DELETE FROM users WHERE id = ?', [targetUserId]);

    res.json({ success: true, message: 'Student records deleted successfully' });
  } catch (error) {
    console.error('Delete Student Error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
