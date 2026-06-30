import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FolderOpen, Upload, AlertTriangle, CheckCircle, ShieldAlert,
  ShieldCheck, Shield, Code2, FileCode, ChevronDown, ChevronUp,
  Activity, Cpu, ZapOff, Zap, BarChart3, Download
} from 'lucide-react';
import api from '../utils/api';

const RISK_CONFIG = {
  CRITICAL: { color: 'text-red-400',    bg: 'bg-red-500/10',    border: 'border-red-500/40',   icon: ShieldAlert, bar: 'bg-red-500'    },
  HIGH:     { color: 'text-orange-400', bg: 'bg-orange-500/10', border: 'border-orange-500/40', icon: AlertTriangle, bar: 'bg-orange-500' },
  MEDIUM:   { color: 'text-yellow-400', bg: 'bg-yellow-500/10', border: 'border-yellow-500/40', icon: Shield,       bar: 'bg-yellow-500' },
  LOW:      { color: 'text-emerald-400',bg: 'bg-emerald-500/10',border: 'border-emerald-500/40',icon: ShieldCheck,  bar: 'bg-emerald-500'},
};

const LANG_COLORS = [
  '#6366f1','#3b82f6','#10b981','#f59e0b','#ef4444',
  '#8b5cf6','#06b6d4','#ec4899','#84cc16','#f97316',
];

export default function ProjectScan() {
  const [dragOver, setDragOver]     = useState(false);
  const [file, setFile]             = useState(null);
  const [scanning, setScanning]     = useState(false);
  const [report, setReport]         = useState(null);
  const [error, setError]           = useState(null);
  const [filterRisk, setFilterRisk] = useState('ALL');
  const [filterLang, setFilterLang] = useState('ALL');
  const [expandedFile, setExpandedFile] = useState(null);
  const [progress, setProgress]     = useState(0);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped && dropped.name.endsWith('.zip')) {
      setFile(dropped);
      setError(null);
    } else {
      setError('Please drop a .zip file of your project.');
    }
  }, []);

  const handleFileChange = (e) => {
    const chosen = e.target.files[0];
    if (chosen && chosen.name.endsWith('.zip')) {
      setFile(chosen);
      setError(null);
    } else if (chosen) {
      setError('Only .zip files are accepted.');
    }
  };

  const handleScan = async () => {
    if (!file) return;
    setScanning(true);
    setError(null);
    setReport(null);
    setProgress(0);

    // Fake progress indicator while scanning
    const interval = setInterval(() => {
      setProgress(p => Math.min(p + Math.random() * 12, 88));
    }, 400);

    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post('/predict/scan-project', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setProgress(100);
      setReport(res.data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Scan failed. Is the AI engine running?');
    } finally {
      clearInterval(interval);
      setScanning(false);
    }
  };

  const handleExport = () => {
    if (!report) return;
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${report.projectName}_defect_report.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredFiles = report?.files?.filter(f => {
    const riskOk = filterRisk === 'ALL' || f.riskLevel === filterRisk;
    const langOk = filterLang === 'ALL' || f.language === filterLang;
    return riskOk && langOk;
  }) ?? [];

  const languages = report ? Object.keys(report.languageBreakdown) : [];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold text-white mb-1 flex items-center gap-3">
            <FolderOpen className="w-7 h-7 text-primary" />
            Project Scanner
          </h1>
          <p className="text-gray-400 text-sm">
            Scan any real project (Java, C++, React, Python, Go, etc.) — upload as .zip for full defect analysis.
          </p>
        </div>
        {report && (
          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-sm font-medium transition-colors"
          >
            <Download className="w-4 h-4" />
            Export Report
          </button>
        )}
      </div>

      {/* Upload Zone */}
      {!report && (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          className={`glass-card rounded-2xl border-2 border-dashed transition-all duration-300 flex flex-col items-center justify-center py-16 px-8 cursor-pointer
            ${dragOver ? 'border-primary bg-primary/5 scale-[1.01]' : 'border-white/20 hover:border-primary/40 hover:bg-white/[0.02]'}`}
        >
          <div className={`w-20 h-20 rounded-2xl flex items-center justify-center mb-5 transition-all ${dragOver ? 'bg-primary/30' : 'bg-primary/10'}`}>
            <Upload className={`w-10 h-10 transition-colors ${dragOver ? 'text-primary' : 'text-primary/60'}`} />
          </div>
          <h2 className="text-xl font-bold mb-2">
            {dragOver ? 'Drop it here!' : 'Drop your project ZIP here'}
          </h2>
          <p className="text-gray-400 text-sm mb-6 text-center max-w-md">
            Zip your entire project folder and upload it. FAIndIt will scan every source file and flag defect-prone code.
            Supports Java, C/C++, JavaScript, TypeScript, React, Python, Go, Kotlin, Swift, and 20+ more.
          </p>

          <div className="flex items-center gap-4 flex-wrap justify-center">
            <label className="cursor-pointer">
              <input
                id="zip-file-input"
                type="file"
                accept=".zip"
                className="hidden"
                onChange={handleFileChange}
              />
              <span className="px-6 py-2.5 rounded-xl bg-primary text-white font-semibold hover:bg-primary/80 transition-colors text-sm">
                Browse File
              </span>
            </label>

            {/* Language pills */}
            <div className="flex flex-wrap gap-2 justify-center mt-2 w-full">
              {['Java', 'C++', 'JavaScript', 'React/JSX', 'Python', 'TypeScript', 'Go', 'Kotlin', 'C#', 'Swift'].map(lang => (
                <span key={lang} className="px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-xs text-gray-400">
                  {lang}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Selected File + Scan Button */}
      {file && !report && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card rounded-2xl p-5 flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-secondary/10 border border-secondary/30 flex items-center justify-center">
              <FileCode className="w-6 h-6 text-secondary" />
            </div>
            <div>
              <p className="font-semibold text-white">{file.name}</p>
              <p className="text-xs text-gray-400">{(file.size / 1024).toFixed(1)} KB — Ready to scan</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => { setFile(null); setError(null); setProgress(0); }}
              className="px-4 py-2 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-sm transition-colors"
            >
              Remove
            </button>
            <button
              onClick={handleScan}
              disabled={scanning}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-primary to-secondary text-white font-semibold shadow-lg hover:shadow-primary/30 transition-all text-sm"
            >
              {scanning
                ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                : <Cpu className="w-4 h-4" />
              }
              {scanning ? 'Scanning...' : 'Start Scan'}
            </button>
          </div>
        </motion.div>
      )}

      {/* Scanning Progress */}
      {scanning && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 border-2 border-primary/20 border-t-primary rounded-full animate-spin" />
            <div>
              <p className="font-semibold text-white">Analysing project…</p>
              <p className="text-xs text-gray-400">Extracting metrics from every source file, running Bayesian inference…</p>
            </div>
          </div>
          <div className="w-full bg-white/5 rounded-full h-2">
            <motion.div
              className="h-2 rounded-full bg-gradient-to-r from-primary to-secondary"
              animate={{ width: `${progress}%` }}
              transition={{ ease: 'easeOut', duration: 0.4 }}
            />
          </div>
          <p className="text-right text-xs text-gray-500 mt-1">{Math.round(progress)}%</p>
        </motion.div>
      )}

      {/* Error */}
      {error && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="glass-card rounded-2xl p-4 border border-red-500/30 bg-red-500/5 text-red-400 text-sm flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 flex-shrink-0" />
          {error}
        </motion.div>
      )}

      {/* ─── REPORT ─── */}
      <AnimatePresence>
        {report && (
          <motion.div
            key="report"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            {/* Summary Banner */}
            <div className={`glass-card rounded-2xl p-5 border ${report.defectiveFiles > 0 ? 'border-orange-500/30 bg-orange-500/5' : 'border-emerald-500/30 bg-emerald-500/5'}`}>
              <div className="flex items-start gap-3">
                {report.defectiveFiles > 0
                  ? <AlertTriangle className="w-6 h-6 text-orange-400 flex-shrink-0 mt-0.5" />
                  : <CheckCircle className="w-6 h-6 text-emerald-400 flex-shrink-0 mt-0.5" />
                }
                <div>
                  <h2 className="font-bold text-white text-lg mb-1">{report.projectName}</h2>
                  <p className={`text-sm ${report.defectiveFiles > 0 ? 'text-orange-300' : 'text-emerald-300'}`}>
                    {report.summary}
                  </p>
                </div>
              </div>
            </div>

            {/* Stat Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
              {[
                { label: 'Files Scanned', value: report.scannedFiles, icon: Code2, color: 'text-blue-400', bg: 'bg-blue-400/10' },
                { label: 'Total LOC', value: report.totalLoc.toLocaleString(), icon: BarChart3, color: 'text-purple-400', bg: 'bg-purple-400/10' },
                { label: 'Functions', value: report.totalFunctions.toLocaleString(), icon: Activity, color: 'text-cyan-400', bg: 'bg-cyan-400/10' },
                { label: 'Risk Score', value: `${(report.overallRiskScore * 100).toFixed(1)}%`, icon: Shield, color: 'text-yellow-400', bg: 'bg-yellow-400/10' },
                { label: 'Critical', value: report.criticalCount, icon: ShieldAlert, color: 'text-red-400', bg: 'bg-red-400/10' },
                { label: 'High Risk', value: report.highCount, icon: AlertTriangle, color: 'text-orange-400', bg: 'bg-orange-400/10' },
                { label: 'Defective', value: report.defectiveFiles, icon: ZapOff, color: 'text-red-400', bg: 'bg-red-400/10' },
                { label: 'Clean', value: report.cleanFiles, icon: Zap, color: 'text-emerald-400', bg: 'bg-emerald-400/10' },
              ].map((s, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.05 }}
                  className="glass-card p-4 rounded-2xl flex flex-col items-center text-center gap-2"
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${s.bg}`}>
                    <s.icon className={`w-5 h-5 ${s.color}`} />
                  </div>
                  <p className="text-lg font-bold text-white">{s.value}</p>
                  <p className="text-xs text-gray-400">{s.label}</p>
                </motion.div>
              ))}
            </div>

            {/* Language Breakdown + Risk Breakdown side by side */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Languages */}
              <div className="glass-card rounded-2xl p-6">
                <h3 className="font-bold mb-4 flex items-center gap-2">
                  <Code2 className="w-4 h-4 text-primary" /> Language Breakdown
                </h3>
                <div className="space-y-3">
                  {Object.entries(report.languageBreakdown).map(([lang, count], i) => {
                    const pct = Math.round(count / report.scannedFiles * 100);
                    return (
                      <div key={lang}>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-gray-300">{lang}</span>
                          <span className="text-gray-400">{count} file{count > 1 ? 's' : ''} ({pct}%)</span>
                        </div>
                        <div className="w-full bg-white/5 rounded-full h-2">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${pct}%` }}
                            transition={{ delay: 0.2 + i * 0.08 }}
                            className="h-2 rounded-full"
                            style={{ backgroundColor: LANG_COLORS[i % LANG_COLORS.length] }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Risk distribution */}
              <div className="glass-card rounded-2xl p-6">
                <h3 className="font-bold mb-4 flex items-center gap-2">
                  <Shield className="w-4 h-4 text-primary" /> Risk Distribution
                </h3>
                <div className="space-y-3">
                  {['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map((level) => {
                    const cfg = RISK_CONFIG[level];
                    const count = report[`${level.toLowerCase()}Count`] ?? report[`${level.charAt(0) + level.slice(1).toLowerCase()}Count`] ?? 0;
                    const actualCount = {
                      CRITICAL: report.criticalCount,
                      HIGH: report.highCount,
                      MEDIUM: report.mediumCount,
                      LOW: report.lowCount,
                    }[level];
                    const pct = report.scannedFiles > 0 ? Math.round(actualCount / report.scannedFiles * 100) : 0;
                    return (
                      <div key={level}>
                        <div className="flex justify-between text-sm mb-1">
                          <span className={cfg.color}>{level}</span>
                          <span className="text-gray-400">{actualCount} file{actualCount !== 1 ? 's' : ''} ({pct}%)</span>
                        </div>
                        <div className="w-full bg-white/5 rounded-full h-2">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${pct}%` }}
                            transition={{ delay: 0.3 }}
                            className={`h-2 rounded-full ${cfg.bar}`}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* File List */}
            <div className="glass-card rounded-2xl overflow-hidden">
              {/* Filters */}
              <div className="px-6 py-4 border-b border-white/10 flex flex-wrap items-center gap-3 bg-white/[0.02]">
                <h3 className="font-bold flex-shrink-0">File Analysis ({filteredFiles.length})</h3>
                <div className="ml-auto flex flex-wrap gap-2">
                  {/* Risk filter */}
                  <select
                    value={filterRisk}
                    onChange={e => setFilterRisk(e.target.value)}
                    className="bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:border-primary"
                  >
                    <option value="ALL">All Risks</option>
                    <option value="CRITICAL">Critical</option>
                    <option value="HIGH">High</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="LOW">Low</option>
                  </select>
                  {/* Language filter */}
                  <select
                    value={filterLang}
                    onChange={e => setFilterLang(e.target.value)}
                    className="bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:border-primary"
                  >
                    <option value="ALL">All Languages</option>
                    {languages.map(l => <option key={l} value={l}>{l}</option>)}
                  </select>
                  <button
                    onClick={() => { setReport(null); setFile(null); setProgress(0); }}
                    className="px-4 py-1.5 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-sm transition-colors"
                  >
                    New Scan
                  </button>
                </div>
              </div>

              <div className="divide-y divide-white/5">
                {filteredFiles.length === 0 && (
                  <div className="px-6 py-10 text-center text-gray-500 text-sm">
                    No files match the selected filters.
                  </div>
                )}
                {filteredFiles.map((f, idx) => {
                  const cfg = RISK_CONFIG[f.riskLevel] || RISK_CONFIG.LOW;
                  const RiskIcon = cfg.icon;
                  const isExpanded = expandedFile === idx;

                  return (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: idx * 0.02 }}
                    >
                      <button
                        className="w-full text-left px-6 py-4 hover:bg-white/[0.03] transition-colors"
                        onClick={() => setExpandedFile(isExpanded ? null : idx)}
                      >
                        <div className="flex items-center gap-4">
                          {/* Risk badge */}
                          <div className={`flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center ${cfg.bg} border ${cfg.border}`}>
                            <RiskIcon className={`w-5 h-5 ${cfg.color}`} />
                          </div>

                          {/* File path */}
                          <div className="flex-1 min-w-0">
                            <p className="font-mono text-sm text-white truncate">{f.filePath}</p>
                            <div className="flex items-center gap-3 mt-1 text-xs text-gray-400">
                              <span className="text-primary">{f.language}</span>
                              <span>{f.loc} LOC</span>
                              <span>{f.functions} fn</span>
                              <span>CC avg {f.avgComplexity}</span>
                            </div>
                          </div>

                          {/* Probability bar */}
                          <div className="flex-shrink-0 w-28 hidden sm:block">
                            <div className="flex justify-between text-xs mb-1">
                              <span className="text-gray-400">Risk</span>
                              <span className={cfg.color}>{(f.probabilityScore * 100).toFixed(1)}%</span>
                            </div>
                            <div className="w-full bg-white/5 rounded-full h-1.5">
                              <div
                                className={`h-1.5 rounded-full ${cfg.bar}`}
                                style={{ width: `${f.probabilityScore * 100}%` }}
                              />
                            </div>
                          </div>

                          {/* Risk label */}
                          <span className={`flex-shrink-0 text-xs font-bold px-2.5 py-1 rounded-full ${cfg.bg} ${cfg.color} border ${cfg.border} hidden md:block`}>
                            {f.riskLevel}
                          </span>

                          {isExpanded
                            ? <ChevronUp className="w-4 h-4 text-gray-500 flex-shrink-0" />
                            : <ChevronDown className="w-4 h-4 text-gray-500 flex-shrink-0" />
                          }
                        </div>
                      </button>

                      {/* Expanded Details */}
                      <AnimatePresence>
                        {isExpanded && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="overflow-hidden"
                          >
                            <div className="px-6 pb-5 pt-0 grid grid-cols-1 md:grid-cols-2 gap-4">
                              {/* Issues */}
                              <div className={`rounded-xl p-4 ${cfg.bg} border ${cfg.border}`}>
                                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">
                                  Detected Issues
                                </h4>
                                {f.issues.length === 0 ? (
                                  <p className="text-emerald-400 text-sm">No issues detected.</p>
                                ) : (
                                  <ul className="space-y-2">
                                    {f.issues.map((issue, i) => (
                                      <li key={i} className={`text-sm flex items-start gap-2 ${cfg.color}`}>
                                        <span className="mt-0.5 flex-shrink-0">•</span>
                                        {issue}
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </div>

                              {/* Top Functions */}
                              <div className="rounded-xl p-4 bg-white/[0.03] border border-white/10">
                                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">
                                  Top Complex Functions
                                </h4>
                                {f.functionDetails.length === 0 ? (
                                  <p className="text-gray-500 text-sm">No function data available.</p>
                                ) : (
                                  <div className="space-y-2 max-h-48 overflow-y-auto custom-scrollbar">
                                    {f.functionDetails.map((fn, i) => (
                                      <div key={i} className="flex items-center justify-between text-xs">
                                        <span className="font-mono text-gray-300 truncate max-w-[60%]">{fn.name}</span>
                                        <div className="flex items-center gap-3">
                                          <span className="text-gray-500">{fn.loc} LOC</span>
                                          <span className={`font-bold ${fn.complexity > 10 ? 'text-red-400' : fn.complexity > 5 ? 'text-yellow-400' : 'text-emerald-400'}`}>
                                            CC {fn.complexity}
                                          </span>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
