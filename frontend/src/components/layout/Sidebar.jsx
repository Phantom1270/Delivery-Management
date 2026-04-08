import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Users, PackageSearch, PackageOpen, Truck, Warehouse } from 'lucide-react';

export const Sidebar = () => {
  const navItems = [
    { to: '/dashboard', icon: <Home />, label: 'Overview' },
    { to: '/dashboard/customers', icon: <Users />, label: 'Customers' },
    { to: '/dashboard/products', icon: <PackageOpen />, label: 'Products & Vendors' },
    { to: '/dashboard/inventory', icon: <Warehouse />, label: 'Inventory' },
    { to: '/dashboard/orders', icon: <PackageSearch />, label: 'Orders' },
    { to: '/dashboard/shipments', icon: <Truck />, label: 'Shipments' },
  ];

  return (
    <aside className="w-64 bg-secondary text-slate-300 flex-shrink-0 min-h-screen flex flex-col">
      <div className="h-16 flex items-center justify-center border-b border-slate-700">
        <h1 className="text-white font-bold tracking-wider text-xl">DeliMon</h1>
      </div>
      <nav className="flex-1 py-6 flex flex-col gap-2 px-3">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/dashboard'}
            className={({ isActive }) =>
              `flex items-center px-3 py-2.5 rounded-md transition-colors ${
                isActive
                  ? 'bg-primary text-white font-medium'
                  : 'hover:bg-slate-700 hover:text-white'
              }`
            }
          >
            {React.cloneElement(item.icon, { className: 'w-5 h-5 mr-3' })}
            {item.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
};
