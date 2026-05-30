/**
 * ============================================================================
 * WEEKLY MESS SCHEDULE MANAGEMENT VIEW (React)
 * ============================================================================
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { X, Plus, Edit, Trash2 } from 'lucide-react';
import ConfirmModal from '../components/ConfirmModal';

const MessMenu = () => {
  const { apiCall, user } = useAuth();
  const { showToast } = useToast();
  
  // Weekly menu roster states
  const [menu, setMenu] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Modal controllers
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingDay, setEditingDay] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Form Fields holding state variables
  const [addFormData, setAddFormData] = useState({ 
    day: 'Monday', breakfast: '', lunch: '', dinner: '', charges: 150 
  });
  const [editFormData, setEditFormData] = useState({ 
    breakfast: '', lunch: '', dinner: '', charges: 150 
  });

  // Deletion confirm modal state
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false, title: '', message: '', onConfirm: null, variant: 'danger'
  });

  const fetchMenu = async () => {
    try {
      setLoading(true);
      const res = await apiCall('/api/mess');
      if (res.success) {
        setMenu(res.data);
      }
    } catch (err) {
      showToast('Failed to load mess schedule', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMenu();
  }, []);

  /**
   * Submit new menu schedule day to backend
   */
  const handleAddMenuSubmit = async (e) => {
    e.preventDefault();
    if (!addFormData.day || !addFormData.breakfast || !addFormData.lunch || !addFormData.dinner) {
      showToast('Please fill in all meal fields', 'error');
      return;
    }

    try {
      setActionLoading(true);
      const res = await apiCall('/api/mess', {
        method: 'POST',
        body: JSON.stringify(addFormData)
      });
      if (res.success) {
        showToast(`Catering menu for ${addFormData.day} added successfully!`, 'success');
        setShowAddModal(false);
        setAddFormData({ day: 'Monday', breakfast: '', lunch: '', dinner: '', charges: 150 });
        await fetchMenu();
      } else {
        showToast(res.error || 'Failed to add menu item', 'error');
      }
    } catch (err) {
      showToast(err.message || 'Catering add failed', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  /**
   * Pre-fills form state with the chosen day's existing menu values
   */
  const handleEditClick = (dayItem) => {
    setEditingDay(dayItem);
    setEditFormData({
      breakfast: dayItem.breakfast,
      lunch: dayItem.lunch,
      dinner: dayItem.dinner,
      charges: dayItem.charges
    });
  };

  /**
   * Submits edited updates to MySQL
   */
  const handleUpdateMenuSubmit = async (e) => {
    e.preventDefault();
    try {
      setActionLoading(true);
      const dayId = editingDay.id || editingDay._id;
      const res = await apiCall(`/api/mess/${dayId}`, {
        method: 'PUT',
        body: JSON.stringify(editFormData)
      });
      if (res.success) {
        showToast('Catering schedule modified.', 'success');
        setEditingDay(null); // Close modal
        await fetchMenu(); // Refresh menu cards
      } else {
        showToast(res.error || 'Failed to update menu item', 'error');
      }
    } catch (err) {
      showToast(err.message || 'Catering update failed', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  /**
   * Deletes menu card entries
   */
  const handleDeleteClick = (dayItem) => {
    const dayId = dayItem.id || dayItem._id;
    setConfirmModal({
      isOpen: true,
      title: `Delete ${dayItem.day} Menu`,
      message: `Are you sure you want to permanently delete the catering schedule for ${dayItem.day}?`,
      variant: 'danger',
      onConfirm: async () => {
        try {
          const res = await apiCall(`/api/mess/${dayId}`, {
            method: 'DELETE'
          });
          if (res.success) {
            showToast('Mess schedule deleted.', 'success');
            await fetchMenu();
          } else {
            showToast(res.error || 'Failed to delete menu', 'error');
          }
        } catch (err) {
          showToast(err.message || 'Delete operation failed', 'error');
        }
      }
    });
  };

  const isManager = user?.role === 'manager';

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden animate-fade-in">
      {/* Header bar controls */}
      <div className="p-6 border-b border-slate-200 flex items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-slate-800 text-lg">Weekly Mess Menu</h3>
          <p className="text-slate-400 text-xs mt-0.5">Manage cafeteria weekly schedule and dining aggregates</p>
        </div>

        {isManager && (
          <button 
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1.5 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-all shadow-md shadow-rose-600/10 flex-shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Menu Day</span>
          </button>
        )}
      </div>

      {/* Menu Cards Grid */}
      <div className="p-6">
        {loading ? (
          <div className="py-12 text-center text-slate-400">Loading menu...</div>
        ) : menu.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {menu.map((m) => {
              const mId = m.id || m._id;
              return (
                <div key={mId} className="p-5 border border-slate-200 bg-slate-50 hover:bg-white rounded-2xl flex flex-col justify-between hover:border-slate-350 hover:shadow-sm transition-all relative group">
                  <div>
                    {/* Day name & billing charge header */}
                    <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-200">
                      <span className="font-black text-slate-850 text-sm uppercase tracking-wide">{m.day}</span>
                      <span className="text-[10px] text-slate-500 font-bold bg-slate-100 border border-slate-200/50 px-2 py-0.5 rounded">
                        Rs. {m.charges}/day
                      </span>
                    </div>
                    
                    {/* Daily meals description */}
                    <div className="space-y-2 text-xs">
                      <div>
                        <span className="text-[9px] font-bold text-slate-400 uppercase block tracking-wider">Breakfast</span>
                        <span className="font-bold text-slate-700 leading-snug">{m.breakfast}</span>
                      </div>
                      <div>
                        <span className="text-[9px] font-bold text-slate-400 uppercase block tracking-wider">Lunch</span>
                        <span className="font-bold text-slate-700 leading-snug">{m.lunch}</span>
                      </div>
                      <div>
                        <span className="text-[9px] font-bold text-slate-400 uppercase block tracking-wider">Dinner</span>
                        <span className="font-bold text-slate-700 leading-snug">{m.dinner}</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions buttons panel (Visible to managers) */}
                  {isManager && (
                    <div className="mt-5 pt-3 border-t border-slate-200 flex justify-end gap-2">
                      <button 
                        onClick={() => handleEditClick(m)}
                        className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded transition-all"
                        title="Edit Menu specs"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button 
                        onClick={() => handleDeleteClick(m)}
                        className="p-1.5 bg-red-50 hover:bg-red-100 text-red-650 rounded transition-all"
                        title="Delete Day schedule"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-16 text-center text-slate-400">Mess menu roster is empty. Click "+ Add Menu Day" to begin.</div>
        )}
      </div>

      {/* ADD MENU MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 relative animate-fade-in">
            <button 
              onClick={() => setShowAddModal(false)}
              className="absolute top-4 right-4 text-red-400 hover:text-red-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-slate-800 mb-4">Add Menu Schedule</h3>
            
            <form onSubmit={handleAddMenuSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Catering Day</label>
                <select className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 font-medium text-slate-700 cursor-pointer"
                  value={addFormData.day} onChange={(e) => setAddFormData({...addFormData, day: e.target.value})}>
                  <option value="Monday">Monday</option>
                  <option value="Tuesday">Tuesday</option>
                  <option value="Wednesday">Wednesday</option>
                  <option value="Thursday">Thursday</option>
                  <option value="Friday">Friday</option>
                  <option value="Saturday">Saturday</option>
                  <option value="Sunday">Sunday</option>
                  <option value="Special Day">Special Day</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Breakfast Menu</label>
                <input type="text" required placeholder="e.g. Omelette, Paratha, Tea" className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 text-slate-800"
                  value={addFormData.breakfast} onChange={(e) => setAddFormData({...addFormData, breakfast: e.target.value})} />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Lunch Menu</label>
                <input type="text" required placeholder="e.g. Chicken Biryani, Raita" className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 text-slate-800"
                  value={addFormData.lunch} onChange={(e) => setAddFormData({...addFormData, lunch: e.target.value})} />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Dinner Menu</label>
                <input type="text" required placeholder="e.g. Chicken Karahi, Naan" className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 text-slate-800"
                  value={addFormData.dinner} onChange={(e) => setAddFormData({...addFormData, dinner: e.target.value})} />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Catering Charges (Rs.)</label>
                <input type="number" required placeholder="e.g. 180" className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 text-slate-800"
                  value={addFormData.charges} onChange={(e) => setAddFormData({...addFormData, charges: Number(e.target.value)})} />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 border border-red-200 bg-red-50 text-red-655 rounded-xl text-xs font-semibold hover:bg-red-655 hover:text-white transition-all">
                  Cancel
                </button>
                <button type="submit" disabled={actionLoading} className="px-4 py-2 bg-rose-600 text-white rounded-xl text-xs font-bold hover:bg-rose-500 transition-all">
                  {actionLoading ? 'Creating...' : 'Create Plan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT MENU MODAL */}
      {editingDay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 relative">
            <button 
              onClick={() => setEditingDay(null)}
              className="absolute top-4 right-4 text-red-400 hover:text-red-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-slate-800 mb-4">Edit {editingDay.day} Menu</h3>
            
            <form onSubmit={handleUpdateMenuSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Breakfast Menu</label>
                <input type="text" required className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 text-slate-800"
                  value={editFormData.breakfast} onChange={(e) => setEditFormData({...editFormData, breakfast: e.target.value})} />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Lunch Menu</label>
                <input type="text" required className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 text-slate-800"
                  value={editFormData.lunch} onChange={(e) => setEditFormData({...editFormData, lunch: e.target.value})} />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Dinner Menu</label>
                <input type="text" required className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 text-slate-800"
                  value={editFormData.dinner} onChange={(e) => setEditFormData({...editFormData, dinner: e.target.value})} />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Catering Charges (Rs.)</label>
                <input type="number" required className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 text-slate-800"
                  value={editFormData.charges} onChange={(e) => setEditFormData({...editFormData, charges: Number(e.target.value)})} />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setEditingDay(null)} className="px-4 py-2 border border-red-200 bg-red-50 text-red-655 rounded-xl text-xs font-semibold hover:bg-red-655 hover:text-white transition-all">
                  Cancel
                </button>
                <button type="submit" disabled={actionLoading} className="px-4 py-2 bg-rose-600 text-white rounded-xl text-xs font-bold hover:bg-rose-500 transition-all">
                  {actionLoading ? 'Updating...' : 'Update Diet'}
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

export default MessMenu;
