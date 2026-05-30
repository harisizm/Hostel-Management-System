/**
 * ============================================================================
 * HOSTEL STAFF DIRECTORY VIEW (React)
 * ============================================================================
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Plus, X, Phone, Clock, Edit2, Trash2 } from 'lucide-react';
import Modal from '../components/Modal';

// Staff memoji avatar images (pre-downloaded to assets)
import adminAvatar from '../assets/media/staff_warden.png';
import securityAvatar from '../assets/media/staff_security.png';
import sweeperAvatar from '../assets/media/staff_sweeper.png';
import electricianAvatar from '../assets/media/staff_electrician.png';
import messAvatar from '../assets/media/staff_mess.png';

// Map role keywords to their avatar image
const ROLE_AVATAR_MAP = {
  'Admin': adminAvatar,
  'Security Guard': securityAvatar,
  'Sweeper': sweeperAvatar,
  'Electrician': electricianAvatar,
  'Mess Staff': messAvatar,
};

// Role → accent color map for card styling
const ROLE_COLOR_MAP = {
  'Admin': { bg: 'bg-indigo-50', border: 'border-indigo-100', badge: 'bg-indigo-100 text-indigo-700', dot: 'bg-indigo-500' },
  'Security Guard': { bg: 'bg-slate-50', border: 'border-slate-200', badge: 'bg-slate-200 text-slate-700', dot: 'bg-slate-500' },
  'Sweeper': { bg: 'bg-emerald-50', border: 'border-emerald-100', badge: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-500' },
  'Electrician': { bg: 'bg-amber-50', border: 'border-amber-100', badge: 'bg-amber-100 text-amber-700', dot: 'bg-amber-500' },
  'Mess Staff': { bg: 'bg-rose-50', border: 'border-rose-100', badge: 'bg-rose-100 text-rose-700', dot: 'bg-rose-500' },
  'Other': { bg: 'bg-purple-50', border: 'border-purple-100', badge: 'bg-purple-100 text-purple-700', dot: 'bg-purple-500' },
};

const getAvatar = (role) => ROLE_AVATAR_MAP[role] || null;
const getColors = (role) => ROLE_COLOR_MAP[role] || ROLE_COLOR_MAP['Other'];

const HostelHelp = () => {
  const { apiCall, user } = useAuth();
  const { showToast } = useToast();
  
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);

  const [formData, setFormData] = useState({
    name: '', role: 'Admin', phone: '', shift: 'Day', salary: 25000
  });

  const [editFormData, setEditFormData] = useState({
    name: '', role: 'Admin', phone: '', shift: 'Day', salary: 25000
  });

  const handleEditClick = (employee) => {
    setEditingEmployee(employee);
    setEditFormData({
      name: employee.name,
      role: employee.role,
      phone: employee.phone,
      shift: employee.shift,
      salary: employee.salary
    });
    setShowEditModal(true);
  };

  const handleEditStaffSubmit = async (e) => {
    e.preventDefault();
    const empId = editingEmployee.id || editingEmployee._id;
    try {
      const res = await apiCall(`/api/staff/${empId}`, {
        method: 'PUT',
        body: JSON.stringify(editFormData)
      });
      if (res.success) {
        setShowEditModal(false);
        fetchStaff();
        showToast(`${editFormData.name}'s profile updated!`, 'success');
      }
    } catch (err) {
      showToast(err.message || 'Failed to update staff member', 'error');
    }
  };

  const handleDeleteClick = async (empId, name) => {
    if (window.confirm(`Are you sure you want to delete staff member "${name}"?`)) {
      try {
        const res = await apiCall(`/api/staff/${empId}`, {
          method: 'DELETE'
        });
        if (res.success) {
          fetchStaff();
          showToast(`Staff member "${name}" deleted.`, 'success');
        }
      } catch (err) {
        showToast(err.message || 'Failed to delete staff member', 'error');
      }
    }
  };

  const fetchStaff = async () => {
    try {
      const res = await apiCall('/api/staff');
      if (res.success) setStaff(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchStaff(); }, []);

  const handleAddStaffSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await apiCall('/api/staff', {
        method: 'POST',
        body: JSON.stringify(formData)
      });
      if (res.success) {
        setShowAddModal(false);
        fetchStaff();
        setFormData({ name: '', role: 'Admin', phone: '', shift: 'Day', salary: 25000 });
        showToast(`${formData.name} registered to the staff directory!`, 'success');
      }
    } catch (err) {
      showToast(err.message || 'Failed to register staff member', 'error');
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
      {/* Header */}
      <div className="p-6 border-b border-slate-200 flex items-center justify-between gap-4 bg-gradient-to-r from-slate-50 to-white">
        <div>
          <h3 className="font-bold text-slate-800 text-lg">Hostel Staff Directory</h3>
          <p className="text-slate-400 text-xs mt-0.5">Duty schedules, roster rolls, and contact cards</p>
        </div>
        {user.role !== 'student' && (
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 bg-brand-600 hover:bg-brand-500 text-white font-semibold text-sm px-4 py-2 rounded-xl transition-all shadow-md shadow-brand-600/10 flex-shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Staff</span>
          </button>
        )}
      </div>

      {/* Staff Card Grid */}
      <div className="p-6">
        {loading ? (
          <div className="py-10 text-center text-slate-400 text-sm">Loading directory...</div>
        ) : staff.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {staff.map((employee) => {
              const empId = employee.id || employee._id;
              const avatar = getAvatar(employee.role);
              const colors = getColors(employee.role);
              return (
                <div
                  key={empId}
                  className={`relative rounded-2xl border ${colors.border} ${colors.bg} p-5 flex flex-col items-center text-center gap-3 hover:shadow-lg transition-all duration-200 group overflow-hidden`}
                >
                  {/* Decorative background blob */}
                  <div className="absolute -top-6 -right-6 w-24 h-24 rounded-full opacity-10 bg-current pointer-events-none" />

                  {/* Avatar */}
                  <div className="w-20 h-20 rounded-full overflow-hidden border-4 border-white shadow-md flex-shrink-0 bg-white">
                    {avatar ? (
                      <img
                        src={avatar}
                        alt={`${employee.role} avatar`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-slate-200 text-slate-600 text-2xl font-black uppercase">
                        {employee.name.charAt(0)}
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="w-full">
                    <h4 className="font-bold text-slate-800 text-sm leading-tight">{employee.name}</h4>
                    <span className={`inline-block mt-1.5 text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${colors.badge}`}>
                      {employee.role}
                    </span>
                  </div>

                  {/* Contact details */}
                  <div className="w-full space-y-1.5 pt-3 border-t border-white/80 text-xs text-slate-600 font-semibold">
                    <div className="flex items-center gap-2 justify-center">
                      <Phone className="w-3 h-3 text-slate-400 flex-shrink-0" />
                      <span className="font-mono text-[11px]">{employee.phone}</span>
                    </div>
                    <div className="flex items-center gap-2 justify-center">
                      <Clock className="w-3 h-3 text-slate-400 flex-shrink-0" />
                      <span>{employee.shift} Shift</span>
                    </div>
                  </div>

                  {/* Active indicator dot */}
                  <div className="absolute top-3 right-3 flex items-center gap-1">
                    <span className={`w-2 h-2 rounded-full ${colors.dot} animate-pulse`} />
                  </div>

                  {/* Actions for Manager */}
                  {user.role !== 'student' && (
                    <div className="w-full flex items-center gap-2 pt-3 mt-auto border-t border-slate-100/60">
                      <button
                        onClick={(e) => { e.stopPropagation(); handleEditClick(employee); }}
                        className="flex-1 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleDeleteClick(empId, employee.name); }}
                        className="flex-1 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-12 text-center text-slate-400">No staff members listed.</div>
        )}
      </div>

      {/* ADD STAFF MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 relative">
            <button onClick={() => setShowAddModal(false)} className="absolute top-4 right-4 text-red-600 hover:text-red-800 hover:bg-red-50 p-1.5 rounded-full transition-all">
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-slate-800 mb-4">Register Staff Member</h3>
            <form onSubmit={handleAddStaffSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Employee Full Name</label>
                <input type="text" required placeholder="e.g. Kashif Ali" className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Category Role</label>
                <select className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 font-medium text-slate-700 cursor-pointer"
                  value={formData.role} onChange={(e) => setFormData({...formData, role: e.target.value})}>
                  <option value="Admin">Admin</option>
                  <option value="Sweeper">Sweeper</option>
                  <option value="Electrician">Electrician</option>
                  <option value="Security Guard">Security Guard</option>
                  <option value="Mess Staff">Mess Staff</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Phone Number</label>
                <input type="text" required placeholder="+92 3xx xxxxxxx" className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Active Shift</label>
                <select className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 font-medium text-slate-700 cursor-pointer"
                  value={formData.shift} onChange={(e) => setFormData({...formData, shift: e.target.value})}>
                  <option value="Day">Day</option>
                  <option value="Night">Night</option>
                  <option value="Rotating">Rotating</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Monthly Salary (Rs.)</label>
                <input type="number" required className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  value={formData.salary} onChange={(e) => setFormData({...formData, salary: Number(e.target.value)})} />
              </div>
              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 border border-red-200 text-red-600 rounded-xl text-xs font-semibold hover:bg-red-50 hover:text-red-800 transition-all">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-brand-600 text-white rounded-xl text-xs font-semibold hover:bg-brand-500 transition-all font-bold">
                  Register Staff
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* EDIT STAFF MODAL */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 relative">
            <button onClick={() => setShowEditModal(false)} className="absolute top-4 right-4 text-red-600 hover:text-red-800 hover:bg-red-50 p-1.5 rounded-full transition-all">
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-slate-800 mb-4">Edit Staff Profile</h3>
            <form onSubmit={handleEditStaffSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Employee Full Name</label>
                <input type="text" required placeholder="e.g. Kashif Ali" className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  value={editFormData.name} onChange={(e) => setEditFormData({...editFormData, name: e.target.value})} />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Category Role</label>
                <select className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 font-medium text-slate-700 cursor-pointer"
                  value={editFormData.role} onChange={(e) => setEditFormData({...editFormData, role: e.target.value})}>
                  <option value="Admin">Admin</option>
                  <option value="Sweeper">Sweeper</option>
                  <option value="Electrician">Electrician</option>
                  <option value="Security Guard">Security Guard</option>
                  <option value="Mess Staff">Mess Staff</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Phone Number</label>
                <input type="text" required placeholder="+92 3xx xxxxxxx" className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  value={editFormData.phone} onChange={(e) => setEditFormData({...editFormData, phone: e.target.value})} />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Active Shift</label>
                <select className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 font-medium text-slate-700 cursor-pointer"
                  value={editFormData.shift} onChange={(e) => setEditFormData({...editFormData, shift: e.target.value})}>
                  <option value="Day">Day</option>
                  <option value="Night">Night</option>
                  <option value="Rotating">Rotating</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Monthly Salary (Rs.)</label>
                <input type="number" required className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  value={editFormData.salary} onChange={(e) => setEditFormData({...editFormData, salary: Number(e.target.value)})} />
              </div>
              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setShowEditModal(false)} className="px-4 py-2 border border-red-200 text-red-600 rounded-xl text-xs font-semibold hover:bg-red-50 hover:text-red-800 transition-all">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-brand-600 text-white rounded-xl text-xs font-semibold hover:bg-brand-500 transition-all font-bold">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default HostelHelp;
