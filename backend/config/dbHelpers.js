/**
 * ============================================================================
 * DATABASE UTILITY HELPERS FILE (Password Cryptography & Data Mapper)
 * ============================================================================
 * 
 * --- CONCEPT EXPLANATION FOR BEGINNERS ---
 * 
 * 1. PASSWORD HASHING AND CRYPTOGRAPHY:
 *    Storing passwords in plain text in a database is a severe security risk. If a hacker 
 *    accesses the database, they can steal every user's password. 
 *    Instead, we store a "Hash" of the password. A hash function is a one-way mathematical function. 
 *    Given a password, it generates a long, complex, random-looking string. It is mathematically 
 *    impossible to turn this hash back into the original password.
 * 
 * 2. WHAT IS A "SALT"?
 *    If two users choose the same password (like "password123"), their hashes would normally look identical. 
 *    Hackers exploit this using "Rainbow Tables" (pre-calculated lists of password hashes).
 *    To prevent this, we generate a "Salt" – a random string of characters – and merge it with the password 
 *    before hashing. This ensures that even identical passwords result in completely unique hashes.
 * 
 * 3. HASHING AND THE NODE.JS EVENT LOOP:
 *    Hashing is extremely "CPU-bound" (it takes a lot of processor cycles). In Node's single-threaded 
 *    environment, if we ran hashing synchronously, the entire server would "freeze" (blocks the Event Loop) 
 *    for all other users while it computes the hash. 
 *    Therefore, we always execute hashing *asynchronously*. Bcrypt runs these tasks on background worker 
 *    threads (Node's libuv thread pool), leaving the main Event Loop free to handle incoming requests.
 * 
 * 4. OBJECT FORMAT COMPATIBILITY LAYER (SQL Rows -> Mongo JSONs):
 *    Our frontend client expects a MongoDB-style document formatting (using `_id` instead of SQL's auto-increment `id`).
 *    It also expects populated relationships (e.g., an allocation object containing a nested `student` object rather than just a flat `studentId` column).
 *    Instead of changing thousands of lines of React code on the frontend, we write a simple "Data Mapper" 
 *    on our backend. It maps flat SQL query rows into nested JavaScript objects containing virtual `_id` fields 
 *    before returning them to the React frontend!
 */

const bcrypt = require('bcryptjs');

/**
 * Encrypts a plain-text password using a secure 10-round salt.
 * 
 * @param {string} password - The plain-text password to hash.
 * @returns {Promise<string>} - A promise that resolves to the hashed password.
 */
const hashPassword = async (password) => {
  // Generate a salt with a work factor of 10. Higher means more secure but slower CPU hashing.
  const salt = await bcrypt.genSalt(10);
  
  // Hash the password with the generated salt
  return await bcrypt.hash(password, salt);
};

/**
 * Compares entered plain-text password with stored database hash for validation.
 * 
 * @param {string} enteredPassword - The plain password provided during login.
 * @param {string} hashedPassword - The hashed password stored in the database.
 * @returns {Promise<boolean>} - A promise resolving to true if password matches, false otherwise.
 */
const comparePassword = async (enteredPassword, hashedPassword) => {
  return await bcrypt.compare(enteredPassword, hashedPassword);
};

/**
 * Data Mapper Utility to convert flat SQL rows with foreign key joins into 
 * standard MongoDB-compatible nested object models containing virtual '_id' keys.
 */
const dataMapper = {
  
  /**
   * Maps a database user row into a MERN-compatible User object.
   * 
   * @param {Object} user - The flat user row from SQL.
   * @returns {Object|null} - Formatted user object or null.
   */
  user: (user) => {
    if (!user) return null;
    return {
      _id: user.id, // Inject MERN virtual primary key
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      registrationNo: user.registrationNo,
      cnic: user.cnic,
      phone: user.phone,
      gender: user.gender,
      profileImage: user.profileImage || '',
      isActive: Boolean(user.isActive),
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    };
  },

  /**
   * Maps a student profile row and user row together.
   * 
   * @param {Object} student - Joined user + student profile row from SQL.
   * @returns {Object|null} - Formatted nested student profile object.
   */
  student: (student) => {
    if (!student) return null;
    return {
      _id: student.student_id || student.id,
      id: student.student_id || student.id,
      department: student.department,
      degreeProgram: student.degreeProgram,
      semester: student.semester,
      guardianName: student.guardianName,
      guardianPhone: student.guardianPhone,
      permanentAddress: student.permanentAddress,
      bloodGroup: student.bloodGroup,
      hostelStatus: student.hostelStatus,
      createdAt: student.createdAt,
      updatedAt: student.updatedAt,
      // Nested primary user details (MongoDB Population equivalence)
      user: {
        _id: student.user_id || student.userId,
        id: student.user_id || student.userId,
        name: student.user_name || student.name,
        email: student.user_email || student.email,
        role: student.user_role || student.role,
        registrationNo: student.user_registrationNo || student.registrationNo,
        cnic: student.user_cnic || student.cnic,
        phone: student.user_phone || student.phone,
        gender: student.user_gender || student.gender,
        profileImage: student.user_profileImage || student.profileImage || '',
        isActive: Boolean(student.user_isActive !== undefined ? student.user_isActive : student.isActive),
      }
    };
  },

  /**
   * Maps a Hostel row.
   */
  hostel: (hostel) => {
    if (!hostel) return null;
    return {
      _id: hostel.id,
      id: hostel.id,
      name: hostel.name,
      type: hostel.type,
      address: hostel.address,
      createdAt: hostel.createdAt,
      updatedAt: hostel.updatedAt
    };
  },

  /**
   * Maps a Room row.
   */
  room: (room) => {
    if (!room) return null;
    return {
      _id: room.id,
      id: room.id,
      hostel: room.hostelId, // Flat hostel relationship ID
      roomNumber: room.roomNumber,
      capacity: room.capacity,
      roomType: room.roomType,
      washroomType: room.washroomType,
      status: room.status,
      createdAt: room.createdAt,
      updatedAt: room.updatedAt
    };
  },

  /**
   * Maps a Bed row, optionally populating the occupiedBy user profile.
   */
  bed: (bed) => {
    if (!bed) return null;
    return {
      _id: bed.id,
      id: bed.id,
      room: bed.roomId,
      bedNumber: bed.bedNumber,
      isOccupied: Boolean(bed.isOccupied),
      occupiedBy: bed.occupiedByUserId ? {
        _id: bed.occupiedByUserId,
        id: bed.occupiedByUserId,
        name: bed.occupant_name || 'Resident',
        registrationNo: bed.occupant_regNo || ''
      } : null,
      createdAt: bed.createdAt,
      updatedAt: bed.updatedAt
    };
  },

  /**
   * Maps an Allocation row, nesting Student, Hostel, Room, and Bed details.
   */
  allocation: (alloc) => {
    if (!alloc) return null;
    return {
      _id: alloc.id,
      id: alloc.id,
      status: alloc.status,
      allocationDate: alloc.allocationDate,
      vacatedDate: alloc.vacatedDate,
      createdAt: alloc.createdAt,
      updatedAt: alloc.updatedAt,
      // Nesting relations (Equivalent to Mongoose's deep populate)
      student: {
        _id: alloc.studentId,
        id: alloc.studentId,
        name: alloc.student_name,
        email: alloc.student_email,
        registrationNo: alloc.student_regNo,
        phone: alloc.student_phone,
        gender: alloc.student_gender
      },
      hostel: {
        _id: alloc.hostelId,
        id: alloc.hostelId,
        name: alloc.hostel_name,
        type: alloc.hostel_type,
        address: alloc.hostel_address
      },
      room: {
        _id: alloc.roomId,
        id: alloc.roomId,
        roomNumber: alloc.room_number,
        roomType: alloc.room_type,
        washroomType: alloc.room_washroom,
        status: alloc.room_status
      },
      bed: {
        _id: alloc.bedId,
        id: alloc.bedId,
        bedNumber: alloc.bed_number,
        isOccupied: Boolean(alloc.bed_occupied)
      }
    };
  },

  /**
   * Maps a monthly Fee invoice.
   */
  fee: (fee) => {
    if (!fee) return null;
    return {
      _id: fee.id,
      id: fee.id,
      studentId: fee.studentId, // Top-level for notification triggers
      month: fee.month,
      hostelFee: fee.hostelFee,
      messFee: fee.messFee,
      fine: fee.fine,
      totalAmount: fee.totalAmount,
      status: fee.status,
      paymentDate: fee.paymentDate,
      invoiceNumber: fee.invoiceNumber,
      services: fee.services || '',
      roomDetails: fee.roomDetails || '',
      createdAt: fee.createdAt,
      updatedAt: fee.updatedAt,
      student: {
        _id: fee.studentId,
        id: fee.studentId,
        name: fee.student_name,
        email: fee.student_email || '',
        registrationNo: fee.student_regNo,
        cnic: fee.student_cnic
      }
    };
  },

  /**
   * Maps a Complaint maintenance ticket.
   */
  complaint: (comp) => {
    if (!comp) return null;
    return {
      _id: comp.id,
      id: comp.id,
      type: comp.type,
      title: comp.title,
      description: comp.description,
      priority: comp.priority,
      status: comp.status,
      assignedTo: comp.assignedTo,
      remarks: comp.remarks || '',
      statusOpenAt: comp.statusOpenAt,
      statusInProgressAt: comp.statusInProgressAt,
      statusResolvedAt: comp.statusResolvedAt,
      statusClosedAt: comp.statusClosedAt,
      createdAt: comp.createdAt,
      updatedAt: comp.updatedAt,
      student: {
        _id: comp.studentId,
        id: comp.studentId,
        name: comp.student_name,
        registrationNo: comp.student_regNo
      }
    };
  },

  /**
   * Maps a Mess Menu schedule card.
   */
  mess: (menu) => {
    if (!menu) return null;
    return {
      _id: menu.id,
      id: menu.id,
      day: menu.day,
      breakfast: menu.breakfast,
      lunch: menu.lunch,
      dinner: menu.dinner,
      charges: menu.charges,
      createdAt: menu.createdAt,
      updatedAt: menu.updatedAt
    };
  },

  /**
   * Maps a Staff payroll detail.
   */
  staff: (s) => {
    if (!s) return null;
    return {
      _id: s.id,
      id: s.id,
      name: s.name,
      role: s.role,
      phone: s.phone,
      shift: s.shift,
      salary: s.salary,
      joiningDate: s.joiningDate,
      createdAt: s.createdAt,
      updatedAt: s.updatedAt
    };
  },

  /**
   * Maps an Attendance Gate checkout log.
   */
  attendance: (att) => {
    if (!att) return null;
    return {
      _id: att.id,
      id: att.id,
      date: att.date,
      status: att.status,
      time: att.time,
      remarks: att.remarks || '',
      createdAt: att.createdAt,
      updatedAt: att.updatedAt,
      student: {
        _id: att.studentId,
        id: att.studentId,
        name: att.student_name,
        email: att.student_email || '',
        registrationNo: att.student_regNo
      }
    };
  },

  /**
   * Maps a Bulletin Notice.
   */
  announcement: (ann) => {
    if (!ann) return null;
    return {
      _id: ann.id,
      id: ann.id,
      title: ann.title,
      content: ann.content,
      targetRole: ann.targetRole,
      targetUserId: ann.targetUserId || null, // Null = broadcast, set = personal notification
      isPersonal: ann.targetUserId != null,   // Convenience flag for frontend
      createdAt: ann.createdAt,
      updatedAt: ann.updatedAt,
      createdBy: {
        _id: ann.createdByUserId,
        id: ann.createdByUserId,
        name: ann.creator_name,
        role: ann.creator_role
      }
    };
  }
};

module.exports = {
  hashPassword,
  comparePassword,
  dataMapper
};
