/**
 * ============================================================================
 * GATE SCANNER GATEWAY VIEW (React)
 * ============================================================================
 * 
 * --- CONCEPT EXPLANATION FOR BEGINNERS ---
 * 
 * 1. HARDWARE SIMULATION IN WEB PORTALS:
 *    To test hardware integrations (like RFID card scanners on a physical door gate), 
 *    we build a "Simulator" in our administrative dashboard. 
 *    Instead of swiping a real card, managers type the student's Registration Number into 
 *    the input box and submit. The frontend executes a `POST` request to our raw SQL backend 
 *    endpoint `/api/attendance` which processes curfew logic dynamically.
 * 
 * 2. STRUCTURAL GRID RENDER (Split Frame layout):
 *    We use a responsive Tailwind grid layout:
 *    - Left 2 Columns: Lists historical gate scanning registers.
 *    - Right 1 Column: Renders the active Simulator controls card.
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Award } from 'lucide-react';

const Attendance = () => {
  const { showToast } = useToast();
  const { apiCall, user } = useAuth();
  
  // States holding gate logs lists
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Simulator input fields â€” accepts email OR registration number (either works)
  const [emailInput, setEmailInput] = useState('');
  const [regInput, setRegInput] = useState('');
  const [directionInput, setDirectionInput] = useState('In');
  const [remarksInput, setRemarksInput] = useState('');
  const [scanError, setScanError] = useState('');

  const fetchLogs = async () => {
    try {
      const res = await apiCall('/api/attendance');
      if (res.success) {
        setLogs(res.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  /**
   * Dispatches simulated swiping logs to backend.
   * Sends email if filled, otherwise falls back to registrationNo.
   */
  const handleSimulateScanSubmit = async (e) => {
    e.preventDefault();
    setScanError('');
    if (!emailInput && !regInput) {
      setScanError('Please enter either an email address or registration number.');
      return;
    }
    try {
      // Build payload with whichever identifier was provided
      const payload = { status: directionInput, remarks: remarksInput };
      if (emailInput.trim()) {
        payload.email = emailInput.trim().toLowerCase();
      } else {
        payload.registrationNo = regInput.trim();
      }

      const res = await apiCall('/api/attendance', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      if (res.success) {
        fetchLogs(); // Reload logs list
        // Reset simulator fields
        setEmailInput('');
        setRegInput('');
        setRemarksInput('');
        setScanError('');
      }
    } catch (err) {
      setScanError(err.message || 'Scan simulation failed. Verify identifier.');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Left 2 Columns: Gate Log History */}
      <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col justify-between">
        <div>
          <div className="p-6 border-b border-slate-200">
            <h3 className="font-bold text-slate-800 text-base">Gate Entry & Curfew Logs</h3>
            <p className="text-slate-400 text-xs mt-0.5">Curfew gate in/out logs history ledger</p>
          </div>

          <div className="overflow-x-auto">
            {loading ? (
              <div className="py-8 text-center text-slate-400">Loading gate register...</div>
            ) : logs.length > 0 ? (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 font-bold text-slate-400 uppercase tracking-wider">
                    <th className="py-3 px-5">Student Resident</th>
                    <th className="py-3 px-5">Direction</th>
                    <th className="py-3 px-5">Time Logged</th>
                    <th className="py-3 px-5">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {logs.map((l) => {
                    const lId = l.id || l._id;
                    return (
                      <tr key={lId} className="hover:bg-slate-50/50 transition-colors">
                        <td className="py-3.5 px-5">
                          <div>
                            <h6 className="font-bold text-slate-800 text-xs">{l.student?.name}</h6>
                            <span className="text-[10px] text-slate-400 block mt-0.5">{l.student?.email}</span>
                            {l.student?.registrationNo && (
                              <span className="text-[9px] text-slate-500 font-mono block">{l.student.registrationNo}</span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-5">
                          <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase border ${
                            l.status === 'In' ? 'bg-emerald-50 border-emerald-200 text-emerald-600' :
                            l.status === 'Out' ? 'bg-indigo-50 border-indigo-200 text-indigo-600' :
                            'bg-rose-50 border-rose-200 text-rose-600'
                          }`}>
                            {l.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-slate-500 font-semibold">
                          {l.time} • {new Date(l.date).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                        </td>
                        <td className="py-3.5 px-5 text-slate-400 truncate max-w-xs">{l.remarks || 'No notes'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <div className="py-12 text-center text-slate-400">No scanner gate logs recorded.</div>
            )}
          </div>
        </div>
      </div>

      {/* Right Column: Scanner Simulator Card (Managers only) */}
      <div className="lg:col-span-1">
        {user.role !== 'student' ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
            <div>
              <h5 className="font-bold text-slate-800 text-base">Gate Scanner Simulator</h5>
              <p className="text-slate-400 text-xs mt-0.5">Input resident card registration no to scan logs</p>
            </div>

            <form onSubmit={handleSimulateScanSubmit} className="space-y-4">
              {/* Email field */}
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Student Email Address</label>
                <input 
                  type="email"
                  placeholder="e.g. student@university.edu" 
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  value={emailInput}
                  onChange={(e) => { setEmailInput(e.target.value); if (e.target.value) setRegInput(''); }}
                />
              </div>

              {/* OR Divider */}
              <div className="flex items-center gap-2">
                <div className="flex-1 h-px bg-slate-200" />
                <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">OR</span>
                <div className="flex-1 h-px bg-slate-200" />
              </div>

              {/* Registration number field */}
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Registration Card Number</label>
                <input 
                  type="text" 
                  placeholder="e.g. UOL-CS-2023-001" 
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 font-mono"
                  value={regInput}
                  onChange={(e) => { setRegInput(e.target.value); if (e.target.value) setEmailInput(''); }}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Direction Status</label>
                <select 
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 font-medium text-slate-700 cursor-pointer"
                  value={directionInput}
                  onChange={(e) => setDirectionInput(e.target.value)}
                >
                  <option value="In">Gate check-in (In)</option>
                  <option value="Out">Gate check-out (Out)</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Scanner Notes (Remarks)</label>
                <input 
                  type="text" 
                  placeholder="e.g. Arrived with heavy luggage" 
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  value={remarksInput}
                  onChange={(e) => setRemarksInput(e.target.value)}
                />
              </div>


              {/* Error alert */}
              {scanError && (
                <div className="bg-rose-50 border border-rose-200 text-rose-700 text-[10px] font-semibold p-2.5 rounded-xl">
                  {scanError}
                </div>
              )}

              <div className="bg-amber-50 border border-amber-100 p-3 rounded-xl text-[10px] text-amber-700 font-medium leading-relaxed">
                <strong>Curfew Alert Rules:</strong> Scanning check-in (In) entries past 10:00 PM will automatically tag the student's status as <span className="font-extrabold text-rose-600">LATE curfew</span> entry in active databases.
              </div>

              <button 
                type="submit" 
                className="w-full py-2.5 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-xs font-semibold shadow-md shadow-brand-600/10 transition-all font-bold"
              >
                Simulate Gateway Scan
              </button>
            </form>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm text-center text-slate-400">
            <Award className="w-8 h-8 text-slate-300 mx-auto mb-3" />
            <p className="text-xs leading-relaxed">Security gate scanning portal is active. Admins monitor checking logs dynamically.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Attendance;


