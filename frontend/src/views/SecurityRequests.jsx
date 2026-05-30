import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { ShieldCheck, ShieldAlert, CheckCircle, XCircle, Clock, AlertTriangle } from 'lucide-react';

const SecurityRequests = () => {
  const { apiCall } = useAuth();
  
  // Roster lists
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchRequests = async () => {
    setError('');
    try {
      const res = await apiCall('/api/auth/reset-requests');
      if (res.success) {
        setRequests(res.data);
      }
    } catch (err) {
      setError(err.message || 'Failed to fetch password reset requests.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleAction = async (id, action) => {
    setError('');
    setSuccess('');
    try {
      const res = await apiCall(`/api/auth/reset-requests/${id}/${action}`, {
        method: 'PUT'
      });
      if (res.success) {
        setSuccess(`Request successfully ${action === 'approve' ? 'approved' : 'rejected'}.`);
        fetchRequests(); // Refresh the list
      }
    } catch (err) {
      setError(err.message || `Failed to ${action} request.`);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden font-sans">
      {/* Title Header */}
      <div className="p-6 border-b border-slate-200 flex items-center justify-between gap-4 bg-slate-50/50">
        <div>
          <h3 className="font-bold text-slate-800 text-lg flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-brand-600" />
            <span>Manage Accounts</span>
          </h3>
          <p className="text-slate-400 text-xs mt-0.5">Manage and authorize resident student password change requests</p>
        </div>
      </div>

      {/* Main Body */}
      <div className="p-6">
        
        {/* Banner Alert Logs */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-3 rounded-xl mb-4 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs p-3 rounded-xl mb-4 flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600" />
            <span>{success}</span>
          </div>
        )}

        {loading ? (
          <div className="py-12 text-center text-slate-400 flex flex-col items-center justify-center gap-2">
            <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-brand-500"></div>
            <span className="text-xs">Fetching account requests...</span>
          </div>
        ) : requests.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[10px] font-bold text-slate-400 uppercase bg-slate-50/50">
                  <th className="py-3 px-4">Student Details</th>
                  <th className="py-3 px-4">Lodge Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs font-semibold">
                {requests.map((req) => {
                  const reqId = req.id;
                  const isPending = req.status === 'pending';
                  const dateStr = new Date(req.createdAt).toLocaleString([], { 
                    month: 'short', 
                    day: 'numeric', 
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  });

                  return (
                    <tr key={reqId} className="hover:bg-slate-50/40 transition-colors text-slate-700">
                      <td className="py-4 px-4">
                        <div className="font-bold text-slate-800 text-sm">{req.name}</div>
                        <div className="text-[10px] text-slate-400 font-medium mt-0.5">{req.email}</div>
                      </td>
                      <td className="py-4 px-4 text-slate-500 font-medium">
                        {dateStr}
                      </td>
                      <td className="py-4 px-4">
                        <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase border tracking-wider inline-flex items-center gap-1 ${
                          req.status === 'pending' ? 'bg-amber-50 border-amber-200 text-amber-600' :
                          req.status === 'approved' ? 'bg-emerald-50 border-emerald-200 text-emerald-600' :
                          req.status === 'rejected' ? 'bg-rose-50 border-rose-200 text-rose-600' :
                          'bg-indigo-50 border-indigo-200 text-indigo-600'
                        }`}>
                          {req.status === 'pending' && <Clock className="w-2.5 h-2.5" />}
                          {req.status === 'approved' && <CheckCircle className="w-2.5 h-2.5" />}
                          {req.status === 'rejected' && <XCircle className="w-2.5 h-2.5" />}
                          <span>{req.status}</span>
                        </span>
                      </td>
                      <td className="py-4 px-4 text-right">
                        {isPending ? (
                          <div className="inline-flex gap-2">
                            <button
                              onClick={() => handleAction(reqId, 'approve')}
                              className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] rounded-lg shadow-sm hover:shadow-md transition-all uppercase tracking-wider"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleAction(reqId, 'reject')}
                              className="px-3 py-1 bg-rose-600 hover:bg-rose-500 text-white font-bold text-[10px] rounded-lg shadow-sm hover:shadow-md transition-all uppercase tracking-wider"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider italic">
                            Processed
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-12 text-center text-slate-400 flex flex-col items-center justify-center gap-2">
            <AlertTriangle className="w-8 h-8 text-slate-350" />
            <span className="text-sm font-semibold">No password change requests found.</span>
            <span className="text-xs text-slate-400">Lodged requests will show up here for Admin authorization.</span>
          </div>
        )}

      </div>
    </div>
  );
};

export default SecurityRequests;
