/**
 * ============================================================================
 * PORTAL ANALYTICS DASHBOARD VIEW (React)
 * ============================================================================
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Users, 
  Home, 
  DollarSign, 
  AlertCircle, 
  Home as HomeIcon,
  Plus,
  ArrowRight,
  TrendingUp,
  FileText,
  Bell,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  PieChart, 
  Pie, 
  Cell 
} from 'recharts';

// Import our pre-downloaded culinary & backdrop assets
import breakfastImg from '../assets/media/breakfast.jpg';
import lunchImg from '../assets/media/lunch.jpg';
import dinnerImg from '../assets/media/dinner.jpg';
import slide1Img from '../assets/media/slide1.jpg';
import slide2Img from '../assets/media/slide2.jpg';
import slide3Img from '../assets/media/slide3.jpg';

// Import our generated custom illustrations
import welcomeBannerImg from '../assets/media/welcome_banner.png';
import roomDetailsImg from '../assets/media/room_details.png';
import invoiceDuesImg from '../assets/media/invoice_dues.png';
import supportHelpImg from '../assets/media/support_help.png';

// Import modular complaints dashboard hub view directly
import Complaints from './Complaints';
import { useDashboardNav } from '../context/DashboardNavContext';

const DashboardNavButton = ({ onClick, label, variant = 'indigo' }) => {
  const styles = {
    indigo: 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200',
    emerald: 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200',
    amber: 'bg-amber-50 hover:bg-amber-100 text-amber-700 border-amber-200',
    rose: 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200',
  };
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={`w-full mt-3 py-2 border rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${styles[variant] || styles.indigo}`}
    >
      {label}
      <ArrowRight className="w-3.5 h-3.5" />
    </button>
  );
};

const Dashboard = () => {
  const { apiCall, user } = useAuth();
  const { navigateToSection } = useDashboardNav();

  const goTo = (tab, options) => navigateToSection(tab, options);
  
  // Today's Mess Menu Slideshow States
  const [mealIndex, setMealIndex] = useState(0); // 0 = Breakfast, 1 = Lunch, 2 = Dinner
  const [showWeeklyMenuModal, setShowWeeklyMenuModal] = useState(false);

  // Complaints direct tracker modal
  const [showComplaintsModal, setShowComplaintsModal] = useState(false);

  // Static weekly menu database populated with dishes and imported local images
  const weeklyMenu = {
    Monday: {
      breakfast: { dish: "Aloo Paratha & Yogurt", time: "07:30 AM - 09:30 AM", image: breakfastImg },
      lunch: { dish: "Chicken Biryani & Raita", time: "01:00 PM - 03:00 PM", image: lunchImg },
      dinner: { dish: "Daal Makhani & Roti", time: "08:00 PM - 10:00 PM", image: dinnerImg }
    },
    Tuesday: {
      breakfast: { dish: "Omelette, Toast & Chai", time: "07:30 AM - 09:30 AM", image: breakfastImg },
      lunch: { dish: "Aloo Gobhi & Tandoori Roti", time: "01:00 PM - 03:00 PM", image: lunchImg },
      dinner: { dish: "Chicken Karahi & Naan", time: "08:00 PM - 10:00 PM", image: dinnerImg }
    },
    Wednesday: {
      breakfast: { dish: "Halwa Puri & Chana", time: "07:30 AM - 09:30 AM", image: breakfastImg },
      lunch: { dish: "Vegetable Pulao & Salad", time: "01:00 PM - 03:00 PM", image: lunchImg },
      dinner: { dish: "Mutton Korma & Sheermal", time: "08:00 PM - 10:00 PM", image: dinnerImg }
    },
    Thursday: {
      breakfast: { dish: "French Toast & Milk", time: "07:30 AM - 09:30 AM", image: breakfastImg },
      lunch: { dish: "Chana Daal & Rice", time: "01:00 PM - 03:00 PM", image: lunchImg },
      dinner: { dish: "Chicken Haleem & Naan", time: "08:00 PM - 10:00 PM", image: dinnerImg }
    },
    Friday: {
      breakfast: { dish: "Fried Eggs, Bun & Tea", time: "07:30 AM - 09:30 AM", image: breakfastImg },
      lunch: { dish: "Kadhi Pakora & Steamed Rice", time: "01:00 PM - 03:00 PM", image: lunchImg },
      dinner: { dish: "Beef Pulao & Raita", time: "08:00 PM - 10:00 PM", image: dinnerImg }
    },
    Saturday: {
      breakfast: { dish: "Pancakes with Honey", time: "07:30 AM - 09:30 AM", image: breakfastImg },
      lunch: { dish: "Mix Vegetable Curry & Roti", time: "01:00 PM - 03:00 PM", image: lunchImg },
      dinner: { dish: "Chicken Tikka & Naan", time: "08:00 PM - 10:00 PM", image: dinnerImg }
    },
    Sunday: {
      breakfast: { dish: "Chana Puri & Suji Halwa", time: "07:30 AM - 09:30 AM", image: breakfastImg },
      lunch: { dish: "Chicken Korma & Roti", time: "01:00 PM - 03:00 PM", image: lunchImg },
      dinner: { dish: "Special Biryani & Cold Drink", time: "08:00 PM - 10:00 PM", image: dinnerImg }
    }
  };

  // Automatically cycle through meal options on the dashboard card
  useEffect(() => {
    const mealTimer = setInterval(() => {
      setMealIndex((prev) => (prev + 1) % 3);
    }, 6000);
    return () => clearInterval(mealTimer);
  }, []);

  const getMealStatus = (mealKey) => {
    const now = new Date();
    const hours = now.getHours();
    const minutes = now.getMinutes();
    const currentMinutes = hours * 60 + minutes;

    if (mealKey === 'breakfast') {
      const endMinutes = 9 * 60 + 30; // 09:30 AM
      const startMinutes = 7 * 60 + 30; // 07:30 AM
      if (currentMinutes >= startMinutes && currentMinutes < endMinutes) {
        const diff = endMinutes - currentMinutes;
        if (diff <= 30) {
          return { text: `Breakfast ends in ${diff}m!`, warning: true };
        }
        return { text: `Serving Now (${diff}m left)`, warning: false };
      }
      return { text: "Service Closed", warning: false };
    } else if (mealKey === 'lunch') {
      const endMinutes = 15 * 60; // 03:00 PM (15:00)
      const startMinutes = 13 * 60; // 01:00 PM (13:00)
      if (currentMinutes >= startMinutes && currentMinutes < endMinutes) {
        const diff = endMinutes - currentMinutes;
        if (diff <= 30) {
          return { text: `Lunch ending soon in ${diff}m!`, warning: true };
        }
        return { text: `Serving Now (${diff}m left)`, warning: false };
      }
      return { text: "Service Closed", warning: false };
    } else { // dinner
      const endMinutes = 22 * 60; // 10:00 PM (22:00)
      const startMinutes = 20 * 60; // 08:00 PM (20:00)
      if (currentMinutes >= startMinutes && currentMinutes < endMinutes) {
        const diff = endMinutes - currentMinutes;
        if (diff <= 30) {
          return { text: `Dinner ends soon in ${diff}m!`, warning: true };
        }
        return { text: `Serving Now (${diff}m left)`, warning: false };
      }
      return { text: "Service Closed", warning: false };
    }
  };

  const renderWeeklyMenuModal = () => {
    if (!showWeeklyMenuModal) return null;
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const currentDayName = daysOfWeek[new Date().getDay()];

    const isSlotTimeUp = (mealKey) => {
      const now = new Date();
      const hours = now.getHours();
      const minutes = now.getMinutes();
      const currentMinutes = hours * 60 + minutes;
      
      if (mealKey === 'breakfast') return currentMinutes >= 9 * 60 + 30; // after 9:30 AM
      if (mealKey === 'lunch') return currentMinutes >= 15 * 60; // after 3:00 PM (15:00)
      if (mealKey === 'dinner') return currentMinutes >= 22 * 60; // after 10:00 PM (22:00)
      return false;
    };
    
    return (
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-2xl max-w-3xl w-full max-h-[85vh] overflow-y-auto font-sans relative">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
            <div>
              <h3 className="font-bold text-slate-800 text-lg">Weekly Culinary Mess Menu</h3>
              <p className="text-slate-400 text-xs mt-0.5">Comprehensive menu schedule served throughout the week</p>
            </div>
            <button
              onClick={() => setShowWeeklyMenuModal(false)}
              className="text-red-600 hover:text-red-800 bg-red-50 hover:bg-red-100 rounded-xl px-4 py-2 border border-red-200 transition-all text-xs font-bold"
            >
              ✕ Close
            </button>
          </div>

          <div className="overflow-x-auto border border-slate-150 rounded-2xl">
            <table className="min-w-full divide-y divide-slate-150 text-left text-xs font-medium text-slate-600">
              <thead className="bg-slate-50 text-slate-450 uppercase tracking-widest text-[9px] font-extrabold">
                <tr>
                  <th className="px-4 py-3 border-r border-slate-150">Day</th>
                  <th className="px-4 py-3 border-r border-slate-150">Breakfast (07:30 - 09:30)</th>
                  <th className="px-4 py-3 border-r border-slate-150">Lunch (01:00 - 03:00)</th>
                  <th className="px-4 py-3">Dinner (08:00 - 10:00)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-150">
                {days.map((d) => {
                  const isToday = d === currentDayName;
                  return (
                    <tr 
                      key={d} 
                      className={`transition-all duration-300 ${
                        isToday 
                          ? 'bg-emerald-50 text-emerald-950 font-bold border-l-4 border-emerald-500 animate-pulse' 
                          : 'opacity-65 hover:opacity-100 hover:bg-slate-50/50'
                      }`}
                    >
                      <td className="px-4 py-4 border-r border-slate-150 font-bold flex items-center gap-1.5">
                        {d}
                        {isToday && <span className="text-[8px] bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded font-extrabold uppercase">Today</span>}
                      </td>
                      <td className={`px-4 py-4 border-r border-slate-150 font-medium ${isToday && isSlotTimeUp('breakfast') ? 'text-rose-600 bg-rose-50/40 font-bold' : ''}`}>
                        {weeklyMenu[d].breakfast.dish}
                        {isToday && isSlotTimeUp('breakfast') && <span className="text-[8px] bg-rose-50 text-rose-600 border border-rose-200 px-1 ml-1.5 rounded uppercase font-bold">Time Up</span>}
                      </td>
                      <td className={`px-4 py-4 border-r border-slate-150 font-medium ${isToday && isSlotTimeUp('lunch') ? 'text-rose-600 bg-rose-50/40 font-bold' : ''}`}>
                        {weeklyMenu[d].lunch.dish}
                        {isToday && isSlotTimeUp('lunch') && <span className="text-[8px] bg-rose-50 text-rose-600 border border-rose-200 px-1 ml-1.5 rounded uppercase font-bold">Time Up</span>}
                      </td>
                      <td className={`px-4 py-4 font-medium ${isToday && isSlotTimeUp('dinner') ? 'text-rose-600 bg-rose-50/40 font-bold' : ''}`}>
                        {weeklyMenu[d].dinner.dish}
                        {isToday && isSlotTimeUp('dinner') && <span className="text-[8px] bg-rose-50 text-rose-600 border border-rose-200 px-1 ml-1.5 rounded uppercase font-bold">Time Up</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  const renderComplaintsModal = () => {
    if (!showComplaintsModal) return null;
    return (
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto font-sans relative">
          <button
            onClick={() => setShowComplaintsModal(false)}
            className="absolute top-4 right-4 text-red-600 hover:text-red-800 bg-red-50 hover:bg-red-100 rounded-xl px-4 py-2 border border-red-200 transition-all text-xs font-bold z-55"
          >
            ✕ Close
          </button>
          <div className="mt-4">
            <Complaints />
          </div>
        </div>
      </div>
    );
  };



  const renderMessMenuCard = () => {
    const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const currentDay = daysOfWeek[new Date().getDay()];
    const todaysMenu = weeklyMenu[currentDay] || weeklyMenu['Monday'];
    
    const meals = [
      { key: 'breakfast', label: 'Breakfast Meal', data: todaysMenu.breakfast },
      { key: 'lunch', label: 'Lunch Meal', data: todaysMenu.lunch },
      { key: 'dinner', label: 'Dinner Meal', data: todaysMenu.dinner }
    ];

    const currentMeal = meals[mealIndex];
    const status = getMealStatus(currentMeal.key);
    const isClosed = status.text.toLowerCase().includes('closed');

    return (
      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition-all duration-155">
        <div>
          {/* Header */}
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
            <div>
              <span className="text-[9px] font-extrabold text-indigo-650 bg-indigo-50 border border-indigo-100 px-2.5 py-1 rounded-full uppercase tracking-wider">
                TODAY'S CULINARY
              </span>
              <h4 className="font-extrabold text-slate-800 text-sm mt-1">{currentMeal.label}</h4>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={(e) => { e.stopPropagation(); setMealIndex((prev) => (prev - 1 + 3) % 3); }}
                className="p-1 hover:bg-slate-105 border border-slate-150 rounded text-slate-550 transition-all"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); setMealIndex((prev) => (prev + 1) % 3); }}
                className="p-1 hover:bg-slate-105 border border-slate-150 rounded text-slate-550 transition-all"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Dish Image Frame */}
          <div className="relative h-28 w-full rounded-xl overflow-hidden shadow-inner border border-slate-150 mb-3 bg-slate-50">
            <img
              src={currentMeal.data.image}
              alt={currentMeal.data.dish}
              className="h-full w-full object-cover transition-all duration-300"
            />
            {status.warning ? (
              <span className="absolute top-2 right-2 bg-rose-600 text-white px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest animate-pulse flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-white animate-ping"></span>
                {status.text}
              </span>
            ) : (
              <span className={`absolute top-2 right-2 px-2 py-0.5 rounded text-[8px] font-extrabold uppercase tracking-widest ${
                isClosed 
                  ? 'bg-white text-rose-600 border border-slate-200 shadow-sm' 
                  : 'bg-black/60 text-emerald-400'
              }`}>
                {status.text}
              </span>
            )}
          </div>

          {/* Details */}
          <div>
            <h3 className="text-base font-extrabold text-slate-800 truncate leading-snug">{currentMeal.data.dish}</h3>
            <p className="text-[10px] text-slate-405 font-semibold mt-1">Timings: {currentMeal.data.time}</p>
          </div>
        </div>

        {/* Action Button */}
        <div>
          <button
            onClick={() => setShowWeeklyMenuModal(true)}
            className="w-full mt-4 py-2 bg-indigo-50 border border-indigo-150 text-indigo-700 text-xs font-bold rounded-xl hover:bg-indigo-100 transition-all"
          >
            View Weekly Menu
          </button>
        </div>
      </div>
    );
  };

  // States to hold analytics payloads
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  // States specific to Student dashboard layouts
  const [studentAlloc, setStudentAlloc] = useState(null);
  const [studentBills, setStudentBills] = useState([]);
  
  // Count of pending student applications for Admin dashboard
  const [pendingAppsCount, setPendingAppsCount] = useState(0);

  useEffect(() => {
    const fetchDashboardDetails = async () => {
      try {
        if (user.role !== 'student') {
          // 1. MANAGER VIEW: Load general analytical totals
          const res = await apiCall('/api/dashboard/stats');
          if (res.success) {
            setStats(res.data);
          }

          // Pending room allotment requests awaiting admin review
          const roomReqRes = await apiCall('/api/room-requests');
          if (roomReqRes.success) {
            const valid = (roomReqRes.data || []).filter(
              (r) => r && r.id != null && r.requestType
            );
            setPendingAppsCount(valid.filter((r) => r.status === 'pending').length);
          }
        } else {
          // 3. STUDENT VIEW: Fetch their specific allocation and invoices
          const allocRes = await apiCall('/api/allocations');
          const billsRes = await apiCall('/api/fees');
          if (allocRes.success) setStudentAlloc(allocRes.data[0] || null);
          if (billsRes.success) setStudentBills(billsRes.data);
        }
      } catch (err) {
        console.error('Error fetching dashboard stats:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardDetails();
  }, [user]);

  if (loading) {
    return (
      <div className="h-64 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  /**
   * ==========================================================================
   * RESIDENT STUDENT DASHBOARD RENDER LAYOUT
   * ==========================================================================
   */
  if (user.role === 'student') {
    // Find if the student has any outstanding unpaid bills
    const activeBill = studentBills.find(b => b.status === 'Pending' || b.status === 'Overdue');
    
    return (
      <div className="p-6 font-sans bg-slate-50 min-h-full">
        {/* Full-width single column dashboard cards layout */}
        <div className="space-y-6">
          
          {/* Welcome greeting banner */}
          <div className="text-white bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-md flex items-center justify-between overflow-hidden relative">
            <div className="max-w-xl z-10">
              <h1 className="text-3xl font-bold tracking-tight text-white">
                Welcome back, <span className="text-emerald-400 font-extrabold">{user.name}!</span>
              </h1>
              <p className="text-slate-400 mt-2 font-medium text-sm leading-relaxed">
                Manage your room, submit complaints or pay monthly bills.
              </p>
            </div>
            <div className="hidden md:block w-40 h-28 relative flex-shrink-0 z-10 mr-4">
              <img src={welcomeBannerImg} alt="Paradise welcome banner illustration" className="w-full h-full object-contain" />
            </div>
            {/* Decorative side backdrop glow */}
            <div className="absolute right-0 top-0 bottom-0 w-80 bg-gradient-to-l from-indigo-500/10 to-transparent z-0 pointer-events-none" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {/* Card 1: Active Bed Assignment details */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition-all duration-150">
              <div>
                <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
                  <span className="text-[10px] font-extrabold text-indigo-650 bg-indigo-50 px-2 py-0.5 rounded uppercase tracking-wider">ROOM DETAILS</span>
                  <HomeIcon className="w-4 h-4 text-slate-400" />
                </div>
                
                <div className="relative h-24 w-full rounded-xl overflow-hidden border border-slate-150 mb-3 bg-slate-55">
                  <img src={roomDetailsImg} alt="Dorm Room illustration" className="w-full h-full object-cover" />
                </div>

                {studentAlloc ? (
                  <div>
                    <h3 className="text-lg font-bold text-slate-800">Room {studentAlloc.room?.roomNumber}</h3>
                    <p className="text-slate-505 font-semibold text-xs mt-0.5">{studentAlloc.hostel?.name}</p>
                    
                    <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-2 gap-4">
                      <div>
                        <span className="text-[9px] font-bold text-slate-400 uppercase block">ASSIGNED BED</span>
                        <span className="font-bold text-slate-700 text-xs">{studentAlloc.bed?.bedNumber}</span>
                      </div>
                      <div>
                        <span className="text-[9px] font-bold text-slate-400 uppercase block">ROOM TYPE</span>
                        <span className="font-bold text-slate-700 text-xs">{studentAlloc.room?.roomType} ({studentAlloc.room?.washroomType})</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div>
                    <h3 className="text-sm font-bold text-slate-750">No active assignment</h3>
                    <p className="text-slate-400 text-[10px] mt-1 font-medium leading-relaxed">Your allocation application is pending admin approval.</p>
                  </div>
                )}
              </div>
              <DashboardNavButton
                onClick={() => goTo('roomRequests')}
                label={studentAlloc ? 'Request Room Change' : 'Apply for Room'}
                variant="indigo"
              />
            </div>

            {/* Card 2: Financial Invoice dues alerts */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition-all duration-150">
              <div>
                <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
                  <span className="text-[10px] font-extrabold text-slate-500 bg-slate-50 px-2 py-0.5 rounded uppercase tracking-wider">LATEST DUES</span>
                  <DollarSign className="w-4 h-4 text-slate-450" />
                </div>
                
                <div className="relative h-24 w-full rounded-xl overflow-hidden border border-slate-150 mb-3 bg-slate-55">
                  <img src={invoiceDuesImg} alt="Dues invoice status illustration" className="w-full h-full object-cover" />
                </div>

                {activeBill ? (
                  <div>
                    <h3 className="text-xl font-bold text-rose-600">Rs. {activeBill.totalAmount}</h3>
                    <p className="text-slate-500 font-semibold text-xs mt-0.5">{activeBill.month} Invoice</p>
                    <div className="mt-3 flex items-center gap-2">
                      <span className="px-2 py-0.5 bg-rose-50 border border-rose-200 text-rose-600 rounded text-[9px] font-bold uppercase animate-pulse">
                        {activeBill.status}
                      </span>
                      <span className="text-slate-400 text-[10px] font-medium">Due by: 10th of month</span>
                    </div>
                  </div>
                ) : (
                  <div>
                    <h3 className="text-lg font-bold text-emerald-600">All Paid</h3>
                    <p className="text-slate-400 text-[10px] mt-1 font-medium leading-relaxed font-sans">You do not have any pending fee challans.</p>
                  </div>
                )}
              </div>
              <DashboardNavButton
                onClick={() => goTo('fees')}
                label="View Dues & Billings"
                variant="rose"
              />
            </div>

            {/* Card 3: Today's Mess Menu Card */}
            {renderMessMenuCard()}

            {/* Card 4: Support shortcut portal banner - Integrated Complaints Modal Popup */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition-all duration-150 bg-gradient-to-br from-indigo-55/5 to-slate-55/5">
              <div>
                <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
                  <span className="text-[10px] font-extrabold text-indigo-650 bg-indigo-50 px-2 py-0.5 rounded uppercase tracking-wider">COMPLAINTS</span>
                  <AlertCircle className="w-4 h-4 text-indigo-650" />
                </div>
                
                <div className="relative h-24 w-full rounded-xl overflow-hidden border border-slate-150 mb-3 bg-slate-55">
                  <img src={supportHelpImg} alt="Technical support assistance graphic" className="w-full h-full object-cover" />
                </div>

                <div>
                  <h3 className="font-bold text-slate-800 text-sm">Have a room issue?</h3>
                  <p className="text-slate-550 text-[10px] mt-1 font-medium leading-relaxed">Submit Wi-Fi, electricity, plumbing, or cleaning complaints directly to technical staff.</p>
                  <div className="mt-3">
                    <button
                      onClick={() => setShowComplaintsModal(true)}
                      className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition-all shadow-md"
                    >
                      Track & Lodge Complaints
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>



        </div>
        {renderWeeklyMenuModal()}
        {renderComplaintsModal()}
      </div>
    );
  }

  /**
   * ==========================================================================
   * ADMIN MANAGER DASHBOARD RENDER LAYOUT (Analytical widgets & charts)
   * ==========================================================================
   */
  // Formulate data arrays for graph consumption
  const financeData = [
    { name: 'Paid Collections', amount: stats.finance.paid },
    { name: 'Unpaid Pending', amount: stats.finance.pending },
    { name: 'Overdue Fines', amount: stats.finance.overdue },
  ];

  const occupancyData = [
    { name: 'Occupied Beds', value: stats.beds.occupied, color: '#4f46e5' },
    { name: 'Empty Beds', value: stats.beds.available, color: '#10b981' },
  ];

  return (
    <div className="p-6 font-sans bg-slate-50 min-h-full">
      {/* Full-width manager content layout */}
      <div className="space-y-6">
        
        {/* Welcome greeting banner */}
        <div className="text-white bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-md flex items-center justify-between overflow-hidden relative">
          <div className="max-w-xl z-10">
            <h1 className="text-3xl font-bold tracking-tight text-white">
              Welcome back, <span className="text-emerald-400 font-extrabold">{user.name}!</span>
            </h1>
            <p className="text-slate-400 mt-2 font-medium text-sm leading-relaxed">
              Manage hostel occupancy, track administrative analytics, and broadcast official updates.
            </p>
          </div>
          <div className="hidden md:block w-40 h-28 relative flex-shrink-0 z-10 mr-4">
            <img src={welcomeBannerImg} alt="Paradise welcome illustration" className="w-full h-full object-contain" />
          </div>
          {/* Decorative background glow */}
          <div className="absolute right-0 top-0 bottom-0 w-80 bg-gradient-to-l from-indigo-500/10 to-transparent z-0 pointer-events-none" />
        </div>

        {/* 5 WIDGET CARDS ROW */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          {/* Widget 1: Total residents */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between hover:shadow-md transition-all">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Residents</span>
                <h3 className="text-2xl font-extrabold text-slate-800 mt-2">{stats.students.total}</h3>
              </div>
              <div className="p-2.5 bg-indigo-50 rounded-xl text-indigo-600">
                <Users className="w-5 h-5" />
              </div>
            </div>
            <DashboardNavButton
              onClick={() => goTo('students')}
              label="Manage Hostelites"
              variant="indigo"
            />
          </div>

          {/* Widget 2: Available rooms */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between hover:shadow-md transition-all">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Available Rooms</span>
                <h3 className="text-2xl font-extrabold text-emerald-600 mt-2">{stats.rooms.available}</h3>
                <span className="text-[10px] text-slate-400 font-semibold block mt-0.5">Out of {stats.rooms.total} rooms</span>
              </div>
              <div className="p-2.5 bg-emerald-50/70 rounded-xl text-emerald-600">
                <HomeIcon className="w-5 h-5" />
              </div>
            </div>
            <DashboardNavButton
              onClick={() => goTo('rooms')}
              label="Open Room & Bed Map"
              variant="emerald"
            />
          </div>

          {/* Widget 3: Pending room requests */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between hover:shadow-md transition-all">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Pending Applications</span>
                <h3 className={`text-2xl font-extrabold mt-2 ${pendingAppsCount > 0 ? 'text-amber-500' : 'text-slate-800'}`}>{pendingAppsCount}</h3>
                <span className="text-[10px] text-slate-400 font-semibold block mt-0.5">Requests awaiting review</span>
              </div>
              <div className="p-2.5 bg-amber-50/70 rounded-xl text-amber-500">
                <TrendingUp className="w-5 h-5" />
              </div>
            </div>
            <DashboardNavButton
              onClick={() => goTo('roomRequests', { roomRequestFilter: 'pending' })}
              label="Review Room Requests"
              variant="amber"
            />
          </div>

          {/* Widget 4: Unpaid dues */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between hover:shadow-md transition-all">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Unpaid Rent Dues</span>
                <h3 className="text-2xl font-extrabold text-rose-500 mt-2">Rs. {stats.finance.pending}</h3>
                <span className="text-[10px] text-emerald-500 font-semibold block mt-0.5">Rs. {stats.finance.paid} collected</span>
              </div>
              <div className="p-2.5 bg-rose-50/70 rounded-xl text-rose-500">
                <DollarSign className="w-5 h-5" />
              </div>
            </div>
            <DashboardNavButton
              onClick={() => goTo('fees')}
              label="Open Dues & Billings"
              variant="rose"
            />
          </div>

          {/* Widget 5: Complaint overview */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between hover:shadow-md transition-all">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Open Tickets</span>
                <h3 className="text-2xl font-extrabold text-amber-500 mt-2">{stats.complaints.pending}</h3>
                <span className="text-[10px] text-slate-400 font-semibold block mt-0.5">Out of {stats.complaints.total} tickets</span>
              </div>
              <div className="p-2.5 bg-amber-50/70 rounded-xl text-amber-500">
                <AlertCircle className="w-5 h-5" />
              </div>
            </div>
            <DashboardNavButton
              onClick={() => setShowComplaintsModal(true)}
              label="Manage Complaints"
              variant="amber"
            />
          </div>
        </div>


        {/* GRAPHS AND CHART VISUALIZATIONS */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* PieChart Occupancy distribution */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm flex flex-col justify-between col-span-1 hover:shadow-md transition-all">
            <div>
              <h4 className="font-bold text-slate-800 text-base">Bed Allocation Status</h4>
              <p className="text-slate-400 text-xs font-medium mt-0.5">Dynamic visual layout mapping of all hostel beds</p>
            </div>
            <div className="h-56 flex items-center justify-center relative my-4">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={occupancyData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={75}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {occupancyData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute flex flex-col items-center">
                <span className="text-2xl font-extrabold text-slate-800">{stats.beds.occupancyPercentage}%</span>
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Occupied</span>
              </div>
            </div>
            <div className="flex justify-center gap-4 text-[10px] font-bold uppercase pt-4 border-t border-slate-100 text-slate-505">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-600"></span>
                <span>Filled ({stats.beds.occupied})</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                <span>Empty ({stats.beds.available})</span>
              </div>
            </div>
          </div>

          {/* BarChart Rent aggregates */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm col-span-2 flex flex-col justify-between hover:shadow-md transition-all">
            <div>
              <h4 className="font-bold text-slate-800 text-base">Invoicing Ledger Summary</h4>
              <p className="text-slate-400 text-xs font-medium mt-0.5">Total payment aggregates registered in database</p>
            </div>
            <div className="h-56 mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={financeData}>
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} />
                  <Tooltip cursor={{ fill: 'transparent' }} />
                  <Bar dataKey="amount" radius={[6, 6, 0, 0]}>
                    <Cell fill="#10b981" />
                    <Cell fill="#f59e0b" />
                    <Cell fill="#ef4444" />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-slate-400">
              <span>Aggregating active invoicing logs</span>
              <span className="text-slate-700 font-bold">Total Expected: Rs. {stats.finance.expectedTotal}</span>
            </div>
          </div>
        </div>

        {/* RECENT COMPLAINTS, PAYMENTS FEEDS & MESS MENU */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Complaints Feed */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all">
            <h4 className="font-bold text-slate-800 text-base mb-4 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-indigo-650" />
              <span>Recent Maintenance Complaints</span>
            </h4>
            <div className="space-y-3">
              {stats.feed.complaints.length > 0 ? (
                stats.feed.complaints.map((c) => (
                  <div key={c._id} className="p-3 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between text-xs hover:border-slate-205 transition-all">
                    <div>
                      <h5 className="font-semibold text-slate-800 truncate max-w-xs">{c.title}</h5>
                      <p className="text-[10px] text-slate-400 mt-0.5">By {c.student?.name} • Category: {c.type}</p>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-[8px] font-bold uppercase border ${
                      c.status === 'Open' ? 'bg-red-50 border-red-200 text-red-600' :
                      c.status === 'In Progress' ? 'bg-yellow-50 border-yellow-200 text-yellow-600' :
                      'bg-green-50 border-green-200 text-green-600'
                    }`}>
                      {c.status}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-slate-405 text-xs py-4 text-center">No complaints submitted recently.</p>
              )}
            </div>
          </div>

          {/* Payments Feed */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all">
            <h4 className="font-bold text-slate-800 text-base mb-4 flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-650" />
              <span>Recent Invoicing Activity</span>
            </h4>
            <div className="space-y-3">
              {stats.feed.payments.length > 0 ? (
                stats.feed.payments.map((f) => (
                  <div key={f._id} className="p-3 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between text-xs hover:border-slate-205 transition-all">
                    <div>
                      <h5 className="font-semibold text-slate-800">Rs. {f.totalAmount}</h5>
                      <p className="text-[10px] text-slate-400 mt-0.5">Student: {f.student?.name} • {f.month}</p>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-[8px] font-bold uppercase border ${
                      f.status === 'Paid' ? 'bg-emerald-50 border-emerald-200 text-emerald-600' :
                      f.status === 'Pending' ? 'bg-yellow-50 border-yellow-200 text-yellow-600' :
                      'bg-rose-50 border-rose-200 text-rose-600'
                    }`}>
                      {f.status}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-slate-405 text-xs py-4 text-center">No payment challans processed recently.</p>
              )}
            </div>
          </div>

          {/* Today's Mess Menu Card for Managers */}
          {renderMessMenuCard()}
        </div>



      </div>
      {renderWeeklyMenuModal()}
      {renderComplaintsModal()}
    </div>
  );
};

export default Dashboard;

