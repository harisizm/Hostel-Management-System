/**
 * ============================================================================
 * ROOMS & BEDS MAP INVENTORY VIEW (React)
 * ============================================================================
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Plus, Home, Search, X, Edit, Trash2 } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import ConfirmModal from '../components/ConfirmModal';
import Modal from '../components/Modal';

const RoomsLayout = () => {
  const { apiCall } = useAuth();
  
  // Roster lists states
  const [hostels, setHostels] = useState([]);
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, title: '', message: '', onConfirm: null, variant: 'danger' });
  const [rooms, setRooms] = useState([]);
  const [selectedHostel, setSelectedHostel] = useState('');
  
  // Detail columns states
  const [activeRoomBeds, setActiveRoomBeds] = useState(null);
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [selectedRoomNumber, setSelectedRoomNumber] = useState('');
  
  // Floor filtration: 'all' | '1st' | '2nd' | '3rd'
  const [activeFloorFilter, setActiveFloorFilter] = useState('all');

  // Allocate Bed Dialog variables
  const [showAllocateModal, setShowAllocateModal] = useState(false);
  const [selectedBedId, setSelectedBedId] = useState('');
  const [selectedBedNumber, setSelectedBedNumber] = useState('');
  const [allAppliedStudents, setAllAppliedStudents] = useState([]);
  const [searchStudentTerm, setSearchStudentTerm] = useState('');

  // Add Room form controls
  const [showAddRoomModal, setShowAddRoomModal] = useState(false);
  const [addRoomData, setAddRoomData] = useState({
    roomNumber: '', capacity: 2, roomType: 'Non-AC', washroomType: 'Shared'
  });

  // Edit Room form controls
  const [showEditRoomModal, setShowEditRoomModal] = useState(false);
  const [editingRoomId, setEditingRoomId] = useState('');
  const [editRoomData, setEditRoomData] = useState({
    roomNumber: '', capacity: 2, roomType: 'Non-AC', washroomType: 'Shared', status: 'Available'
  });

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
      console.error(err);
    }
  };

  const loadRooms = async () => {
    if (!selectedHostel) return;
    try {
      const res = await apiCall(`/api/rooms?hostel=${selectedHostel}`);
      if (res.success) {
        setRooms(res.data);
        setActiveRoomBeds(null); // Clear selected detail panel
        setSelectedRoomId('');
        setSelectedRoomNumber('');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Pull hostels list exactly ONCE when the component mounts
  useEffect(() => {
    loadBuildings();
  }, []);

  // Cascade Load: Refresh rooms every time selectedHostel state shifts
  useEffect(() => {
    loadRooms();
  }, [selectedHostel]);

  const loadBeds = async (roomId, roomNo) => {
    try {
      const res = await apiCall(`/api/rooms/${roomId}/beds`);
      if (res.success) {
        setActiveRoomBeds(res.data);
        setSelectedRoomId(roomId);
        setSelectedRoomNumber(roomNo);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleOpenAllocateModal = async (bedId, bedNo) => {
    setSelectedBedId(bedId);
    setSelectedBedNumber(bedNo);
    setShowAllocateModal(true);

    // Fetch applied/unassigned students to populate allocation autocomplete dropdown
    try {
      const res = await apiCall('/api/students?status=applied');
      if (res.success) {
        setAllAppliedStudents(res.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAllocateBedSubmit = async (studentUserId) => {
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
        setShowAllocateModal(false);
        loadRooms(); // Refresh rooms statuses (e.g. might become 'Occupied')
        loadBeds(selectedRoomId, selectedRoomNumber); // Refresh detail column
      }
    } catch (err) {
      showToast(err.message || 'Allocation failed', 'error');
    }
  };

  const handleVacateBed = async (studentUserId) => {
    setConfirmModal({
      isOpen: true,
      title: 'Confirm',
      message: 'Are you sure you want to vacate this student from their bed?',
      onConfirm: async () => {
        
      try {
        const res = await apiCall('/api/allocations/vacate', {
          method: 'POST',
          body: JSON.stringify({ studentId: studentUserId })
        });
        if (res.success) {
          loadRooms();
          loadBeds(selectedRoomId, selectedRoomNumber);
        }
      } catch (err) {
        showToast(err.message || 'Vacate operation failed', 'error');
      }
    
      }
    });
  };

  const handleCreateRoomSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await apiCall('/api/rooms', {
        method: 'POST',
        body: JSON.stringify({
          hostel: selectedHostel,
          ...addRoomData
        })
      });
      if (res.success) {
        setShowAddRoomModal(false);
        loadRooms(); // Refresh rooms grid
        setAddRoomData({ roomNumber: '', capacity: 2, roomType: 'Non-AC', washroomType: 'Shared' });
      }
    } catch (err) {
      showToast(err.message || 'Failed to construct room', 'error');
    }
  };

  const handleOpenEditModal = (e, room) => {
    e.stopPropagation(); // Avoid triggering room loading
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
        setShowEditRoomModal(false);
        loadRooms(); // Refresh rooms grid
      }
    } catch (err) {
      showToast(err.message || 'Failed to update room details.', 'error');
    }
  };

  const handleDeleteRoom = async (e, roomId) => {
    e.stopPropagation();
    setConfirmModal({
      isOpen: true,
      title: 'Confirm',
      message: 'Are you sure you want to permanently delete this room configuration?',
      onConfirm: async () => {
        
      try {
        const res = await apiCall(`/api/rooms/${roomId}`, {
          method: 'DELETE'
        });
        if (res.success) {
          loadRooms();
        }
      } catch (err) {
        showToast(err.message || 'Failed to delete room.', 'error');
      }
    
      }
    });
  };

  // Autocomplete wildcard filter (hiding Registration Info display)
  const filteredStudents = allAppliedStudents.filter(s => 
    s.user?.name.toLowerCase().includes(searchStudentTerm.toLowerCase()) ||
    s.user?.email.toLowerCase().includes(searchStudentTerm.toLowerCase())
  );

  // Floor filtration categorization logic
  const filteredRooms = rooms.filter(r => {
    if (activeFloorFilter === 'all') return true;
    
    const firstChar = r.roomNumber.trim().charAt(0);
    if (activeFloorFilter === '1st') {
      return firstChar === '1';
    } else if (activeFloorFilter === '2nd') {
      return firstChar === '2';
    } else if (activeFloorFilter === '3rd') {
      return firstChar === '3';
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Dynamic building selector header bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h4 className="font-bold text-slate-800 text-lg">Room & Bed Inventory</h4>
          <p className="text-slate-400 text-xs">Visualize beds mapping configurations and allocate users</p>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <select 
            className="flex-1 md:flex-initial px-4 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 font-semibold text-slate-700 bg-slate-50 cursor-pointer"
            value={selectedHostel}
            onChange={(e) => setSelectedHostel(e.target.value)}
          >
            {hostels.map(h => (
              <option key={h.id || h._id} value={h.id || h._id}>{h.name}</option>
            ))}
          </select>
          <button 
            onClick={() => setShowAddRoomModal(true)}
            className="flex items-center gap-2 bg-brand-600 hover:bg-brand-500 text-white font-semibold text-sm px-4 py-2 rounded-xl transition-all shadow-md shadow-brand-600/10 flex-shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Create Room</span>
          </button>
        </div>
      </div>

      {/* Dynamic Split Frame Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Columns: Room layout grid */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4 mb-5 gap-3">
              <h5 className="font-bold text-slate-800 text-base">Hostel Rooms Visual Map</h5>
              
              {/* Floor Filtering tabs */}
              <div className="flex bg-slate-100 p-1 rounded-xl gap-1">
                {['all', '1st', '2nd', '3rd'].map((fl) => (
                  <button
                    key={fl}
                    onClick={() => setActiveFloorFilter(fl)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all uppercase tracking-wider ${
                      activeFloorFilter === fl
                        ? 'bg-white text-brand-600 shadow-sm'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {fl === 'all' ? 'All Floors' : `${fl} Floor`}
                  </button>
                ))}
              </div>
            </div>
            
            {filteredRooms.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {filteredRooms.map(r => {
                  const rId = r.id || r._id;
                  const isSelected = selectedRoomId === rId;
                  return (
                    <div
                      key={rId}
                      onClick={() => loadBeds(rId, r.roomNumber)}
                      className={`p-4 rounded-xl border text-left transition-all relative overflow-hidden cursor-pointer group ${
                        isSelected
                          ? 'border-brand-600 bg-brand-50/30 ring-2 ring-brand-500/20 shadow'
                          : 'border-slate-200 bg-slate-50 hover:border-slate-350 hover:bg-slate-100/50'
                      }`}
                    >
                      {/* Edit room icon quick action */}
                      <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={(e) => handleOpenEditModal(e, r)}
                          className="p-1 hover:bg-slate-200 text-slate-500 hover:text-slate-800 rounded transition-all"
                          title="Edit Room details"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => handleDeleteRoom(e, rId)}
                          className="p-1 hover:bg-rose-50 text-rose-450 hover:text-rose-600 rounded transition-all"
                          title="Delete Room configuration"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <span className="text-2xl font-black text-slate-800 block">{r.roomNumber}</span>
                      <span className="text-[10px] font-bold text-slate-405 block mt-1 uppercase tracking-wider">{r.roomType} Room</span>
                      
                      <div className="mt-3 flex items-center justify-between">
                        <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase border ${
                          r.status === 'Available' ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' :
                          r.status === 'Full' ? 'bg-indigo-50 text-indigo-600 border border-indigo-200' :
                          'bg-yellow-50 text-yellow-605 border border-yellow-200'
                        }`}>
                          {r.status}
                        </span>
                        <span className="text-[10px] font-bold text-slate-400">Cap: {r.capacity}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-slate-400 text-xs py-8 text-center">No rooms registered inside this floor layout.</p>
            )}
          </div>
        </div>

        {/* Right Column: Detailed Bed mapping panel */}
        <div className="lg:col-span-1">
          {activeRoomBeds ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
              <div>
                <h5 className="font-bold text-slate-800 text-base">Room {selectedRoomNumber} - Beds Mapping</h5>
                <p className="text-slate-400 text-xs mt-0.5">Allocate and check status configurations</p>
              </div>

              <div className="space-y-3.5">
                {activeRoomBeds.map(b => {
                  const bId = b.id || b._id;
                  return (
                    <div key={bId} className="p-4 border border-slate-200 bg-slate-50 rounded-xl flex items-center justify-between text-sm">
                      <div>
                        <span className="font-extrabold text-slate-800 text-sm">{b.bedNumber}</span>
                        {b.isOccupied ? (
                          <div className="mt-1">
                            <span className="text-xs text-slate-600 font-bold block">{b.occupiedBy?.name}</span>
                            <span className="text-[10px] text-slate-400 block mt-0.5">{b.occupiedBy?.email}</span>
                          </div>
                        ) : (
                          <span className="text-xs text-emerald-600 font-bold block mt-1">AVAILABLE SEAT</span>
                        )}
                      </div>

                      {b.isOccupied ? (
                        <button 
                          onClick={() => handleVacateBed(b.occupiedBy?.id || b.occupiedBy?._id)}
                          className="px-2.5 py-1.5 bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-100 rounded-lg text-xs font-bold transition-all"
                        >
                          Vacate
                        </button>
                      ) : (
                        <button 
                          onClick={() => handleOpenAllocateModal(bId, b.bedNumber)}
                          className="px-2.5 py-1.5 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-semibold shadow transition-all"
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
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-400 shadow-sm">
              <Home className="w-8 h-8 text-slate-300 mx-auto mb-3" />
              <p className="text-xs leading-relaxed">Click on any room card to inspect available beds and manage student seat allocations.</p>
            </div>
          )}
        </div>
      </div>

      {/* ALLOCATE BED DIALOG MODAL */}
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
            
            {/* Real-time search filter */}
            <div className="relative mb-3 flex-shrink-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input 
                type="text" 
                placeholder="Search candidates by name or email..."
                className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
                value={searchStudentTerm}
                onChange={(e) => setSearchStudentTerm(e.target.value)}
              />
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 max-h-60 pr-1">
              {filteredStudents.length > 0 ? (
                filteredStudents.map(s => {
                  const sUserId = s.user?.id || s.user?._id;
                  return (
                    <div key={sUserId} className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs hover:border-slate-300 transition-all">
                      <div>
                        <h5 className="font-bold text-slate-800">{s.user?.name}</h5>
                        <span className="text-[10px] text-slate-400 block mt-0.5">{s.user?.email} • Gender: {s.user?.gender}</span>
                      </div>
                      <button 
                        onClick={() => handleAllocateBedSubmit(sUserId)}
                        className="px-2.5 py-1 bg-brand-600 hover:bg-brand-500 text-white rounded font-bold shadow transition-all"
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
              className="absolute top-4 right-4 text-red-400 hover:text-red-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-slate-800 mb-4">Add Room Building Inventory</h3>
            
            <form onSubmit={handleCreateRoomSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Room Number</label>
                <input type="text" required placeholder="e.g. 104" className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  value={addRoomData.roomNumber} onChange={(e) => setAddRoomData({...addRoomData, roomNumber: e.target.value})} />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Beds Capacity</label>
                <input type="number" required min={1} max={6} className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  value={addRoomData.capacity} onChange={(e) => setAddRoomData({...addRoomData, capacity: Number(e.target.value)})} />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Room Type</label>
                <select className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 font-medium text-slate-700 cursor-pointer"
                  value={addRoomData.roomType} onChange={(e) => setAddRoomData({...addRoomData, roomType: e.target.value})}>
                  <option value="Non-AC">Non-AC</option>
                  <option value="AC">AC</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Washroom Option</label>
                <select className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 font-medium text-slate-700 cursor-pointer"
                  value={addRoomData.washroomType} onChange={(e) => setAddRoomData({...addRoomData, washroomType: e.target.value})}>
                  <option value="Shared">Shared</option>
                  <option value="Attached">Attached</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setShowAddRoomModal(false)} className="px-4 py-2 border border-red-200 bg-red-50 text-red-600 rounded-xl text-xs font-semibold hover:bg-red-600 hover:text-white transition-all">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-brand-600 text-white rounded-xl text-xs font-semibold hover:bg-brand-500 transition-all">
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
              className="absolute top-4 right-4 text-red-400 hover:text-red-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-slate-800 mb-4">Edit Room Configuration</h3>
            
            <form onSubmit={handleEditRoomSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Room Number</label>
                <input type="text" required placeholder="e.g. 104" className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  value={editRoomData.roomNumber} onChange={(e) => setEditRoomData({...editRoomData, roomNumber: e.target.value})} />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Beds Capacity</label>
                <input type="number" required min={1} max={6} className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  value={editRoomData.capacity} onChange={(e) => setEditRoomData({...editRoomData, capacity: Number(e.target.value)})} />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Room Type</label>
                <select className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 font-medium text-slate-700 cursor-pointer"
                  value={editRoomData.roomType} onChange={(e) => setEditRoomData({...editRoomData, roomType: e.target.value})}>
                  <option value="Non-AC">Non-AC</option>
                  <option value="AC">AC</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Washroom Option</label>
                <select className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 font-medium text-slate-700 cursor-pointer"
                  value={editRoomData.washroomType} onChange={(e) => setEditRoomData({...editRoomData, washroomType: e.target.value})}>
                  <option value="Shared">Shared</option>
                  <option value="Attached">Attached</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Maintenance Status</label>
                <select className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 font-medium text-slate-700 cursor-pointer"
                  value={editRoomData.status} onChange={(e) => setEditRoomData({...editRoomData, status: e.target.value})}>
                  <option value="Available">Available</option>
                  <option value="Full">Full</option>
                  <option value="Under Maintenance">Under Maintenance</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setShowEditRoomModal(false)} className="px-4 py-2 border border-red-200 bg-red-50 text-red-600 rounded-xl text-xs font-semibold hover:bg-red-600 hover:text-white transition-all">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-brand-600 text-white rounded-xl text-xs font-semibold hover:bg-brand-500 transition-all">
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

export default RoomsLayout;
