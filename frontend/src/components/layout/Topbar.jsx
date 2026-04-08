import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { LogOut, User } from 'lucide-react';
import { Button } from '../ui/Button';

export const Topbar = () => {
  const { user, logout } = useAuth();

  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 sticky top-0 z-10 w-full">
      <div className="flex items-center text-gray-800 font-semibold text-lg">
        Admin Dashboard
      </div>
      <div className="flex items-center space-x-4">
        <div className="flex items-center text-sm font-medium text-gray-600 bg-gray-100 px-3 py-1.5 rounded-full">
          <User className="w-4 h-4 mr-2" />
          {user?.email || 'admin@example.com'}
        </div>
        <Button variant="secondary" onClick={logout} className="p-2">
          <LogOut className="w-4 h-4" />
        </Button>
      </div>
    </header>
  );
};
