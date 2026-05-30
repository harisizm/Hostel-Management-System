import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Dashboard from '../views/Dashboard';
import ManageHostelites from '../views/ManageHostelites';
import DuesBillings from '../views/DuesBillings';
import Attendance from '../views/Attendance';
import HostelHelp from '../views/HostelHelp';
import ManageAccounts from '../views/ManageAccounts';
import RoomRequest from '../views/RoomRequest';
import RoomAllotmentRequests from '../views/RoomAllotmentRequests';
import MessMenu from '../views/MessMenu';
import ProfileSettings from '../views/ProfileSettings';

const DashboardRoutes = () => {
  const { user } = useAuth();
  const isManager = user?.role === 'manager';

  return (
    <Routes>
      <Route index element={<Dashboard />} />
      {isManager && <Route path="students" element={<ManageHostelites />} />}
      <Route path="fees" element={<DuesBillings />} />
      <Route path="attendance" element={<Attendance />} />
      <Route path="staff" element={<HostelHelp />} />
      <Route path="mess" element={<MessMenu />} />
      {isManager && <Route path="resets" element={<ManageAccounts />} />}
      <Route
        path="room-requests"
        element={isManager ? <RoomAllotmentRequests /> : <RoomRequest />}
      />
      <Route path="profile" element={<ProfileSettings />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};

export default DashboardRoutes;
