import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { UploadCloud, FileText, Calendar, Columns } from 'lucide-react';
import api from '../utils/api';

export default function Datasets() {
  const [datasets, setDatasets] = useState([]);
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const fetchDatasets = async () => {
    try {
      const res = await api.get('/datasets');
      setDatasets(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchDatasets();
  }, []);

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      await api.post('/datasets/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setFile(null);
      fetchDatasets();
    } catch (err) {
      console.error('Upload failed', err);
    } finally {
      setUploading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">Dataset Management</h1>
          <p className="text-gray-400 text-sm">Upload and manage training data for the Bayesian Network.</p>
        </div>
      </div>

      <div className="glass-card p-6 rounded-2xl border-dashed border-2 border-white/20 flex flex-col items-center justify-center py-12">
        <div className="w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center mb-4">
          <UploadCloud className="w-8 h-8 text-primary" />
        </div>
        <h3 className="text-lg font-bold mb-2">Upload Dataset (CSV or ARFF)</h3>
        <p className="text-sm text-gray-400 mb-6">File should contain software metrics</p>
        
        <div className="flex items-center gap-4">
          <input 
            type="file" 
            accept=".csv,.arff"
            onChange={(e) => setFile(e.target.files[0])}
            className="text-sm text-gray-400 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-white/10 file:text-white hover:file:bg-white/20 transition-colors cursor-pointer"
          />
          <button 
            onClick={handleUpload}
            disabled={!file || uploading}
            className={`px-6 py-2.5 rounded-xl font-semibold transition-all ${
              !file || uploading 
                ? 'bg-white/5 text-gray-500 cursor-not-allowed' 
                : 'bg-primary text-white hover:shadow-[0_0_20px_rgba(59,130,246,0.3)]'
            }`}
          >
            {uploading ? 'Uploading...' : 'Process Dataset'}
          </button>
        </div>
      </div>

      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/10 bg-white/5">
          <h3 className="font-bold">Available Datasets</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-gray-400 uppercase bg-white/5">
              <tr>
                <th className="px-6 py-3">Dataset Name</th>
                <th className="px-6 py-3">Rows</th>
                <th className="px-6 py-3">Features</th>
                <th className="px-6 py-3">Uploaded At</th>
              </tr>
            </thead>
            <tbody>
              {datasets.map((dataset) => (
                <tr key={dataset.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                  <td className="px-6 py-4 font-medium flex items-center gap-2">
                    <FileText className="w-4 h-4 text-primary" />
                    {dataset.name}
                  </td>
                  <td className="px-6 py-4">{dataset.rowsCount}</td>
                  <td className="px-6 py-4 flex items-center gap-2">
                    <Columns className="w-4 h-4 text-secondary" />
                    {dataset.featuresCount}
                  </td>
                  <td className="px-6 py-4 flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-gray-400" />
                    {new Date(dataset.uploadedAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
              {datasets.length === 0 && (
                <tr>
                  <td colSpan="4" className="px-6 py-8 text-center text-gray-500">
                    No datasets uploaded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
}
