/**
 * ============================================================================
 * STAFF Roster DIRECTORY VIEW (React)
 * ============================================================================
 * 
 * --- CONCEPT EXPLANATION FOR BEGINNERS ---
 * 
 * 1. DESIGN FLEXIBILITY & CARD LAYOUTS:
 *    Instead of presenting staff in a standard tabular grid, we display them in a clean 
 *    "Card Grid" layout. This is highly readable on both mobile and desktop screens.
 * 
 * 2. INITIAL-BASED AVATARS:
 *    To build a clean UI without hosting real images, we generate dynamic avatar circles 
 *    using the employee's first character name:
 *    `{employee.name.charAt(0)}`
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Plus, X } from 'lucide-react';
import Modal from '../components/Modal';

const StaffRoster = () => {
  const { apiCall, user } = useAuth();
  
  // States holding staff employees lists
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);

  // Form Fields mapped to a single unified state object
  const [formData, setFormData] = useState({
    name: '', role: 'Admin', phone: '', shift: 'Day', salary: 25000
  });

  const fetchStaff = async () => {
    try {
      const res = await apiCall('/api/staff');
      if (res.success) {
        setStaff(res.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaff();
  }, []);

  /**
   * Submit new staff member details to MySQL.
   */
  const handleAddStaffSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await apiCall('/api/staff', {
        method: 'POST',
        body: JSON.stringify(formData)
      });
      if (res.success) {
        setShowAddModal(false);
        fetchStaff(); // Refresh roster cards
        // Reset form inputs
        setFormData({ name: '', role: 'Admin', phone: '', shift: 'Day', salary: 25000 });
      }
    } catch (err) {
      alert(err.message || 'Failed to register employee');
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
      {/* Title block controls */}
      <div className="p-6 border-b border-slate-200 flex items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-slate-800 text-lg">Staff Directory</h3>
          <p className="text-slate-400 text-xs mt-0.5">Duty schedules, roster rolls, and contact cards</p>
        </div>

        {/* Add Staff controls (Only visible to managers) */}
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

      {/* Cards directory */}
      <div className="p-6">
        {loading ? (
          <div className="py-8 text-center text-slate-400">Loading directory...</div>
        ) : staff.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {staff.map((employee) => {
              const empId = employee.id || employee._id;
              return (
                <div key={empId} className="p-5 border border-slate-200 bg-slate-50 rounded-2xl flex items-center gap-4 hover:border-slate-300 transition-all">
                  {/* Dynamic initial circle */}
                  <div className="w-12 h-12 bg-indigo-50 border border-indigo-100 rounded-full flex items-center justify-center font-bold text-indigo-700 text-lg uppercase flex-shrink-0">
                    {employee.name.charAt(0)}
                  </div>

                  <div className="min-w-0 flex-1">
                    <h4 className="font-bold text-slate-800 text-sm truncate">{employee.name}</h4>
                    <span className="text-[10px] text-slate-500 font-bold bg-slate-200 px-1.5 py-0.5 rounded uppercase tracking-wider inline-block mt-1">
                      {employee.role}
                    </span>
                    
                    <div className="mt-2 text-xs text-slate-400 font-semibold space-y-0.5">
                      <div>Phone: <span className="text-slate-600">{employee.phone}</span></div>
                      <div>Shift: <span className="text-slate-600">{employee.shift} Shift</span></div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-12 text-center text-slate-400">No staff members listed.</div>
        )}
      </div>

      {/* REGISTER STAFF MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 relative">
            <button 
              onClick={() => setShowAddModal(false)}
              className="absolute top-4 right-4 text-red-600 hover:text-red-800 hover:bg-red-50 p-1.5 rounded-full transition-all"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-slate-800 mb-4">Register Roster Employee</h3>
            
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
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Monthly Wage Salary (Rs.)</label>
                <input type="number" required className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  value={formData.salary} onChange={(e) => setFormData({...formData, salary: Number(e.target.value)})} />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 border border-red-200 text-red-600 rounded-xl text-xs font-semibold hover:bg-red-50 hover:text-red-800 transition-all">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-brand-600 text-white rounded-xl text-xs font-semibold hover:bg-brand-500 transition-all font-bold">
                  Register Employee
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default StaffRoster;
