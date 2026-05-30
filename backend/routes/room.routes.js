/**
 * ============================================================================
 * ROOM & BED INVENTORY ROUTE HANDLERS (MySQL + Express.js)
 * ============================================================================
 * 
 * --- CONCEPT EXPLANATION FOR BEGINNERS ---
 * 
 * 1. AUTOMATIC CODE GENERATION & SEQUENTIAL INSERTS:
 *    When a room is created, the system must automatically create individual bed records 
 *    based on the room's bed capacity. E.g., if capacity is 3, we create 'Bed-A', 'Bed-B', and 'Bed-C'.
 *    We achieve this using a simple, clear JavaScript loop. Inside the loop, we execute a raw SQL 
 *    `INSERT` query for each bed, linking it to the newly created room's primary key `roomId`.
 * 
 * 2. WHAT IS A "LEFT JOIN"?
 *    In our database, some beds are empty (`occupiedByUserId` is NULL) and some are occupied 
 *    (contains a User ID). If we used an `INNER JOIN` to fetch beds and their occupants:
 *    `FROM beds b INNER JOIN users u ON b.occupiedByUserId = u.id`
 *    MySQL would *only* return beds that are currently occupied, completely hiding empty beds!
 *    To return ALL beds regardless of whether they are occupied or empty, we use a `LEFT JOIN`:
 *    `FROM beds b LEFT JOIN users u ON b.occupiedByUserId = u.id`
 *    If a bed is empty, the database returns all user columns as NULL, which we then handle in our mapper.
 * 
 * 3. COMPRESSED CASCADE DELETE (Child Table Cleanup):
 *    Because the `beds` table defines `FOREIGN KEY (roomId) REFERENCES rooms(id) ON DELETE CASCADE`, 
 *    deleting a room from the `rooms` table automatically triggers MySQL to clean up and delete 
 *    all associated bed records. This shows how database-level integrity saves us from writing redundant code!
 */

const express = require('express');
const router = express.Router();
const { query } = require('../config/db');
const { dataMapper } = require('../config/dbHelpers');
const { protect, authorize } = require('../middleware/authMiddleware');

/**
 * ============================================================================
 * HOSTEL BUILDING ENDPOINTS
 * ============================================================================
 */

/**
 * @route   POST /api/rooms/hostels
 * @desc    Create a new hostel building record
 * @access  Private (Managers only)
 */
router.post('/hostels', protect, authorize('manager'), async (req, res) => {
  try {
    const { name, type, address } = req.body;

    // 1. Validation: Ensure building name is unique
    const [exists] = await query('SELECT id FROM hostels WHERE name = ? LIMIT 1', [name]);
    if (exists && exists.length > 0) {
      return res.status(400).json({ success: false, error: 'Hostel building name already exists' });
    }

    // 2. SQL Insert: Write hostel building record to table
    const [result] = await query(
      'INSERT INTO hostels (name, type, address) VALUES (?, ?, ?)',
      [name, type, address]
    );

    res.status(201).json({
      success: true,
      data: {
        _id: result.insertId,
        id: result.insertId,
        name,
        type,
        address
      }
    });
  } catch (error) {
    console.error('Create Hostel Error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @route   GET /api/rooms/hostels
 * @desc    Fetch all hostel buildings
 * @access  Private
 */
router.get('/hostels', protect, async (req, res) => {
  try {
    // SQL Read: Pull all rows from hostels table
    const [rows] = await query('SELECT * FROM hostels ORDER BY name ASC');
    const formattedHostels = rows.map(dataMapper.hostel);
    res.json({ success: true, data: formattedHostels });
  } catch (error) {
    console.error('Fetch Hostels Error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});


/**
 * ============================================================================
 * ROOMS & BEDS ENDPOINTS
 * ============================================================================
 */

/**
 * @route   POST /api/rooms
 * @desc    Create a room and automatically generate its beds based on capacity
 * @access  Private (Managers only)
 */
router.post('/', protect, authorize('manager'), async (req, res) => {
  try {
    const { hostel, roomNumber, capacity, roomType, washroomType } = req.body;

    // 1. Validation: Ensure room number is unique within this specific hostel
    const [roomExists] = await query(
      'SELECT id FROM rooms WHERE hostelId = ? AND roomNumber = ? LIMIT 1',
      [hostel, roomNumber]
    );
    if (roomExists && roomExists.length > 0) {
      return res.status(400).json({ success: false, error: `Room ${roomNumber} already exists in this hostel` });
    }

    // 2. SQL Write: Create room record
    const [roomResult] = await query(
      `INSERT INTO rooms (hostelId, roomNumber, capacity, roomType, washroomType, status) 
       VALUES (?, ?, ?, ?, ?, 'Available')`,
      [hostel, roomNumber, capacity, roomType, washroomType]
    );

    const newRoomId = roomResult.insertId;

    // 3. Automated Bed Loop: Generate and insert Bed records sequentially
    const createdBeds = [];
    const charCodeStart = 65; // ASCII decimal code for character 'A'
    for (let i = 0; i < capacity; i++) {
      // String.fromCharCode(65) = 'A', 66 = 'B', etc.
      const bedLetter = String.fromCharCode(charCodeStart + i);
      const bedNumberStr = `Bed-${bedLetter}`;

      const [bedResult] = await query(
        'INSERT INTO beds (roomId, bedNumber, isOccupied, occupiedByUserId) VALUES (?, ?, FALSE, NULL)',
        [newRoomId, bedNumberStr]
      );

      createdBeds.push({
        _id: bedResult.insertId,
        id: bedResult.insertId,
        room: newRoomId,
        bedNumber: bedNumberStr,
        isOccupied: false,
        occupiedBy: null
      });
    }

    res.status(201).json({
      success: true,
      data: {
        room: {
          _id: newRoomId,
          id: newRoomId,
          hostel,
          roomNumber,
          capacity,
          roomType,
          washroomType,
          status: 'Available'
        },
        beds: createdBeds,
      },
    });
  } catch (error) {
    console.error('Create Room Error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @route   GET /api/rooms
 * @desc    Fetch all rooms (Filter by hostel building, type, occupancy status)
 * @access  Private
 */
router.get('/', protect, async (req, res) => {
  try {
    const { hostel, roomType, status } = req.query;

    // 1. Build Base query joining rooms with hostels
    let sql = `
      SELECT 
        r.id, r.hostelId, r.roomNumber, r.capacity, r.roomType, r.washroomType, r.status, r.createdAt, r.updatedAt,
        h.name AS hostel_name, h.type AS hostel_type, h.address AS hostel_address
      FROM rooms r
      INNER JOIN hostels h ON r.hostelId = h.id
      WHERE 1=1
    `;
    const params = [];

    // 2. Append filters dynamically
    if (hostel) {
      sql += ' AND r.hostelId = ?';
      params.push(hostel);
    }
    if (roomType) {
      sql += ' AND r.roomType = ?';
      params.push(roomType);
    }
    if (status) {
      sql += ' AND r.status = ?';
      params.push(status);
    }

    sql += ' ORDER BY r.roomNumber ASC';

    // 3. Query DB
    const [rows] = await query(sql, params);

    // 4. Map SQL rows to nested Mongo-equivalent JSON objects
    const formattedRooms = rows.map((row) => ({
      _id: row.id,
      id: row.id,
      roomNumber: row.roomNumber,
      capacity: row.capacity,
      roomType: row.roomType,
      washroomType: row.washroomType,
      status: row.status,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      hostel: {
        _id: row.hostelId,
        id: row.hostelId,
        name: row.hostel_name,
        type: row.hostel_type,
        address: row.hostel_address
      }
    }));

    res.json({ success: true, count: formattedRooms.length, data: formattedRooms });
  } catch (error) {
    console.error('Fetch Rooms Error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @route   GET /api/rooms/:roomId/beds
 * @desc    Fetch all beds in a specific room
 * @access  Private
 */
router.get('/:roomId/beds', protect, async (req, res) => {
  try {
    const roomId = req.params.roomId;

    // LEFT JOIN ensures empty beds are returned! (Null occupant columns)
    const [rows] = await query(
      `SELECT 
        b.id, b.roomId, b.bedNumber, b.isOccupied, b.occupiedByUserId, b.createdAt, b.updatedAt,
        u.name AS occupant_name, u.registrationNo AS occupant_regNo
      FROM beds b
      LEFT JOIN users u ON b.occupiedByUserId = u.id
      WHERE b.roomId = ?
      ORDER BY b.bedNumber ASC`,
      [roomId]
    );

    const formattedBeds = rows.map(dataMapper.bed);

    res.json({ success: true, count: formattedBeds.length, data: formattedBeds });
  } catch (error) {
    console.error('Fetch Room Beds Error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @route   PUT /api/rooms/:id
 * @desc    Update room specifications & dynamic bed capacities (Managers only)
 * @access  Private (Managers only)
 */
router.put('/:id', protect, authorize('manager'), async (req, res) => {
  try {
    const roomId = req.params.id;
    const { roomNumber, capacity, roomType, washroomType, status } = req.body;

    // 1. Validation: Ensure room exists
    const [roomRows] = await query('SELECT * FROM rooms WHERE id = ? LIMIT 1', [roomId]);
    if (!roomRows || roomRows.length === 0) {
      return res.status(404).json({ success: false, error: 'Room not found' });
    }

    const originalRoom = roomRows[0];

    // 2. Check if roomNumber is unique in this hostel (if changed)
    if (roomNumber && roomNumber !== originalRoom.roomNumber) {
      const [exists] = await query(
        'SELECT id FROM rooms WHERE hostelId = ? AND roomNumber = ? AND id != ? LIMIT 1',
        [originalRoom.hostelId, roomNumber, roomId]
      );
      if (exists && exists.length > 0) {
        return res.status(400).json({ success: false, error: `Room ${roomNumber} already exists in this hostel` });
      }
    }

    // 3. Update SQL Room record
    await query(
      `UPDATE rooms 
       SET roomNumber = ?, capacity = ?, roomType = ?, washroomType = ?, status = ?
       WHERE id = ?`,
      [
        roomNumber !== undefined ? roomNumber : originalRoom.roomNumber,
        capacity !== undefined ? capacity : originalRoom.capacity,
        roomType !== undefined ? roomType : originalRoom.roomType,
        washroomType !== undefined ? washroomType : originalRoom.washroomType,
        status !== undefined ? status : originalRoom.status,
        roomId
      ]
    );

    // 4. Handle capacity changes dynamically
    const finalCapacity = capacity !== undefined ? capacity : originalRoom.capacity;
    if (finalCapacity > originalRoom.capacity) {
      // Add new beds
      const charCodeStart = 65; // 'A'
      for (let i = originalRoom.capacity; i < finalCapacity; i++) {
        const bedLetter = String.fromCharCode(charCodeStart + i);
        await query(
          'INSERT INTO beds (roomId, bedNumber, isOccupied, occupiedByUserId) VALUES (?, ?, FALSE, NULL)',
          [roomId, `Bed-${bedLetter}`]
        );
      }
    } else if (finalCapacity < originalRoom.capacity) {
      // Deleting extra empty beds: Count beds that are currently occupied
      const [occupiedBeds] = await query(
        'SELECT id FROM beds WHERE roomId = ? AND isOccupied = TRUE',
        [roomId]
      );
      
      if (occupiedBeds.length > finalCapacity) {
        return res.status(400).json({
          success: false,
          error: `Cannot reduce capacity below ${occupiedBeds.length} because those seats are occupied.`
        });
      }

      // Delete the empty beds from the end (e.g. Bed-C, Bed-B)
      const [allBeds] = await query(
        'SELECT id, bedNumber, isOccupied FROM beds WHERE roomId = ? ORDER BY bedNumber DESC',
        [roomId]
      );

      let deletedCount = 0;
      const targetDeleteCount = originalRoom.capacity - finalCapacity;

      for (const bed of allBeds) {
        if (deletedCount >= targetDeleteCount) break;
        if (!bed.isOccupied) {
          await query('DELETE FROM beds WHERE id = ?', [bed.id]);
          deletedCount++;
        }
      }
    }

    res.json({ success: true, message: 'Room updated successfully' });
  } catch (error) {
    console.error('Update Room Error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @route   DELETE /api/rooms/:id
 * @desc    Delete room & its associated beds (Leverages DB cascade)
 * @access  Private (Managers only)
 */
router.delete('/:id', protect, authorize('manager'), async (req, res) => {
  try {
    const roomId = req.params.id;

    // 1. Validation: Ensure room exists
    const [roomRows] = await query('SELECT id FROM rooms WHERE id = ? LIMIT 1', [roomId]);
    if (!roomRows || roomRows.length === 0) {
      return res.status(404).json({ success: false, error: 'Room not found' });
    }

    // 2. Validation: Prevent deletion if any bed in this room is currently occupied
    const [activeOccupations] = await query(
      'SELECT id FROM beds WHERE roomId = ? AND isOccupied = TRUE LIMIT 1',
      [roomId]
    );
    if (activeOccupations && activeOccupations.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'Cannot delete room because it currently has active student allocations',
      });
    }

    // 3. SQL Delete
    await query('DELETE FROM rooms WHERE id = ?', [roomId]);

    res.json({ success: true, message: 'Room and its empty beds deleted successfully' });
  } catch (error) {
    console.error('Delete Room Error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
