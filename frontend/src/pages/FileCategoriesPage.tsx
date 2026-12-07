import React, { useState, useEffect } from 'react';
import { ApiService } from '../services/api';
import { FolderTree, Search, Filter, HardDrive, File, Calendar, User, Folder } from 'lucide-react';
import { Badge } from '../components/common/Badge';

export const FileCategoriesPage: React.FC = () => {
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedExt, setSelectedExt] = useState<string>('All');
  const [files, setFiles] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const catData = await ApiService.getStorageCategories();
        setCategories(catData);
      } catch {
        // Fallback
      }
    };
    loadCategories();
  }, []);

  const loadFiles = async () => {
    setIsLoading(true);
    try {
      const res = await ApiService.request<any[]>('/files' + 
        `?category=${selectedCategory}&extension=${selectedExt}&search=${encodeURIComponent(searchQuery)}`
      );
      setFiles(res);
    } catch {
      // Fallback
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadFiles();
  }, [selectedCategory, selectedExt]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadFiles();
  };

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-800">
        <h2 className="text-xl font-black text-white tracking-tight flex items-center space-x-2.5">
          <FolderTree className="w-6 h-6 text-sky-400" />
          <span>Multi-Dimensional File Categorization</span>
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Group, filter, and inspect files across 7 enterprise dimensions: Type, Extension, Size, Created Date, Modified Date, Owner, and Folder.
        </p>
      </div>

      {/* Category Selection Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <button
          onClick={() => { setSelectedCategory('All'); setSelectedExt('All'); }}
          className={`p-3 rounded-xl border text-left transition-all ${
            selectedCategory === 'All'
              ? 'bg-sky-500/10 border-sky-500/40 text-sky-400 shadow-md'
              : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:border-slate-700'
          }`}
        >
          <div className="text-[10px] uppercase font-bold text-slate-500">All Files</div>
          <div className="text-sm font-extrabold text-white mt-1">Complete</div>
          <div className="text-[10px] text-slate-400 mt-0.5">Every category</div>
        </button>

        {categories.map((c) => (
          <button
            key={c.name}
            onClick={() => { setSelectedCategory(c.name); setSelectedExt('All'); }}
            className={`p-3 rounded-xl border text-left transition-all ${
              selectedCategory === c.name
                ? 'bg-sky-500/10 border-sky-500/40 text-sky-400 shadow-md'
                : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center space-x-1.5">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: c.color }} />
              <span className="text-[10px] uppercase font-bold text-slate-400 truncate">{c.name}</span>
            </div>
            <div className="text-sm font-extrabold text-white mt-1 font-mono">{c.value_formatted}</div>
            <div className="text-[10px] text-slate-500 font-mono">{c.count} files</div>
          </button>
        ))}
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <form onSubmit={handleSearch} className="flex-1 flex space-x-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search file name, keyword, or path..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500"
            />
          </div>
          <button
            type="submit"
            className="px-3.5 py-1.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs rounded-lg shadow-sm"
          >
            Filter
          </button>
        </form>

        <div className="flex items-center space-x-3 text-xs text-slate-400">
          <span>Active Category: <strong className="text-white">{selectedCategory}</strong></span>
          <span>•</span>
          <span className="font-mono">{files.length} records retrieved</span>
        </div>
      </div>

      {/* Files Table */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 uppercase font-mono text-[11px] border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">File Name</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Extension</th>
                <th className="py-3 px-4">Size</th>
                <th className="py-3 px-4">Folder Location</th>
                <th className="py-3 px-4">Modified Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {files.map((f) => (
                <tr key={f.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="py-3 px-4 font-semibold text-white">
                    <div className="flex items-center space-x-2">
                      <File className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                      <span className="truncate max-w-xs">{f.file_name}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <Badge label={f.category} variant="cyan" size="sm" />
                  </td>
                  <td className="py-3 px-4 font-mono uppercase text-slate-400 text-[11px]">
                    .{f.extension}
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-white">
                    {(f.size / (1024 * 1024)).toFixed(2)} MB
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-400 truncate max-w-xs" title={f.path}>
                    {f.folder_path}
                  </td>
                  <td className="py-3 px-4 text-slate-400 font-mono text-[11px]">
                    {f.modified_date ? new Date(f.modified_date).toLocaleDateString() : 'N/A'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
