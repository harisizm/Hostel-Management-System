/**
 * ============================================================================
 * DATABASE SETUP & SCHEMA INITIALIZATION FILE (MySQL + Node.js)
 * ============================================================================
 *
 * --- CONCEPT EXPLANATION FOR BEGINNERS ---
 *
 * 1. WHAT IS A DATABASE CONNECTION POOL?
 *    In a standard database setup, establishing a connection between your Node.js application
 *    and a database server (like MySQL) is a costly operation in terms of CPU and memory.
 *    If every API request opened a new connection, did a query, and closed it, the server
 *    would crash under high traffic.
 *    A "Connection Pool" acts like a library of active database connections. When a route needs
 *    to query the database, it "borrows" a connection from the pool, runs the query, and instantly
 *    "returns" the connection back to the pool to be reused.
 *
 * 2. PROMISES AND ASYNC/AWAIT IN JAVASCRIPT:
 *    Node.js operates on a SINGLE THREAD using an Event Loop. To prevent database queries from
 *    "blocking" other users from loading pages, we use Asynchronous operations.
 *    A Promise represents an operation that will complete in the future (like loading data from
 *    a database). `async` tells JavaScript that a function returns a Promise, and `await` pauses
 *    execution inside that function *non-blockingly* until the Promise resolves with the actual data.
 *
 * 3. WHAT IS DDL (DATA DEFINITION LANGUAGE)?
 *    DDL refers to SQL queries that define or change the *structure* of a database (like tables, columns,
 *    indexes, and relationships). Commands like `CREATE TABLE`, `ALTER TABLE`, and `DROP TABLE` are DDL.
 *
 * 4. CONSTRAINTS (Primary Key, Foreign Key, Unique):
 *    - PRIMARY KEY: A column (e.g., `id`) that uniquely identifies each row in a table. It cannot be NULL.
 *    - FOREIGN KEY: A reference to a primary key in another table. For example, `roomId` in the `beds` table
 *      references `id` in the `rooms` table. This creates a relational link and ensures Referential Integrity
 *      (e.g., you cannot allocate a bed to a room that doesn't exist).
 *    - UNIQUE KEY: Ensures that no duplicate values are entered in that column (e.g., duplicate emails).
 *    - ON DELETE CASCADE: If a parent row is deleted (like a User), all of their child rows (like their Student Profile)
 *      are automatically deleted by the database engine.
 */

const mysql = require("mysql2/promise");
const dotenv = require("dotenv");

// Load environment variables so we can access database credentials
dotenv.config();

// Create the connection pool utilizing credentials from .env or falling back to local defaults
const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "hostel_db",
  port: parseInt(process.env.DB_PORT || "3306"),
  waitForConnections: true, // If all connections are in use, wait for one to open
  connectionLimit: 10, // Keep at most 10 active connections in the library pool
  queueLimit: 0, // Infinite request queue wait length
});

/**
 * Executes a raw SQL query using the connection pool.
 * It automatically borrows a connection, queries the database, and returns it to the pool.
 *
 * @param {string} sql - The raw SQL query string containing placeholders (?) to prevent SQL injection.
 * @param {Array} params - Array of parameters to bind to placeholders.
 * @returns {Promise<[Array, Array]>} - Returns a promise that resolves to [rows, fields]
 */
const query = async (sql, params = []) => {
  // pool.execute automatically prepares the query and binds parameters.
  // This is CRITICAL for security: binding variables prevents SQL Injection attacks where hackers
  // try to inject malicious SQL commands via user input fields.
  return await pool.execute(sql, params);
};

/** Returns only the row array from pool.execute (avoids [rows, fields] mistakes). */
const getRows = async (sql, params = []) => {
  const [rows] = await pool.execute(sql, params);
  return rows;
};

/** Returns only the ResultSetHeader from INSERT/UPDATE/DELETE. */
const getInsertResult = async (sql, params = []) => {
  const [result] = await pool.execute(sql, params);
  return result;
};

/**
 * Initializes all the database tables in their sequential order of dependencies.
 * We must create parent tables (like `users` and `hostels`) before creating child tables
 * (like `students`, `rooms`, `beds`) because child tables reference parent primary keys.
 */
const connectDB = async () => {
  try {
    console.log(
      "Verifying MySQL connection pool and creating tables if missing...",
    );

    // Test connection by executing a simple query
    await pool.query("SELECT 1");
    console.log("MySQL connection pool established successfully.");

    // 1. Users Table (Stores login profiles)
    await query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role ENUM('manager', 'student') NOT NULL DEFAULT 'student',
        registrationNo VARCHAR(255) UNIQUE NULL,
        cnic VARCHAR(255) NULL,
        phone VARCHAR(255) NULL,
        gender ENUM('male', 'female') NOT NULL,
        profileImage TEXT NULL,
        isActive BOOLEAN DEFAULT TRUE,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;
    `);

    // 2. Student Profiles Table (Stores student details, 1-to-1 relationship with Users)
    await query(`
      CREATE TABLE IF NOT EXISTS students (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId INT NOT NULL UNIQUE,
        department VARCHAR(255) NOT NULL,
        degreeProgram VARCHAR(255) NOT NULL,
        semester INT NOT NULL,
        guardianName VARCHAR(255) NOT NULL,
        guardianPhone VARCHAR(255) NOT NULL,
        permanentAddress TEXT NOT NULL,
        bloodGroup VARCHAR(255) NOT NULL,
        hostelStatus ENUM('applied', 'approved', 'assigned', 'vacated') DEFAULT 'applied',
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `);

    // 3. Hostels Table (Stores hostel buildings)
    await query(`
      CREATE TABLE IF NOT EXISTS hostels (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) UNIQUE NOT NULL,
        type ENUM('male', 'female') NOT NULL,
        address VARCHAR(255) NOT NULL,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;
    `);

    // 4. Rooms Table (Stores rooms belonging to a hostel, Many-to-1 relationship with Hostels)
    await query(`
      CREATE TABLE IF NOT EXISTS rooms (
        id INT AUTO_INCREMENT PRIMARY KEY,
        hostelId INT NOT NULL,
        roomNumber VARCHAR(255) NOT NULL,
        capacity INT NOT NULL,
        roomType ENUM('AC', 'Non-AC') DEFAULT 'Non-AC',
        washroomType ENUM('Attached', 'Shared') DEFAULT 'Shared',
        status ENUM('Available', 'Occupied', 'Reserved', 'Maintenance') DEFAULT 'Available',
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (hostelId) REFERENCES hostels(id) ON DELETE CASCADE,
        UNIQUE KEY unique_hostel_room (hostelId, roomNumber)
      ) ENGINE=InnoDB;
    `);

    // 5. Beds Table (Stores beds inside rooms, Many-to-1 relationship with Rooms)
    await query(`
      CREATE TABLE IF NOT EXISTS beds (
        id INT AUTO_INCREMENT PRIMARY KEY,
        roomId INT NOT NULL,
        bedNumber VARCHAR(255) NOT NULL,
        isOccupied BOOLEAN DEFAULT FALSE,
        occupiedByUserId INT NULL,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (roomId) REFERENCES rooms(id) ON DELETE CASCADE,
        FOREIGN KEY (occupiedByUserId) REFERENCES users(id) ON DELETE SET NULL,
        UNIQUE KEY unique_room_bed (roomId, bedNumber)
      ) ENGINE=InnoDB;
    `);

    // 6. Allocations Table (Stores bed assignment histories, logs structural relationships)
    await query(`
      CREATE TABLE IF NOT EXISTS allocations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        studentId INT NOT NULL,
        hostelId INT NOT NULL,
        roomId INT NOT NULL,
        bedId INT NOT NULL,
        allocatedByUserId INT NULL,
        status ENUM('active', 'transferred', 'vacated') DEFAULT 'active',
        allocationDate TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        vacatedDate TIMESTAMP NULL,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (studentId) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (hostelId) REFERENCES hostels(id) ON DELETE CASCADE,
        FOREIGN KEY (roomId) REFERENCES rooms(id) ON DELETE CASCADE,
        FOREIGN KEY (bedId) REFERENCES beds(id) ON DELETE CASCADE,
        FOREIGN KEY (allocatedByUserId) REFERENCES users(id) ON DELETE SET NULL
      ) ENGINE=InnoDB;
    `);

    // 7. Fees Table (Stores student invoice statements)
    await query(`
      CREATE TABLE IF NOT EXISTS fees (
        id INT AUTO_INCREMENT PRIMARY KEY,
        studentId INT NOT NULL,
        month VARCHAR(255) NOT NULL,
        hostelFee DOUBLE NOT NULL DEFAULT 0.0,
        messFee DOUBLE NOT NULL DEFAULT 0.0,
        fine DOUBLE NOT NULL DEFAULT 0.0,
        totalAmount DOUBLE NOT NULL DEFAULT 0.0,
        status ENUM('Paid', 'Pending', 'Partial', 'Overdue') DEFAULT 'Pending',
        paymentDate TIMESTAMP NULL,
        invoiceNumber VARCHAR(255) UNIQUE NOT NULL,
        services TEXT NULL,
        roomDetails VARCHAR(255) NULL,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (studentId) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `);

    // Ensure fees table has services and roomDetails columns if it already exists
    try {
      await query(`ALTER TABLE fees ADD COLUMN services TEXT NULL`);
    } catch (_) { }
    try {
      await query(`ALTER TABLE fees ADD COLUMN roomDetails VARCHAR(255) NULL`);
    } catch (_) { }

    // 8. Complaints Table (Stores maintenance tickets)
    await query(`
      CREATE TABLE IF NOT EXISTS complaints (
        id INT AUTO_INCREMENT PRIMARY KEY,
        studentId INT NOT NULL,
        type ENUM('Electricity', 'WiFi', 'Plumbing', 'Cleaning', 'Furniture', 'AC', 'Other') NOT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        priority ENUM('Low', 'Medium', 'High') DEFAULT 'Medium',
        status ENUM('Open', 'In Progress', 'Resolved', 'Closed') DEFAULT 'Open',
        assignedTo VARCHAR(255) DEFAULT 'Not Assigned',
        remarks TEXT NULL,
        statusOpenAt TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        statusInProgressAt TIMESTAMP NULL,
        statusResolvedAt TIMESTAMP NULL,
        statusClosedAt TIMESTAMP NULL,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (studentId) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `);

    // Ensure complaints table has status tracking columns if it already exists
    try {
      await query(
        `ALTER TABLE complaints ADD COLUMN statusOpenAt TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP`,
      );
    } catch (_) { }
    try {
      await query(
        `ALTER TABLE complaints ADD COLUMN statusInProgressAt TIMESTAMP NULL`,
      );
    } catch (_) { }
    try {
      await query(
        `ALTER TABLE complaints ADD COLUMN statusResolvedAt TIMESTAMP NULL`,
      );
    } catch (_) { }
    try {
      await query(
        `ALTER TABLE complaints ADD COLUMN statusClosedAt TIMESTAMP NULL`,
      );
    } catch (_) { }

    // 9. Mess Table (Stores weekly cafeteria schedule)
    await query(`
      CREATE TABLE IF NOT EXISTS mess (
        id INT AUTO_INCREMENT PRIMARY KEY,
        day ENUM('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday') UNIQUE NOT NULL,
        breakfast VARCHAR(255) NOT NULL,
        lunch VARCHAR(255) NOT NULL,
        dinner VARCHAR(255) NOT NULL,
        charges DOUBLE NOT NULL DEFAULT 150.0,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;
    `);

    // 10. Staff Table (Stores payroll inventory roster)
    await query(`
      CREATE TABLE IF NOT EXISTS staff (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        role ENUM('Admin', 'Sweeper', 'Electrician', 'Security Guard', 'Mess Staff', 'Other') NOT NULL,
        phone VARCHAR(255) NOT NULL,
        shift ENUM('Day', 'Night', 'Rotating') DEFAULT 'Day',
        salary DOUBLE NOT NULL,
        joiningDate TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;
    `);

    // 11. Attendances Table (Stores gate checkpoint registry log)
    await query(`
      CREATE TABLE IF NOT EXISTS attendances (
        id INT AUTO_INCREMENT PRIMARY KEY,
        studentId INT NOT NULL,
        date DATE NOT NULL,
        status ENUM('In', 'Out', 'Late') NOT NULL DEFAULT 'In',
        time VARCHAR(255) NOT NULL,
        remarks TEXT NULL,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (studentId) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `);

    // 12. Announcements Table (Stores bulletins + student-specific notifications)
    await query(`
      CREATE TABLE IF NOT EXISTS announcements (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        content TEXT NOT NULL,
        targetRole ENUM('all', 'student', 'manager') DEFAULT 'all',
        targetUserId INT NULL DEFAULT NULL,
        createdByUserId INT NOT NULL,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (createdByUserId) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (targetUserId) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `);
    // Add targetUserId column if upgrading an older announcements table
    const [targetUserIdCol] = await query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'announcements' AND COLUMN_NAME = 'targetUserId'`
    );
    if (!targetUserIdCol.length) {
      await query(
        `ALTER TABLE announcements ADD COLUMN targetUserId INT NULL DEFAULT NULL`
      );
      await query(
        `ALTER TABLE announcements ADD CONSTRAINT fk_announcements_target_user
         FOREIGN KEY (targetUserId) REFERENCES users(id) ON DELETE CASCADE`
      ).catch(() => { });
    }

    // Modify staff role column enum and migrate existing 'Warden' rows to 'Admin'
    await query(`
      ALTER TABLE staff MODIFY COLUMN role ENUM('Admin', 'Sweeper', 'Electrician', 'Security Guard', 'Mess Staff', 'Other') NOT NULL;
    `).catch(() => { });
    await query(`
      UPDATE staff SET role = 'Admin' WHERE role = 'Warden';
    `).catch(() => { });

    // 13. Password Reset Requests Table
    await query(`
      CREATE TABLE IF NOT EXISTS password_reset_requests (
        id INT AUTO_INCREMENT PRIMARY KEY,
        userId INT NOT NULL,
        status ENUM('pending', 'approved', 'rejected', 'completed') DEFAULT 'pending',
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `);

    // 14. Room Requests Table
    await query(`
      CREATE TABLE IF NOT EXISTS room_requests (
        id INT AUTO_INCREMENT PRIMARY KEY,
        studentId INT NOT NULL,
        requestType ENUM('initial_allotment', 'room_change', 'bed_change', 'service_change') NOT NULL,
        requestedHostelId INT NULL,
        requestedRoomId INT NULL,
        requestedBedId INT NULL,
        requestedServices TEXT NULL,
        reason TEXT NOT NULL,
        status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
        adminComment TEXT NULL,
        reviewedByUserId INT NULL,
        reviewedAt TIMESTAMP NULL,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (studentId) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (requestedHostelId) REFERENCES hostels(id) ON DELETE SET NULL,
        FOREIGN KEY (requestedRoomId) REFERENCES rooms(id) ON DELETE SET NULL,
        FOREIGN KEY (requestedBedId) REFERENCES beds(id) ON DELETE SET NULL,
        FOREIGN KEY (reviewedByUserId) REFERENCES users(id) ON DELETE SET NULL
      ) ENGINE=InnoDB;
    `);

    console.log("MySQL Database Tables synchronized successfully.");
  } catch (error) {
    console.error(`MySQL Table Sync Error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = {
  pool,
  query,
  getRows,
  getInsertResult,
  connectDB,
};
