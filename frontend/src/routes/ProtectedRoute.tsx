import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types';

export function ProtectedRoute({ allowedRoles }: { allowedRoles?: UserRole[] }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F8FC] flex items-center justify-center p-6">
        <div className="space-y-3 w-full max-w-sm">
          <div className="h-3 w-1/2 rounded bg-[#E3EAF3] animate-pulse mx-auto" />
          <div className="h-24 rounded-xl bg-white border border-[#E3EAF3] animate-pulse" />
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}

export function AdminRoute() {
  const { user, loading, isContentEditor } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F8FC] flex items-center justify-center p-6">
        <div className="space-y-3 w-full max-w-sm">
          <div className="h-3 w-1/2 rounded bg-[#E3EAF3] animate-pulse mx-auto" />
          <div className="h-24 rounded-xl bg-white border border-[#E3EAF3] animate-pulse" />
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (!isContentEditor) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}

/** Pages that only full administrators may open (members, roles, messages, attendance...). */
export function AdminOnlyRoute() {
  const { isAdmin } = useAuth();
  if (!isAdmin) {
    return <Navigate to="/dashboard/admin/events" replace />;
  }
  return <Outlet />;
}
