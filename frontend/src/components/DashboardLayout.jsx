/**
 * ============================================================================
 * WORKSPACE LAYOUT & SIDEBAR NAVIGATION PANEL (React)
 * ============================================================================
 */

import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  DashboardNavProvider,
  getTabFromPathname,
  useDashboardNav,
} from '../context/DashboardNavContext';
import {
  LayoutDashboard,
  Users,
  Home,
  FileText,
  UserCheck,
  Briefcase,
  LogOut,
  ShieldAlert,
  Bell,
  ClipboardList,
  Plus,
  X,
  Utensils
} from 'lucide-react';

import DashboardRoutes from './DashboardRoutes';

const TAB_TO_PATH = {
  dashboard: '/dashboard',
  students: '/dashboard/students',
  rooms: '/dashboard/rooms',
  fees: '/dashboard/fees',
  attendance: '/dashboard/attendance',
  staff: '/dashboard/staff',
  resets: '/dashboard/resets',
  roomRequests: '/dashboard/room-requests',
  profile: '/dashboard/profile',
  mess: '/dashboard/mess',
};

const DashboardLayoutInner = () => {
  const { user, logout, loading, apiCall } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const { outletKey } = useDashboardNav();

  const activeTab = getTabFromPathname(location.pathname);

  const [time, setTime] = useState(new Date());
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotificationsDropdown, setShowNotificationsDropdown] = useState(false);

  // States for Sidebar "Circulate Notice"
  const [showAddNoticeModal, setShowAddNoticeModal] = useState(false);
  const [noticeFormData, setNoticeFormData] = useState({ title: '', content: '', targetRole: 'all' });

  const prevNotifsRef = useRef([]);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let intervalId;
    const fetchHeaderNotifications = async (isPoll = false) => {
      try {
        const res = await apiCall('/api/announcements');
        if (res.success) {
          const fetchedNotifs = res.data || [];
          setNotifications(fetchedNotifs);
          
          const readIds = JSON.parse(localStorage.getItem('read_notification_ids') || '[]');
          setUnreadCount(fetchedNotifs.filter((n) => !readIds.includes(n.id || n._id)).length);

          if (isPoll && user?.role === 'student' && prevNotifsRef.current.length > 0) {
            const oldIds = prevNotifsRef.current.map(n => n.id || n._id);
            const brandNew = fetchedNotifs.filter(n => !oldIds.includes(n.id || n._id));
            if (brandNew.length > 0) {
              brandNew.forEach(notice => {
                showToast(`📢 New Notice: ${notice.title}`, 'info');
              });
            }
          }
          prevNotifsRef.current = fetchedNotifs;
        }
      } catch (err) {
        console.error('Error loading header announcements:', err);
      }
    };

    if (user) {
      fetchHeaderNotifications(false);
      intervalId = setInterval(() => {
        fetchHeaderNotifications(true);
      }, 5000);
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [user, location.pathname]);

  useEffect(() => {
    if (!loading && !user) {
      navigate('/login');
    }
  }, [user, loading, navigate]);

  const handleBellClick = () => {
    setShowNotificationsDropdown(!showNotificationsDropdown);
    setUnreadCount(0);
  };

  const handleMarkAllAsRead = () => {
    const allIds = notifications.map((n) => n.id || n._id);
    localStorage.setItem('read_notification_ids', JSON.stringify(allIds));
    setUnreadCount(0);
    setShowNotificationsDropdown(false);
  };

  const handlePostNoticeSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await apiCall('/api/announcements', {
        method: 'POST',
        body: JSON.stringify(noticeFormData)
      });
      if (res.success) {
        setShowAddNoticeModal(false);
        showToast('Notice broadcasted successfully', 'success');
        setNoticeFormData({ title: '', content: '', targetRole: 'all' });
        // Trigger local fetch so it reflects instantly for managers
        const updated = await apiCall('/api/announcements');
        if (updated.success) setNotifications(updated.data || []);
      }
    } catch (err) {
      showToast(err.message || 'Failed to post notice', 'error');
    }
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-brand-500"></div>
      </div>
    );
  }

  const isManager = user?.role === 'manager';

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['manager', 'student'] },
    { id: 'students', label: 'Manage Hostelites', icon: Users, roles: ['manager'] },
    { id: 'fees', label: 'Dues & Billings', icon: FileText, roles: ['manager', 'student'] },
    { id: 'attendance', label: isManager ? 'Manage Attendance' : 'My Attendance', icon: UserCheck, roles: ['manager', 'student'] },
    { id: 'staff', label: isManager ? 'Hostel Staff' : 'Find Hostel Help', icon: Briefcase, roles: ['manager', 'student'] },
    { id: 'mess', label: 'Mess Menu', icon: Utensils, roles: ['manager', 'student'] },
    { id: 'resets', label: 'Manage Accounts', icon: ShieldAlert, roles: ['manager'] },
    { id: 'roomRequests', label: 'Room Request', icon: ClipboardList, roles: ['manager', 'student'] },
  ];

  const allowedMenu = menuItems.filter((item) => item.roles.includes(user.role));

  const goToTab = (tabId) => {
    const path = TAB_TO_PATH[tabId] || '/dashboard';
    navigate(path);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className={`min-h-screen flex ${isManager ? 'bg-slate-105 text-slate-900' : 'bg-slate-50 text-slate-800'}`}>
      <aside className={`w-64 ${isManager ? 'bg-zinc-950 border-r border-zinc-800/80 shadow-2xl' : 'bg-slate-900 shadow-xl'} text-white flex-shrink-0 flex flex-col justify-between`}>
        <div className="flex flex-col h-full overflow-y-auto">
          <div className={`p-6 border-b ${isManager ? 'border-zinc-900' : 'border-slate-800'} flex items-center gap-3`}>
            <div className={`p-2 ${isManager ? 'bg-rose-600' : 'bg-brand-600'} rounded-lg`}>
              <Home className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className={`text-[11px] ${isManager ? 'text-rose-400' : 'text-brand-400'} font-extrabold tracking-wider uppercase block`}>
                Hostel Management
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => goToTab('profile')}
            className={`w-full p-5 border-b text-left transition-colors ${isManager ? 'border-zinc-900 bg-black/30 hover:bg-zinc-900/80' : 'border-slate-800 bg-slate-950/40 hover:bg-slate-900/80'}`}
          >
            <div className="flex items-center gap-3">
              {user.profileImage ? (
                <img
                  src={user.profileImage}
                  alt={user.name}
                  className="w-10 h-10 rounded-full flex-shrink-0 object-cover border border-white/20"
                />
              ) : (
                <div className={`w-10 h-10 rounded-full flex-shrink-0 ${isManager ? 'bg-rose-600 border-rose-400/30' : 'bg-brand-600 border-brand-400/30'} flex items-center justify-center font-bold text-white uppercase border`}>
                  {user.name.charAt(0)}
                </div>
              )}
              <div className="overflow-hidden min-w-0 flex-1">
                <h4 className="font-semibold text-sm truncate hover:underline">{user.name}</h4>
                <span className={`text-[10px] text-slate-400 font-semibold uppercase tracking-wider ${isManager ? 'bg-zinc-900 border-zinc-800' : 'bg-slate-800 border-slate-700'} px-1.5 py-0.5 rounded border inline-block mt-0.5`}>
                  {isManager ? 'Admin' : 'Student'}
                </span>
                {user.email && (
                  <p className="text-[10px] text-slate-500 truncate mt-1 font-medium" title={user.email}>
                    {user.email}
                  </p>
                )}
                {!isManager && user.registrationNo && (
                  <p className="text-[10px] text-slate-600 font-bold tracking-wide mt-0.5 font-mono truncate">
                    {user.registrationNo}
                  </p>
                )}
              </div>
            </div>
            <p className="text-[10px] text-slate-500 mt-2 font-medium">View profile settings →</p>
          </button>

          <nav className="p-4 space-y-1 flex-1">
            {allowedMenu.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => goToTab(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-150 ${isActive
                    ? (isManager ? 'bg-rose-600 text-white shadow-md shadow-rose-600/10' : 'bg-brand-600 text-white shadow-md')
                    : (isManager ? 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200')
                    }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : (isManager ? 'text-zinc-500' : 'text-slate-400')}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}

            {isManager && (
              <button
                type="button"
                onClick={() => setShowAddNoticeModal(true)}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-150 text-rose-400 hover:bg-rose-500/10 mt-2 border border-rose-500/20 bg-rose-500/5 hover:text-rose-350"
              >
                <Plus className="w-4 h-4 text-rose-400" />
                <span>Circulate Notice</span>
              </button>
            )}

            <div className="pt-4 border-t border-slate-800/60 mt-4">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-rose-400 hover:bg-rose-500/10 transition-all"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </nav>
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto h-screen">
        <header className="h-16 bg-white border-b border-slate-200 px-8 flex items-center justify-between flex-shrink-0 relative">
          <div className="flex items-center">
            <button
              type="button"
              onClick={() => goToTab('dashboard')}
              className="text-lg md:text-xl lg:text-2xl font-black tracking-[0.15em] bg-gradient-to-r from-slate-950 via-slate-800 to-indigo-950 bg-clip-text text-transparent hover:scale-105 transition-all duration-300 cursor-pointer select-none drop-shadow-[0_1.5px_4px_rgba(30,58,138,0.2)] uppercase"
            >
              paradise hostel
            </button>
          </div>

          <div className="hidden lg:block w-8"></div>

          <div className="flex items-center gap-4">
            {!isManager && (
              <div className="relative">
                <button
                  type="button"
                  onClick={handleBellClick}
                  className="p-2 text-slate-450 hover:text-slate-700 hover:bg-slate-50 border border-slate-100 rounded-xl transition-all relative"
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-rose-600 text-[11px] font-black text-white ring-2 ring-white animate-pulse shadow-[0_0_10px_rgba(220,38,38,0.75)]">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {showNotificationsDropdown && (
                  <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-250 rounded-2xl shadow-xl z-50 overflow-hidden font-sans">
                    <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                      <span className="font-bold text-slate-800 text-sm">Notifications</span>
                      <button
                        type="button"
                        onClick={handleMarkAllAsRead}
                        className="text-[10px] font-bold text-indigo-650 hover:text-indigo-850 hover:underline"
                      >
                        Mark as read
                      </button>
                    </div>
                    <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                      {notifications.length > 0 ? (
                        notifications.map((notice) => {
                          const isUnread = !JSON.parse(localStorage.getItem('read_notification_ids') || '[]').includes(notice.id || notice._id);
                          return (
                            <div key={notice.id || notice._id} className={`p-4 hover:bg-slate-50 transition-all ${isUnread ? 'bg-indigo-50/20' : ''}`}>
                              <div className="flex items-center justify-between text-[8px] font-bold uppercase text-slate-400 mb-1">
                                <span className="text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded">
                                  {notice.targetRole === 'all' ? 'All Residents' : notice.targetRole === 'student' ? 'Students Only' : 'Admins Only'}
                                </span>
                                <span>{new Date(notice.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}</span>
                              </div>
                              <h4 className="text-xs font-bold text-slate-800 leading-snug">{notice.title}</h4>
                              <p className="text-slate-505 text-[10px] leading-relaxed mt-0.5">{notice.content}</p>
                            </div>
                          );
                        })
                      ) : (
                        <div className="p-6 text-center text-slate-455 text-xs">No recent notifications</div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className={`flex items-center gap-3 bg-slate-900 text-slate-100 px-4 py-2 rounded-xl border border-slate-800 shadow-lg ${isManager ? 'shadow-rose-500/5' : 'shadow-emerald-500/5'}`}>
              <div className="relative flex h-2 w-2">
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${isManager ? 'bg-rose-450' : 'bg-emerald-450'} opacity-75`}></span>
                <span className={`relative inline-flex rounded-full h-2 w-2 ${isManager ? 'bg-rose-500' : 'bg-emerald-500'}`}></span>
              </div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">DHA RAHBAR, Phase 2</span>
              <span className="text-slate-700">|</span>
              <span className={`font-mono text-xs font-black tracking-widest ${isManager ? 'text-rose-400 drop-shadow-[0_0_6px_rgba(244,63,94,0.5)]' : 'text-emerald-400 drop-shadow-[0_0_6px_rgba(16,185,129,0.5)]'} animate-pulse`}>
                {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })}
              </span>
            </div>
          </div>
        </header>

        <div className="flex-1 p-8" key={outletKey}>
          <DashboardRoutes />
        </div>
      </main>

      {/* POST NOTICE MODAL */}
      {showAddNoticeModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 relative">
            <button 
              onClick={() => setShowAddNoticeModal(false)}
              className="absolute top-4 right-4 text-red-400 hover:text-red-650 transition-colors animate-pulse"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-slate-850 mb-4 flex items-center gap-2">
              <span>📢</span>
              <span>Post Official Notice</span>
            </h3>
            
            <form onSubmit={handlePostNoticeSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Notice Title</label>
                <input type="text" required placeholder="e.g. Hostel Inspection Timings" className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 text-slate-850"
                  value={noticeFormData.title} onChange={(e) => setNoticeFormData({...noticeFormData, title: e.target.value})} />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Content Details</label>
                <textarea required placeholder="Notification text details..." className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 h-28 text-slate-850"
                  value={noticeFormData.content} onChange={(e) => setNoticeFormData({...noticeFormData, content: e.target.value})} />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Target Audience Group</label>
                <select className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 font-medium text-slate-700 cursor-pointer"
                  value={noticeFormData.targetRole} onChange={(e) => setNoticeFormData({...noticeFormData, targetRole: e.target.value})}>
                  <option value="all">Broadcasting (All)</option>
                  <option value="student">Students only</option>
                  <option value="manager">Managers only</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setShowAddNoticeModal(false)} className="px-4 py-2 border border-red-200 bg-red-50 text-red-650 rounded-xl text-xs font-semibold hover:bg-red-650 hover:text-white transition-all">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-rose-600 text-white rounded-xl text-xs font-bold hover:bg-rose-500 transition-all shadow-md shadow-rose-600/10">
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

const DashboardLayout = () => (
  <DashboardNavProvider>
    <DashboardLayoutInner />
  </DashboardNavProvider>
);

export default DashboardLayout;
