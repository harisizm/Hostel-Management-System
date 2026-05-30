/**
 * ============================================================================
 * DUES & BILLINGS PORTAL VIEW (React)
 * ============================================================================
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Plus, Printer, X, DollarSign, FileText, Search } from 'lucide-react';
import Modal from '../components/Modal';

const DuesBillings = () => {
  const { apiCall, user } = useAuth();
  const { showToast } = useToast();
  
  // States holding bills lists
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [activeChallan, setActiveChallan] = useState(null); // Print challan overlays

  // Search filter
  const [searchTerm, setSearchTerm] = useState('');

  const formatDateTimeLong = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  // Form Fields mapped to a single unified state object
  const [genFormData, setGenFormData] = useState({
    studentId: '', month: 'June 2026', hostelFee: 6500, messFee: 4500, fine: 0
  });
  
  // List of students to display in the invoice "Select Student" dropdown
  const [activeStudentsList, setActiveStudentsList] = useState([]);

  const fetchInvoices = async () => {
    try {
      const res = await apiCall('/api/fees');
      if (res.success) {
        setInvoices(res.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoices();
    
    // Only fetch students dropdown lists if the logged-in user is a manager (Admin)
    if (user.role !== 'student') {
      const loadStudentsList = async () => {
        try {
          const res = await apiCall('/api/students');
          if (res.success) setActiveStudentsList(res.data);
        } catch (err) {
          console.error(err);
        }
      };
      loadStudentsList();
    }
  }, []);

  /**
   * Submit invoice payload to MySQL backend.
   */
  const handleGenerateInvoice = async (e) => {
    e.preventDefault();
    try {
      const res = await apiCall('/api/fees', {
        method: 'POST',
        body: JSON.stringify(genFormData)
      });
      if (res.success) {
        setShowGenerateModal(false);
        fetchInvoices(); // Refresh directory table
        setGenFormData({ studentId: '', month: 'June 2026', hostelFee: 6500, messFee: 4500, fine: 0 });
      }
    } catch (err) {
      showToast(err.message || 'Failed to generate challan', 'error');
    }
  };

  /**
   * Toggles payment status between Pending and Paid.
   * 
   * @param {number} id - Invoice ID
   * @param {string} currentStatus - Current status
   */
  const handleUpdatePaymentStatus = async (id, currentStatus) => {
    const nextStatus = currentStatus === 'Pending' ? 'Paid' : 'Pending';
    try {
      const res = await apiCall(`/api/fees/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus })
      });
      if (res.success) {
        fetchInvoices(); // Refresh
      }
    } catch (err) {
      showToast(err.message || 'Status update failed', 'error');
    }
  };

  // Instant local search filter logic
  const filteredInvoices = invoices.filter((inv) => {
    const term = searchTerm.toLowerCase();
    return (
      inv.invoiceNumber.toLowerCase().includes(term) ||
      inv.month.toLowerCase().includes(term) ||
      inv.status.toLowerCase().includes(term) ||
      (inv.student?.name && inv.student.name.toLowerCase().includes(term)) ||
      (inv.student?.email && inv.student.email.toLowerCase().includes(term))
    );
  });

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
      {/* Title block controls */}
      <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h3 className="font-bold text-slate-800 text-lg">Dues & Billings Portal</h3>
          <p className="text-slate-400 text-xs mt-0.5">Manage and track student monthly rent dues, mess charges, and active accounts billings</p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          {/* Instant Search Bar input */}
          <div className="relative flex-1 sm:flex-initial">
            <Search className="w-4 h-4 text-slate-450 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search dues..."
              className="w-full sm:w-56 pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-500 font-semibold text-slate-700"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* Generate Bill controls (Only available for Admin accounts) */}
          {user.role !== 'student' && (
            <button 
              onClick={() => setShowGenerateModal(true)}
              className="flex items-center gap-2 bg-brand-600 hover:bg-brand-500 text-white font-semibold text-xs px-4 py-2 rounded-xl transition-all shadow-md shadow-brand-600/10 flex-shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Generate Dues</span>
            </button>
          )}
        </div>
      </div>

      {/* Ledger Directory Table */}
      <div className="overflow-x-auto">
        {loading ? (
          <div className="py-12 text-center text-slate-400 font-semibold text-sm">Loading dues register...</div>
        ) : filteredInvoices.length > 0 ? (
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-400 uppercase tracking-wider">
                <th className="py-4 px-6">Bill ID</th>
                <th className="py-4 px-6">Student Resident</th>
                <th className="py-4 px-6">Billing Month</th>
                <th className="py-4 px-6">Total Amount</th>
                <th className="py-4 px-6">Status</th>
                <th className="py-4 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {filteredInvoices.map((inv) => {
                const invId = inv.id || inv._id;
                return (
                  <tr key={invId} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-4 px-6 text-slate-500 font-semibold">{inv.invoiceNumber}</td>
                    <td className="py-4 px-6">
                      <div>
                        <h5 className="font-bold text-slate-800 text-sm">{inv.student?.name}</h5>
                        <span className="text-[10px] text-slate-400 block mt-0.5">{inv.student?.email}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div>
                        <span className="text-slate-800 font-bold text-sm block">{inv.month}</span>
                        <span className="text-[9px] text-slate-450 font-bold uppercase block mt-1">
                          {formatDateTimeLong(inv.createdAt)}
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-6 font-bold text-slate-850">Rs. {inv.totalAmount}</td>
                    <td className="py-4 px-6">
                      <span className={`px-2.5 py-0.5 border rounded-full text-[9px] font-extrabold uppercase ${
                        inv.status === 'Paid' 
                          ? 'bg-emerald-50 border-emerald-250 text-emerald-600' 
                          : 'bg-rose-50 border-rose-250 text-rose-600 animate-pulse'
                      }`}>
                        {inv.status}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right space-x-2">
                      <button 
                        onClick={() => setActiveChallan(inv)}
                        className="text-slate-450 hover:text-slate-700 p-1.5 hover:bg-slate-100 rounded-lg transition-colors inline-block"
                        title="View Printable Voucher"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                      
                      {user.role !== 'student' && (
                        <button
                          onClick={() => handleUpdatePaymentStatus(invId, inv.status)}
                          className={`px-3 py-1 rounded-xl text-xs font-bold border transition-all ${
                            inv.status === 'Paid' 
                              ? 'bg-yellow-50 hover:bg-yellow-100 text-yellow-600 border-yellow-200' 
                              : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-600 border-emerald-200'
                          }`}
                        >
                          {inv.status === 'Paid' ? 'Mark Pending' : 'Mark Paid'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <div className="py-12 text-center text-slate-400 text-sm">No billing records found matching your keyword.</div>
        )}
      </div>

      {/* GENERATE BILL CHALLAN MODAL */}
      {showGenerateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 relative">
            <button 
              onClick={() => setShowGenerateModal(false)}
              className="absolute top-4 right-4 text-red-400 hover:text-red-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-slate-800 mb-4">Generate Student Dues</h3>
            
            <form onSubmit={handleGenerateInvoice} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Select Student</label>
                <select required className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-500 font-medium text-slate-700 cursor-pointer"
                  value={genFormData.studentId} onChange={(e) => setGenFormData({...genFormData, studentId: e.target.value})}>
                  <option value="">-- Choose Resident --</option>
                  {activeStudentsList.map(s => {
                    const sUserId = s.user?.id || s.user?._id;
                    return (
                      <option key={sUserId} value={sUserId}>{s.user?.name} ({s.user?.email})</option>
                    );
                  })}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Billing Month</label>
                <input type="text" required placeholder="e.g. June 2026" className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  value={genFormData.month} onChange={(e) => setGenFormData({...genFormData, month: e.target.value})} />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Hostel Rent Dues (Rs.)</label>
                <input type="number" required className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  value={genFormData.hostelFee} onChange={(e) => setGenFormData({...genFormData, hostelFee: Number(e.target.value)})} />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Mess Charges (Rs.)</label>
                <input type="number" required className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  value={genFormData.messFee} onChange={(e) => setGenFormData({...genFormData, messFee: Number(e.target.value)})} />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Fine Surcharges (Rs.)</label>
                <input type="number" required className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  value={genFormData.fine} onChange={(e) => setGenFormData({...genFormData, fine: Number(e.target.value)})} />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setShowGenerateModal(false)} className="px-4 py-2 border border-red-200 bg-red-50 text-red-600 rounded-xl text-xs font-semibold hover:bg-red-600 hover:text-white transition-all">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-brand-600 text-white rounded-xl text-xs font-semibold hover:bg-brand-500 transition-all">
                  Publish Dues
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DETAILED PRINTABLE VOUCHER SHEET MODAL */}
      {activeChallan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-8 relative font-mono text-xs text-slate-800">
            <button 
              onClick={() => setActiveChallan(null)}
              className="absolute top-4 right-4 text-red-400 hover:text-red-600 print:hidden transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Receipt Header details */}
            <div className="text-center pb-6 border-b border-dashed border-slate-300">
              <h2 className="text-lg font-black tracking-widest uppercase">PARADISE HOSTEL</h2>
              <span className="text-[10px] text-slate-500 font-bold block mt-1">MONTHLY FEES REMITTANCE CHALLAN</span>
              <div className="mt-2 text-[10px] text-slate-600">INVOICE NO: {activeChallan.invoiceNumber}</div>
            </div>

            {/* Resident details metadata */}
            <div className="py-5 space-y-2 border-b border-dashed border-slate-300 font-sans text-slate-800">
              <div className="flex justify-between">
                <span className="font-semibold text-slate-500 uppercase text-[10px]">Resident Name:</span>
                <span className="font-bold text-slate-850 text-sm">{activeChallan.student?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-slate-500 uppercase text-[10px]">Email Contact:</span>
                <span className="font-bold text-slate-700">{activeChallan.student?.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-slate-500 uppercase text-[10px]">CNIC / B-Form:</span>
                <span className="font-bold text-slate-700">{activeChallan.student?.cnic || 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-slate-500 uppercase text-[10px]">Billing Month:</span>
                <span className="font-bold text-slate-700">{activeChallan.month}</span>
              </div>
              {activeChallan.roomDetails && (
                <div className="flex justify-between border-t border-slate-100 pt-2 mt-2">
                  <span className="font-semibold text-slate-500 uppercase text-[10px]">Space Assigned:</span>
                  <span className="font-bold text-brand-700 text-right">{activeChallan.roomDetails}</span>
                </div>
              )}
              {activeChallan.services && (
                <div className="flex justify-between border-t border-slate-100 pt-2 mt-2">
                  <span className="font-semibold text-slate-500 uppercase text-[10px]">Active Addons:</span>
                  <span className="font-bold text-slate-700 text-right max-w-[220px] break-words">{activeChallan.services}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-100 pt-2 mt-2">
                <span className="font-semibold text-slate-500 uppercase text-[10px]">Issue Date:</span>
                <span className="font-bold text-slate-600 text-right">{formatDateTimeLong(activeChallan.createdAt)}</span>
              </div>
              {activeChallan.status === 'Paid' && (
                <div className="flex justify-between border-t border-slate-100 pt-2 mt-2 bg-emerald-50 p-2 rounded-xl text-emerald-800">
                  <span className="font-extrabold uppercase text-[10px] text-emerald-700">Payment Date:</span>
                  <span className="font-black text-right">{formatDateTimeLong(activeChallan.paymentDate)}</span>
                </div>
              )}
            </div>

            {/* Breakdown costs */}
            <div className="py-5 space-y-3.5 border-b border-slate-900 font-sans">
              <div className="flex justify-between">
                <span className="text-slate-600 font-medium">1. Hostel Space Rent</span>
                <span className="font-semibold text-slate-800">Rs. {activeChallan.hostelFee}.00</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 font-medium">2. Mess Catering Charges</span>
                <span className="font-semibold text-slate-800">Rs. {activeChallan.messFee}.00</span>
              </div>
              <div className="flex justify-between text-rose-600">
                <span className="font-medium">3. Overdue Fine Surcharges</span>
                <span className="font-bold">Rs. {activeChallan.fine}.00</span>
              </div>
              <div className="flex justify-between font-black text-sm text-slate-900 pt-2 border-t border-slate-200 font-mono">
                <span>TOTAL DUE AMOUNT:</span>
                <span>Rs. {activeChallan.totalAmount}.00</span>
              </div>
            </div>

            {/* Remittance voucher printing footer trigger */}
            <div className="pt-6 flex justify-between items-center text-[10px] text-slate-400 font-sans">
              <span className="font-bold">STATUS STATE: {activeChallan.status.toUpperCase()}</span>
              <button 
                onClick={() => window.print()}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded flex items-center gap-1.5 print:hidden font-semibold transition-all shadow"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Challan</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DuesBillings;


