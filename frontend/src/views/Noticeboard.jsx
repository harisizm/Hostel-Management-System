/**
 * ============================================================================
 * OFFICIAL BULLETIN NOTICE BOARD VIEW (React)
 * ============================================================================
 * 
 * --- CONCEPT EXPLANATION FOR BEGINNERS ---
 * 
 * 1. SCOPED NOTICES BOARD FILTERING:
 *    The noticeboard pulls a list of circular bulletins. The raw SQL backend in 
 *    `announcement.routes.js` dynamically hides managerial notices from student accounts. 
 *    The react view simply renders the returned array, demonstrating secure database-level scoping.
 * 
 * 2. CHRONOLOGICAL LOGGING (Date Formatting):
 *    JavaScript timestamps look raw (`2026-05-29T14:22:23Z`). We convert them into readable, 
 *    elegant strings using standard browser formatting hooks:
 *    `new Date(notice.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', ... })`
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Plus, X } from 'lucide-react';
import Modal from '../components/Modal';

const Noticeboard = () => {
  const { apiCall, user } = useAuth();
  
  // States holding notices lists
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);

  // Form Fields mapped to a single unified state object
  const [formData, setFormData] = useState({ title: '', content: '', targetRole: 'all' });

  const fetchNotices = async () => {
    try {
      const res = await apiCall('/api/announcements');
      if (res.success) {
        setNotices(res.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotices();
  }, []);

  /**
   * Submit notice bulletin details to MySQL.
   */
  const handlePostNoticeSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await apiCall('/api/announcements', {
        method: 'POST',
        body: JSON.stringify(formData)
      });
      if (res.success) {
        setShowAddModal(false);
        fetchNotices(); // Refresh notice logs
        // Reset fields
        setFormData({ title: '', content: '', targetRole: 'all' });
      }
    } catch (err) {
      showToast(err.message || 'Failed to post notice', 'error');
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
      {/* Header bar controls */}
      <div className="p-6 border-b border-slate-200 flex items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-slate-800 text-lg">Official Notices & Announcements</h3>
          <p className="text-slate-400 text-xs mt-0.5">Broadcasting circulars, guidelines, and warning noticeboards</p>
        </div>

        {/* Post Notice controls (Only visible to managers) */}
        {user.role !== 'student' && (
          <button 
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 bg-brand-600 hover:bg-brand-500 text-white font-semibold text-sm px-4 py-2 rounded-xl transition-all shadow-md shadow-brand-600/10 flex-shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Post Notice</span>
          </button>
        )}
      </div>

      {/* Notifications feeds */}
      <div className="p-6 space-y-4">
        {loading ? (
          <div className="py-8 text-center text-slate-400">Loading notifications...</div>
        ) : notices.length > 0 ? (
          notices.map((notice) => {
            const noticeId = notice.id || notice._id;
            const isPersonal = notice.isPersonal || notice.targetUserId != null;
            return (
              <div 
                key={noticeId} 
                className={`p-6 border rounded-2xl transition-all space-y-3 relative ${
                  isPersonal 
                    ? 'bg-indigo-50 border-indigo-200 hover:border-indigo-300 shadow-sm' 
                    : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between flex-wrap gap-2">
                  {isPersonal ? (
                    <span className="text-[10px] font-bold text-indigo-700 bg-indigo-100 border border-indigo-200 px-2.5 py-1 rounded-full uppercase tracking-wider flex items-center gap-1">
                      <span>🔔</span>
                      <span>Personal Notification</span>
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 border border-indigo-100 px-2.5 py-1 rounded-full uppercase tracking-wider">
                      📢 Broadcast: {notice.targetRole.toUpperCase()}
                    </span>
                  )}
                  <span className="text-xs text-slate-400 font-semibold">
                    {new Date(notice.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                  </span>
                </div>

                <h4 className="text-base font-bold text-slate-800 leading-tight">{notice.title}</h4>
                <p className="text-slate-600 text-sm leading-relaxed">{notice.content}</p>

                <div className="pt-2 flex items-center gap-1.5 text-[10px] text-slate-400 font-bold uppercase">
                  <span>By: {notice.createdBy?.name} ({notice.createdBy?.role})</span>
                </div>
              </div>
            );
          })
        ) : (
          <div className="py-12 text-center text-slate-400">Notice board notifications list is empty.</div>
        )}
      </div>

      {/* POST NOTICE MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 relative">
            <button 
              onClick={() => setShowAddModal(false)}
              className="absolute top-4 right-4 text-red-400 hover:text-red-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-slate-800 mb-4">Post Official Notification</h3>
            
            <form onSubmit={handlePostNoticeSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Notice Title</label>
                <input type="text" required placeholder="e.g. Hostel Inspection Timings" className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})} />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Content Details</label>
                <textarea required placeholder="Notification text details..." className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 h-28"
                  value={formData.content} onChange={(e) => setFormData({...formData, content: e.target.value})} />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Target Audience Group</label>
                <select className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 font-medium text-slate-700 cursor-pointer"
                  value={formData.targetRole} onChange={(e) => setFormData({...formData, targetRole: e.target.value})}>
                  <option value="all">Broadcasting (All)</option>
                  <option value="student">Students only</option>
                  <option value="manager">Managers only</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 border border-red-200 bg-red-50 text-red-600 rounded-xl text-xs font-semibold hover:bg-red-600 hover:text-white transition-all">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-brand-600 text-white rounded-xl text-xs font-semibold hover:bg-brand-500 transition-all font-bold">
                  Broadcast Notice
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Noticeboard;

