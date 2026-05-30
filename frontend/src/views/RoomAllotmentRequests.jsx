/**
 * ============================================================================
 * MERGED ROOM REQUESTS & BED VISUAL ALLOTMENT VIEW (React)
 * ============================================================================
 */

import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDashboardNav } from '../context/DashboardNavContext';
import { 
  Check, 
  X, 
  Plus, 
  Home, 
  Search, 
  Edit, 
  Trash2, 
  ClipboardList, 
  AlertCircle, 
  ArrowRight,
  User,
  MapPin
} from 'lucide-react';
import ConfirmModal from '../components/ConfirmModal';

const normalizeRequests = (data) =>
  (Array.isArray(data) ? data : []).filter(
    (r) => r && r.id != null && r.requestType
  );

const RoomAllotmentRequests = () => {
  const { apiCall } = useAuth();
  const { showToast } = useToast();
  const { refreshCurrentPage } = useDashboardNav();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlFilter = searchParams.get('filter') || 'pending';

  // Requests States
  const [requests, setRequests] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(true);
  const [filter, setFilter] = useState(urlFilter);
  const [selectedRequest, setSelectedRequest] = useState(null);
  
  // Rejection Dialog states
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectingRequest, setRejectingRequest] = useState(null);
  const [adminComment, setAdminComment] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // Map & Inventory States (Merged from RoomBedMap.jsx)
  const [hostels, setHostels] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [selectedHostel, setSelectedHostel] = useState('');
  const [activeRoomBeds, setActiveRoomBeds] = useState(null);
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [selectedRoomNumber, setSelectedRoomNumber] = useState('');
  const [activeFloorFilter, setActiveFloorFilter] = useState('all');

  // Allocate Bed manual state (when allocating directly without a request)
  const [showAllocateModal, setShowAllocateModal] = useState(false);
  const [selectedBedId, setSelectedBedId] = useState('');
  const [selectedBedNumber, setSelectedBedNumber] = useState('');
  const [allAppliedStudents, setAllAppliedStudents] = useState([]);
  const [searchStudentTerm, setSearchStudentTerm] = useState('');

  // Add & Edit Room Form States
  const [showAddRoomModal, setShowAddRoomModal] = useState(false);
  const [addRoomData, setAddRoomData] = useState({
    roomNumber: '', capacity: 2, roomType: 'Non-AC', washroomType: 'Shared'
  });
  const [showEditRoomModal, setShowEditRoomModal] = useState(false);
  const [editingRoomId, setEditingRoomId] = useState('');
  const [editRoomData, setEditRoomData] = useState({
    roomNumber: '', capacity: 2, roomType: 'Non-AC', washroomType: 'Shared', status: 'Available'
  });

  // Global Confirmation dialog state
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false, title: '', message: '', onConfirm: null, variant: 'danger'
  });

  useEffect(() => {
    setFilter(urlFilter);
  }, [urlFilter]);

  // Initial Loadings
  useEffect(() => {
    loadRequests();
    loadBuildings();
  }, []);

  // Cascade Load: Refresh rooms every time selectedHostel state shifts
  useEffect(() => {
    loadRooms();
  }, [selectedHostel]);

  const loadRequests = async () => {
    try {
      setLoadingRequests(true);
      const res = await apiCall('/api/room-requests');
      if (res.success) {
        setRequests(normalizeRequests(res.data));
      }
    } catch (err) {
      showToast('Failed to load room requests', 'error');
    } finally {
      setLoadingRequests(false);
    }
  };

  const loadBuildings = async () => {
    try {
      const res = await apiCall('/api/rooms/hostels');
      if (res.success) {
        setHostels(res.data);
        if (res.data.length > 0) {
          setSelectedHostel(res.data[0].id || res.data[0]._id);
        }
      }
    } catch (err) {
      console.error('Error loading buildings:', err);
    }
  };

  const loadRooms = async () => {
    if (!selectedHostel) return;
    try {
      const res = await apiCall(`/api/rooms?hostel=${selectedHostel}`);
      if (res.success) {
        setRooms(res.data);
        setActiveRoomBeds(null); // Clear selected beds
        setSelectedRoomId('');
        setSelectedRoomNumber('');
        setSelectedBedId('');
        setSelectedBedNumber('');
      }
    } catch (err) {
      console.error('Error loading rooms:', err);
    }
  };

  const loadBeds = async (roomId, roomNo) => {
    try {
      const res = await apiCall(`/api/rooms/${roomId}/beds`);
      if (res.success) {
        setActiveRoomBeds(res.data);
        setSelectedRoomId(roomId);
        setSelectedRoomNumber(roomNo);
        setSelectedBedId('');
        setSelectedBedNumber('');
      }
    } catch (err) {
      console.error('Error loading beds:', err);
    }
  };

  // Clicking request triggers interactive auto-selection on visual map
  const handleSelectRequest = async (req) => {
    setSelectedRequest(req);
    setSelectedBedId('');
    setSelectedBedNumber('');
    setAdminComment('');
    
    // Determine hostel gender to match student
    const studentGender = req.studentGender || 'male';
    const matchedHostel = hostels.find(h => h.type === studentGender);
    
    let targetHostelId = matchedHostel ? (matchedHostel.id || matchedHostel._id) : '';
    // If request has preferred hostel already, prioritize it
    if (req.requestedHostelId) {
      targetHostelId = req.requestedHostelId;
    }

    if (targetHostelId) {
      setSelectedHostel(targetHostelId);
      
      // Cascade fetch rooms and auto-focus target room if specified
      try {
        const roomsRes = await apiCall(`/api/rooms?hostel=${targetHostelId}`);
        if (roomsRes.success) {
          setRooms(roomsRes.data);
          
          let targetRoomId = req.requestedRoomId || '';
          if (targetRoomId) {
            const matchedRoom = roomsRes.data.find(r => (r.id || r._id) === targetRoomId);
            if (matchedRoom) {
              await loadBeds(targetRoomId, matchedRoom.roomNumber);
            }
          } else {
            setActiveRoomBeds(null);
            setSelectedRoomId('');
            setSelectedRoomNumber('');
          }
        }
      } catch (err) {
        console.error('Selection loading cascade failed:', err);
      }
    }
  };

  // Confirm approval and allocation through visual selection
  const handleApproveRequestDirect = async () => {
    if (!selectedRequest) return;
    
    const needsAllotment = selectedRequest.requestType !== 'service_change';
    if (needsAllotment && (!selectedHostel || !selectedRoomId || !selectedBedId)) {
      showToast('Please select a bed on the map layout to complete allotment', 'error');
      return;
    }

    try {
      setActionLoading(true);
      const endpoint = `/api/room-requests/${selectedRequest.id}/approve`;
      const body = { adminComment: adminComment.trim() || undefined };
      
      if (needsAllotment) {
        body.requestedHostelId = selectedHostel;
        body.requestedRoomId = selectedRoomId;
        body.requestedBedId = selectedBedId;
      }

      const res = await apiCall(endpoint, {
        method: 'POST',
        body
      });

      if (res.success) {
        showToast('Request approved and bed allocated successfully!', 'success');
        setSelectedRequest(null);
        setSelectedBedId('');
        setSelectedBedNumber('');
        setAdminComment('');
        await loadRequests();
        await loadRooms();
      } else {
        showToast(res.error || 'Failed to approve request', 'error');
      }
    } catch (err) {
      showToast(err.message || 'Allotment operation failed', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  // Open rejection modal
  const openRejectModal = (req) => {
    setRejectingRequest(req);
    setAdminComment('');
    setShowRejectModal(true);
  };

  // Confirm rejection
  const handleRejectRequestSubmit = async (e) => {
    e.preventDefault();
    if (!adminComment.trim()) {
      showToast('Please specify a rejection reason comment', 'error');
      return;
    }

    try {
      setActionLoading(true);
      const res = await apiCall(`/api/room-requests/${rejectingRequest.id}/reject`, {
        method: 'POST',
        body: JSON.stringify({ adminComment: adminComment.trim() })
      });

      if (res.success) {
        showToast('Request rejected successfully', 'success');
        setShowRejectModal(false);
        setRejectingRequest(null);
        setAdminComment('');
        await loadRequests();
      } else {
        showToast(res.error || 'Rejection submit failed', 'error');
      }
    } catch (err) {
      showToast(err.message || 'Rejection failed', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  // Vacate Seat logic (from RoomBedMap.jsx)
  const handleVacateBed = async (studentUserId) => {
    setConfirmModal({
      isOpen: true,
      title: 'Confirm Vacate',
      message: 'Are you sure you want to vacate this resident from their active seat?',
      variant: 'danger',
      onConfirm: async () => {
        try {
          const res = await apiCall('/api/allocations/vacate', {
            method: 'POST',
            body: JSON.stringify({ studentId: studentUserId })
          });
          if (res.success) {
            showToast('Bed vacated successfully.', 'success');
            loadRooms();
            if (selectedRoomId) loadBeds(selectedRoomId, selectedRoomNumber);
          }
        } catch (err) {
          showToast(err.message || 'Vacate operation failed', 'error');
        }
      }
    });
  };

  // Allocate Bed manual modal trigger (when selecting "Allocate" directly without requests context)
  const handleOpenManualAllocateModal = async (bedId, bedNo) => {
    setSelectedBedId(bedId);
    setSelectedBedNumber(bedNo);
    setShowAllocateModal(true);
    try {
      const res = await apiCall('/api/students?status=applied');
      if (res.success) setAllAppliedStudents(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  // Manual allocation submission (direct mapping)
  const handleManualAllocateSubmit = async (studentUserId) => {
    try {
      const res = await apiCall('/api/allocations', {
        method: 'POST',
        body: JSON.stringify({
          studentId: studentUserId,
          hostelId: selectedHostel,
          roomId: selectedRoomId,
          bedId: selectedBedId
        })
      });
      if (res.success) {
        showToast('Bed allocated successfully!', 'success');
        setShowAllocateModal(false);
        loadRooms();
        loadBeds(selectedRoomId, selectedRoomNumber);
      }
    } catch (err) {
      showToast(err.message || 'Manual allocation failed', 'error');
    }
  };

  // Create Room Inventory
  const handleCreateRoomSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await apiCall('/api/rooms', {
        method: 'POST',
        body: JSON.stringify({ hostel: selectedHostel, ...addRoomData })
      });
      if (res.success) {
        showToast('Room constructed successfully!', 'success');
        setShowAddRoomModal(false);
        loadRooms();
        setAddRoomData({ roomNumber: '', capacity: 2, roomType: 'Non-AC', washroomType: 'Shared' });
      }
    } catch (err) {
      showToast(err.message || 'Failed to create room', 'error');
    }
  };

  // Edit Room Inventory
  const handleOpenEditRoomModal = (e, room) => {
    e.stopPropagation();
    setEditingRoomId(room._id || room.id);
    setEditRoomData({
      roomNumber: room.roomNumber,
      capacity: room.capacity,
      roomType: room.roomType,
      washroomType: room.washroomType,
      status: room.status
    });
    setShowEditRoomModal(true);
  };

  const handleEditRoomSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await apiCall(`/api/rooms/${editingRoomId}`, {
        method: 'PUT',
        body: JSON.stringify(editRoomData)
      });
      if (res.success) {
        showToast('Room specifications modified successfully.', 'success');
        setShowEditRoomModal(false);
        loadRooms();
      }
    } catch (err) {
      showToast(err.message || 'Failed to update room specifications.', 'error');
    }
  };

  // Delete Room configuration
  const handleDeleteRoom = async (e, roomId) => {
    e.stopPropagation();
    setConfirmModal({
      isOpen: true,
      title: 'Delete Room',
      message: 'Are you sure you want to permanently delete this room? All beds and active links will be cleared.',
      variant: 'danger',
      onConfirm: async () => {
        try {
          const res = await apiCall(`/api/rooms/${roomId}`, { method: 'DELETE' });
          if (res.success) {
            showToast('Room configuration deleted.', 'success');
            loadRooms();
          }
        } catch (err) {
          showToast(err.message || 'Failed to delete room.', 'error');
        }
      }
    });
  };

  // Filters logic
  const filteredRequests = requests.filter((r) => r.status === filter);

  const filteredStudents = allAppliedStudents.filter(s => 
    s.user?.name.toLowerCase().includes(searchStudentTerm.toLowerCase()) ||
    s.user?.email.toLowerCase().includes(searchStudentTerm.toLowerCase())
  );

  const filteredRooms = rooms.filter(r => {
    if (activeFloorFilter === 'all') return true;
    const firstChar = r.roomNumber.trim().charAt(0);
    if (activeFloorFilter === '1st') return firstChar === '1';
    if (activeFloorFilter === '2nd') return firstChar === '2';
    if (activeFloorFilter === '3rd') return firstChar === '3';
    return true;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-fade-in">
      {/* Visual Header */}
      <div>
        <h2 className="text-3xl font-extrabold text-slate-800 tracking-tight flex items-center gap-2">
          <span>📋</span>
          <span>Room Request & Allotments Manager</span>
        </h2>
        <p className="text-slate-500 mt-1 text-sm font-medium">
          A unified cockpit to review student room requests, explore building layouts, and visually allot beds.
        </p>
      </div>

      {/* Main Split Layout Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        
        {/* LEFT PANEL: Interactive Room Bed Map (2/3 width) */}
        <div className="xl:col-span-2 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
            <div>
              <h4 className="font-bold text-slate-800 text-sm tracking-wide uppercase">Hostel Rooms Grid Visual Map</h4>
              <p className="text-slate-400 text-xs">Filter floors and click any room card to load bed details</p>
            </div>

            <div className="flex items-center gap-3 w-full md:w-auto">
              <select 
                className="flex-1 md:flex-initial px-4 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 font-semibold text-slate-700 bg-slate-50 cursor-pointer"
                value={selectedHostel}
                onChange={(e) => setSelectedHostel(e.target.value)}
              >
                {hostels.map(h => (
                  <option key={h.id || h._id} value={h.id || h._id}>{h.name}</option>
                ))}
              </select>
              <button 
                onClick={() => setShowAddRoomModal(true)}
                className="flex items-center gap-1.5 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs px-3.5 py-2.5 rounded-xl transition-all shadow-md shadow-rose-600/10 flex-shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Room</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Rooms visual layouts grid (2 columns) */}
            <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-3 gap-3">
                <h5 className="font-bold text-slate-800 text-sm">Room Cards Map</h5>
                
                {/* Floor tab filters */}
                <div className="flex bg-slate-100 p-0.5 rounded-lg gap-0.5">
                  {['all', '1st', '2nd', '3rd'].map((fl) => (
                    <button
                      key={fl}
                      onClick={() => setActiveFloorFilter(fl)}
                      className={`px-2.5 py-1.5 rounded-md text-[10px] font-extrabold transition-all uppercase ${
                        activeFloorFilter === fl
                          ? 'bg-white text-rose-600 shadow-sm'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {fl === 'all' ? 'All' : `${fl}`}
                    </button>
                  ))}
                </div>
              </div>

              {filteredRooms.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[500px] overflow-y-auto pr-1">
                  {filteredRooms.map(r => {
                    const rId = r.id || r._id;
                    const isSelected = selectedRoomId === rId;
                    return (
                      <div
                        key={rId}
                        onClick={() => loadBeds(rId, r.roomNumber)}
                        className={`p-3.5 rounded-xl border text-left transition-all relative overflow-hidden cursor-pointer group ${
                          isSelected
                            ? 'border-rose-600 bg-rose-50/20 ring-2 ring-rose-500/10 shadow'
                            : 'border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-slate-100/40'
                        }`}
                      >
                        <div className="absolute top-2 right-2 flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={(e) => handleOpenEditRoomModal(e, r)}
                            className="p-1 hover:bg-slate-200 text-slate-500 hover:text-slate-800 rounded transition-all"
                          >
                            <Edit className="w-3 h-3" />
                          </button>
                          <button
                            onClick={(e) => handleDeleteRoom(e, rId)}
                            className="p-1 hover:bg-rose-100 text-rose-550 hover:text-rose-600 rounded transition-all"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>

                        <span className="text-xl font-black text-slate-800 block leading-none">{r.roomNumber}</span>
                        <span className="text-[9px] font-bold text-slate-400 block mt-1 uppercase tracking-wider">{r.roomType}</span>
                        
                        <div className="mt-3 flex items-center justify-between">
                          <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase ${
                            r.status === 'Available' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' :
                            r.status === 'Full' ? 'bg-indigo-50 text-indigo-600 border border-indigo-100' :
                            'bg-yellow-50 text-yellow-600 border border-yellow-100'
                          }`}>
                            {r.status}
                          </span>
                          <span className="text-[9px] font-bold text-slate-400">Cap: {r.capacity}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-slate-400 text-xs py-12 text-center">No rooms registered on this floor.</p>
              )}
            </div>

            {/* Detailed Bed mapping panel (1 column) */}
            <div className="lg:col-span-1 space-y-4">
              {activeRoomBeds ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
                  <div>
                    <h5 className="font-bold text-slate-800 text-sm">Room {selectedRoomNumber} Beds Mapping</h5>
                    <p className="text-slate-400 text-[10px] mt-0.5">Click Allocate or choose for student allotment</p>
                  </div>

                  <div className="space-y-2.5 max-h-[350px] overflow-y-auto pr-1">
                    {activeRoomBeds.map(b => {
                      const bId = b.id || b._id;
                      const isBedSelected = selectedBedId === bId;
                      return (
                        <div key={bId} className={`p-3 border rounded-xl flex items-center justify-between text-xs transition-all ${
                          isBedSelected 
                            ? 'border-rose-600 bg-rose-50/15 shadow-sm'
                            : 'border-slate-200 bg-slate-50'
                        }`}>
                          <div>
                            <span className="font-extrabold text-slate-850 block">{b.bedNumber}</span>
                            {b.isOccupied ? (
                              <div className="mt-1">
                                <span className="text-[10px] text-slate-600 font-bold block">{b.occupiedBy?.name}</span>
                                <span className="text-[9px] text-slate-400 block mt-0.5 truncate max-w-[120px]">{b.occupiedBy?.email}</span>
                              </div>
                            ) : (
                              <span className="text-[10px] text-emerald-600 font-bold block mt-0.5 uppercase tracking-wide">Available seat</span>
                            )}
                          </div>

                          {b.isOccupied ? (
                            <button 
                              onClick={() => handleVacateBed(b.occupiedBy?.id || b.occupiedBy?._id)}
                              className="px-2.5 py-1.5 bg-rose-50 border border-rose-100 text-rose-550 hover:bg-rose-100 rounded-lg text-[10px] font-bold transition-all"
                            >
                              Vacate
                            </button>
                          ) : selectedRequest ? (
                            <button
                              onClick={() => {
                                setSelectedBedId(bId);
                                setSelectedBedNumber(b.bedNumber);
                              }}
                              className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold transition-all ${
                                isBedSelected
                                  ? 'bg-rose-600 text-white'
                                  : 'bg-white border border-slate-200 hover:bg-slate-50 text-slate-700'
                              }`}
                            >
                              Select Bed
                            </button>
                          ) : (
                            <button 
                              onClick={() => handleOpenManualAllocateModal(bId, b.bedNumber)}
                              className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-[10px] font-bold transition-all shadow-sm"
                            >
                              Allocate
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center text-slate-400 shadow-sm">
                  <Home className="w-6 h-6 text-slate-350 mx-auto mb-2" />
                  <p className="text-[11px] leading-relaxed">Click any room card on the left layout to inspect available beds.</p>
                </div>
              )}

              {/* Dynamic Interactive Allotment Confirmation Panel */}
              {selectedRequest && (
                <div className="bg-slate-900 text-slate-100 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-bold text-rose-400 uppercase tracking-widest">Active Allotment Desk</span>
                    <button 
                      onClick={() => {
                        setSelectedRequest(null);
                        setSelectedBedId('');
                        setSelectedBedNumber('');
                      }}
                      className="text-slate-400 hover:text-white"
                      title="Clear Selection"
                    >
                      <X size={16} />
                    </button>
                  </div>
                  <div>
                    <span className="text-xs font-bold text-slate-300 block">{selectedRequest.studentName}</span>
                    <span className="text-[10px] text-slate-450 block">{selectedRequest.studentEmail}</span>
                  </div>

                  {!selectedBedId ? (
                    <div className="p-3 bg-slate-950 rounded-xl text-center text-[10px] text-slate-400 font-bold border border-slate-850 animate-pulse">
                      👈 Select an available bed in any room on the visual layout map to allocate.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="text-xs text-slate-300">
                        Selected: <span className="text-rose-400 font-bold">Room {selectedRoomNumber} ({selectedBedNumber})</span>
                      </div>
                      <div>
                        <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Remarks / Remarks comment (Optional)</label>
                        <textarea
                          className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-rose-500"
                          placeholder="Allotment comment notes..."
                          rows={2}
                          value={adminComment}
                          onChange={(e) => setAdminComment(e.target.value)}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleApproveRequestDirect}
                        disabled={actionLoading}
                        className="w-full py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-bold transition-all shadow-md shadow-rose-600/10"
                      >
                        {actionLoading ? 'Processing Allotment...' : 'Confirm Approve & Allot Bed'}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

          </div>
        </div>

        {/* RIGHT PANEL: Room Requests Roster list (1/3 width) */}
        <div className="xl:col-span-1 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
            <div>
              <h4 className="font-bold text-slate-850 text-sm uppercase tracking-wide">Allotment Requests Roster</h4>
              <p className="text-slate-400 text-xs">Choose a request. The visual layout map will cascade matching rooms automatically.</p>
            </div>

            {/* Filter Tabs */}
            <div className="flex bg-slate-100 p-0.5 rounded-xl gap-0.5 w-full">
              {['pending', 'approved', 'rejected'].map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setSearchParams({ filter: status })}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-bold capitalize transition-all ${
                    filter === status 
                      ? 'bg-white text-rose-600 shadow-sm' 
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>

            {/* Requests List */}
            <div className="space-y-3 max-h-[550px] overflow-y-auto pr-1">
              {loadingRequests ? (
                <div className="py-8 text-center text-slate-400 text-xs">Loading requests...</div>
              ) : filteredRequests.length === 0 ? (
                <div className="py-12 text-center text-slate-455 text-xs font-medium">No {filter} requests found.</div>
              ) : (
                filteredRequests.map((req) => {
                  const isSelected = selectedRequest?.id === req.id;
                  return (
                    <div 
                      key={req.id} 
                      onClick={() => req.status === 'pending' && handleSelectRequest(req)}
                      className={`p-4 border rounded-xl text-left transition-all relative ${
                        req.status === 'pending' ? 'cursor-pointer' : ''
                      } ${
                        isSelected 
                          ? 'border-rose-600 bg-rose-50/10 shadow-sm ring-1 ring-rose-500/10'
                          : 'border-slate-200 bg-slate-50 hover:border-slate-350'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[9px] font-bold px-2 py-0.5 bg-indigo-50 text-indigo-600 rounded">
                          {(req.requestType || '').replace(/_/g, ' ').toUpperCase()}
                        </span>
                        <span className="text-[10px] text-slate-400 font-semibold">
                          {new Date(req.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                        </span>
                      </div>

                      <h5 className="font-bold text-slate-800 text-xs flex items-center gap-1">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        <span>{req.studentName}</span>
                      </h5>
                      <span className="text-[10px] text-slate-450 block ml-4.5">{req.studentEmail}</span>
                      <span className="text-[9px] text-slate-400 capitalize ml-4.5 block mt-0.5">Gender: {req.studentGender || 'male'}</span>

                      <div className="mt-3 pl-4.5 text-[10px] text-slate-600 border-l border-slate-200 italic max-h-16 overflow-y-auto leading-relaxed">
                        "{req.reason}"
                      </div>

                      {req.requestedBedId && (
                        <div className="mt-2.5 pl-4.5 flex items-center gap-1 text-[9px] text-slate-500 font-semibold">
                          <MapPin className="w-3 h-3 text-rose-500" />
                          <span>{req.hostelName} / Room {req.roomNumber} / Bed {req.bedNumber}</span>
                        </div>
                      )}

                      {/* Direct Actions on card */}
                      {req.status === 'pending' && (
                        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                          <span className={`text-[9px] font-extrabold uppercase ${
                            isSelected ? 'text-rose-600 animate-pulse' : 'text-slate-400'
                          }`}>
                            {isSelected ? 'Active Selection' : 'Click to Allot'}
                          </span>
                          <div className="flex gap-1.5" onClick={(e) => e.stopPropagation()}>
                            {req.requestType === 'service_change' ? (
                              <button
                                onClick={() => {
                                  setSelectedRequest(req);
                                  // Service change has no bed: approve directly
                                  handleApproveRequestDirect();
                                }}
                                className="p-1 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 rounded"
                                title="Approve Service change"
                              >
                                <Check size={14} />
                              </button>
                            ) : (
                              <button
                                onClick={() => handleSelectRequest(req)}
                                className={`px-2.5 py-1 text-[10px] font-bold rounded transition-all ${
                                  isSelected 
                                    ? 'bg-rose-600 text-white' 
                                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                                }`}
                              >
                                Allot
                              </button>
                            )}
                            <button
                              onClick={() => openRejectModal(req)}
                              className="p-1 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded"
                              title="Reject Request"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        </div>
                      )}

                      {req.status !== 'pending' && req.adminComment && (
                        <div className="mt-3 pt-2.5 border-t border-slate-100 text-[10px] text-slate-500 leading-normal">
                          <span className="font-bold text-slate-600 block uppercase text-[8px] mb-0.5">Admin Comment</span>
                          "{req.adminComment}"
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

          </div>
        </div>

      </div>

      {/* REJECTION MODAL */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl relative">
            <button 
              onClick={() => {
                setShowRejectModal(false);
                setRejectingRequest(null);
                setAdminComment('');
              }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-rose-700 mb-2">Reject Room Request</h3>
            <p className="text-xs text-slate-500 mb-4">
              Specify a reason for rejecting the request submitted by <strong>{rejectingRequest?.studentName}</strong>.
            </p>

            <form onSubmit={handleRejectRequestSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Rejection Reason Comment (Required)</label>
                <textarea
                  required
                  className="w-full p-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500 text-xs text-slate-800"
                  placeholder="Specify details why the request cannot be approved..."
                  rows={3}
                  value={adminComment}
                  onChange={(e) => setAdminComment(e.target.value)}
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowRejectModal(false);
                    setRejectingRequest(null);
                    setAdminComment('');
                  }}
                  className="px-4 py-2 border border-slate-200 bg-white text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2 bg-rose-600 text-white rounded-xl text-xs font-bold hover:bg-rose-500 transition-all disabled:opacity-50"
                >
                  {actionLoading ? 'Rejecting...' : 'Reject Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ALLOCATE MANUAL BED DIALOG MODAL */}
      {showAllocateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[80vh] flex flex-col p-6 relative">
            <button 
              onClick={() => setShowAllocateModal(false)}
              className="absolute top-4 right-4 text-red-400 hover:text-red-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-slate-800 mb-2">Allocate Room {selectedRoomNumber} ({selectedBedNumber})</h3>
            <p className="text-xs text-slate-400 mb-4 font-semibold uppercase">Showing unallocated candidates:</p>
            
            <div className="relative mb-3 flex-shrink-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input 
                type="text" 
                placeholder="Search candidates by name or email..."
                className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-rose-500 text-slate-800"
                value={searchStudentTerm}
                onChange={(e) => setSearchStudentTerm(e.target.value)}
              />
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 max-h-60 pr-1">
              {filteredStudents.length > 0 ? (
                filteredStudents.map(s => {
                  const sUserId = s.user?.id || s.user?._id;
                  return (
                    <div key={sUserId} className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs hover:border-slate-350 transition-all">
                      <div>
                        <h5 className="font-bold text-slate-800">{s.user?.name}</h5>
                        <span className="text-[10px] text-slate-400 block mt-0.5">{s.user?.email} • Gender: {s.user?.gender}</span>
                      </div>
                      <button 
                        onClick={() => handleManualAllocateSubmit(sUserId)}
                        className="px-2.5 py-1 bg-rose-600 hover:bg-rose-500 text-white rounded font-bold shadow transition-all"
                      >
                        Assign
                      </button>
                    </div>
                  );
                })
              ) : (
                <div className="text-center text-slate-400 text-xs py-6">No unallocated student candidates found.</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* CREATE ROOM MODAL */}
      {showAddRoomModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 relative">
            <button 
              onClick={() => setShowAddRoomModal(false)}
              className="absolute top-4 right-4 text-red-400 hover:text-red-650"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-slate-800 mb-4">Add Room Building Inventory</h3>
            
            <form onSubmit={handleCreateRoomSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Room Number</label>
                <input type="text" required placeholder="e.g. 104" className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 text-slate-800"
                  value={addRoomData.roomNumber} onChange={(e) => setAddRoomData({...addRoomData, roomNumber: e.target.value})} />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Beds Capacity</label>
                <input type="number" required min={1} max={6} className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 text-slate-800"
                  value={addRoomData.capacity} onChange={(e) => setAddRoomData({...addRoomData, capacity: Number(e.target.value)})} />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Room Type</label>
                <select className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 font-medium text-slate-700 cursor-pointer"
                  value={addRoomData.roomType} onChange={(e) => setAddRoomData({...addRoomData, roomType: e.target.value})}>
                  <option value="Non-AC">Non-AC</option>
                  <option value="AC">AC</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Washroom Option</label>
                <select className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 font-medium text-slate-700 cursor-pointer"
                  value={addRoomData.washroomType} onChange={(e) => setAddRoomData({...addRoomData, washroomType: e.target.value})}>
                  <option value="Shared">Shared</option>
                  <option value="Attached">Attached</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setShowAddRoomModal(false)} className="px-4 py-2 border border-red-200 bg-red-50 text-red-650 rounded-xl text-xs font-semibold hover:bg-red-650 hover:text-white transition-all">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-rose-600 text-white rounded-xl text-xs font-semibold hover:bg-rose-500 transition-all font-bold">
                  Construct Room
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT ROOM MODAL */}
      {showEditRoomModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 relative">
            <button 
              onClick={() => setShowEditRoomModal(false)}
              className="absolute top-4 right-4 text-red-400 hover:text-red-650"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-slate-800 mb-4">Edit Room Configuration</h3>
            
            <form onSubmit={handleEditRoomSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Room Number</label>
                <input type="text" required placeholder="e.g. 104" className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 text-slate-800"
                  value={editRoomData.roomNumber} onChange={(e) => setEditRoomData({...editRoomData, roomNumber: e.target.value})} />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Beds Capacity</label>
                <input type="number" required min={1} max={6} className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 text-slate-800"
                  value={editRoomData.capacity} onChange={(e) => setEditRoomData({...editRoomData, capacity: Number(e.target.value)})} />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Room Type</label>
                <select className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 font-medium text-slate-700 cursor-pointer"
                  value={editRoomData.roomType} onChange={(e) => setEditRoomData({...editRoomData, roomType: e.target.value})}>
                  <option value="Non-AC">Non-AC</option>
                  <option value="AC">AC</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Washroom Option</label>
                <select className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 font-medium text-slate-700 cursor-pointer"
                  value={editRoomData.washroomType} onChange={(e) => setEditRoomData({...editRoomData, washroomType: e.target.value})}>
                  <option value="Shared">Shared</option>
                  <option value="Attached">Attached</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Maintenance Status</label>
                <select className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 font-medium text-slate-700 cursor-pointer"
                  value={editRoomData.status} onChange={(e) => setEditRoomData({...editRoomData, status: e.target.value})}>
                  <option value="Available">Available</option>
                  <option value="Full">Full</option>
                  <option value="Under Maintenance">Under Maintenance</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setShowEditRoomModal(false)} className="px-4 py-2 border border-red-200 bg-red-50 text-red-650 rounded-xl text-xs font-semibold hover:bg-red-650 hover:text-white transition-all">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-rose-600 text-white rounded-xl text-xs font-semibold hover:bg-rose-500 transition-all">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal {...confirmModal} onClose={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))} />
    </div>
  );
};

export default RoomAllotmentRequests;
