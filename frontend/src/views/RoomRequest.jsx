import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDashboardNav } from '../context/DashboardNavContext';
import ConfirmModal from '../components/ConfirmModal';
import { Share, Calendar, CheckCircle, Clock, XCircle, ChevronDown, ListPlus, Home, Trash2 } from 'lucide-react';

const normalizeRequests = (data) =>
  (Array.isArray(data) ? data : []).filter(
    (r) => r && r.id != null && r.requestType
  );

const RoomRequest = () => {
  const { apiCall } = useAuth();
  const { showToast } = useToast();
  const { refreshCurrentPage } = useDashboardNav();

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [requestType, setRequestType] = useState('initial_allotment');
  const [reason, setReason] = useState('');
  const [selectedServices, setSelectedServices] = useState({
    laundry: false,
    cleaning: false,
    meals: false
  });

  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: null,
    variant: 'danger',
  });

  useEffect(() => {
    loadRequests();
  }, []);

  const loadRequests = async () => {
    try {
      const res = await apiCall('/api/room-requests');
      if (res.success) {
        setRequests(normalizeRequests(res.data));
      }
    } catch (err) {
      showToast('Failed to load requests history', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      showToast('Reason is required', 'error');
      return;
    }

    try {
      setSubmitting(true);
      const res = await apiCall('/api/room-requests', {
        method: 'POST',
        body: {
          requestType,
          requestedHostelId: null,
          requestedRoomId: null,
          requestedBedId: null,
          requestedServices: requestType === 'service_change' ? selectedServices : null,
          reason: reason.trim(),
        }
      });
      if (res.success) {
        showToast('Room Request Submitted Successfully!', 'success');
        setRequestType('initial_allotment');
        setReason('');
        setSelectedServices({ laundry: false, cleaning: false, meals: false });
        await loadRequests();
        refreshCurrentPage();
      } else {
        showToast(res.error || 'Failed to submit request', 'error');
      }
    } catch (err) {
      showToast(err.message || 'Request failed due to an error', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelRequest = (req) => {
    setConfirmModal({
      isOpen: true,
      title: 'Cancel Request',
      message: 'Are you sure you want to cancel this pending room request? This cannot be undone.',
      variant: 'danger',
      onConfirm: async () => {
        try {
          const res = await apiCall(`/api/room-requests/${req.id}`, { method: 'DELETE' });
          if (res.success) {
            showToast('Request cancelled', 'success');
            await loadRequests();
            refreshCurrentPage();
          } else {
            showToast(res.error || 'Failed to cancel request', 'error');
          }
        } catch (err) {
          showToast(err.message || 'Failed to cancel request', 'error');
        }
        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
      },
    });
  };

  const getStatusBadge = (status) => {
    if (status === 'approved') return <span className="bg-emerald-100 text-emerald-700 px-2 py-1 rounded-full text-xs font-bold flex items-center gap-1 w-max"><CheckCircle size={12}/> Approved</span>;
    if (status === 'rejected') return <span className="bg-rose-100 text-rose-700 px-2 py-1 rounded-full text-xs font-bold flex items-center gap-1 w-max"><XCircle size={12}/> Rejected</span>;
    return <span className="bg-amber-100 text-amber-700 px-2 py-1 rounded-full text-xs font-bold flex items-center gap-1 w-max"><Clock size={12}/> Pending</span>;
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-800 tracking-tight">Room Requests</h2>
          <p className="text-slate-500 mt-1 text-sm font-medium flex items-center">
            <Home className="w-4 h-4 mr-2" />
            Submit a request — management will assign your room and bed.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
        <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center">
          <ListPlus className="w-5 h-5 mr-2 text-indigo-500" />
          Submit a New Request
        </h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Request Type</label>
              <div className="relative">
                <select
                  value={requestType}
                  onChange={(e) => setRequestType(e.target.value)}
                  className="w-full pl-4 pr-10 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 appearance-none focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="initial_allotment">Initial Allotment</option>
                  <option value="room_change">Room Change</option>
                  <option value="bed_change">Bed Change</option>
                  <option value="service_change">Service Change</option>
                </select>
                <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              </div>
            </div>
          </div>

          {requestType !== 'service_change' && (
            <p className="text-xs text-slate-500 bg-slate-50 border border-slate-100 rounded-lg px-3 py-2 font-medium">
              Hostel, room, and bed will be assigned by management when your request is approved.
            </p>
          )}

          {requestType === 'service_change' && (
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-2">Requested Services</label>
              <div className="flex flex-wrap gap-4">
                <label className="flex items-center space-x-2 text-sm font-bold text-slate-700">
                  <input type="checkbox" checked={selectedServices.laundry} onChange={e => setSelectedServices({...selectedServices, laundry: e.target.checked})} className="rounded text-indigo-600" />
                  <span>Laundry</span>
                </label>
                <label className="flex items-center space-x-2 text-sm font-bold text-slate-700">
                  <input type="checkbox" checked={selectedServices.cleaning} onChange={e => setSelectedServices({...selectedServices, cleaning: e.target.checked})} className="rounded text-indigo-600" />
                  <span>Cleaning</span>
                </label>
                <label className="flex items-center space-x-2 text-sm font-bold text-slate-700">
                  <input type="checkbox" checked={selectedServices.meals} onChange={e => setSelectedServices({...selectedServices, meals: e.target.checked})} className="rounded text-indigo-600" />
                  <span>Meals</span>
                </label>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Reason for Request</label>
            <textarea
              className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              rows={3}
              value={reason}
              onChange={e => setReason(e.target.value)}
              placeholder="Why are you making this request?"
            />
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-md flex items-center transition-all disabled:opacity-50"
            >
              <Share className="w-5 h-5 mr-2" />
              Submit Request
            </button>
          </div>
        </form>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 bg-slate-50/50">
          <h3 className="font-bold text-slate-800">My Requests History</h3>
        </div>
        <div className="p-0">
          {loading ? (
            <div className="p-8 text-center text-slate-400 text-sm">Loading...</div>
          ) : requests.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-sm font-medium">No requests submitted yet.</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {requests.map((req, index) => (
                <div key={req.id ?? `request-${index}`} className="p-5 hover:bg-slate-50 transition-colors">
                  <div className="flex justify-between items-start mb-2 gap-3">
                    <div className="flex flex-col min-w-0">
                      <span className="text-sm font-bold text-slate-800 uppercase tracking-wide">
                        {(req.requestType || 'request').replace(/_/g, ' ')}
                      </span>
                      <span className="text-xs text-slate-500 mt-1 flex items-center">
                        <Calendar size={12} className="mr-1 shrink-0"/>
                        {req.createdAt ? new Date(req.createdAt).toLocaleDateString() : '—'}
                      </span>
                    </div>
                    <div className="flex flex-col items-end gap-2 shrink-0">
                      {getStatusBadge(req.status)}
                      {req.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => handleCancelRequest(req)}
                          className="flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors"
                        >
                          <Trash2 size={12} />
                          Cancel Request
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="text-sm text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-100 mb-2">
                    <strong className="text-slate-700">Reason:</strong> {req.reason}
                  </div>

                  {req.requestedHostelId && (
                    <div className="text-xs text-slate-500 mt-2 font-medium">
                      Assigned: {req.hostelName || 'Hostel'} → Room {req.roomNumber} → Bed {req.bedNumber}
                    </div>
                  )}

                  {req.status === 'pending' && !req.requestedHostelId && (
                    <div className="text-xs text-slate-400 mt-2 font-medium italic">
                      Awaiting room assignment by management
                    </div>
                  )}

                  {req.adminComment && (
                    <div className="mt-3 text-xs p-2 bg-indigo-50/50 border border-indigo-100 rounded text-indigo-700 font-medium flex gap-2">
                      <strong>Admin note:</strong>
                      <span>{req.adminComment}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        {...confirmModal}
        onClose={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
};

export default RoomRequest;
