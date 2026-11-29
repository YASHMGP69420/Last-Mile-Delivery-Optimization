import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MapPin,
  Route,
  Layers,
  Navigation,
  FileSpreadsheet,
} from 'lucide-react';

export const HubTerminalCard: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="panel-card rounded-xl p-5 flex flex-col justify-between space-y-5 border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900/90 transition-colors">
      <div>
        {/* Terminal Header */}
        <div className="flex items-start space-x-2.5">
          <div className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 flex items-center justify-center text-slate-600 dark:text-slate-300 mt-0.5">
            <MapPin className="w-4 h-4" strokeWidth={1.5} />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 tracking-tight">Central Dispatch Terminal</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">Urban logistics operations</p>
          </div>
        </div>
      </div>

      {/* Dispatch Command Actions Button Grid */}
      <div className="space-y-2 pt-1">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block mb-1">
          Quick actions
        </span>

        {/* Full-width Primary Button */}
        <button
          onClick={() => navigate('/admin/optimizer')}
          className="w-full py-2 px-3 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs transition-colors flex items-center justify-center space-x-2"
          type="button"
        >
          <Route className="w-4 h-4" strokeWidth={1.5} />
          <span>Route optimizer</span>
        </button>

        {/* Outlined Action Buttons */}
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => navigate('/admin/batches')}
            className="py-2 px-3 rounded-md bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors flex items-center justify-center space-x-1.5"
            type="button"
          >
            <Layers className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" strokeWidth={1.5} />
            <span>Batches</span>
          </button>

          <button
            onClick={() => navigate('/admin/tracking')}
            className="py-2 px-3 rounded-md bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors flex items-center justify-center space-x-1.5"
            type="button"
          >
            <Navigation className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" strokeWidth={1.5} />
            <span>Tracking</span>
          </button>
        </div>

        {/* Master Manifest */}
        <button
          onClick={() => navigate('/admin/deliveries')}
          className="w-full py-2 px-3 rounded-md bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors flex items-center justify-center space-x-1.5"
          type="button"
        >
          <FileSpreadsheet className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" strokeWidth={1.5} />
          <span>Master manifest</span>
        </button>
      </div>
    </div>
  );
};
