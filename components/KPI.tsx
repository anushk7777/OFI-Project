
import React from 'react';

interface KPIProps {
  title: string;
  value: string;
}

const KPI: React.FC<KPIProps> = ({ title, value }) => {
  return (
    <div className="bg-white p-6 rounded-lg shadow-md transition-transform transform hover:scale-105">
      <h4 className="text-sm font-medium text-gray-500 uppercase tracking-wider">{title}</h4>
      <p className="text-3xl font-bold text-gray-800 mt-2">{value}</p>
    </div>
  );
};

export default KPI;
