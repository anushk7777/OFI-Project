
import React from 'react';
import { ChartPieIcon, DocumentTextIcon, TruckIcon, CurrencyDollarIcon, HomeIcon } from './icons';

type View = 'overview' | 'orders' | 'fleet' | 'costs';

interface SidebarProps {
  activeView: View;
  setActiveView: (view: View) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeView, setActiveView }) => {
  const navItems = [
    { id: 'overview', label: 'Overview', icon: <HomeIcon /> },
    { id: 'orders', label: 'Orders Analysis', icon: <DocumentTextIcon /> },
    { id: 'fleet', label: 'Fleet & Routes', icon: <TruckIcon /> },
    { id: 'costs', label: 'Cost Breakdown', icon: <CurrencyDollarIcon /> },
  ] as const;

  return (
    <aside className="w-64 bg-white text-gray-800 flex flex-col shadow-lg">
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center space-x-3">
          <div className="bg-blue-600 p-2 rounded-lg">
            <ChartPieIcon className="h-6 w-6 text-white" />
          </div>
          <h1 className="text-xl font-bold text-gray-800">Logistics AI</h1>
        </div>
      </div>
      <nav className="flex-1 px-4 py-4">
        <ul>
          {navItems.map((item) => (
            <li key={item.id}>
              <button
                onClick={() => setActiveView(item.id)}
                className={`w-full flex items-center space-x-3 px-4 py-3 my-1 rounded-lg transition-all duration-200 ${
                  activeView === item.id
                    ? 'bg-blue-500 text-white shadow-md'
                    : 'text-gray-600 hover:bg-gray-200 hover:text-gray-800'
                }`}
              >
                {React.cloneElement(item.icon, { className: 'h-6 w-6' })}
                <span className="font-medium">{item.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
       <div className="p-6 border-t border-gray-200 text-center text-xs text-gray-500">
          <p>&copy; 2024 Logistics Dashboard</p>
          <p>Built with React & Tailwind CSS</p>
        </div>
    </aside>
  );
};

export default Sidebar;
