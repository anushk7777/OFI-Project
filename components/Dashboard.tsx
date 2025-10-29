import React, { useMemo, useState } from 'react';
import { getMergedLogisticsData } from '../services/mockDataService';
import { MergedData, CostBreakdown } from '../types';
import KPI from './KPI';
import { DownloadIcon, FilterIcon, RefreshIcon, SparklesIcon } from './icons';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, Sector } from 'recharts';
import { GoogleGenAI } from '@google/genai';
import AIInsights from './AIInsights';

type View = 'overview' | 'orders' | 'fleet' | 'costs';

interface DashboardProps {
  activeView: View;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

const renderActiveShape = (props: any) => {
  const RADIAN = Math.PI / 180;
  const { cx, cy, midAngle, innerRadius, outerRadius, startAngle, endAngle, fill, payload, percent, value } = props;
  const sin = Math.sin(-RADIAN * midAngle);
  const cos = Math.cos(-RADIAN * midAngle);
  const sx = cx + (outerRadius + 10) * cos;
  const sy = cy + (outerRadius + 10) * sin;
  const mx = cx + (outerRadius + 30) * cos;
  const my = cy + (outerRadius + 30) * sin;
  const ex = mx + (cos >= 0 ? 1 : -1) * 22;
  const ey = my;
  const textAnchor = cos >= 0 ? 'start' : 'end';

  return (
    <g>
      <text x={cx} y={cy} dy={8} textAnchor="middle" fill={fill}>
        {payload.name}
      </text>
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius}
        outerRadius={outerRadius}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
      />
      <Sector
        cx={cx}
        cy={cy}
        startAngle={startAngle}
        endAngle={endAngle}
        innerRadius={outerRadius + 6}
        outerRadius={outerRadius + 10}
        fill={fill}
      />
      <path d={`M${sx},${sy}L${mx},${my}L${ex},${ey}`} stroke={fill} fill="none" />
      <circle cx={ex} cy={ey} r={2} fill={fill} stroke="none" />
      <text x={ex + (cos >= 0 ? 1 : -1) * 12} y={ey} textAnchor={textAnchor} fill="#333">{`$${value.toFixed(2)}`}</text>
      <text x={ex + (cos >= 0 ? 1 : -1) * 12} y={ey} dy={18} textAnchor={textAnchor} fill="#999">
        {`(Rate ${(percent * 100).toFixed(2)}%)`}
      </text>
    </g>
  );
};

const Dashboard: React.FC<DashboardProps> = ({ activeView }) => {
  const allData = useMemo(() => getMergedLogisticsData(), []);
  const [filteredData, setFilteredData] = useState<MergedData[]>(allData);
  const [priorityFilter, setPriorityFilter] = useState<string>('All');
  const [carrierFilter, setCarrierFilter] = useState<string>('All');
  const [pieActiveIndex, setPieActiveIndex] = useState(0);

  // AI Insights State
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiInsights, setAiInsights] = useState<string>('');
  const [aiError, setAiError] = useState<string | null>(null);

  const onPieEnter = (_: any, index: number) => {
    setPieActiveIndex(index);
  };

  // Memoized calculations
  const kpis = useMemo(() => {
    const totalOrders = filteredData.length;
    const onTimeDeliveries = filteredData.filter(d => d.delivery.deliveryStatus === 'On-Time' || d.delivery.deliveryStatus === 'Early').length;
    const deliverySuccessRate = totalOrders > 0 ? (onTimeDeliveries / totalOrders) * 100 : 0;
    const totalCost = filteredData.reduce((acc, d) => acc + d.delivery.deliveryCost, 0);
    const avgCost = totalOrders > 0 ? totalCost / totalOrders : 0;
    const totalCO2 = filteredData.reduce((acc, d) => acc + d.route.distance * d.route.fuelUse, 0) / 1000; // in Tonnes
    return {
      totalOrders: totalOrders.toLocaleString(),
      deliverySuccessRate: `${deliverySuccessRate.toFixed(1)}%`,
      avgCost: `$${avgCost.toFixed(2)}`,
      totalCO2: `${totalCO2.toFixed(2)} T`,
    };
  }, [filteredData]);

  const monthlyData = useMemo(() => {
    const dataByMonth: { [key: string]: { totalCost: number, totalOrders: number, totalDistance: number }} = {};
    filteredData.forEach(d => {
        const month = d.date.toLocaleString('default', { month: 'short', year: '2-digit' });
        if (!dataByMonth[month]) {
            dataByMonth[month] = { totalCost: 0, totalOrders: 0, totalDistance: 0 };
        }
        dataByMonth[month].totalCost += d.delivery.deliveryCost;
        dataByMonth[month].totalOrders += 1;
        dataByMonth[month].totalDistance += d.route.distance;
    });

    const getSortableDate = (monthStr: string) => {
        const [month, year] = monthStr.split(' ');
        return new Date(`${month} 1, 20${year}`);
    };

    const sortedMonths = Object.keys(dataByMonth).sort((a, b) => getSortableDate(a).getTime() - getSortableDate(b).getTime());
    
    return sortedMonths.map(month => ({
        name: month,
        totalCost: dataByMonth[month].totalCost,
        totalOrders: dataByMonth[month].totalOrders,
        totalDistance: dataByMonth[month].totalDistance,
        avgCost: dataByMonth[month].totalOrders > 0 ? dataByMonth[month].totalCost / dataByMonth[month].totalOrders : 0
    }));

  }, [filteredData]);

  const ordersByPriority = useMemo(() => {
    const counts = filteredData.reduce((acc, d) => {
        acc[d.priority] = (acc[d.priority] || 0) + 1;
        return acc;
    }, {} as Record<MergedData['priority'], number>);
    const priorities: MergedData['priority'][] = ['Critical', 'High', 'Medium', 'Low'];
    return priorities.map(p => ({ name: p, count: counts[p] || 0 }));
  }, [filteredData]);

  const carrierPerformance = useMemo(() => {
    const carriers = [...new Set(allData.map(d => d.delivery.carrier))];
    return carriers.map(carrier => {
      const carrierData = filteredData.filter(d => d.delivery.carrier === carrier);
      const totalCost = carrierData.reduce((sum, d) => sum + d.delivery.deliveryCost, 0);
      const avgCost = carrierData.length > 0 ? totalCost / carrierData.length : 0;
      const onTime = carrierData.filter(d => d.delivery.deliveryStatus === 'On-Time' || d.delivery.deliveryStatus === 'Early').length;
      const successRate = carrierData.length > 0 ? (onTime / carrierData.length) * 100 : 0;
      return { name: carrier, avgCost, successRate };
    });
  }, [filteredData, allData]);

  const costBreakdown = useMemo(() => {
    const totalCosts: { [key in keyof Omit<CostBreakdown, 'orderId'>]: number } = {
        fuel: 0, labor: 0, maintenance: 0, insurance: 0, packaging: 0, techFees: 0, overhead: 0
    };

    for (const item of filteredData) {
        // Ensure item and cost object exist to prevent runtime errors
        if (item && item.cost) {
            (Object.keys(totalCosts) as Array<keyof typeof totalCosts>).forEach(key => {
                totalCosts[key] += item.cost[key] || 0;
            });
        }
    }
    
    return Object.entries(totalCosts).map(([name, value]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      value
    }));
  }, [filteredData]);

  const handleFilter = () => {
    let data = allData;
    if (priorityFilter !== 'All') {
      data = data.filter(d => d.priority === priorityFilter);
    }
    if (carrierFilter !== 'All') {
      data = data.filter(d => d.delivery.carrier === carrierFilter);
    }
    setFilteredData(data);
  };
  
  const resetFilters = () => {
    setPriorityFilter('All');
    setCarrierFilter('All');
    setFilteredData(allData);
  };
  
  const downloadCSV = () => {
    if (filteredData.length === 0) return;
    const headers = Object.keys(filteredData[0]).filter(key => typeof filteredData[0][key as keyof MergedData] !== 'object').join(',');
    const subHeaders = ['delivery_carrier', 'delivery_status', 'delivery_cost', 'route_distance_km', 'route_fuel_l', 'cost_fuel', 'cost_labor'];
    
    const csvRows = [headers + ',' + subHeaders.join(',')];
    
    filteredData.forEach(row => {
        const mainValues = Object.keys(row)
            .filter(key => typeof row[key as keyof MergedData] !== 'object')
            .map(key => `"${row[key as keyof MergedData]}"`)
            .join(',');

        const subValues = [
            row.delivery.carrier,
            row.delivery.deliveryStatus,
            row.delivery.deliveryCost,
            row.route.distance,
            row.route.fuelUse,
            row.cost.fuel,
            row.cost.labor
        ].map(val => `"${val}"`).join(',');
        
        csvRows.push(mainValues + ',' + subValues);
    });

    const csvString = csvRows.join('\n');
    const blob = new Blob([csvString], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'logistics_data.csv';
    a.click();
    URL.revokeObjectURL(url);
  };
  
  const handleGetInsights = async () => {
    setIsAnalyzing(true);
    setAiError(null);
    setAiInsights('');
    
    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
        
        const dataSummary = `
        - Current View: ${activeView}
        - Total Orders: ${kpis.totalOrders}
        - Delivery Success Rate: ${kpis.deliverySuccessRate}
        - Average Cost per Delivery: ${kpis.avgCost}
        - Total CO2 Emissions: ${kpis.totalCO2}
        - Orders by Priority: ${JSON.stringify(ordersByPriority)}
        - Carrier Performance: ${JSON.stringify(carrierPerformance)}
        - Total Costs Breakdown: ${JSON.stringify(costBreakdown)}
        `;

        const prompt = `
        You are an expert logistics data analyst. Based on the following data summary from a logistics dashboard, provide a concise analysis.
        Your response should be formatted in markdown and include these sections:
        - **High-Level Summary:** A brief overview of the current situation.
        - **Key Positive Trends:** 2-3 bullet points on what's going well.
        - **Areas for Concern:** 2-3 bullet points on potential issues or negative trends.
        - **Actionable Recommendations:** 2-3 concrete suggestions for improvement.

        Data Summary:
        ${dataSummary}
        `;
        
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });

        setAiInsights(response.text);

    } catch (error) {
        console.error("Error getting AI insights:", error);
        setAiError("Failed to analyze data. Please check the API key and try again.");
    } finally {
        setIsAnalyzing(false);
    }
  };

  const renderOverview = () => (
    <div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-6">
        <div className="lg:col-span-2 2xl:col-span-3 bg-white p-6 rounded-lg shadow-md">
            <h3 className="text-xl font-semibold text-gray-700 mb-4">Performance Over Time</h3>
            <ResponsiveContainer width="100%" height={300}>
                <LineChart data={monthlyData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis yAxisId="left" orientation="left" stroke="#8884d8" label={{ value: 'Orders', angle: -90, position: 'insideLeft' }} />
                    <YAxis yAxisId="right" orientation="right" stroke="#82ca9d" label={{ value: 'Avg Cost ($)', angle: -90, position: 'insideRight' }}/>
                    <Tooltip formatter={(value, name) => name === 'avgCost' ? `$${(value as number).toFixed(2)}` : value}/>
                    <Legend />
                    <Line yAxisId="left" type="monotone" dataKey="totalOrders" name="Total Orders" stroke="#8884d8" />
                    <Line yAxisId="right" type="monotone" dataKey="avgCost" name="Average Cost" stroke="#82ca9d" />
                </LineChart>
            </ResponsiveContainer>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md">
            <h3 className="text-xl font-semibold text-gray-700 mb-4">Cost Breakdown</h3>
             <ResponsiveContainer width="100%" height={300}>
                 <PieChart>
                    {/* FIX: Suppress Recharts typing error by casting props to 'any'. 'activeIndex' is a valid prop but missing from type definitions. */}
                    <Pie
                        {...{
                            activeIndex: pieActiveIndex,
                            activeShape: renderActiveShape,
                            data: costBreakdown,
                            cx: "50%",
                            cy: "50%",
                            innerRadius: 60,
                            outerRadius: 80,
                            fill: "#8884d8",
                            dataKey: "value",
                            onMouseEnter: onPieEnter,
                        } as any}
                        >
                      {costBreakdown.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => `$${(value as number).toFixed(2)}`}/>
                </PieChart>
              </ResponsiveContainer>
        </div>

        <div className="lg:col-span-2 2xl:col-span-2 bg-white p-6 rounded-lg shadow-md">
            <h3 className="text-xl font-semibold text-gray-700 mb-4">Recent Orders</h3>
            <div className="overflow-x-auto max-h-96">
                <table className="w-full text-sm text-left text-gray-500">
                    <thead className="text-xs text-gray-700 uppercase bg-gray-50 sticky top-0">
                        <tr>
                            <th scope="col" className="px-6 py-3">Order ID</th>
                            <th scope="col" className="px-6 py-3">Priority</th>
                            <th scope="col" className="px-6 py-3">Carrier</th>
                            <th scope="col" className="px-6 py-3">Status</th>
                            <th scope="col" className="px-6 py-3">Cost</th>
                            <th scope="col" className="px-6 py-3">Distance (km)</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredData.slice(0, 50).map(d => (
                            <tr key={d.orderId} className="bg-white border-b hover:bg-gray-50">
                                <td className="px-6 py-4 font-medium text-gray-900 whitespace-nowrap">{d.orderId}</td>
                                <td className="px-6 py-4">{d.priority}</td>
                                <td className="px-6 py-4">{d.delivery.carrier}</td>
                                <td className="px-6 py-4">
                                  <span className={`px-2 py-1 rounded-full text-xs font-semibold ${d.delivery.deliveryStatus === 'On-Time' || d.delivery.deliveryStatus === 'Early' ? 'bg-green-100 text-green-800' : d.delivery.deliveryStatus === 'Delayed' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'}`}>
                                      {d.delivery.deliveryStatus}
                                  </span>
                                </td>
                                <td className="px-6 py-4">${d.delivery.deliveryCost.toFixed(2)}</td>
                                <td className="px-6 py-4">{d.route.distance}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    </div>
  );

  const renderOrders = () => (
    <div className="space-y-6">
        <div className="bg-white p-6 rounded-lg shadow-md">
            <h3 className="text-xl font-semibold text-gray-700 mb-4">Orders by Priority</h3>
            <ResponsiveContainer width="100%" height={300}>
                <BarChart data={ordersByPriority}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="count" fill="#8884d8" name="Number of Orders" />
                </BarChart>
            </ResponsiveContainer>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md">
            <h3 className="text-xl font-semibold text-gray-700 mb-4">All Orders</h3>
            <div className="overflow-x-auto max-h-[600px]">
                <table className="w-full text-sm text-left text-gray-500">
                    <thead className="text-xs text-gray-700 uppercase bg-gray-50 sticky top-0">
                        <tr>
                            <th scope="col" className="px-6 py-3">Order ID</th>
                            <th scope="col" className="px-6 py-3">Date</th>
                            <th scope="col" className="px-6 py-3">Priority</th>
                            <th scope="col" className="px-6 py-3">Category</th>
                            <th scope="col" className="px-6 py-3">Carrier</th>
                            <th scope="col" className="px-6 py-3">Status</th>
                            <th scope="col" className="px-6 py-3">Cost</th>
                            <th scope="col" className="px-6 py-3">Distance (km)</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredData.map(d => (
                            <tr key={d.orderId} className="bg-white border-b hover:bg-gray-50">
                                <td className="px-6 py-4 font-medium text-gray-900 whitespace-nowrap">{d.orderId}</td>
                                <td className="px-6 py-4">{d.date.toLocaleDateString()}</td>
                                <td className="px-6 py-4">{d.priority}</td>
                                <td className="px-6 py-4">{d.category}</td>
                                <td className="px-6 py-4">{d.delivery.carrier}</td>
                                <td className="px-6 py-4">
                                  <span className={`px-2 py-1 rounded-full text-xs font-semibold ${d.delivery.deliveryStatus === 'On-Time' || d.delivery.deliveryStatus === 'Early' ? 'bg-green-100 text-green-800' : d.delivery.deliveryStatus === 'Delayed' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'}`}>
                                      {d.delivery.deliveryStatus}
                                  </span>
                                </td>
                                <td className="px-6 py-4">${d.delivery.deliveryCost.toFixed(2)}</td>
                                <td className="px-6 py-4">{d.route.distance}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    </div>
  );

  const renderFleet = () => (
     <div className="space-y-6">
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-xl font-semibold text-gray-700 mb-4">Carrier Performance</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={carrierPerformance}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis yAxisId="left" orientation="left" stroke="#8884d8" label={{ value: 'Avg Cost ($)', angle: -90, position: 'insideLeft' }} />
              <YAxis yAxisId="right" orientation="right" stroke="#82ca9d" label={{ value: 'Success Rate (%)', angle: -90, position: 'insideRight' }}/>
              <Tooltip formatter={(value, name) => name === 'avgCost' ? `$${(value as number).toFixed(2)}` : `${(value as number).toFixed(1)}%`}/>
              <Legend />
              <Bar yAxisId="left" dataKey="avgCost" name="Avg Cost" fill="#8884d8" />
              <Bar yAxisId="right" dataKey="successRate" name="Success Rate" fill="#82ca9d" />
            </BarChart>
          </ResponsiveContainer>
        </div>
         <div className="bg-white p-6 rounded-lg shadow-md">
            <h3 className="text-xl font-semibold text-gray-700 mb-4">Total Distance Over Time</h3>
             <ResponsiveContainer width="100%" height={300}>
                <LineChart data={monthlyData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis label={{ value: 'km', angle: -90, position: 'insideLeft' }} />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="totalDistance" name="Total Distance (km)" stroke="#8884d8" />
                </LineChart>
            </ResponsiveContainer>
        </div>
    </div>
  );

  const renderCosts = () => (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-xl font-semibold text-gray-700 mb-4">Cost Breakdown</h3>
          <ResponsiveContainer width="100%" height={300}>
             <PieChart>
                {/* FIX: Suppress Recharts typing error by casting props to 'any'. 'activeIndex' is a valid prop but missing from type definitions. */}
                <Pie
                    {...{
                        activeIndex: pieActiveIndex,
                        activeShape: renderActiveShape,
                        data: costBreakdown,
                        cx: "50%",
                        cy: "50%",
                        innerRadius: 60,
                        outerRadius: 80,
                        fill: "#8884d8",
                        dataKey: "value",
                        onMouseEnter: onPieEnter,
                    } as any}
                    >
                  {costBreakdown.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => `$${(value as number).toFixed(2)}`}/>
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md">
            <h3 className="text-xl font-semibold text-gray-700 mb-4">Costs Over Time</h3>
            <ResponsiveContainer width="100%" height={300}>
                <LineChart data={monthlyData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis label={{ value: '$', angle: -90, position: 'insideLeft' }} />
                    <Tooltip formatter={(value) => `$${(value as number).toFixed(2)}`} />
                    <Legend />
                    <Line type="monotone" dataKey="totalCost" name="Total Cost" stroke="#82ca9d" />
                    <Line type="monotone" dataKey="avgCost" name="Average Cost" stroke="#ffc658" />
                </LineChart>
            </ResponsiveContainer>
        </div>
    </div>
  );

  const renderContent = () => {
    switch(activeView) {
        case 'overview': return renderOverview();
        case 'orders': return renderOrders();
        case 'fleet': return renderFleet();
        case 'costs': return renderCosts();
        default: return <p>View not found</p>;
    }
  };
  
  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold text-gray-800 capitalize">{activeView.replace('_', ' ')} Dashboard</h2>
      
      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <KPI title="Total Orders" value={kpis.totalOrders} />
        <KPI title="Delivery Success Rate" value={kpis.deliverySuccessRate} />
        <KPI title="Average Cost/Delivery" value={kpis.avgCost} />
        <KPI title="Total CO₂ Emissions" value={kpis.totalCO2} />
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow-md flex flex-wrap items-center gap-4">
          <span className="font-semibold text-gray-600">Filters:</span>
          <div className="flex items-center gap-2">
            <label htmlFor="priority" className="text-sm">Priority:</label>
            <select id="priority" value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)} className="p-2 border rounded-md text-sm">
                <option>All</option>
                <option>High</option>
                <option>Medium</option>
                <option>Low</option>
                <option>Critical</option>
            </select>
          </div>
           <div className="flex items-center gap-2">
            <label htmlFor="carrier" className="text-sm">Carrier:</label>
            <select id="carrier" value={carrierFilter} onChange={e => setCarrierFilter(e.target.value)} className="p-2 border rounded-md text-sm">
                <option>All</option>
                <option>Carrier A</option>
                <option>Carrier B</option>
                <option>Carrier C</option>
            </select>
          </div>
          <button onClick={handleFilter} className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 flex items-center gap-2 text-sm"><FilterIcon className="h-4 w-4" /> Apply</button>
          <button onClick={resetFilters} className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 flex items-center gap-2 text-sm"><RefreshIcon className="h-4 w-4"/> Reset</button>
          <div className="flex-grow"></div>
           <button onClick={handleGetInsights} disabled={isAnalyzing} className="px-4 py-2 bg-purple-500 text-white rounded-md hover:bg-purple-600 flex items-center gap-2 text-sm disabled:bg-purple-300 disabled:cursor-not-allowed"><SparklesIcon className="h-4 w-4"/> Get AI Insights</button>
          <button onClick={downloadCSV} className="px-4 py-2 bg-green-500 text-white rounded-md hover:bg-green-600 flex items-center gap-2 text-sm"><DownloadIcon className="h-4 w-4"/> Download CSV</button>
      </div>

      {/* AI Insights */}
      {(isAnalyzing || aiInsights || aiError) && (
          <AIInsights
            isLoading={isAnalyzing}
            insights={aiInsights}
            error={aiError}
            onClose={() => {
                setAiInsights('');
                setAiError(null);
            }}
          />
      )}

      {/* Content */}
      <div className={isAnalyzing || aiInsights || aiError ? 'opacity-50' : ''}>
        {renderContent()}
      </div>
    </div>
  );
};

export default Dashboard;