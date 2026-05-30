/**
 * ============================================================================
 * STUDENT RESIDENT DIRECTORY VIEW (React)
 * ============================================================================
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Search, Plus, Trash2, X } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import ConfirmModal from '../components/ConfirmModal';
import Modal from '../components/Modal';

const StudentDirectory = () => {
  const { apiCall } = useAuth();
  
  // States holding records lists and query states
  const [students, setStudents] = useState([]);
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, title: '', message: '', onConfirm: null, variant: 'danger' });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);

  // --- ROOM ALLOTMENT STATES ---
  const [showAllotModal, setShowAllotModal] = useState(false);
  const [selectedStudentForAllot, setSelectedStudentForAllot] = useState(null);
  const [hostels, setHostels] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [beds, setBeds] = useState([]);
  const [allotForm, setAllotForm] = useState({
    hostelId: '', roomId: '', bedId: '', baseRent: 6500, selectedServices: []
  });

  // Form Fields mapped to a single unified state object
  // Academic details default to safe N/A values to accommodate backend MySQL constraints
  const [formData, setFormData] = useState({
    name: '', email: '', password: 'password123', gender: 'male',
    registrationNo: 'N/A', cnic: '', phone: '',
    department: 'N/A', degreeProgram: 'N/A', semester: 1,
    guardianName: '', guardianPhone: '', permanentAddress: '', bloodGroup: 'B+'
  });

  const AVAILABLE_SERVICES = [
    { id: 'wifi', name: 'High-Speed Wi-Fi', price: 500 },
    { id: 'meals', name: 'Catering Mess Meals', price: 4500 },
    { id: 'laundry', name: 'Premium Laundry Service', price: 800 },
    { id: 'gym', name: 'Hostel Gymnasium Access', price: 1200 },
    { id: 'ac', name: 'AC Maintenance Surcharge', price: 2000 }
  ];

  const handleOpenAllotModal = async (student) => {
    setSelectedStudentForAllot(student);
    setAllotForm({
      hostelId: '', roomId: '', bedId: '', baseRent: 6500, selectedServices: []
    });
    setRooms([]);
    setBeds([]);
    setShowAllotModal(true);

    try {
      const res = await apiCall('/api/rooms/hostels');
      if (res.success) {
        const studentGender = student.user?.gender || 'male';
        const matched = res.data.filter(h => h.type === studentGender);
        setHostels(matched);
      }
    } catch (err) {
      console.error('Failed to load hostels list:', err);
    }
  };

  const handleHostelChange = async (hostelId) => {
    setAllotForm(prev => ({ ...prev, hostelId, roomId: '', bedId: '' }));
    setBeds([]);
    if (!hostelId) {
      setRooms([]);
      return;
    }
    try {
      const res = await apiCall(`/api/rooms?hostel=${hostelId}`);
      if (res.success) {
        setRooms(res.data);
      }
    } catch (err) {
      console.error('Failed to load rooms list:', err);
    }
  };

  const handleRoomChange = async (roomId) => {
    setAllotForm(prev => ({ ...prev, roomId, bedId: '' }));
    if (!roomId) {
      setBeds([]);
      return;
    }
    try {
      const res = await apiCall(`/api/rooms/${roomId}/beds`);
      if (res.success) {
        const vacant = res.data.filter(b => !b.isOccupied);
        setBeds(vacant);
      }
    } catch (err) {
      console.error('Failed to load beds list:', err);
    }
  };

  const handleServiceToggle = (serviceId) => {
    setAllotForm(prev => {
      const selected = prev.selectedServices.includes(serviceId)
        ? prev.selectedServices.filter(id => id !== serviceId)
        : [...prev.selectedServices, serviceId];
      return { ...prev, selectedServices: selected };
    });
  };

  const handleConfirmAllotment = async (e) => {
    e.preventDefault();
    if (!allotForm.hostelId || !allotForm.roomId || !allotForm.bedId) {
      showToast('Please fill out building, room, and bed choices.', 'error');
      return;
    }

    try {
      // 1. Post bed allocation API
      const allocRes = await apiCall('/api/allocations', {
        method: 'POST',
        body: JSON.stringify({
          studentId: selectedStudentForAllot.user?.id || selectedStudentForAllot.user?._id,
          hostelId: allotForm.hostelId,
          roomId: allotForm.roomId,
          bedId: allotForm.bedId
        })
      });

      if (allocRes.success) {
        // 2. Dynamic price calculation
        const totalServicesCost = AVAILABLE_SERVICES
          .filter(s => allotForm.selectedServices.includes(s.id))
          .reduce((sum, curr) => sum + curr.price, 0);
        
        const calculatedTotal = allotForm.baseRent + totalServicesCost;
        
        const wifiCost = allotForm.selectedServices.includes('wifi') ? 500 : 0;
        const messCost = allotForm.selectedServices.includes('meals') ? 4500 : 0;
        const laundryCost = allotForm.selectedServices.includes('laundry') ? 800 : 0;
        const gymCost = allotForm.selectedServices.includes('gym') ? 1200 : 0;
        const acCost = allotForm.selectedServices.includes('ac') ? 2000 : 0;

        const hostelFeeAmount = allotForm.baseRent + wifiCost + laundryCost + gymCost + acCost;
        
        const servicesListStr = AVAILABLE_SERVICES
          .filter(s => allotForm.selectedServices.includes(s.id))
          .map(s => `${s.name} (Rs. ${s.price})`)
          .join(', ') || 'Base Room Rent Only';

        const selectedHostelObj = hostels.find(h => String(h.id) === String(allotForm.hostelId));
        const selectedRoomObj = rooms.find(r => String(r.id) === String(allotForm.roomId));
        const selectedBedObj = beds.find(b => String(b.id) === String(allotForm.bedId));
        
        const hostelName = selectedHostelObj ? selectedHostelObj.name : 'Hostel Hall';
        const roomNumber = selectedRoomObj ? selectedRoomObj.roomNumber : 'Room';
        const bedNumber = selectedBedObj ? selectedBedObj.bedNumber : 'Bed';
        const roomDetailsStr = `${hostelName} - Room ${roomNumber} (${bedNumber})`;

        // 3. Post billing invoice automatically!
        const billRes = await apiCall('/api/fees', {
          method: 'POST',
          body: JSON.stringify({
            studentId: selectedStudentForAllot.user?.id || selectedStudentForAllot.user?._id,
            month: new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' }),
            hostelFee: hostelFeeAmount,
            messFee: messCost,
            fine: 0,
            services: servicesListStr,
            roomDetails: roomDetailsStr
          })
        });

        if (billRes.success) {
          showToast(`Successfully allocated space & automatically generated dues challan of Rs. ${calculatedTotal}!`, 'error');
          setShowAllotModal(false);
          fetchStudents(); // Refresh hostelites directory
        } else {
          showToast('Room allocated successfully, but auto billing generation encountered issues.', 'error');
          setShowAllotModal(false);
          fetchStudents();
        }
      }
    } catch (err) {
      showToast(err.message || 'Room allocation failed', 'error');
    }
  };

  const fetchStudents = async () => {
    try {
      const endpoint = search ? `/api/students?search=${search}` : '/api/students';
      const res = await apiCall(endpoint);
      if (res.success) {
        setStudents(res.data);
      }
    } catch (err) {
      console.error('Fetch hostelites directory failure:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, [search]);

  const handleAddStudentSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await apiCall('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(formData)
      });
      if (res.success) {
        setShowAddModal(false);
        fetchStudents(); // Refresh directory table
        setFormData({
          name: '', email: '', password: 'password123', gender: 'male',
          registrationNo: 'N/A', cnic: '', phone: '',
          department: 'N/A', degreeProgram: 'N/A', semester: 1,
          guardianName: '', guardianPhone: '', permanentAddress: '', bloodGroup: 'B+'
        });
      }
    } catch (err) {
      showToast(err.message || 'Failed to register hostelite', 'error');
    }
  };

  const handleDeleteStudent = async (id) => {
    setConfirmModal({
      isOpen: true,
      title: 'Confirm',
      message: 'Are you absolutely sure you want to permanently delete this hostelite resident record?',
      onConfirm: async () => {
        
      try {
        const res = await apiCall(`/api/students/${id}`, {
          method: 'DELETE'
        });
        if (res.success) {
          fetchStudents(); // Refresh directory
        }
      } catch (err) {
        showToast(err.message || 'Deletion failed', 'error');
      }
    
      }
    });
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
      {/* Table Titlebar controls */}
      <div className="p-6 border-b border-slate-200 flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-slate-800 text-lg">Manage Hostelites</h3>
          <p className="text-slate-400 text-xs mt-0.5">Manage complete active hostelite resident records</p>
        </div>

        {/* Search input */}
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:flex-initial">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input 
              type="text" 
              placeholder="Search hostelites..."
              className="w-full md:w-64 pl-10 pr-4 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button 
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 bg-brand-600 hover:bg-brand-500 text-white font-semibold text-sm px-4 py-2 rounded-xl transition-all shadow-md shadow-brand-600/10 flex-shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Hostelite</span>
          </button>
        </div>
      </div>

      {/* Directory Grid Table */}
      <div className="overflow-x-auto">
        {loading ? (
          <div className="py-12 text-center text-slate-400">Loading directory...</div>
        ) : students.length > 0 ? (
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-400 uppercase tracking-wider">
                <th className="py-4 px-6">Hostelite Info</th>
                <th className="py-4 px-6">Phone Number</th>
                <th className="py-4 px-6">CNIC / B-Form</th>
                <th className="py-4 px-6">Blood Group</th>
                <th className="py-4 px-6">Hostel Status</th>
                <th className="py-4 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {students.map((s) => (
                <tr key={s._id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="py-4 px-6">
                    <div>
                      <h5 className="font-bold text-slate-800">{s.user?.name}</h5>
                      <span className="text-slate-450 text-xs block mt-0.5">{s.user?.email} • Gender: {s.user?.gender}</span>
                    </div>
                  </td>
                  <td className="py-4 px-6 text-slate-600 font-semibold">{s.user?.phone || 'N/A'}</td>
                  <td className="py-4 px-6 text-slate-500">{s.user?.cnic || 'N/A'}</td>
                  <td className="py-4 px-6 text-slate-500">{s.bloodGroup || 'N/A'}</td>
                  <td className="py-4 px-6">
                    <span className={`px-2 py-0.5 border rounded text-[10px] font-bold uppercase ${
                      s.hostelStatus === 'assigned' ? 'bg-indigo-50 border-indigo-200 text-indigo-600' :
                      s.hostelStatus === 'applied' ? 'bg-yellow-50 border-yellow-200 text-yellow-600 animate-pulse' :
                      s.hostelStatus === 'approved' ? 'bg-emerald-50 border-emerald-200 text-emerald-600' :
                      'bg-slate-100 border-slate-300 text-slate-500'
                    }`}>
                      {s.hostelStatus}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-right space-x-2">
                    {s.hostelStatus !== 'assigned' ? (
                      <button 
                        onClick={() => handleOpenAllotModal(s)}
                        className="px-3 py-1.5 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-xs font-bold transition-all shadow-sm shadow-brand-600/10 inline-block align-middle animate-pulse"
                        title="Allot Room & Generate Challan"
                      >
                        Allot Room
                      </button>
                    ) : (
                      <span className="text-[10px] text-slate-400 font-extrabold uppercase border border-slate-200 px-2 py-1 rounded-full bg-slate-50 inline-block align-middle">Allotted</span>
                    )}
                    <button 
                      onClick={() => handleDeleteStudent(s.user?.id || s.user?._id)}
                      className="text-rose-500 hover:text-rose-600 p-1.5 hover:bg-rose-50 rounded-lg transition-colors inline-block align-middle"
                      title="Permanently Delete Hostelite Account"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="py-12 text-center text-slate-400">No hostelite profiles found.</div>
        )}
      </div>

      {/* REGISTRATION MODAL FORM */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-8 relative font-sans">
            <button 
              onClick={() => setShowAddModal(false)}
              className="absolute top-6 right-6 text-red-400 hover:text-red-600 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
            <h3 className="text-xl font-bold text-slate-800 mb-6">Register New Hostel Resident</h3>
            
            <form onSubmit={handleAddStudentSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Full Name</label>
                  <input type="text" required className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                    value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Email Address</label>
                  <input type="email" required className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                    value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Gender</label>
                  <select className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 font-medium text-slate-700"
                    value={formData.gender} onChange={(e) => setFormData({...formData, gender: e.target.value})}>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Blood Group</label>
                  <select className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 font-medium text-slate-700"
                    value={formData.bloodGroup} onChange={(e) => setFormData({...formData, bloodGroup: e.target.value})}>
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Phone</label>
                  <input type="text" required className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                    value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">CNIC / B-Form</label>
                  <input type="text" required placeholder="35201-xxxxxxx-x" className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                    value={formData.cnic} onChange={(e) => setFormData({...formData, cnic: e.target.value})} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Guardian Full Name</label>
                  <input type="text" required className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                    value={formData.guardianName} onChange={(e) => setFormData({...formData, guardianName: e.target.value})} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Guardian Phone</label>
                  <input type="text" required className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                    value={formData.guardianPhone} onChange={(e) => setFormData({...formData, guardianPhone: e.target.value})} />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Permanent Address</label>
                <textarea required className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 h-20"
                  value={formData.permanentAddress} onChange={(e) => setFormData({...formData, permanentAddress: e.target.value})} />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button type="button" onClick={() => setShowAddModal(false)} className="px-5 py-2.5 border border-red-200 bg-red-50 text-red-600 rounded-xl text-sm font-semibold hover:bg-red-600 hover:text-white transition-all">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2.5 bg-brand-600 text-white rounded-xl text-sm font-semibold hover:bg-brand-500 transition-all shadow-md shadow-brand-600/10">
                  Register Hostelite
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ALLOT ROOM MODAL */}
      {showAllotModal && selectedStudentForAllot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-8 relative border border-slate-100 font-sans text-slate-800">
            <button 
              onClick={() => setShowAllotModal(false)}
              className="absolute top-6 right-6 text-red-400 hover:text-red-600 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
            
            <div className="mb-6">
              <h3 className="text-xl font-bold text-slate-800">Allot Room & Space</h3>
              <p className="text-xs text-brand-600 mt-1 uppercase font-bold tracking-wider">
                Resident Student: {selectedStudentForAllot.user?.name}
              </p>
              <p className="text-[10px] text-slate-400 font-semibold">{selectedStudentForAllot.user?.email}</p>
            </div>

            <form onSubmit={handleConfirmAllotment} className="space-y-6">
              
              {/* Dropdowns for Hostel, Room, Bed */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-2">Hostel Building</label>
                  <select 
                    required 
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer"
                    value={allotForm.hostelId} 
                    onChange={(e) => handleHostelChange(e.target.value)}
                  >
                    <option value="">-- Building --</option>
                    {hostels.map(h => (
                      <option key={h.id} value={h.id}>{h.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-2">Room Number</label>
                  <select 
                    required 
                    disabled={!allotForm.hostelId}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer disabled:opacity-50"
                    value={allotForm.roomId} 
                    onChange={(e) => handleRoomChange(e.target.value)}
                  >
                    <option value="">-- Room --</option>
                    {rooms.map(r => (
                      <option key={r.id} value={r.id}>Room {r.roomNumber} ({r.roomType})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-2">Available Bed</label>
                  <select 
                    required 
                    disabled={!allotForm.roomId}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer disabled:opacity-50"
                    value={allotForm.bedId} 
                    onChange={(e) => setAllotForm(prev => ({ ...prev, bedId: e.target.value }))}
                  >
                    <option value="">-- Bed --</option>
                    {beds.map(b => (
                      <option key={b.id} value={b.id}>{b.bedNumber}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Service inclusions checkboxes */}
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-3 tracking-wider">Select Included Services Addons</label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-slate-50 p-4 border border-slate-150 rounded-xl">
                  {AVAILABLE_SERVICES.map((srv) => {
                    const isChecked = allotForm.selectedServices.includes(srv.id);
                    return (
                      <label 
                        key={srv.id} 
                        className={`flex items-center justify-between p-3 border rounded-xl cursor-pointer transition-all ${
                          isChecked 
                            ? 'bg-brand-50/50 border-brand-200 text-brand-700 shadow-sm' 
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <input 
                            type="checkbox" 
                            className="w-4 h-4 text-brand-600 border-slate-300 rounded focus:ring-brand-500 cursor-pointer"
                            checked={isChecked}
                            onChange={() => handleServiceToggle(srv.id)}
                          />
                          <span className="text-xs font-bold">{srv.name}</span>
                        </div>
                        <span className="text-xs font-black font-mono">Rs. {srv.price}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Real-time Dynamic Billing Summary Card */}
              <div className="bg-slate-900 text-white p-5 border border-slate-800 rounded-xl space-y-3 font-sans">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Calculated Challan Summary</p>
                <div className="flex justify-between text-xs text-slate-300 pt-1.5 border-b border-slate-800 pb-1.5">
                  <span>Standard Base Room Rent</span>
                  <span className="font-bold font-mono">Rs. {allotForm.baseRent}.00</span>
                </div>
                {AVAILABLE_SERVICES.filter(s => allotForm.selectedServices.includes(s.id)).map(s => (
                  <div key={s.id} className="flex justify-between text-xs text-brand-300 pb-1 border-b border-slate-800/50">
                    <span>+ Addon: {s.name}</span>
                    <span className="font-semibold font-mono">Rs. {s.price}.00</span>
                  </div>
                ))}
                <div className="flex justify-between items-center text-sm font-bold pt-2 text-white">
                  <span className="tracking-wide">TOTAL CHALLAN AMOUNT:</span>
                  <span className="text-lg font-black font-mono text-emerald-400">
                    Rs. {allotForm.baseRent + AVAILABLE_SERVICES.filter(s => allotForm.selectedServices.includes(s.id)).reduce((acc, curr) => acc + curr.price, 0)}.00
                  </span>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button 
                  type="button" 
                  onClick={() => setShowAllotModal(false)} 
                  className="px-5 py-2.5 border border-red-200 bg-red-50 text-red-600 rounded-xl text-sm font-semibold hover:bg-red-600 hover:text-white transition-all"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="px-5 py-2.5 bg-emerald-600 text-white rounded-xl text-sm font-semibold hover:bg-emerald-500 transition-all shadow-md shadow-emerald-600/10"
                >
                  Confirm & Allot Room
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

export default StudentDirectory;
