import React, { createContext, useContext, useCallback, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

const TAB_TO_PATH = {
  dashboard: '',
  students: 'students',
  fees: 'fees',
  attendance: 'attendance',
  staff: 'staff',
  resets: 'resets',
  roomRequests: 'room-requests',
  profile: 'profile',
  mess: 'mess',
};

const PATH_TO_TAB = Object.fromEntries(
  Object.entries(TAB_TO_PATH).map(([tab, path]) => [path || 'index', tab])
);

const DashboardNavContext = createContext(null);

export const getTabFromPathname = (pathname) => {
  const segment = pathname.replace(/^\/dashboard\/?/, '').split('/')[0] || 'index';
  return PATH_TO_TAB[segment] || 'dashboard';
};

export const DashboardNavProvider = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [refreshKeys, setRefreshKeys] = useState({});

  const navigateToSection = useCallback(
    (tab, options = {}) => {
      const segment = TAB_TO_PATH[tab] ?? '';
      const path = segment ? `/dashboard/${segment}` : '/dashboard';
      const search = options.roomRequestFilter
        ? `?filter=${encodeURIComponent(options.roomRequestFilter)}`
        : '';
      navigate(`${path}${search}`, { replace: false });
    },
    [navigate]
  );

  const refreshCurrentPage = useCallback(() => {
    const key = location.pathname;
    setRefreshKeys((prev) => ({ ...prev, [key]: (prev[key] || 0) + 1 }));
  }, [location.pathname]);

  const outletKey = `${location.pathname}-${refreshKeys[location.pathname] || 0}`;

  return (
    <DashboardNavContext.Provider
      value={{ navigateToSection, refreshCurrentPage, outletKey }}
    >
      {children}
    </DashboardNavContext.Provider>
  );
};

export const useDashboardNav = () => {
  const ctx = useContext(DashboardNavContext);
  if (!ctx) {
    throw new Error('useDashboardNav must be used within DashboardNavProvider');
  }
  return ctx;
};
