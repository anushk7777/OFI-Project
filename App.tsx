
import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';

type View = 'overview' | 'orders' | 'fleet' | 'costs';

const App: React.FC = () => {
  const [activeView, setActiveView] = useState<View>('overview');

  return (
    <div className="flex h-screen bg-gray-100 font-sans">
      <Sidebar activeView={activeView} setActiveView={setActiveView} />
      <main className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8">
        <Dashboard activeView={activeView} />
      </main>
    </div>
  );
};

export default App;
