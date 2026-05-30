/**
 * ============================================================================
 * COMPLAINTS & TECHNICAL SERVICE HUB VIEW (React)
 * ============================================================================
 * 
 * --- CONCEPT EXPLANATION FOR BEGINNERS ---
 * 
 * 1. ENUM SELECTIONS IN FORMS:
 *    When submitting a complaint, the database expects exact category values (e.g. 'Plumbing').
 *    We restrict users by rendering an HTML `<select>` dropdown. This ensures that their input 
 *    perfectly matches the backend's SQL column definitions.
 * 
 * 2. MULTI-STATE RE-RENDERS (Real-time dispatch controls):
 *    Managers see operational action buttons (e.g., "Start Repair", "Resolve Issue"). 
 *    Clicking these dynamically updates the state of the ticket in MySQL. 
 *    The front-end captures this click, sends a `PUT` update to the server, and immediately 
 *    re-fetches the tickets board, reflecting the new status ('In Progress' or 'Resolved') 
 *    in real time without reloading the page.
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Plus, X, AlertCircle } from 'lucide-react';
import Modal from '../components/Modal';

const Complaints = () => {
  const { apiCall, user } = useAuth();
  const { showToast } = useToast();
  
  // States holding complaints lists
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);

  // Admin comment input draft states
  const [remarksDrafts, setRemarksDrafts] = useState({});

  // Form Fields mapped to a single unified state object
  const [formData, setFormData] = useState({
    type: 'Electricity', title: '', description: '', priority: 'Medium'
  });

  const fetchComplaints = async () => {
    try {
      const res = await apiCall('/api/complaints');
      if (res.success) {
        setComplaints(res.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaints();
  }, []);

  /**
   * Submit ticket payload to Express backend.
   */
  const handleSubmitComplaint = async (e) => {
    e.preventDefault();
    try {
      const res = await apiCall('/api/complaints', {
        method: 'POST',
        body: JSON.stringify(formData)
      });
      if (res.success) {
        showToast('Maintenance ticket submitted successfully!', 'success');
        setShowAddModal(false);
        fetchComplaints();
        setFormData({ type: 'Electricity', title: '', description: '', priority: 'Medium' });
      }
    } catch (err) {
      showToast(err.message || 'Submission failed', 'error');
    }
  };

  /**
   * Dispatches updates to ticket status in the database.
   */
  const handleUpdateStatus = async (id, currentStatus) => {
    let nextStatus = 'In Progress';
    if (currentStatus === 'In Progress') nextStatus = 'Resolved';
    if (currentStatus === 'Resolved') nextStatus = 'Closed';

    const customRemarks = remarksDrafts[id] || '';

    try {
      const res = await apiCall(`/api/complaints/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ 
          status: nextStatus,
          remarks: customRemarks || (nextStatus === 'Resolved' ? 'Issue verified and repaired by maintenance technician.' : '')
        })
      });
      if (res.success) {
        setRemarksDrafts(prev => {
          const next = { ...prev };
          delete next[id];
          return next;
        });
        fetchComplaints(); // Refresh board
      }
    } catch (err) {
      showToast(err.message || 'Status update failed', 'error');
    }
  };

  /**
   * Save remarks only without status progression
   */
  const handleSaveRemarksOnly = async (id) => {
    const customRemarks = remarksDrafts[id] || '';
    try {
      const res = await apiCall(`/api/complaints/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ 
          remarks: customRemarks
        })
      });
      if (res.success) {
        showToast('Comments/Remarks updated successfully.', 'success');
        fetchComplaints();
      }
    } catch (err) {
      showToast(err.message || 'Failed to update remarks', 'error');
    }
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return 'Pending';
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  const getStatusStep = (status) => {
    switch (status) {
      case 'Open': return 1;
      case 'In Progress': return 2;
      case 'Resolved': return 3;
      case 'Closed': return 4;
      default: return 1;
    }
  };

  const steps = [
    { label: 'Submitted', key: 'Open', dateKey: 'statusOpenAt' },
    { label: 'In Progress', key: 'In Progress', dateKey: 'statusInProgressAt' },
    { label: 'Resolved', key: 'Resolved', dateKey: 'statusResolvedAt' },
    { label: 'Closed', key: 'Closed', dateKey: 'statusClosedAt' }
  ];

  const renderTimeline = (c) => {
    const currentStepIndex = getStatusStep(c.status);
    
    return (
      <div className="mt-5 mb-5 bg-slate-100/60 p-4 border border-slate-200/80 rounded-xl">
        <p className="text-[10px] font-bold text-slate-400 uppercase mb-4 tracking-wider flex items-center justify-between">
          <span>Service Progress Tracker</span>
          <span className="text-brand-600 font-mono tracking-normal">{Math.round(((currentStepIndex - 1) / 3) * 100)}% Complete</span>
        </p>
        
        <div className="relative flex items-center justify-between w-full px-2">
          {/* Background grey bar */}
          <div className="absolute left-4 right-4 top-[10px] h-0.5 bg-slate-200 z-0"></div>
          
          {/* Active colored bar with pulse animation */}
          <div 
            className="absolute left-4 top-[10px] h-0.5 bg-gradient-to-r from-brand-500 to-emerald-500 z-0 transition-all duration-1000 ease-out shadow-[0_0_6px_rgba(16,185,129,0.4)]"
            style={{ 
              width: `calc(${((currentStepIndex - 1) / 3) * 100}% - 8px)`,
            }}
          >
            <div className="w-full h-full bg-gradient-to-r from-transparent via-white/30 to-transparent animate-pulse"></div>
          </div>

          {/* Node columns */}
          {steps.map((step, idx) => {
            const stepNum = idx + 1;
            const isCompleted = stepNum <= currentStepIndex;
            const isActive = stepNum === currentStepIndex;
            const dateVal = c[step.dateKey] || (step.key === 'Open' ? c.createdAt : (isCompleted ? c.updatedAt : null));

            return (
              <div key={idx} className="relative z-10 flex flex-col items-center flex-1">
                {/* Visual node sphere */}
                <div 
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-extrabold transition-all duration-500 ${
                    isCompleted 
                      ? 'bg-emerald-500 text-white shadow-[0_0_6px_rgba(16,185,129,0.5)]' 
                      : 'bg-white border-2 border-slate-200 text-slate-400'
                  } ${isActive ? 'ring-4 ring-emerald-100 animate-pulse scale-110' : ''}`}
                >
                  {isCompleted ? '✓' : stepNum}
                </div>
                
                {/* Node Stage Label */}
                <span className={`text-[8px] font-bold mt-1.5 uppercase tracking-wide text-center leading-none ${
                  isActive ? 'text-brand-600 font-black' : isCompleted ? 'text-slate-700' : 'text-slate-400'
                }`}>
                  {step.label}
                </span>

                {/* Node Time */}
                <span className={`text-[7px] font-bold mt-1 uppercase tracking-tight text-center ${
                  isCompleted ? 'text-slate-400 font-semibold' : 'text-slate-350'
                }`}>
                  {isCompleted ? formatDateTime(dateVal) : 'Pending'}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
      {/* Title block controls */}
      <div className="p-6 border-b border-slate-200 flex items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-slate-800 text-lg">Complaints & Maintenance Hub</h3>
          <p className="text-slate-400 text-xs mt-0.5">Submit, dispatch, and review repair services tickets</p>
        </div>

        {/* Submit Ticket Button (Only available for Student profiles) */}
        {user.role === 'student' && (
          <button 
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 bg-brand-600 hover:bg-brand-500 text-white font-semibold text-sm px-4 py-2 rounded-xl transition-all shadow-md shadow-brand-600/10 flex-shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Submit Ticket</span>
          </button>
        )}
      </div>

      {/* Tickets List */}
      <div className="p-6 space-y-4">
        {loading ? (
          <div className="py-8 text-center text-slate-400">Loading tickets...</div>
        ) : complaints.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {complaints.map((c) => {
              const compId = c.id || c._id;
              return (
                <div key={compId} className="p-5 border border-slate-200 bg-slate-50 hover:border-slate-300 rounded-2xl flex flex-col justify-between transition-all relative overflow-hidden">
                  <div className="w-full">
                    {/* Category, Priority, and Status header */}
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-[10px] font-bold text-brand-600 bg-brand-50 border border-brand-100 px-2 py-0.5 rounded-full uppercase tracking-wider">
                        {c.type}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className={`px-1.5 py-0.5 text-[9px] font-bold uppercase rounded border ${
                          c.priority === 'High' ? 'bg-red-50 border-red-200 text-red-500' :
                          c.priority === 'Medium' ? 'bg-yellow-50 border-yellow-200 text-yellow-600' :
                          'bg-blue-50 border-blue-200 text-blue-500'
                        }`}>
                          {c.priority} Priority
                        </span>
                        <span className={`px-1.5 py-0.5 text-[9px] font-extrabold uppercase rounded border ${
                          c.status === 'Open' ? 'bg-red-50 border-red-200 text-red-605' :
                          c.status === 'In Progress' ? 'bg-yellow-50 border-yellow-200 text-yellow-600' :
                          'bg-green-50 border-green-200 text-green-600'
                        }`}>
                          {c.status}
                        </span>
                      </div>
                    </div>

                    <h4 className="font-bold text-slate-800 text-base line-clamp-1">{c.title}</h4>
                    <p className="text-slate-500 text-xs mt-1.5 line-clamp-3 leading-relaxed">{c.description}</p>
                    
                    {/* Progress tracking loading bar */}
                    {renderTimeline(c)}

                    {/* Render remarks if they have been logged by a manager */}
                    {c.remarks && (
                      <div className="mt-3 p-3 bg-white border border-slate-200 text-[11px] font-medium text-slate-700 rounded-xl shadow-sm">
                        <span className="font-bold text-slate-800 block mb-1">Admin Remarks & Comments:</span>
                        {c.remarks}
                      </div>
                    )}
                  </div>

                  {/* Ticket footer details */}
                  <div className="mt-5 pt-3 border-t border-slate-200/80 w-full flex flex-col space-y-3">
                    <div className="flex items-center justify-between text-[10px] text-slate-400 font-semibold uppercase">
                      <span>Student: {c.student?.name}</span>
                      <span>ID: #{compId}</span>
                    </div>
                    
                    {/* Operational controls for managers to resolve issues & write comments */}
                    {user.role !== 'student' && c.status !== 'Closed' && (
                      <div className="space-y-3 w-full bg-white p-3 border border-slate-200/80 rounded-xl mt-2">
                        <div>
                          <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Add Operational Comment</label>
                          <textarea
                            placeholder="Type progress updates or resolution instructions..."
                            value={remarksDrafts[compId] || ''}
                            onChange={(e) => setRemarksDrafts({ ...remarksDrafts, [compId]: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500 bg-slate-50/50"
                            rows={2}
                          />
                        </div>
                        <div className="flex gap-2 justify-end">
                          <button
                            type="button"
                            onClick={() => handleSaveRemarksOnly(compId)}
                            className="px-3 py-1.5 border border-slate-200 hover:bg-slate-550/5 text-slate-650 rounded-xl text-[10px] font-bold transition-all"
                          >
                            Save Comments Only
                          </button>
                          <button 
                            type="button"
                            onClick={() => handleUpdateStatus(compId, c.status)}
                            className="px-3 py-1.5 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-[10px] font-bold transition-all shadow shadow-brand-600/10"
                          >
                            {c.status === 'Open' ? 'Start Repair' : c.status === 'In Progress' ? 'Resolve & Save' : 'Close Ticket'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-12 text-center text-slate-400">No maintenance tickets logged.</div>
        )}
      </div>

      {/* SUBMIT COMPLAINT MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 relative border border-slate-100">
            <button 
              onClick={() => setShowAddModal(false)}
              className="absolute top-4 right-4 text-red-600 hover:text-red-800 hover:bg-red-50 p-1.5 rounded-full transition-all"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-slate-800 mb-4">Submit Maintenance Ticket</h3>
            
            <form onSubmit={handleSubmitComplaint} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Issue Category</label>
                <select className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 font-medium text-slate-700 bg-white"
                  value={formData.type} onChange={(e) => setFormData({...formData, type: e.target.value})}>
                  <option value="Electricity">Electricity</option>
                  <option value="WiFi">WiFi Connection</option>
                  <option value="Plumbing">Plumbing / Water leak</option>
                  <option value="Cleaning">Cleaning / Sweeping</option>
                  <option value="Furniture">Furniture Damage</option>
                  <option value="AC">AC Malfunction</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Ticket Summary Title</label>
                <input type="text" required placeholder="e.g. WiFi router in Lobby is not working" className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white"
                  value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})} />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Detailed Explanation</label>
                <textarea required placeholder="Explain what is wrong..." className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 h-24 bg-white"
                  value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Priority Scale</label>
                <select className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 font-medium text-slate-700 bg-white"
                  value={formData.priority} onChange={(e) => setFormData({...formData, priority: e.target.value})}>
                  <option value="Low">Low Priority</option>
                  <option value="Medium">Medium Priority</option>
                  <option value="High">High Priority (Emergency)</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 border border-red-200 text-red-600 rounded-xl text-xs font-semibold hover:bg-red-50 hover:text-red-800 transition-all">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-brand-600 text-white rounded-xl text-xs font-semibold hover:bg-brand-500 transition-all shadow shadow-brand-600/10">
                  Submit Ticket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Complaints;


