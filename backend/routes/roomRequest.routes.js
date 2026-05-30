const express = require("express");
const router = express.Router();
const { getRows, getInsertResult } = require("../config/db");
const { protect, authorize } = require("../middleware/authMiddleware");
const { insertStudentNotification } = require("./announcement.routes");

const ROOM_REQUEST_SELECT = `
  SELECT r.id, r.studentId, r.requestType, r.requestedHostelId, r.requestedRoomId,
    r.requestedBedId, r.requestedServices, r.reason, r.status, r.adminComment,
    r.reviewedByUserId, r.reviewedAt, r.createdAt, r.updatedAt,
    u.name AS studentName, u.email AS studentEmail, u.gender AS studentGender,
    h.name AS hostelName, rm.roomNumber AS roomNumber, b.bedNumber AS bedNumber
  FROM room_requests r
  JOIN users u ON r.studentId = u.id
  LEFT JOIN hostels h ON r.requestedHostelId = h.id
  LEFT JOIN rooms rm ON r.requestedRoomId = rm.id
  LEFT JOIN beds b ON r.requestedBedId = b.id
`;

const parseRequestedServices = (value) => {
  if (!value) return [];
  if (typeof value === "object") return value;
  try {
    return JSON.parse(value);
  } catch {
    return [];
  }
};

const toIntOrNull = (value) => {
  if (value === "" || value == null) return null;
  const n = Number(value);
  return Number.isNaN(n) ? null : n;
};

const formatRoomRequest = (row) => {
  if (!row || row.id == null || !row.requestType) return null;
  return {
    id: row.id,
    studentId: row.studentId,
    requestType: row.requestType,
    requestedHostelId: row.requestedHostelId,
    requestedRoomId: row.requestedRoomId,
    requestedBedId: row.requestedBedId,
    requestedServices: row.requestedServices,
    requestedServicesArray: parseRequestedServices(row.requestedServices),
    reason: row.reason,
    status: row.status,
    adminComment: row.adminComment,
    reviewedByUserId: row.reviewedByUserId,
    reviewedAt: row.reviewedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    studentName: row.studentName,
    studentEmail: row.studentEmail,
    studentGender: row.studentGender,
    hostelName: row.hostelName,
    roomNumber: row.roomNumber,
    bedNumber: row.bedNumber,
  };
};

const fetchRoomRequestById = async (id) => {
  const rows = await getRows(`${ROOM_REQUEST_SELECT} WHERE r.id = ? LIMIT 1`, [id]);
  return formatRoomRequest(rows[0]);
};

// Student: Submit a new room request
router.post("/", protect, async (req, res) => {
  try {
    const {
      requestType,
      requestedHostelId,
      requestedRoomId,
      requestedBedId,
      requestedServices,
      reason,
    } = req.body;

    if (req.user.role !== "student") {
      return res
        .status(403)
        .json({ success: false, error: "Only students can submit requests" });
    }

    if (!requestType || !reason?.trim()) {
      return res.status(400).json({
        success: false,
        error: "Request type and reason are required",
      });
    }

    const servicesStr = requestedServices
      ? JSON.stringify(requestedServices)
      : null;

    const result = await getInsertResult(
      `INSERT INTO room_requests 
        (studentId, requestType, requestedHostelId, requestedRoomId, requestedBedId, requestedServices, reason)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        requestType,
        toIntOrNull(requestedHostelId),
        toIntOrNull(requestedRoomId),
        toIntOrNull(requestedBedId),
        servicesStr,
        reason.trim(),
      ],
    );

    const created = await fetchRoomRequestById(result.insertId);

    res.status(201).json({
      success: true,
      message: "Request submitted successfully",
      data: created,
    });
  } catch (err) {
    console.error("Create room request error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Admin/Student: Get requests
router.get("/", protect, async (req, res) => {
  try {
    let sql = `${ROOM_REQUEST_SELECT}`;
    const params = [];

    if (req.user.role === "student") {
      sql += " WHERE r.studentId = ?";
      params.push(req.user.id);
    }

    sql += " ORDER BY r.createdAt DESC";

    const rows = await getRows(sql, params);
    const formattedRequests = rows
      .map(formatRoomRequest)
      .filter(Boolean);

    res.json({ success: true, count: formattedRequests.length, data: formattedRequests });
  } catch (err) {
    console.error("Get room requests error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Student: Cancel (delete) own pending request
router.delete("/:id", protect, async (req, res) => {
  try {
    const { id } = req.params;
    const requestRows = await getRows(
      "SELECT * FROM room_requests WHERE id = ? LIMIT 1",
      [id],
    );
    const request = requestRows[0];
    if (!request) {
      return res.status(404).json({ success: false, error: "Request not found" });
    }

    if (req.user.role === "student") {
      if (request.studentId !== req.user.id) {
        return res.status(403).json({ success: false, error: "Not authorized" });
      }
      if (request.status !== "pending") {
        return res.status(400).json({
          success: false,
          error: "Only pending requests can be cancelled",
        });
      }
    } else if (req.user.role !== "manager") {
      return res.status(403).json({ success: false, error: "Not authorized" });
    }

    await getInsertResult("DELETE FROM room_requests WHERE id = ?", [id]);
    res.json({ success: true, message: "Request cancelled successfully" });
  } catch (err) {
    console.error("Cancel room request error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Admin: Edit request (PUT /api/room-requests/:id)
router.put("/:id", protect, authorize("manager"), async (req, res) => {
  try {
    const { requestedHostelId, requestedRoomId, requestedBedId } = req.body;
    await getInsertResult(
      `UPDATE room_requests 
       SET requestedHostelId = ?, requestedRoomId = ?, requestedBedId = ?
       WHERE id = ?`,
      [
        toIntOrNull(requestedHostelId),
        toIntOrNull(requestedRoomId),
        toIntOrNull(requestedBedId),
        req.params.id,
      ],
    );
    res.json({ success: true, message: "Request updated" });
  } catch (err) {
    console.error("Update Request error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Admin: Approve
router.post("/:id/approve", protect, authorize("manager"), async (req, res) => {
  try {
    const { id } = req.params;
    const { adminComment, requestedHostelId, requestedRoomId, requestedBedId } =
      req.body;

    const requestRows = await getRows("SELECT * FROM room_requests WHERE id = ?", [
      id,
    ]);
    const request = requestRows[0];
    if (!request)
      return res
        .status(404)
        .json({ success: false, error: "Request not found" });

    const activeAllocCheck = await getRows(
      `SELECT id FROM allocations WHERE studentId = ? AND status = 'active' LIMIT 1`,
      [request.studentId],
    );
    const needsAllocationRepair =
      request.status === "approved" &&
      request.requestType !== "service_change" &&
      activeAllocCheck.length === 0;

    if (request.status !== "pending" && !needsAllocationRepair) {
      return res
        .status(400)
        .json({ success: false, error: "Request is not pending" });
    }

    const bedId =
      toIntOrNull(requestedBedId) ?? toIntOrNull(request.requestedBedId);
    const hostelId =
      toIntOrNull(requestedHostelId) ?? toIntOrNull(request.requestedHostelId);
    const roomId =
      toIntOrNull(requestedRoomId) ?? toIntOrNull(request.requestedRoomId);

    if (request.requestType !== "service_change") {
      if (!bedId) {
        return res.status(400).json({
          success: false,
          error: "Please assign a hostel, room, and bed before approving",
        });
      }

      const bedRows = await getRows(
        `SELECT b.id, b.isOccupied, b.roomId, r.hostelId, r.roomNumber, h.name AS hostelName
         FROM beds b
         JOIN rooms r ON b.roomId = r.id
         JOIN hostels h ON r.hostelId = h.id
         WHERE b.id = ? LIMIT 1`,
        [bedId],
      );
      const bed = bedRows[0];
      if (!bed) {
        return res.status(404).json({ success: false, error: "Bed not found" });
      }
      if (bed.isOccupied) {
        const occupant = await getRows(
          "SELECT studentId FROM allocations WHERE bedId = ? AND status = 'active' LIMIT 1",
          [bedId],
        );
        if (!occupant[0] || occupant[0].studentId !== request.studentId) {
          return res.status(400).json({
            success: false,
            error: "Selected bed is already occupied",
          });
        }
      }

      const resolvedHostelId = hostelId ?? bed.hostelId;
      const resolvedRoomId = roomId ?? bed.roomId;

      const oldAllocRows = await getRows(
        `SELECT a.id, a.bedId FROM allocations a
         WHERE a.studentId = ? AND a.status = 'active'`,
        [request.studentId],
      );
      for (const oldAlloc of oldAllocRows) {
        if (oldAlloc.bedId) {
          await getInsertResult(
            "UPDATE beds SET isOccupied = FALSE, occupiedByUserId = NULL WHERE id = ?",
            [oldAlloc.bedId],
          );
        }
        await getInsertResult(
          'UPDATE allocations SET status = "vacated", vacatedDate = NOW() WHERE id = ?',
          [oldAlloc.id],
        );
      }

      await getInsertResult(
        "UPDATE beds SET isOccupied = TRUE, occupiedByUserId = ? WHERE id = ?",
        [request.studentId, bedId],
      );

      await getInsertResult(
        `INSERT INTO allocations (studentId, hostelId, roomId, bedId, allocatedByUserId, status, allocationDate)
         VALUES (?, ?, ?, ?, ?, 'active', NOW())`,
        [
          request.studentId,
          resolvedHostelId,
          resolvedRoomId,
          bedId,
          req.user.id,
        ],
      );

      await getInsertResult(
        'UPDATE students SET hostelStatus = "assigned" WHERE userId = ?',
        [request.studentId],
      );

      await getInsertResult(
        `UPDATE room_requests
         SET requestedHostelId = ?, requestedRoomId = ?, requestedBedId = ?
         WHERE id = ?`,
        [resolvedHostelId, resolvedRoomId, bedId, id],
      );

      const roomDetails = `${bed.hostelName} / Room ${bed.roomNumber}`;
      if (
        request.requestType === "initial_allotment" ||
        request.requestType === "room_change"
      ) {
        const month = new Date().toLocaleString("en-US", {
          month: "long",
          year: "numeric",
        });
        const invoiceNumber = `INV-${Date.now()}`;
        await getInsertResult(
          `INSERT INTO fees (studentId, month, hostelFee, messFee, fine, totalAmount, status, paymentDate, invoiceNumber, services, roomDetails)
           VALUES (?, ?, 15000, 0, 0, 15000, 'Pending', NULL, ?, '', ?)`,
          [request.studentId, month, invoiceNumber, roomDetails],
        );
      }
    }

    if (request.status !== "approved") {
      await getInsertResult(
        `UPDATE room_requests 
         SET status = 'approved', adminComment = ?, reviewedByUserId = ?, reviewedAt = NOW()
         WHERE id = ?`,
        [adminComment || null, req.user.id, id],
      );
    } else if (adminComment) {
      await getInsertResult(
        `UPDATE room_requests SET adminComment = ? WHERE id = ?`,
        [adminComment, id],
      );
    }

    const message = `Your room request has been approved.${adminComment ? " Comment: " + adminComment : ""}`;
    await insertStudentNotification(
      request.studentId,
      "Room Request Approved",
      message,
      req.user.id,
    );

    res.json({ success: true, message: "Request approved successfully" });
  } catch (err) {
    console.error("Approve room request error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Admin: Reject
router.post("/:id/reject", protect, authorize("manager"), async (req, res) => {
  try {
    const { id } = req.params;
    const { adminComment } = req.body;

    if (!adminComment) {
      return res.status(400).json({
        success: false,
        error: "Admin comment is required for rejection",
      });
    }

    const requestRows = await getRows("SELECT * FROM room_requests WHERE id = ?", [id]);
    const request = requestRows[0];
    if (!request)
      return res
        .status(404)
        .json({ success: false, error: "Request not found" });
    if (request.status !== "pending")
      return res
        .status(400)
        .json({ success: false, error: "Request is not pending" });

    await getInsertResult(
      `UPDATE room_requests 
       SET status = 'rejected', adminComment = ?, reviewedByUserId = ?, reviewedAt = NOW()
       WHERE id = ?`,
      [adminComment, req.user.id, id],
    );

    const message = `Your room request has been rejected. Reason: ${adminComment}`;
    await insertStudentNotification(
      request.studentId,
      "Room Request Rejected",
      message,
      req.user.id,
    );

    res.json({ success: true, message: "Request rejected successfully" });
  } catch (err) {
    console.error("Reject room request error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
