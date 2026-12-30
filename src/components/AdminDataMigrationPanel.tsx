import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  FileJson,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Upload,
  XCircle,
} from 'lucide-react';
import {
  Category,
  OrderFormTemplate,
  Product,
  StoreSettings,
} from '../types';
import {
  buildMarketplaceExportBundle,
  computeMergedImportPlan,
  downloadExportBundleAsJson,
  ExportSummary,
  ImportAnalysisResult,
  ImportConflictMode,
  ImportExecutionPlan,
  validateAndAnalyzeImportJson,
} from '../utils/dataMigration';

export interface ImportApplyPayload {
  nextCategories: Category[];
  nextProducts: Product[];
  nextSettings: StoreSettings;
  nextOrderForms: OrderFormTemplate[];
  categoriesToWrite: Category[];
  productsToWrite: Product[];
  orderFormsToWrite: OrderFormTemplate[];
  settingsToWrite: StoreSettings | null;
}

export interface ImportApplyResult {
  firestoreSynced: boolean;
  error?: string;
}

interface AdminDataMigrationPanelProps {
  categories: Category[];
  products: Product[];
  settings: StoreSettings;
  orderForms: OrderFormTemplate[];
  onImportData: (payload: ImportApplyPayload) => Promise<ImportApplyResult>;
}

export const AdminDataMigrationPanel: React.FC<AdminDataMigrationPanelProps> = ({
  categories,
  products,
  settings,
  orderForms,
  onImportData,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Export State
  const [isExporting, setIsExporting] = useState(false);
  const [exportResult, setExportResult] = useState<{
    fileName: string;
    exportedAt: string;
    integrityHash: string;
    summary: ExportSummary;
  } | null>(null);

  // Import State
  const [selectedFileName, setSelectedFileName] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<ImportAnalysisResult | null>(null);
  const [conflictMode, setConflictMode] = useState<ImportConflictMode>('skip_duplicates');
  const [includeCategories, setIncludeCategories] = useState(true);
  const [includeProducts, setIncludeProducts] = useState(true);
  const [includeSettings, setIncludeSettings] = useState(false);
  const [includeOrderForms, setIncludeOrderForms] = useState(true);
  const [isImporting, setIsImporting] = useState(false);
  const [importDoneResult, setImportDoneResult] = useState<{
    summary: ImportExecutionPlan['summary'];
    firestoreSynced: boolean;
    error?: string;
    sourceOrigin: string;
  } | null>(null);

  const liveCounts = useMemo(() => {
    const subCategoriesCount = categories.reduce(
      (sum, c) => sum + (c.subCategories?.filter((s) => s.id !== 'all').length || 0),
      0
    );
    const customSlidesCount = (settings.heroSlides || []).filter((u) => Boolean(u?.trim())).length;
    const bannersCount =
      customSlidesCount > 0 ? customSlidesCount : settings.heroBackgroundImage?.trim() ? 1 : 0;
    return {
      categories: categories.length,
      subCategories: subCategoriesCount,
      products: products.length,
      banners: bannersCount,
      orderForms: orderForms.length,
      noticeActive: Boolean(settings.showNoticeBox && settings.noticeBoxMessage?.trim()),
    };
  }, [categories, products, settings, orderForms]);

  const currentMergePlan = useMemo(() => {
    if (!analysis || !analysis.isValidFile) return null;
    return computeMergedImportPlan(
      analysis,
      { categories, products, settings, orderForms },
      {
        conflictMode,
        includeCategories,
        includeProducts,
        includeSettings,
        includeOrderForms,
      }
    );
  }, [
    analysis,
    categories,
    products,
    settings,
    orderForms,
    conflictMode,
    includeCategories,
    includeProducts,
    includeSettings,
    includeOrderForms,
  ]);

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const bundle = await buildMarketplaceExportBundle({
        categories,
        products,
        settings,
        orderForms,
      });
      const fileName = downloadExportBundleAsJson(bundle);
      setExportResult({
        fileName,
        exportedAt: bundle.exportedAt,
        integrityHash: bundle.integrityHash,
        summary: bundle.summary,
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFileName(file.name);
    setImportDoneResult(null);
    setIsAnalyzing(true);

    try {
      const text = await file.text();
      const res = await validateAndAnalyzeImportJson(text, {
        categories,
        products,
        settings,
        orderForms,
      });
      setAnalysis(res);

      if (res.isValidFile) {
        // Default safely: never auto-overwrite customized settings; if settings are untouched demo default, pre-check
        setIncludeCategories(res.validCategories.length > 0);
        setIncludeProducts(res.validProducts.length > 0);
        setIncludeOrderForms(res.validOrderForms.length > 0);
        setIncludeSettings(
          Boolean(res.validSettings && res.duplicateBreakdown.isCurrentSettingsDemoDefault)
        );
        // Safe default: if only demo items match IDs, update_demo_only keeps custom items untouched while upgrading defaults; otherwise skip_duplicates
        const hasOnlyDemoMatches =
          (res.duplicateBreakdown.matchingCategoryIds.length ===
            res.duplicateBreakdown.matchingDemoCategoryIds.length &&
            res.duplicateBreakdown.matchingProductIds.length ===
              res.duplicateBreakdown.matchingDemoProductIds.length) &&
          (res.duplicateBreakdown.matchingDemoCategoryIds.length > 0 ||
            res.duplicateBreakdown.matchingDemoProductIds.length > 0);

        setConflictMode(hasOnlyDemoMatches ? 'update_demo_only' : 'skip_duplicates');
      }
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleResetImportPreview = () => {
    setSelectedFileName('');
    setAnalysis(null);
    setImportDoneResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleConfirmImport = async () => {
    if (!analysis?.isValidFile || !currentMergePlan) return;
    setIsImporting(true);
    try {
      const result = await onImportData({
        nextCategories: currentMergePlan.nextCategories,
        nextProducts: currentMergePlan.nextProducts,
        nextSettings: currentMergePlan.nextSettings,
        nextOrderForms: currentMergePlan.nextOrderForms,
        categoriesToWrite: currentMergePlan.categoriesToWrite,
        productsToWrite: currentMergePlan.productsToWrite,
        orderFormsToWrite: currentMergePlan.orderFormsToWrite,
        settingsToWrite: currentMergePlan.settingsToWrite,
      });
      setImportDoneResult({
        summary: currentMergePlan.summary,
        firestoreSynced: result.firestoreSynced,
        error: result.error,
        sourceOrigin: analysis.sourceOrigin,
      });
      setAnalysis(null);
      setSelectedFileName('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* SECTION 1: SAFE EXPORT DATA (OLD DOMAIN) */}
      <div className="rounded-2xl border border-indigo-100 dark:border-zinc-800 bg-indigo-50/55 dark:bg-zinc-900/60 p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Database className="h-4 w-4 text-purple-600 dark:text-purple-400" />
              <span>১. নিরাপদ ডেটা এক্সপোর্ট (Export Data — পুরাতন ডোমেইন)</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
              সকল আসল প্রোডাক্ট, ক্যাটাগরি, সাব-ক্যাটাগরি, ইমেজ, মূল্য, ব্যানার, নোটিশ ও স্টোর সেটিংস একটি ভেরিফায়েড JSON ব্যাকআপ ফাইলে ডাউনলোড করুন।
            </p>
          </div>
          <button
            type="button"
            onClick={handleExport}
            disabled={isExporting}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-md hover:brightness-110 disabled:opacity-60 transition-all shrink-0 tap-effect"
          >
            {isExporting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>ব্যাকআপ তৈরি হচ্ছে...</span>
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                <span>সব ডেটা এক্সপোর্ট করুন (JSON)</span>
              </>
            )}
          </button>
        </div>

        {/* Current Live Inventory Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <div className="rounded-xl border border-indigo-100 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-3">
            <span className="block text-[10px] font-bold text-slate-500">ক্যাটাগরি</span>
            <span className="text-base font-black text-slate-900 dark:text-white">{liveCounts.categories}</span>
          </div>
          <div className="rounded-xl border border-indigo-100 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-3">
            <span className="block text-[10px] font-bold text-slate-500">সাব-ক্যাটাগরি</span>
            <span className="text-base font-black text-slate-900 dark:text-white">{liveCounts.subCategories}</span>
          </div>
          <div className="rounded-xl border border-indigo-100 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-3">
            <span className="block text-[10px] font-bold text-slate-500">প্রোডাক্ট</span>
            <span className="text-base font-black text-purple-700 dark:text-purple-400">{liveCounts.products}</span>
          </div>
          <div className="rounded-xl border border-indigo-100 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-3">
            <span className="block text-[10px] font-bold text-slate-500">ব্যানার / স্লাইড</span>
            <span className="text-base font-black text-slate-900 dark:text-white">{liveCounts.banners}</span>
          </div>
          <div className="rounded-xl border border-indigo-100 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-3">
            <span className="block text-[10px] font-bold text-slate-500">নোটিশ বক্স</span>
            <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
              {liveCounts.noticeActive ? 'সক্রিয়' : 'বন্ধ'}
            </span>
          </div>
          <div className="rounded-xl border border-indigo-100 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-3">
            <span className="block text-[10px] font-bold text-slate-500">অর্ডার ফর্ম</span>
            <span className="text-base font-black text-slate-900 dark:text-white">{liveCounts.orderForms}</span>
          </div>
        </div>

        {/* Post-Export Confirmation Summary */}
        {exportResult && (
          <div className="mt-4 rounded-xl border border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/90 dark:bg-emerald-950/40 p-4 text-xs">
            <div className="flex items-center gap-2 font-extrabold text-emerald-800 dark:text-emerald-300 mb-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>ব্যাকআপ সফলভাবে এক্সপোর্ট হয়েছে: {exportResult.fileName}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-emerald-900 dark:text-emerald-200">
              <span>ক্যাটাগরি: <strong>{exportResult.summary.categoriesCount}</strong></span>
              <span>সাব-ক্যাটাগরি: <strong>{exportResult.summary.subCategoriesCount}</strong></span>
              <span>প্রোডাক্ট: <strong>{exportResult.summary.productsCount}</strong></span>
              <span>অর্ডার ফর্ম: <strong>{exportResult.summary.orderFormsCount}</strong></span>
            </div>
            <p className="mt-2 text-[10px] font-mono text-emerald-700 dark:text-emerald-400 break-all">
              SHA-256 Checksum: {exportResult.integrityHash}
            </p>
          </div>
        )}
      </div>

      {/* SECTION 2: SAFE IMPORT DATA (NEW CUSTOM DOMAIN) */}
      <div className="rounded-2xl border border-indigo-100 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-5 sm:p-6">
        <div className="mb-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Upload className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <span>২. নিরাপদ ডেটা ইমপোর্ট (Import Data — নতুন কাস্টম ডোমেইন)</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
            পুরাতন ডোমেইন থেকে ডাউনলোড করা <code className="font-mono text-purple-700 dark:text-purple-400">.json</code> ব্যাকআপ ফাইলটি আপলোড করুন। ইমপোর্ট করার আগে যাচাইকরণ, ডুপ্লিকেট ডিটেকশন এবং সম্পূর্ণ প্রিভিউ দেখানো হবে — আপনার কনফার্মেশন ছাড়া কোনো ডেটা পরিবর্তন বা ডিলিট হবে না।
          </p>
        </div>

        {/* File Picker */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <label className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 dark:border-zinc-700 bg-indigo-50/70 dark:bg-zinc-900 px-4 py-2.5 text-xs font-bold text-indigo-800 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-zinc-800 cursor-pointer transition-colors">
            <FileJson className="h-4 w-4" />
            <span>ব্যাকআপ JSON ফাইল নির্বাচন করুন</span>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
          {selectedFileName && (
            <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-zinc-300">
              <span className="font-mono bg-slate-100 dark:bg-zinc-900 px-2.5 py-1 rounded-lg">
                {selectedFileName}
              </span>
              <button
                type="button"
                onClick={handleResetImportPreview}
                className="text-xs font-semibold text-red-600 hover:underline"
              >
                বাতিল করুন
              </button>
            </div>
          )}
        </div>

        {isAnalyzing && (
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-indigo-50 dark:bg-zinc-900 p-4 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>ফাইলের নিরাপত্তা, স্কিমা এবং ডুপ্লিকেট যাচাই করা হচ্ছে...</span>
          </div>
        )}

        {/* Fatal Validation Error */}
        {analysis && !analysis.isValidFile && (
          <div className="mt-4 rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 p-4 text-xs text-red-800 dark:text-red-200">
            <div className="flex items-start gap-2.5">
              <XCircle className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-extrabold">ইমপোর্ট ফাইল যাচাইয়ে ত্রুটি পাওয়া গেছে</p>
                <p className="mt-1">{analysis.fatalError}</p>
              </div>
            </div>
          </div>
        )}

        {/* Validation Preview & Confirmation Controls */}
        {analysis && analysis.isValidFile && currentMergePlan && (
          <div className="mt-5 space-y-4">
            {/* Integrity & Origin Banner */}
            <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/70 dark:bg-emerald-950/30 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-bold">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>
                  ভ্যালিডেশন সফল ({analysis.integrityStatus === 'verified' ? 'SHA-256 Verified' : 'Schema Verified'})
                </span>
              </div>
              <div className="text-[11px] text-slate-600 dark:text-zinc-400 font-mono">
                উৎস: {analysis.sourceOrigin} | সময়: {new Date(analysis.exportedAt).toLocaleString()}
              </div>
            </div>

            {/* Warnings / Rejected Records */}
            {(analysis.warnings.length > 0 || analysis.rejectedRecords.length > 0) && (
              <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-950/30 p-4 text-xs text-amber-900 dark:text-amber-200 space-y-1.5">
                <div className="flex items-center gap-2 font-extrabold">
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                  <span>সতর্কবার্তা ও বাতিলকৃত রেকর্ড ({analysis.rejectedRecords.length})</span>
                </div>
                {analysis.warnings.map((w, idx) => (
                  <p key={`warn-${idx}`} className="text-[11px]">• {w}</p>
                ))}
                {analysis.rejectedRecords.map((r, idx) => (
                  <p key={`rej-${idx}`} className="text-[11px] text-red-700 dark:text-red-300">
                    • [{r.section}] {r.label} ({r.id}): {r.reason}
                  </p>
                ))}
              </div>
            )}

            {/* Duplicate Detection Breakdown */}
            <div className="rounded-xl border border-indigo-100 dark:border-zinc-800 bg-indigo-50/45 dark:bg-zinc-900/60 p-4 space-y-3">
              <h4 className="text-xs font-extrabold text-slate-900 dark:text-white">
                ডুপ্লিকেট ডিটেকশন ও রেকর্ড বিশ্লেষণ
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="rounded-lg bg-white dark:bg-zinc-950 border border-indigo-100 dark:border-zinc-800 p-3">
                  <span className="font-bold text-slate-700 dark:text-zinc-300 block mb-1">ক্যাটাগরি ({analysis.validCategories.length})</span>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-400">নতুন: {analysis.duplicateBreakdown.newCategoryIds.length}</p>
                  <p className="text-[11px] text-amber-700 dark:text-amber-400">
                    একই ID: {analysis.duplicateBreakdown.matchingCategoryIds.length} (ডেমো: {analysis.duplicateBreakdown.matchingDemoCategoryIds.length})
                  </p>
                </div>

                <div className="rounded-lg bg-white dark:bg-zinc-950 border border-indigo-100 dark:border-zinc-800 p-3">
                  <span className="font-bold text-slate-700 dark:text-zinc-300 block mb-1">প্রোডাক্ট ({analysis.validProducts.length})</span>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-400">নতুন: {analysis.duplicateBreakdown.newProductIds.length}</p>
                  <p className="text-[11px] text-amber-700 dark:text-amber-400">
                    একই ID: {analysis.duplicateBreakdown.matchingProductIds.length} (ডেমো: {analysis.duplicateBreakdown.matchingDemoProductIds.length})
                  </p>
                  {analysis.duplicateBreakdown.duplicateProductTitles.length > 0 && (
                    <p className="text-[11px] text-orange-600 dark:text-orange-400">
                      একই নামের প্রোডাক্ট: {analysis.duplicateBreakdown.duplicateProductTitles.length}
                    </p>
                  )}
                </div>

                <div className="rounded-lg bg-white dark:bg-zinc-950 border border-indigo-100 dark:border-zinc-800 p-3">
                  <span className="font-bold text-slate-700 dark:text-zinc-300 block mb-1">ব্যানার ও সেটিংস</span>
                  <p className="text-[11px] text-slate-600 dark:text-zinc-400">
                    ব্যানার: {analysis.duplicateBreakdown.incomingBannersCount} | নোটিশ: {analysis.validSettings?.showNoticeBox ? 'সক্রিয়' : 'বন্ধ'}
                  </p>
                  <p className="text-[11px] text-indigo-700 dark:text-indigo-400">
                    বর্তমান সেটিংস: {analysis.duplicateBreakdown.isCurrentSettingsDemoDefault ? 'ডিফল্ট ডেমো' : 'কাস্টমাইজড'}
                  </p>
                </div>

                <div className="rounded-lg bg-white dark:bg-zinc-950 border border-indigo-100 dark:border-zinc-800 p-3">
                  <span className="font-bold text-slate-700 dark:text-zinc-300 block mb-1">অর্ডার ফর্ম ({analysis.validOrderForms.length})</span>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-400">নতুন: {analysis.duplicateBreakdown.newOrderFormIds.length}</p>
                  <p className="text-[11px] text-amber-700 dark:text-amber-400">
                    একই ID: {analysis.duplicateBreakdown.matchingOrderFormIds.length}
                  </p>
                </div>
              </div>

              {analysis.duplicateBreakdown.duplicateProductTitles.length > 0 && (
                <div className="rounded-lg border border-orange-200 dark:border-orange-900/50 bg-orange-50/70 dark:bg-orange-950/20 p-2.5 text-[11px] text-orange-800 dark:text-orange-300">
                  <strong>সম্ভাব্য ডুপ্লিকেট নাম শনাক্ত:</strong>{' '}
                  {analysis.duplicateBreakdown.duplicateProductTitles
                    .slice(0, 5)
                    .map((d) => `"${d.title}"`)
                    .join(', ')}
                  {analysis.duplicateBreakdown.duplicateProductTitles.length > 5 ? ' এবং আরও...' : ''}
                </div>
              )}
            </div>

            {/* Safe Conflict Strategy & Section Selection */}
            <div className="rounded-xl border border-indigo-100 dark:border-zinc-800 p-4 space-y-4">
              <div>
                <h4 className="text-xs font-extrabold text-slate-900 dark:text-white mb-2">
                  ডুপ্লিকেট / ম্যাচিং ID হ্যান্ডলিং নীতি (কোনো ডেটা ডিলিট হবে না)
                </h4>
                <div className="space-y-2 text-xs">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="radio"
                      name="conflictMode"
                      checked={conflictMode === 'skip_duplicates'}
                      onChange={() => setConflictMode('skip_duplicates')}
                      className="mt-0.5 text-purple-600 focus:ring-purple-500"
                    />
                    <span>
                      <strong className="text-slate-900 dark:text-white">নিরাপদ মার্জ — ডুপ্লিকেট স্কিপ করুন (Safe Merge)</strong>
                      <span className="block text-[11px] text-slate-500 dark:text-zinc-400">
                        শুধুমাত্র নতুন ক্যাটাগরি ও প্রোডাক্ট যোগ হবে; বিদ্যমান কোনো রেকর্ড পরিবর্তন বা ওভাররাইট হবে না।
                      </span>
                    </span>
                  </label>

                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="radio"
                      name="conflictMode"
                      checked={conflictMode === 'update_demo_only'}
                      onChange={() => setConflictMode('update_demo_only')}
                      className="mt-0.5 text-purple-600 focus:ring-purple-500"
                    />
                    <span>
                      <strong className="text-slate-900 dark:text-white">নতুন যোগ + শুধুমাত্র ডিফল্ট ডেমো আইটেম আপডেট করুন</strong>
                      <span className="block text-[11px] text-slate-500 dark:text-zinc-400">
                        নতুন আইটেম যোগ হবে এবং যেগুলো এখনও ডিফল্ট ডেমো অবস্থায় আছে শুধুমাত্র সেগুলো আসল ডেটা দিয়ে আপডেট হবে (কাস্টম ডেটা অক্ষত থাকবে)।
                      </span>
                    </span>
                  </label>

                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="radio"
                      name="conflictMode"
                      checked={conflictMode === 'update_matching'}
                      onChange={() => setConflictMode('update_matching')}
                      className="mt-0.5 text-purple-600 focus:ring-purple-500"
                    />
                    <span>
                      <strong className="text-slate-900 dark:text-white">সব ম্যাচিং ID আপডেট করুন (কোনো ডেটা ডিলিট হবে না)</strong>
                      <span className="block text-[11px] text-slate-500 dark:text-zinc-400">
                        নতুন আইটেম যোগ হবে এবং ফাইলের সাথে মিলে যাওয়া ID-গুলোর তথ্য আপডেট হবে; অন্য কোনো বিদ্যমান ডেটা মুছবে না।
                      </span>
                    </span>
                  </label>
                </div>
              </div>

              <div className="pt-3 border-t border-indigo-100 dark:border-zinc-800">
                <h4 className="text-xs font-extrabold text-slate-900 dark:text-white mb-2">
                  কোন কোন অংশ ইমপোর্ট করবেন:
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeCategories}
                      onChange={(e) => setIncludeCategories(e.target.checked)}
                      className="rounded border-indigo-300 text-purple-600 focus:ring-purple-500"
                    />
                    <span>ক্যাটাগরি ও সাব-ক্যাটাগরি ({analysis.validCategories.length})</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeProducts}
                      onChange={(e) => setIncludeProducts(e.target.checked)}
                      className="rounded border-indigo-300 text-purple-600 focus:ring-purple-500"
                    />
                    <span>প্রোডাক্ট, ইমেজ ও বিবরণ ({analysis.validProducts.length})</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeSettings}
                      onChange={(e) => setIncludeSettings(e.target.checked)}
                      disabled={!analysis.validSettings}
                      className="rounded border-indigo-300 text-purple-600 focus:ring-purple-500"
                    />
                    <span>
                      ব্যানার, নোটিশ, পেমেন্ট ও স্টোর সেটিংস
                      {!analysis.duplicateBreakdown.isCurrentSettingsDemoDefault && ' (বর্তমান সেটিংস আপডেট করবে)'}
                    </span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeOrderForms}
                      onChange={(e) => setIncludeOrderForms(e.target.checked)}
                      className="rounded border-indigo-300 text-purple-600 focus:ring-purple-500"
                    />
                    <span>অর্ডার ফর্ম টেমপ্লেট ({analysis.validOrderForms.length})</span>
                  </label>
                </div>
              </div>

              {/* Execution Plan Live Preview */}
              <div className="rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-3.5 text-[11px] text-slate-700 dark:text-zinc-300">
                <span className="font-extrabold text-slate-900 dark:text-white block mb-1">
                  সম্ভাব্য পরিবর্তনের প্রিভিউ:
                </span>
                <span>
                  যোগ হবে: <strong>{currentMergePlan.summary.categoriesAdded} ক্যাটাগরি</strong>,{' '}
                  <strong>{currentMergePlan.summary.productsAdded} প্রোডাক্ট</strong>,{' '}
                  <strong>{currentMergePlan.summary.orderFormsAdded} ফর্ম</strong> | আপডেট হবে:{' '}
                  <strong>{currentMergePlan.summary.categoriesUpdated} ক্যাটাগরি</strong>,{' '}
                  <strong>{currentMergePlan.summary.productsUpdated} প্রোডাক্ট</strong> | ডুপ্লিকেট স্কিপ:{' '}
                  <strong>
                    {currentMergePlan.summary.categoriesSkipped +
                      currentMergePlan.summary.productsSkipped +
                      currentMergePlan.summary.orderFormsSkipped}
                  </strong>{' '}
                  | সেটিংস ও ব্যানার:{' '}
                  <strong>{currentMergePlan.summary.settingsUpdated ? 'হ্যাঁ' : 'অপরিবর্তিত'}</strong>
                </span>
              </div>

              {/* Final Explicit Confirmation Button */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleConfirmImport}
                  disabled={
                    isImporting ||
                    (currentMergePlan.categoriesToWrite.length === 0 &&
                      currentMergePlan.productsToWrite.length === 0 &&
                      currentMergePlan.orderFormsToWrite.length === 0 &&
                      !currentMergePlan.settingsToWrite)
                  }
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-6 py-2.5 text-xs font-extrabold text-white shadow-md hover:brightness-110 disabled:opacity-50 transition-all tap-effect"
                >
                  {isImporting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>ইমপোর্ট ও ক্লাউড সিঙ্ক হচ্ছে...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-4 w-4" />
                      <span>নিশ্চিত করে ডেটা ইমপোর্ট করুন</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleResetImportPreview}
                  disabled={isImporting}
                  className="rounded-xl border border-slate-200 dark:border-zinc-700 px-4 py-2.5 text-xs font-bold text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-900"
                >
                  বাতিল করুন
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Post-Import Result Summary */}
        {importDoneResult && (
          <div
            className={`mt-5 rounded-xl border p-4 text-xs ${
              importDoneResult.firestoreSynced
                ? 'border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/90 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                : 'border-amber-200 dark:border-amber-800 bg-amber-50/90 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
            }`}
          >
            <div className="flex items-center gap-2 font-extrabold mb-2">
              {importDoneResult.firestoreSynced ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : (
                <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
              )}
              <span>
                ইমপোর্ট সম্পন্ন হয়েছে! (উৎস: {importDoneResult.sourceOrigin})
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
              <span>নতুন ক্যাটাগরি যোগ: <strong>{importDoneResult.summary.categoriesAdded}</strong></span>
              <span>ক্যাটাগরি আপডেট: <strong>{importDoneResult.summary.categoriesUpdated}</strong></span>
              <span>নতুন প্রোডাক্ট যোগ: <strong>{importDoneResult.summary.productsAdded}</strong></span>
              <span>প্রোডাক্ট আপডেট: <strong>{importDoneResult.summary.productsUpdated}</strong></span>
              <span>ডুপ্লিকেট স্কিপ: <strong>{importDoneResult.summary.categoriesSkipped + importDoneResult.summary.productsSkipped + importDoneResult.summary.orderFormsSkipped}</strong></span>
              <span>অর্ডার ফর্ম যোগ/আপডেট: <strong>{importDoneResult.summary.orderFormsAdded + importDoneResult.summary.orderFormsUpdated}</strong></span>
              <span>ব্যানার ও সেটিংস: <strong>{importDoneResult.summary.settingsUpdated ? 'আপডেট হয়েছে' : 'অপরিবর্তিত'}</strong></span>
              <span>বাতিলকৃত ত্রুটিপূর্ণ আইটেম: <strong>{importDoneResult.summary.rejectedCount}</strong></span>
            </div>

            {importDoneResult.firestoreSynced ? (
              <p className="mt-2 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                সকল ডেটা ব্রাউজার স্টোরেজ এবং Firebase Firestore ক্লাউড ডাটাবেসে সফলভাবে সংরক্ষিত হয়েছে।
              </p>
            ) : (
              <p className="mt-2 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                লোকাল স্টোরেজে ইমপোর্ট সম্পন্ন হয়েছে, তবে ক্লাউড সিঙ্কে সমস্যা ছিল: {importDoneResult.error || 'অফলাইন বা পারমিশন ত্রুটি।'}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
