import React, { useState, useEffect, useRef } from 'react';
import { ApiService } from '../services/api';
import { useWebSocket } from '../context/WebSocketContext';
import { ProgressBar } from '../components/common/ProgressBar';
import {
  Scan,
  Folder,
  FolderOpen,
  Play,
  Pause,
  Square,
  HardDrive,
  Settings2,
  FileCheck,
  Zap,
  Clock,
  CheckCircle2,
  AlertCircle,
  UploadCloud,
  FileUp,
  FolderUp,
  Trash2,
  X
} from 'lucide-react';

const formatFileSize = (bytes: number): string => {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const val = bytes / Math.pow(1024, idx);
  return idx === 0 ? `${bytes} B` : `${val.toFixed(2)} ${units[idx]}`;
};

export const ScanSetupPage: React.FC<{ onNavigateToDashboard?: () => void }> = ({ onNavigateToDashboard }) => {
  const { scanProgress } = useWebSocket();

  // Direct Upload states
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const [stagedFiles, setStagedFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadResult, setUploadResult] = useState<any | null>(null);
  const [isClearing, setIsClearing] = useState<boolean>(false);

  // Setup form states (local folder scan)
  const [targetFolder, setTargetFolder] = useState<string>('');
  const [recursive, setRecursive] = useState<boolean>(true);
  const [ignoreHidden, setIgnoreHidden] = useState<boolean>(true);
  const [excludeExts, setExcludeExts] = useState<string>('tmp, log, bak');
  const [minFileSizeMB, setMinFileSizeMB] = useState<number>(0);
  const [hashAlgorithm, setHashAlgorithm] = useState<string>('SHA-256');

  // Directory browser modal
  const [showBrowser, setShowBrowser] = useState<boolean>(false);
  const [browserItems, setBrowserItems] = useState<any[]>([]);
  const [currentBrowsePath, setCurrentBrowsePath] = useState<string>('');

  // Active scan status
  const [scanState, setScanState] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  // Sync scan status from backend
  const fetchStatus = async () => {
    try {
      const data = await ApiService.getScanStatus();
      setScanState(data);
    } catch {
      // Backend not reached
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  // Use live WebSocket update if active
  const liveStatus = scanProgress || scanState;
  const isScanning = liveStatus?.status === 'scanning';
  const isPaused = liveStatus?.status === 'paused';

  const addFilesToStage = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const incoming = Array.from(fileList);
    setStagedFiles((prev) => [...prev, ...incoming]);
    setErrorMsg(null);
    setUploadResult(null);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    addFilesToStage(e.dataTransfer.files);
  };

  const handleRemoveStagedFile = (index: number) => {
    setStagedFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleUploadFiles = async () => {
    if (stagedFiles.length === 0) return;
    setIsUploading(true);
    setUploadProgress(0);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      const res = await ApiService.uploadFiles(stagedFiles, (pct) => {
        setUploadProgress(pct);
      });
      setUploadResult(res);
      setStagedFiles([]);
      fetchStatus();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to upload files.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleClearAllStorage = async () => {
    if (!window.confirm('Remove all uploaded and scanned files from the workspace?')) {
      return;
    }
    setIsClearing(true);
    setErrorMsg(null);
    try {
      const res = await ApiService.clearAllStorage();
      setUploadResult(null);
      setStagedFiles([]);
      setInfoMsg(res.message || 'Workspace cleared. Zero files stored.');
      fetchStatus();
      setTimeout(() => setInfoMsg(null), 4000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to clear storage.');
    } finally {
      setIsClearing(false);
    }
  };

  const handleStartScan = async () => {
    if (!targetFolder.trim()) {
      setErrorMsg('Please enter or browse for a local folder path to scan, or upload files above.');
      return;
    }
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const exts = excludeExts.split(',').map(e => e.trim()).filter(Boolean);
      const res = await ApiService.startScan({
        folder_path: targetFolder,
        recursive,
        ignore_hidden: ignoreHidden,
        exclude_extensions: exts,
        min_file_size_bytes: minFileSizeMB * 1024 * 1024,
        hash_algorithm: hashAlgorithm
      });
      setScanState(res);
      window.dispatchEvent(new Event('sfc-storage-updated'));
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to start scan.');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePauseScan = async () => {
    if (!liveStatus?.id) return;
    try {
      await ApiService.pauseScan(liveStatus.id);
      fetchStatus();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleResumeScan = async () => {
    if (!liveStatus?.id) return;
    try {
      await ApiService.resumeScan(liveStatus.id);
      fetchStatus();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleStopScan = async () => {
    if (!liveStatus?.id) return;
    try {
      await ApiService.stopScan(liveStatus.id);
      fetchStatus();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const openFolderBrowser = async (path?: string) => {
    setShowBrowser(true);
    try {
      const items = await ApiService.browseDirectories(path || undefined);
      setBrowserItems(items);
      setCurrentBrowsePath(path || 'User Home');
    } catch {
      setBrowserItems([]);
      setCurrentBrowsePath(path || '');
    }
  };

  const totalStagedBytes = stagedFiles.reduce((acc, f) => acc + f.size, 0);

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800 gap-3">
        <div>
          <h2 className="text-xl font-black text-white tracking-tight flex items-center space-x-2.5">
            <Scan className="w-6 h-6 text-sky-400" />
            <span>Upload Files & Scan Configuration</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Upload your own files or folders directly from your PC, or scan a local directory path for real-time SHA-256 duplicate detection.
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={handleClearAllStorage}
            disabled={isClearing}
            className="px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 font-bold text-xs transition-all flex items-center space-x-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{isClearing ? 'Clearing...' : 'Clear All Files'}</span>
          </button>

          {(liveStatus?.status === 'completed' || uploadResult) && (
            <button
              onClick={onNavigateToDashboard}
              className="px-3.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs shadow-md shadow-sky-500/20 transition-all flex items-center space-x-1.5"
            >
              <span>View Analysis Dashboard</span>
              <span>➔</span>
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {infoMsg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{infoMsg}</span>
        </div>
      )}

      {/* DIRECT FILE & FOLDER UPLOAD CENTER */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-6 shadow-lg space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800 gap-2">
          <div className="flex items-center space-x-2 text-sm font-bold text-white">
            <UploadCloud className="w-5 h-5 text-sky-400" />
            <span>Upload Your Own Files or Folders</span>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            Instant SHA-256 Duplicate Detection & Categorization
          </span>
        </div>

        {/* Hidden native inputs */}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => {
            addFilesToStage(e.target.files);
            e.target.value = '';
          }}
        />
        <input
          ref={folderInputRef}
          type="file"
          multiple
          {...({ webkitdirectory: '', directory: '' } as any)}
          className="hidden"
          onChange={(e) => {
            addFilesToStage(e.target.files);
            e.target.value = '';
          }}
        />

        {/* Dropzone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-xl p-8 text-center transition-all ${
            isDragging
              ? 'border-sky-400 bg-sky-500/10'
              : 'border-slate-700 bg-slate-950/60 hover:border-slate-600'
          }`}
        >
          <UploadCloud className={`w-10 h-10 mx-auto mb-3 ${isDragging ? 'text-sky-400' : 'text-slate-500'}`} />
          <div className="text-sm font-bold text-white">
            Drag & drop your files here
          </div>
          <p className="text-xs text-slate-400 mt-1 mb-4">
            Supports documents, images, videos, archives, code, or entire folders. Duplicate copies are automatically flagged.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs flex items-center space-x-2 transition-all shadow-md shadow-sky-500/20"
            >
              <FileUp className="w-4 h-4" />
              <span>Select Files</span>
            </button>
            <button
              type="button"
              onClick={() => folderInputRef.current?.click()}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 font-bold text-xs flex items-center space-x-2 transition-all"
            >
              <FolderUp className="w-4 h-4 text-sky-400" />
              <span>Select Folder</span>
            </button>
          </div>
        </div>

        {/* Staged Files Preview & Upload Trigger */}
        {stagedFiles.length > 0 && (
          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="text-xs font-bold text-white">
                Staged for Upload: <span className="text-sky-400 font-mono">{stagedFiles.length} files</span> ({formatFileSize(totalStagedBytes)})
              </div>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => setStagedFiles([])}
                  className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs"
                >
                  Clear Selection
                </button>
                <button
                  type="button"
                  onClick={handleUploadFiles}
                  disabled={isUploading}
                  className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-emerald-500 to-sky-500 hover:from-emerald-400 hover:to-sky-400 text-slate-950 font-bold text-xs flex items-center space-x-1.5 shadow-md"
                >
                  <UploadCloud className="w-4 h-4" />
                  <span>{isUploading ? `Uploading (${uploadProgress}%)...` : 'Upload & Analyze Duplicates'}</span>
                </button>
              </div>
            </div>

            {isUploading && (
              <ProgressBar progress={uploadProgress} color="from-emerald-400 to-sky-500" height="h-2.5" showText />
            )}

            <div className="max-h-44 overflow-y-auto divide-y divide-slate-800/60 pr-1">
              {stagedFiles.map((file, idx) => (
                <div key={`${file.name}-${idx}`} className="py-2 flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-2 truncate pr-3">
                    <FileCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    <span className="font-mono text-slate-200 truncate">
                      {(file as any).webkitRelativePath || file.name}
                    </span>
                  </div>
                  <div className="flex items-center space-x-3 shrink-0">
                    <span className="font-mono text-slate-400">{formatFileSize(file.size)}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveStagedFile(idx)}
                      className="text-slate-500 hover:text-rose-400"
                      title="Remove file"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Instant Upload Analysis Summary */}
        {uploadResult && (
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-start space-x-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-white">
                  Successfully uploaded & analyzed {uploadResult.files_uploaded} files ({uploadResult.total_size_formatted})
                </div>
                <div className="text-slate-300 mt-0.5 font-mono">
                  Duplicates Detected: <span className="text-amber-400 font-bold">{uploadResult.duplicates_identified}</span> • Recoverable Space: <span className="text-emerald-400 font-bold">{uploadResult.recoverable_bytes_formatted}</span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onNavigateToDashboard}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shrink-0"
            >
              Open Analytics ➔
            </button>
          </div>
        )}
      </div>

      {/* Main Grid: Local Folder Scan Setup Form + Live Monitor Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Form: Scan Settings */}
        <div className="lg:col-span-7 bg-slate-900/90 border border-slate-800 rounded-xl p-6 shadow-lg space-y-5">
          <div className="flex items-center space-x-2 pb-3 border-b border-slate-800 text-sm font-bold text-white">
            <Settings2 className="w-4 h-4 text-sky-400" />
            <span>Local Folder Scanner (Optional Direct Path Scan)</span>
          </div>

          {/* Folder Path Selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase text-slate-400 tracking-wider">
              Target Directory Path
            </label>
            <div className="flex space-x-2">
              <div className="relative flex-1">
                <Folder className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                <input
                  type="text"
                  value={targetFolder}
                  onChange={(e) => setTargetFolder(e.target.value)}
                  placeholder="Enter a folder path on your machine or click Browse..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-sky-500"
                />
              </div>
              <button
                type="button"
                onClick={() => openFolderBrowser(targetFolder)}
                className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg border border-slate-700 flex items-center space-x-1.5 transition-all"
              >
                <FolderOpen className="w-4 h-4 text-sky-400" />
                <span>Browse</span>
              </button>
            </div>
          </div>

          {/* Toggles Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex items-center space-x-3 p-3 bg-slate-950/60 border border-slate-800 rounded-lg cursor-pointer hover:border-slate-700">
              <input
                type="checkbox"
                checked={recursive}
                onChange={(e) => setRecursive(e.target.checked)}
                className="rounded border-slate-700 text-sky-500 focus:ring-sky-500"
              />
              <div>
                <div className="text-xs font-semibold text-white">Recursive Subfolders</div>
                <div className="text-[10px] text-slate-400">Traverse full directory tree hierarchy</div>
              </div>
            </label>

            <label className="flex items-center space-x-3 p-3 bg-slate-950/60 border border-slate-800 rounded-lg cursor-pointer hover:border-slate-700">
              <input
                type="checkbox"
                checked={ignoreHidden}
                onChange={(e) => setIgnoreHidden(e.target.checked)}
                className="rounded border-slate-700 text-sky-500 focus:ring-sky-500"
              />
              <div>
                <div className="text-xs font-semibold text-white">Ignore Hidden Files</div>
                <div className="text-[10px] text-slate-400">Skip dotfiles (.git, .DS_Store, etc.)</div>
              </div>
            </label>
          </div>

          {/* Exclusions & Min Size */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase text-slate-400 tracking-wider">
                Exclude Extensions
              </label>
              <input
                type="text"
                value={excludeExts}
                onChange={(e) => setExcludeExts(e.target.value)}
                placeholder="tmp, log, bak, lock"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-sky-500"
              />
              <p className="text-[10px] text-slate-500">Comma-separated extension list</p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase text-slate-400 tracking-wider">
                Minimum File Size (MB)
              </label>
              <input
                type="number"
                min="0"
                value={minFileSizeMB}
                onChange={(e) => setMinFileSizeMB(Number(e.target.value))}
                placeholder="0 for all files"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-sky-500"
              />
              <p className="text-[10px] text-slate-500">Ignore small files below threshold</p>
            </div>
          </div>

          {/* Hash Algorithm Selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase text-slate-400 tracking-wider">
              Cryptographic Hash Algorithm
            </label>
            <div className="grid grid-cols-2 gap-3">
              {['SHA-256', 'MD5'].map((algo) => (
                <button
                  key={algo}
                  type="button"
                  onClick={() => setHashAlgorithm(algo)}
                  className={`p-2.5 rounded-lg border text-xs font-mono font-bold flex items-center justify-between transition-all ${
                    hashAlgorithm === algo
                      ? 'bg-sky-500/10 border-sky-500/50 text-sky-400 shadow-sm'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <span>{algo} {algo === 'SHA-256' ? '(Recommended Standard)' : '(Legacy Faster)'}</span>
                  {hashAlgorithm === algo && <CheckCircle2 className="w-4 h-4 text-sky-400" />}
                </button>
              ))}
            </div>
          </div>

          {/* Scan Action Controls */}
          <div className="pt-3 border-t border-slate-800 flex flex-wrap gap-3">
            {!isScanning && !isPaused ? (
              <button
                onClick={handleStartScan}
                disabled={isLoading}
                className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-sky-500/25 flex items-center justify-center space-x-2 transition-all"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{isLoading ? 'Starting Engine...' : 'Start Directory Scan'}</span>
              </button>
            ) : isPaused ? (
              <button
                onClick={handleResumeScan}
                className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg shadow-emerald-600/25 flex items-center justify-center space-x-2 transition-all"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Resume Scan</span>
              </button>
            ) : (
              <button
                onClick={handlePauseScan}
                className="flex-1 py-2.5 px-4 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs shadow-lg shadow-amber-600/25 flex items-center justify-center space-x-2 transition-all"
              >
                <Pause className="w-4 h-4 fill-current" />
                <span>Pause Scan</span>
              </button>
            )}

            {(isScanning || isPaused) && (
              <button
                onClick={handleStopScan}
                className="py-2.5 px-4 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 text-rose-400 border border-rose-600/40 font-bold text-xs flex items-center space-x-2 transition-all"
              >
                <Square className="w-4 h-4 fill-current" />
                <span>Stop Scan</span>
              </button>
            )}
          </div>
        </div>

        {/* Right Panel: Live Execution Monitor & Telemetry */}
        <div className="lg:col-span-5 bg-slate-900/90 border border-slate-800 rounded-xl p-6 shadow-lg flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2 text-sm font-bold text-white">
                <Zap className="w-4 h-4 text-amber-400" />
                <span>Engine Telemetry & Progress</span>
              </div>
              <span
                className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold uppercase ${
                  isScanning
                    ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30 animate-pulse'
                    : liveStatus?.status === 'completed'
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {liveStatus?.status || 'IDLE'}
              </span>
            </div>

            {/* Main Progress Gauge */}
            <div className="space-y-2 bg-slate-950/70 p-4 rounded-xl border border-slate-800">
              <div className="flex justify-between items-baseline font-mono">
                <span className="text-xs text-slate-400">Scan Completion</span>
                <span className="text-2xl font-black text-white">
                  {(liveStatus?.progress_percentage || 0).toFixed(1)}%
                </span>
              </div>
              <ProgressBar
                progress={liveStatus?.progress_percentage || 0}
                color={isScanning ? 'from-amber-400 via-sky-500 to-indigo-600' : 'from-emerald-400 to-sky-500'}
                height="h-3.5"
              />
              <div className="flex justify-between text-[11px] text-slate-500 font-mono pt-1">
                <span>Processed: {liveStatus?.files_processed || 0} files</span>
                <span>Total: {liveStatus?.total_files || 0} files</span>
              </div>
            </div>

            {/* Currently Processing File Indicator */}
            <div className="space-y-1">
              <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                Current Streaming File
              </div>
              <div className="bg-slate-950 px-3 py-2 rounded-lg border border-slate-800 font-mono text-xs text-sky-400 truncate flex items-center space-x-2">
                <FileCheck className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span className="truncate">{liveStatus?.current_file || 'Awaiting task stream...'}</span>
              </div>
            </div>

            {/* 4-Stat Telemetry Grid */}
            <div className="grid grid-cols-2 gap-3 font-mono">
              <div className="bg-slate-950/60 p-3 rounded-lg border border-slate-800">
                <div className="text-[10px] text-slate-500 uppercase flex items-center space-x-1">
                  <Zap className="w-3 h-3 text-amber-400" />
                  <span>Throughput</span>
                </div>
                <div className="text-base font-bold text-white mt-1">
                  {liveStatus?.throughput_fps || 0} <span className="text-xs font-normal text-slate-400">fps</span>
                </div>
              </div>

              <div className="bg-slate-950/60 p-3 rounded-lg border border-slate-800">
                <div className="text-[10px] text-slate-500 uppercase flex items-center space-x-1">
                  <Clock className="w-3 h-3 text-sky-400" />
                  <span>ETA Remaining</span>
                </div>
                <div className="text-base font-bold text-white mt-1">
                  {liveStatus?.eta_seconds ? `${liveStatus.eta_seconds}s` : '0s'}
                </div>
              </div>

              <div className="bg-slate-950/60 p-3 rounded-lg border border-slate-800">
                <div className="text-[10px] text-slate-500 uppercase">Duplicates Identified</div>
                <div className="text-base font-bold text-amber-400 mt-1">
                  {liveStatus?.duplicates_found || 0} files
                </div>
              </div>

              <div className="bg-slate-950/60 p-3 rounded-lg border border-slate-800">
                <div className="text-[10px] text-slate-500 uppercase">Recoverable Storage</div>
                <div className="text-base font-bold text-emerald-400 mt-1">
                  {liveStatus?.recoverable_bytes_formatted || '0 B'}
                </div>
              </div>
            </div>
          </div>

          {/* Local Workstation Agent Card */}
          <div className="p-3 bg-sky-950/30 border border-sky-800/40 rounded-xl flex items-center space-x-3 text-xs">
            <div className="p-2 bg-sky-500/20 text-sky-400 rounded-lg">
              <HardDrive className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-white">Real-Time Desktop Agent Ready</div>
              <div className="text-[11px] text-slate-400">
                Upload files directly above or connect the Python desktop agent to stream local PC folders.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Directory Browse Modal */}
      {showBrowser && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2 text-sm font-bold text-white">
                <FolderOpen className="w-4 h-4 text-sky-400" />
                <span>Select Workstation Directory</span>
              </div>
              <button
                onClick={() => setShowBrowser(false)}
                className="text-slate-400 hover:text-white text-xs px-2 py-1 rounded"
              >
                ✕ Close
              </button>
            </div>

            <div className="text-xs font-mono text-slate-400 bg-slate-950 p-2.5 rounded-lg border border-slate-800 truncate">
              Path: {currentBrowsePath || 'Root'}
            </div>

            <div className="max-h-72 overflow-y-auto space-y-1 pr-1">
              {browserItems.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-500 font-mono">
                  No subdirectories found at this path.
                </div>
              ) : (
                browserItems.filter(item => item.is_directory).map((item) => (
                  <div
                    key={item.path}
                    onClick={() => openFolderBrowser(item.path)}
                    className="flex items-center justify-between p-2.5 rounded-lg bg-slate-950/60 hover:bg-slate-800/80 cursor-pointer border border-transparent hover:border-slate-700 transition-all text-xs"
                  >
                    <div className="flex items-center space-x-2 truncate">
                      <Folder className="w-4 h-4 text-sky-400 shrink-0" />
                      <span className="font-medium text-slate-200 truncate">{item.name}</span>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setTargetFolder(item.path);
                        setShowBrowser(false);
                      }}
                      className="px-2 py-1 bg-sky-500/20 hover:bg-sky-500/30 text-sky-400 rounded text-[11px] font-bold shrink-0"
                    >
                      Select
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-800">
              <button
                onClick={() => {
                  if (currentBrowsePath && currentBrowsePath !== 'User Home') {
                    setTargetFolder(currentBrowsePath);
                  }
                  setShowBrowser(false);
                }}
                className="px-4 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs rounded-lg shadow-md"
              >
                Use Current Directory
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
