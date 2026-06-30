import { useState } from 'react';
import { motion } from 'framer-motion';
import { ShieldAlert, ShieldCheck, Activity, Cpu } from 'lucide-react';
import api from '../utils/api';

export default function Prediction() {
  const [metrics, setMetrics] = useState(Array(21).fill(0));
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleInputChange = (index, value) => {
    const newMetrics = [...metrics];
    newMetrics[index] = parseFloat(value) || 0;
    setMetrics(newMetrics);
  };

  const handlePredict = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await api.post('/predict', { metrics });
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Prediction failed. Is the AI engine running?');
    } finally {
      setLoading(false);
    }
  };

  const featureLabels = [
    'LOC', 'Cyclomatic Comp', 'Essential Comp', 'Design Comp', 
    'Halstead Length', 'Halstead Vol', 'Halstead Level', 'Halstead Diff', 
    'Halstead Effort', 'Halstead Time', 'Halstead Bugs', 'Line Code', 
    'Line Comment', 'Line Blank', 'Line Code & Comment', 'Unique Op', 
    'Unique Opnd', 'Total Op', 'Total Opnd', 'Branch Count', 'Module Age'
  ];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white mb-1">Live Prediction Engine</h1>
        <p className="text-gray-400 text-sm">Enter software module metrics to evaluate defect probability using Bayesian Inference.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass-card p-6 rounded-2xl">
          <h2 className="text-lg font-bold mb-6 border-b border-white/10 pb-4">Module Metrics Input</h2>
          <form onSubmit={handlePredict}>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
              {featureLabels.map((label, index) => (
                <div key={index} className="space-y-1">
                  <label className="text-xs text-gray-400 font-medium">{label}</label>
                  <input
                    type="number"
                    step="any"
                    value={metrics[index]}
                    onChange={(e) => handleInputChange(index, e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-lg py-2 px-3 focus:outline-none focus:border-primary transition-colors text-sm"
                  />
                </div>
              ))}
            </div>

            <div className="flex justify-between pt-4 border-t border-white/10">
              <div className="relative overflow-hidden">
                <input 
                  type="file" 
                  accept=".py,.js,.java,.c,.cpp,.arff"
                  onChange={async (e) => {
                    const file = e.target.files[0];
                    if (!file) return;
                    setLoading(true);
                    setError(null);
                    const formData = new FormData();
                    formData.append("file", file);
                    try {
                      const res = await api.post('/predict/extract-metrics', formData, {
                        headers: { 'Content-Type': 'multipart/form-data' }
                      });
                      if (res.data.metrics) {
                        setMetrics(res.data.metrics);
                      }
                    } catch (err) {
                      setError("Failed to extract metrics from source code.");
                    } finally {
                      setLoading(false);
                      e.target.value = null; // reset
                    }
                  }}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <button 
                  type="button" 
                  className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors text-sm font-medium flex items-center gap-2 text-primary"
                >
                  <Cpu className="w-4 h-4" />
                  Auto-Extract from File
                </button>
              </div>

              <button 
                type="submit" 
                disabled={loading}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-primary to-secondary text-white font-semibold shadow-lg hover:shadow-primary/30 transition-all flex items-center gap-2"
              >
                {loading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Activity className="w-4 h-4" />}
                Analyze Module
              </button>
            </div>
          </form>
        </div>

        <div className="space-y-6">
          <div className="glass-card p-6 rounded-2xl min-h-[300px] flex flex-col items-center justify-center relative overflow-hidden">
            {error && <div className="text-red-400 text-sm text-center p-4">{error}</div>}
            
            {!result && !error && !loading && (
              <div className="text-center opacity-50">
                <Cpu className="w-16 h-16 mx-auto mb-4 text-gray-500" />
                <p>Awaiting input parameters...</p>
              </div>
            )}

            {loading && (
              <div className="flex flex-col items-center gap-4">
                <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
                <p className="text-primary font-medium animate-pulse">Running PCA & Bayesian Inference...</p>
              </div>
            )}

            {result && !loading && (
              <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-full flex flex-col items-center text-center z-10">
                {result.defective ? (
                  <>
                    <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mb-4 border border-red-500/50 shadow-[0_0_30px_rgba(239,68,68,0.3)]">
                      <ShieldAlert className="w-10 h-10 text-red-500" />
                    </div>
                    <h3 className="text-2xl font-bold text-red-400 mb-2">Defective</h3>
                  </>
                ) : (
                  <>
                    <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mb-4 border border-emerald-500/50 shadow-[0_0_30px_rgba(16,185,129,0.3)]">
                      <ShieldCheck className="w-10 h-10 text-emerald-400" />
                    </div>
                    <h3 className="text-2xl font-bold text-emerald-400 mb-2">Clean Module</h3>
                  </>
                )}
                
                <div className="w-full bg-white/5 rounded-full h-2 mb-2 mt-4">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${result.probabilityScore * 100}%` }}
                    className={`h-2 rounded-full ${result.defective ? 'bg-red-500' : 'bg-emerald-500'}`} 
                  />
                </div>
                <p className="text-sm text-gray-400">Confidence Score: <strong className="text-white">{(result.probabilityScore * 100).toFixed(1)}%</strong></p>
              </motion.div>
            )}
          </div>

          {result && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-6 rounded-2xl">
              <h3 className="text-sm font-bold text-white mb-3 uppercase tracking-wider">AI Explanation (XAI)</h3>
              <p className="text-gray-300 text-sm leading-relaxed border-l-2 border-primary pl-3">
                {result.explanation}
              </p>
            </motion.div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
