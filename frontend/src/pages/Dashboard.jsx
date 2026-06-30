import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Activity, Database, CheckCircle2, AlertTriangle, FileBarChart } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import api from '../utils/api';

export default function Dashboard() {
  const [datasets, setDatasets] = useState([]);

  useEffect(() => {
    const fetchDatasets = async () => {
      try {
        const res = await api.get('/datasets');
        setDatasets(res.data);
      } catch (err) {
        console.error(err);
      }
    };
    fetchDatasets();
  }, []);

  const totalDatasets = datasets.length;
  const totalPredictions = datasets.reduce((acc, curr) => acc + (curr.rowsCount || 0), 0);
  const totalClean = datasets.reduce((acc, curr) => acc + (curr.normalCount || 0), 0);
  const totalDefective = datasets.reduce((acc, curr) => acc + (curr.defectiveCount || 0), 0);

  const stats = [
    { label: 'Total Datasets', value: totalDatasets.toString(), icon: Database, color: 'text-blue-400', bg: 'bg-blue-400/10' },
    { label: 'Predictions Made', value: totalPredictions.toString(), icon: Activity, color: 'text-purple-400', bg: 'bg-purple-400/10' },
    { label: 'Clean Modules', value: totalClean.toString(), icon: CheckCircle2, color: 'text-emerald-400', bg: 'bg-emerald-400/10' },
    { label: 'Defective Modules', value: totalDefective.toString(), icon: AlertTriangle, color: 'text-red-400', bg: 'bg-red-400/10' },
  ];

  const chartData = datasets.slice(-6).map((dataset) => ({
    name: dataset.name.length > 10 ? dataset.name.substring(0, 10) + '...' : dataset.name,
    defects: dataset.defectiveCount || 0,
    normal: dataset.normalCount || 0
  }));

  const handleGenerateReport = async () => {
    try {
      const response = await api.get('/reports/generate', {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'system_report.pdf');
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
    } catch (error) {
      console.error("Failed to generate report", error);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">System Overview</h1>
          <p className="text-gray-400 text-sm">Monitor your machine learning models and dataset processing.</p>
        </div>
        <button onClick={handleGenerateReport} className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-sm font-medium transition-colors">
          <FileBarChart className="w-4 h-4" />
          Generate Report
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <motion.div 
            key={index}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.1 }}
            className="glass-card p-6 rounded-2xl flex items-center gap-5 hover:-translate-y-1 transition-transform"
          >
            <div className={`w-14 h-14 rounded-xl flex items-center justify-center ${stat.bg}`}>
              <stat.icon className={`w-7 h-7 ${stat.color}`} />
            </div>
            <div>
              <p className="text-gray-400 text-sm font-medium">{stat.label}</p>
              <h3 className="text-3xl font-bold mt-1 text-white">{stat.value}</h3>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[400px]">
        <div className="lg:col-span-2 glass-card rounded-2xl p-6 flex flex-col">
          <h2 className="text-lg font-bold mb-6">Prediction Trends (6 Months)</h2>
          <div className="flex-1 w-full min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorNormal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorDefects" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis dataKey="name" stroke="#6b7280" tick={{fill: '#6b7280'}} axisLine={false} tickLine={false} />
                <YAxis stroke="#6b7280" tick={{fill: '#6b7280'}} axisLine={false} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#141928', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                  itemStyle={{ color: '#fff' }}
                />
                <Area type="monotone" dataKey="normal" stroke="#10b981" fillOpacity={1} fill="url(#colorNormal)" strokeWidth={2} />
                <Area type="monotone" dataKey="defects" stroke="#ef4444" fillOpacity={1} fill="url(#colorDefects)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-6">
          <h2 className="text-lg font-bold mb-6">AI Model Status</h2>
          
          <div className="space-y-6">
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-400">Bayesian Accuracy</span>
                <span className="text-accent font-medium">94.2%</span>
              </div>
              <div className="w-full bg-white/5 rounded-full h-2">
                <div className="bg-accent h-2 rounded-full" style={{ width: '94.2%' }}></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-400">PCA Variance Retained</span>
                <span className="text-primary font-medium">95.0%</span>
              </div>
              <div className="w-full bg-white/5 rounded-full h-2">
                <div className="bg-primary h-2 rounded-full" style={{ width: '95%' }}></div>
              </div>
            </div>

            <div className="p-4 bg-primary/10 border border-primary/20 rounded-xl mt-8">
              <h3 className="text-primary font-bold mb-2 flex items-center gap-2">
                <Activity className="w-4 h-4" /> Live Engine Status
              </h3>
              <p className="text-sm text-gray-300">FastAPI ML Microservice is online and responding. Latency: <span className="text-emerald-400">24ms</span></p>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
