import React, { useMemo, useState } from 'react';
import {
  Plus,
  Save,
  Send,
  Copy,
  Trash2,
  Eye,
  EyeOff,
  GripVertical,
  ArrowUp,
  ArrowDown,
  Smartphone,
  Monitor,
  Layers,
  Sparkles,
  DollarSign,
  Palette,
  Link2,
  RotateCcw,
  CheckCircle2,
  Lock,
  Unlock,
  Power,
  GitBranch,
  Tag,
} from 'lucide-react';
import {
  AutoMapSource,
  Category,
  FormFieldConfig,
  FormFieldType,
  OrderFormTemplate,
  PricingMode,
  Product,
  ValidationRuleType,
} from '../types';
import { createBlankFormTemplate } from '../data/defaultOrderForms';
import { ResolvedFormSchema } from '../utils/formEngine';
import { DynamicOrderFormRenderer } from './DynamicOrderFormRenderer';

interface AdminOrderFormBuilderProps {
  forms: OrderFormTemplate[];
  categories: Category[];
  products: Product[];
  settings?: {
    bkashNumber?: string;
    nagadNumber?: string;
    rocketNumber?: string;
  };
  onSaveForm: (form: OrderFormTemplate) => void;
  onDeleteForm: (formId: string) => void;
  onResetFormsToDefault: () => void;
}

const FIELD_PALETTE: { type: FormFieldType; label: string; category: string }[] = [
  { type: 'text', label: 'Text Input', category: 'বেসিক' },
  { type: 'number', label: 'Number Input', category: 'বেসিক' },
  { type: 'email', label: 'Email Input', category: 'বেসিক' },
  { type: 'phone', label: 'Phone Number', category: 'বেসিক' },
  { type: 'password', label: 'Password Input', category: 'বেসিক' },
  { type: 'url', label: 'URL / Link Input', category: 'বেসিক' },
  { type: 'textarea', label: 'Text Area', category: 'বেসিক' },
  { type: 'select', label: 'Dropdown Select', category: 'অপশন' },
  { type: 'multiselect', label: 'Multi Select', category: 'অপশন' },
  { type: 'radio', label: 'Radio Buttons', category: 'অপশন' },
  { type: 'checkbox', label: 'Checkboxes', category: 'অপশন' },
  { type: 'toggle', label: 'Toggle Switch', category: 'অপশন' },
  { type: 'date', label: 'Date Picker', category: 'সময়/ফাইল' },
  { type: 'time', label: 'Time Picker', category: 'সময়/ফাইল' },
  { type: 'file', label: 'File Upload', category: 'সময়/ফাইল' },
  { type: 'image', label: 'Image Upload', category: 'সময়/ফাইল' },
  { type: 'quantity', label: 'Quantity Selector', category: 'ই-কমার্স' },
  { type: 'price_calculator', label: 'Price Calculator', category: 'ই-কমার্স' },
  { type: 'heading', label: 'Section Heading', category: 'লেআউট' },
  { type: 'description', label: 'Description / Note', category: 'লেআউট' },
  { type: 'divider', label: 'Divider', category: 'লেআউট' },
  { type: 'hidden', label: 'Hidden Field', category: 'লেআউট' },
];

const AUTO_MAP_OPTIONS: { value: AutoMapSource; label: string }[] = [
  { value: 'none', label: 'ম্যানুয়াল (কোনো অটো-ম্যাপিং নেই)' },
  { value: 'product.title', label: 'Product Name → নাম ফিল্ড' },
  { value: 'product.englishTitle', label: 'Product English Name' },
  { value: 'product.categoryName', label: 'Product Category' },
  { value: 'product.subCategoryName', label: 'Product Subcategory' },
  { value: 'product.description', label: 'Product Description' },
  { value: 'product.price', label: 'Product Price → প্রাইস ফিল্ড' },
  { value: 'product.packageDetails', label: 'Product Package Details' },
  { value: 'product.subscriptionDuration', label: 'Subscription Duration / Validity' },
  { value: 'product.variants', label: 'Available Variants / Plans' },
  { value: 'product.inStock', label: 'Stock Availability' },
  { value: 'product.physical.sizes', label: 'Physical: Available Sizes' },
  { value: 'product.physical.colors', label: 'Physical: Available Colors' },
  { value: 'product.physical.models', label: 'Physical: Available Models' },
  { value: 'product.digital.plans', label: 'Digital: Subscription Plans' },
  { value: 'product.digital.accountTypes', label: 'Digital: Account Types' },
  { value: 'product.smm.serviceName', label: 'SMM: Service Name' },
  { value: 'product.smm.platform', label: 'SMM: Platform' },
  { value: 'product.smm.serviceType', label: 'SMM: Service Type' },
  { value: 'product.smm.ratePer1000', label: 'SMM: Rate per 1000 Units' },
  { value: 'product.smm.minQuantity', label: 'SMM: Minimum Quantity Limits' },
  { value: 'product.smm.maxQuantity', label: 'SMM: Maximum Quantity' },
  { value: 'product.smm.serviceDescription', label: 'SMM: Service Description' },
  { value: 'product.recharge.operator', label: 'Recharge: Operator' },
  { value: 'product.recharge.rechargeType', label: 'Recharge: Recharge Type' },
  { value: 'product.recharge.amountOptions', label: 'Recharge: Amount Options' },
];

export const AdminOrderFormBuilder: React.FC<AdminOrderFormBuilderProps> = ({
  forms,
  categories,
  products,
  settings,
  onSaveForm,
  onDeleteForm,
  onResetFormsToDefault,
}) => {
  const [selectedFormId, setSelectedFormId] = useState<string>(forms[0]?.id || '');
  const activeForm = forms.find((f) => f.id === selectedFormId) || forms[0];

  const [builderSubTab, setBuilderSubTab] = useState<'fields' | 'pricing' | 'design' | 'assign'>('fields');
  const [selectedFieldId, setSelectedFieldId] = useState<string>(activeForm?.fields[0]?.id || '');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [previewProductId, setPreviewProductId] = useState<string>(products[0]?.id || '');
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [statusToast, setStatusToast] = useState<string | null>(null);
  const [newFormName, setNewFormName] = useState('');
  const [showNewFormModal, setShowNewFormModal] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Coupon add inputs
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponType, setNewCouponType] = useState<'percentage' | 'fixed'>('percentage');
  const [newCouponVal, setNewCouponVal] = useState<number>(10);

  const notify = (msg: string) => {
    setStatusToast(msg);
    setTimeout(() => setStatusToast(null), 3000);
  };

  if (!activeForm) {
    return (
      <div className="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-8 text-center">
        <p className="text-sm font-bold text-slate-700">কোনো ফর্ম পাওয়া যায়নি।</p>
        <button
          type="button"
          onClick={() => {
            const fresh = createBlankFormTemplate('নতুন অর্ডার ফর্ম', categories[0]?.id);
            onSaveForm(fresh);
            setSelectedFormId(fresh.id);
          }}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-purple-600 px-5 py-2.5 text-xs font-extrabold text-white"
        >
          <Plus className="h-4 w-4" />
          <span>প্রথম অর্ডার ফর্ম তৈরি করুন</span>
        </button>
      </div>
    );
  }

  const updateActiveForm = (updater: (prev: OrderFormTemplate) => OrderFormTemplate) => {
    const next = {
      ...updater(activeForm),
      updatedAt: new Date().toISOString(),
    };
    onSaveForm(next);
  };

  const selectedField =
    activeForm.fields.find((f) => f.id === selectedFieldId) || activeForm.fields[0] || null;

  const updateSelectedField = (patch: Partial<FormFieldConfig>) => {
    if (!selectedField) return;
    updateActiveForm((prev) => ({
      ...prev,
      fields: prev.fields.map((f) => (f.id === selectedField.id ? { ...f, ...patch } : f)),
    }));
  };

  const handleAddField = (type: FormFieldType, paletteLabel: string) => {
    const id = `fld-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const hasOptions = ['select', 'multiselect', 'radio', 'checkbox', 'toggle'].includes(type);
    const newField: FormFieldConfig = {
      id,
      key: `custom_${type}_${activeForm.fields.length + 1}`,
      type,
      label: paletteLabel,
      placeholder: type === 'heading' || type === 'divider' ? undefined : `${paletteLabel} লিখুন...`,
      required: false,
      enabled: true,
      visible: true,
      columnSpan: type === 'heading' || type === 'textarea' || type === 'divider' ? 2 : 1,
      autoMap: 'none',
      manualOverride: false,
      options: hasOptions
        ? [
            { id: `opt-${Date.now()}-1`, label: 'অপশন ১', value: 'অপশন ১', priceAdjustment: 0 },
            { id: `opt-${Date.now()}-2`, label: 'অপশন ২', value: 'অপশন ২', priceAdjustment: 0 },
          ]
        : undefined,
    };

    updateActiveForm((prev) => ({
      ...prev,
      fields: [...prev.fields, newField],
    }));
    setSelectedFieldId(id);
    notify(`"${paletteLabel}" ফিল্ড যোগ করা হয়েছে`);
  };

  const handleDuplicateField = (field: FormFieldConfig) => {
    const clone: FormFieldConfig = {
      ...JSON.parse(JSON.stringify(field)),
      id: `fld-${Date.now()}`,
      key: `${field.key}_copy`,
      label: `${field.label} (Copy)`,
    };
    const idx = activeForm.fields.findIndex((f) => f.id === field.id);
    const nextFields = [...activeForm.fields];
    nextFields.splice(idx + 1, 0, clone);
    updateActiveForm((prev) => ({ ...prev, fields: nextFields }));
    setSelectedFieldId(clone.id);
  };

  const handleDeleteField = (fieldId: string) => {
    const nextFields = activeForm.fields.filter((f) => f.id !== fieldId);
    updateActiveForm((prev) => ({ ...prev, fields: nextFields }));
    if (selectedFieldId === fieldId) {
      setSelectedFieldId(nextFields[0]?.id || '');
    }
  };

  const handleReorderField = (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= activeForm.fields.length || fromIdx === toIdx) return;
    const copy = [...activeForm.fields];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    updateActiveForm((prev) => ({ ...prev, fields: copy }));
  };

  const handlePublish = () => {
    const publishedAt = new Date().toISOString();
    onSaveForm({
      ...activeForm,
      status: 'published',
      publishedSnapshot: {
        fields: JSON.parse(JSON.stringify(activeForm.fields)),
        pricing: JSON.parse(JSON.stringify(activeForm.pricing)),
        productDisplay: JSON.parse(JSON.stringify(activeForm.productDisplay)),
        design: JSON.parse(JSON.stringify(activeForm.design)),
        publishedAt,
      },
      updatedAt: publishedAt,
    });
    notify('ফর্মটি সফলভাবে পাবলিশ হয়েছে! কাস্টমাররা এখন এই ফর্মটি দেখতে পাবেন।');
  };

  const handleSaveDraft = () => {
    onSaveForm({
      ...activeForm,
      updatedAt: new Date().toISOString(),
    });
    notify('ড্রাফট সেভ হয়েছে (লাইভ পাবলিশড ভার্সন অপরিবর্তিত রয়েছে)।');
  };

  const handleUnpublish = () => {
    onSaveForm({
      ...activeForm,
      status: 'draft',
      updatedAt: new Date().toISOString(),
    });
    notify('ফর্মটি আনপাবলিশ করে ড্রাফটে নেওয়া হয়েছে।');
  };

  const handleDuplicateForm = () => {
    const clone: OrderFormTemplate = {
      ...JSON.parse(JSON.stringify(activeForm)),
      id: `form-${Date.now()}`,
      name: `${activeForm.name} (Copy)`,
      status: 'draft',
      isDefaultTemplate: false,
      assignment: { level: 'unassigned' },
      publishedSnapshot: undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    onSaveForm(clone);
    setSelectedFormId(clone.id);
    setSelectedFieldId(clone.fields[0]?.id || '');
    notify('ফর্ম টেমপ্লেট ডুপ্লিকেট করা হয়েছে!');
  };

  const handleCreateNewForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFormName.trim()) return;
    const fresh = createBlankFormTemplate(newFormName.trim(), categories[0]?.id);
    onSaveForm(fresh);
    setSelectedFormId(fresh.id);
    setSelectedFieldId(fresh.fields[0]?.id || '');
    setNewFormName('');
    setShowNewFormModal(false);
    notify('নতুন ফর্ম তৈরি হয়েছে!');
  };

  // Pick context product for live preview
  const previewProduct = useMemo(() => {
    if (activeForm.assignment.level === 'product' && activeForm.assignment.productId) {
      const assignedProd = products.find((p) => p.id === activeForm.assignment.productId);
      if (assignedProd) return assignedProd;
    }
    return products.find((p) => p.id === previewProductId) || products[0];
  }, [activeForm.assignment, previewProductId, products]);

  const previewSchema: ResolvedFormSchema = {
    formId: activeForm.id,
    formName: activeForm.name,
    assignmentLevel:
      activeForm.assignment.level === 'unassigned' ? 'fallback' : activeForm.assignment.level,
    fields: activeForm.fields,
    pricing: activeForm.pricing,
    productDisplay: activeForm.productDisplay,
    design: activeForm.design,
  };

  const getAssignmentLabel = (form: OrderFormTemplate) => {
    if (form.assignment.level === 'product') {
      const p = products.find((x) => x.id === form.assignment.productId);
      return `Product: ${p?.title || form.assignment.productId}`;
    }
    if (form.assignment.level === 'subcategory') {
      const c = categories.find((x) => x.id === form.assignment.categoryId);
      const s = c?.subCategories.find((x) => x.id === form.assignment.subCategoryId);
      return `Sub: ${s?.name || form.assignment.subCategoryId}`;
    }
    if (form.assignment.level === 'category') {
      const c = categories.find((x) => x.id === form.assignment.categoryId);
      return `Cat: ${c?.name || form.assignment.categoryId}`;
    }
    return 'Unassigned';
  };

  const assignedCategoryObj = categories.find(
    (c) => c.id === activeForm.assignment.categoryId
  );

  return (
    <div className="space-y-5 text-slate-900">
      {/* Top Form Dashboard & Actions Bar */}
      <div className="rounded-2xl border border-indigo-100 bg-indigo-50/55 p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-purple-600" />
              <span>Smart Dynamic Order Form Builder</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              ক্যাটাগরি, সাব-ক্যাটাগরি বা নির্দিষ্ট প্রোডাক্টের জন্য ড্র্যাগ-অ্যান্ড-ড্রপ ও অটো-ম্যাপিং যুক্ত অর্ডার ফর্ম তৈরি ও পাবলিশ করুন।
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowNewFormModal((v) => !v)}
              className="flex items-center gap-1.5 rounded-xl bg-purple-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-purple-500 shadow-sm tap-effect"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>নতুন ফর্ম</span>
            </button>

            <button
              type="button"
              onClick={handleSaveDraft}
              className="flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-indigo-50 tap-effect"
            >
              <Save className="h-3.5 w-3.5 text-indigo-600" />
              <span>Save Draft</span>
            </button>

            {activeForm.status === 'published' ? (
              <>
                <button
                  type="button"
                  onClick={handlePublish}
                  className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-emerald-500 shadow-sm tap-effect"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>পুনরায় Publish</span>
                </button>
                <button
                  type="button"
                  onClick={handleUnpublish}
                  className="flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100 tap-effect"
                >
                  <Power className="h-3.5 w-3.5" />
                  <span>Unpublish</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handlePublish}
                className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-500 shadow-sm tap-effect"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Publish করুন</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleDuplicateForm}
              className="flex items-center gap-1 rounded-xl border border-indigo-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-indigo-50 tap-effect"
              title="ডুপ্লিকেট ফর্ম"
            >
              <Copy className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Duplicate</span>
            </button>

            {confirmDelete ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    onDeleteForm(activeForm.id);
                    setConfirmDelete(false);
                    const next = forms.find((f) => f.id !== activeForm.id);
                    if (next) setSelectedFormId(next.id);
                    notify('ফর্মটি ডিলিট হয়েছে।');
                  }}
                  className="rounded-xl bg-red-600 px-3 py-2 text-xs font-bold text-white"
                >
                  নিশ্চিত মুছুন
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-xl border border-indigo-200 bg-white px-2.5 py-2 text-xs font-bold text-slate-600"
                >
                  বাতিল
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={forms.length <= 1}
                onClick={() => setConfirmDelete(true)}
                className="flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-100 disabled:opacity-40 tap-effect"
                title="ডিলিট"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}

            {confirmReset ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    onResetFormsToDefault();
                    setConfirmReset(false);
                    notify('সকল ডিফল্ট টেমপ্লেট রিসেট হয়েছে!');
                  }}
                  className="rounded-xl bg-amber-500 px-3 py-2 text-xs font-bold text-zinc-950"
                >
                  Reset Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-xl border border-indigo-200 bg-white px-2.5 py-2 text-xs text-slate-600"
                >
                  না
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="flex items-center gap-1 rounded-xl border border-indigo-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 hover:bg-indigo-50"
                title="Reset to Default"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Reset Default</span>
              </button>
            )}
          </div>
        </div>

        {/* Inline New Form Creator */}
        {showNewFormModal && (
          <form onSubmit={handleCreateNewForm} className="flex flex-col sm:flex-row gap-2 rounded-xl border border-purple-200 bg-white p-3">
            <input
              type="text"
              required
              placeholder="নতুন অর্ডার ফর্মের নাম লিখুন (যেমন: প্রিমিয়াম ঘড়ি অর্ডার ফর্ম)"
              value={newFormName}
              onChange={(e) => setNewFormName(e.target.value)}
              className="flex-1 rounded-lg border border-indigo-200 px-3 py-2 text-xs focus:border-purple-500 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-lg bg-purple-600 px-4 py-2 text-xs font-bold text-white hover:bg-purple-500"
            >
              তৈরি করুন
            </button>
            <button
              type="button"
              onClick={() => setShowNewFormModal(false)}
              className="rounded-lg border border-indigo-200 px-3 py-2 text-xs font-bold text-slate-600"
            >
              বাতিল
            </button>
          </form>
        )}

        {/* Form Selector Pills / Dashboard Strip */}
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {forms.map((f) => {
            const isActive = f.id === activeForm.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  setSelectedFormId(f.id);
                  setSelectedFieldId(f.fields[0]?.id || '');
                  setConfirmDelete(false);
                }}
                className={`shrink-0 rounded-xl border px-3 py-2 text-left transition-all ${
                  isActive
                    ? 'border-purple-500 bg-white shadow-sm ring-1 ring-purple-500/30'
                    : 'border-indigo-100 bg-white/70 hover:bg-white'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                  <span className="max-w-[170px] truncate">{f.name}</span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold ${
                      f.status === 'published'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {f.status === 'published' ? 'Published' : 'Draft'}
                  </span>
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5 truncate max-w-[220px]">
                  {getAssignmentLabel(f)} · {f.fields.length} ফিল্ড
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Form Name Editor & Status Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
          <div className="flex-1">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              ফর্মের নাম (Admin Reference Name):
            </label>
            <input
              type="text"
              value={activeForm.name}
              onChange={(e) =>
                updateActiveForm((prev) => ({ ...prev, name: e.target.value }))
              }
              className="w-full rounded-lg border border-indigo-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-900 focus:border-purple-500 focus:outline-none"
            />
          </div>
          {statusToast && (
            <div className="flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 shrink-0">
              <CheckCircle2 className="h-4 w-4" />
              <span>{statusToast}</span>
            </div>
          )}
        </div>
      </div>

      {/* Main Split Builder Studio: Left Config (58%) + Right Live Preview (42%) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT PANE: BUILDER WORKSPACE */}
        <div className="xl:col-span-7 space-y-4">
          {/* Sub-Navigation Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-xl bg-indigo-50/70 p-1.5 border border-indigo-100">
            <button
              type="button"
              onClick={() => setBuilderSubTab('fields')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 px-3 text-xs font-bold transition-all ${
                builderSubTab === 'fields'
                  ? 'bg-white text-purple-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>ফিল্ড বিল্ডার</span>
            </button>
            <button
              type="button"
              onClick={() => setBuilderSubTab('pricing')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 px-3 text-xs font-bold transition-all ${
                builderSubTab === 'pricing'
                  ? 'bg-white text-purple-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <DollarSign className="h-3.5 w-3.5" />
              <span>অটো-ডেটা ও প্রাইসিং</span>
            </button>
            <button
              type="button"
              onClick={() => setBuilderSubTab('design')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 px-3 text-xs font-bold transition-all ${
                builderSubTab === 'design'
                  ? 'bg-white text-purple-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Palette className="h-3.5 w-3.5" />
              <span>ডিজাইন ও স্টাইল</span>
            </button>
            <button
              type="button"
              onClick={() => setBuilderSubTab('assign')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 px-3 text-xs font-bold transition-all ${
                builderSubTab === 'assign'
                  ? 'bg-white text-purple-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Link2 className="h-3.5 w-3.5" />
              <span>অ্যাসাইনমেন্ট</span>
            </button>
          </div>

          {/* SUBTAB 1: FIELD PALETTE + DRAG-DROP CANVAS + INSPECTOR */}
          {builderSubTab === 'fields' && (
            <div className="space-y-4">
              {/* 22-Type Field Library Palette */}
              <div className="rounded-2xl border border-indigo-100 bg-white p-4">
                <div className="text-xs font-black text-slate-900 mb-2 flex items-center justify-between">
                  <span>ফিল্ড লাইব্রেরি (যেকোনো ফিল্ডে ক্লিক করে ফর্মে যোগ করুন)</span>
                  <span className="text-[11px] font-semibold text-purple-600">২২ ধরনের ফিল্ড</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {FIELD_PALETTE.map((item) => (
                    <button
                      key={item.type}
                      type="button"
                      onClick={() => handleAddField(item.type, item.label)}
                      className="rounded-lg border border-indigo-100 bg-indigo-50/50 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:border-purple-400 hover:bg-purple-50 hover:text-purple-800 transition-all"
                    >
                      + {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Field Sequence List (Drag & Drop + Reorder + Quick Actions) & Inspector */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* Ordered Fields Column */}
                <div className="lg:col-span-5 rounded-2xl border border-indigo-100 bg-white p-3.5 space-y-2 max-h-[540px] overflow-y-auto">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 pb-1 border-b border-indigo-100">
                    ফর্ম ফিল্ড সমূহ ({activeForm.fields.length}) — টেনে সাজান
                  </div>
                  {activeForm.fields.map((fld, idx) => {
                    const isSel = selectedField?.id === fld.id;
                    return (
                      <div
                        key={fld.id}
                        draggable
                        onDragStart={() => setDragIndex(idx)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => {
                          if (dragIndex !== null) {
                            handleReorderField(dragIndex, idx);
                            setDragIndex(null);
                          }
                        }}
                        onClick={() => setSelectedFieldId(fld.id)}
                        className={`cursor-pointer rounded-xl border p-2.5 text-xs transition-all ${
                          isSel
                            ? 'border-purple-500 bg-purple-50/75 ring-1 ring-purple-400/40'
                            : 'border-indigo-100 bg-indigo-50/25 hover:bg-indigo-50/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <GripVertical className="h-3.5 w-3.5 text-slate-400 shrink-0 cursor-grab" />
                            <div className="min-w-0">
                              <span className="font-bold text-slate-900 block truncate">
                                {fld.label}
                              </span>
                              <span className="text-[10px] text-slate-500">
                                {fld.type}
                                {fld.autoMap && fld.autoMap !== 'none' ? ` · Auto: ${fld.autoMap}` : ''}
                                {!fld.visible ? ' · Hidden' : ''}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleReorderField(idx, idx - 1)}
                              className="p-1 text-slate-400 hover:text-slate-900 disabled:opacity-30"
                              title="উপরে নিন"
                            >
                              <ArrowUp className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === activeForm.fields.length - 1}
                              onClick={() => handleReorderField(idx, idx + 1)}
                              className="p-1 text-slate-400 hover:text-slate-900 disabled:opacity-30"
                              title="নিচে নিন"
                            >
                              <ArrowDown className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDuplicateField(fld)}
                              className="p-1 text-slate-400 hover:text-purple-600"
                              title="ডুপ্লিকেট"
                            >
                              <Copy className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteField(fld.id)}
                              className="p-1 text-slate-400 hover:text-red-600"
                              title="মুছে ফেলুন"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Selected Field Customizer Inspector */}
                <div className="lg:col-span-7 rounded-2xl border border-indigo-100 bg-white p-4 space-y-3.5 max-h-[540px] overflow-y-auto">
                  {!selectedField ? (
                    <p className="text-xs text-slate-500 py-10 text-center">
                      বাম পাশ থেকে যেকোনো ফিল্ড সিলেক্ট করে কাস্টমাইজ করুন।
                    </p>
                  ) : (
                    <>
                      <div className="flex items-center justify-between border-b border-indigo-100 pb-2.5">
                        <span className="text-xs font-black text-purple-700">
                          ফিল্ড সেটিংস ({selectedField.type})
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => updateSelectedField({ visible: !selectedField.visible })}
                            className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold border ${
                              selectedField.visible
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                : 'border-slate-200 bg-slate-100 text-slate-500'
                            }`}
                          >
                            {selectedField.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                            <span>{selectedField.visible ? 'Visible' : 'Hidden'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => updateSelectedField({ enabled: !selectedField.enabled })}
                            className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold border ${
                              selectedField.enabled
                                ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
                                : 'border-amber-200 bg-amber-50 text-amber-800'
                            }`}
                          >
                            {selectedField.enabled ? <Unlock className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                            <span>{selectedField.enabled ? 'Enabled' : 'Read-Only'}</span>
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Field Label:</label>
                          <input
                            type="text"
                            value={selectedField.label}
                            onChange={(e) => updateSelectedField({ label: e.target.value })}
                            className="w-full rounded-lg border border-indigo-200 px-2.5 py-1.5 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Field Key (Order Data):</label>
                          <input
                            type="text"
                            value={selectedField.key}
                            onChange={(e) =>
                              updateSelectedField({
                                key: e.target.value.replace(/[^a-zA-Z0-9_]/g, ''),
                              })
                            }
                            className="w-full font-mono rounded-lg border border-indigo-200 px-2.5 py-1.5 text-xs"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Placeholder Text:</label>
                          <input
                            type="text"
                            value={selectedField.placeholder || ''}
                            onChange={(e) => updateSelectedField({ placeholder: e.target.value })}
                            className="w-full rounded-lg border border-indigo-200 px-2.5 py-1.5 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Default Value:</label>
                          <input
                            type="text"
                            value={
                              selectedField.defaultValue !== undefined
                                ? String(selectedField.defaultValue)
                                : ''
                            }
                            onChange={(e) => updateSelectedField({ defaultValue: e.target.value })}
                            className="w-full rounded-lg border border-indigo-200 px-2.5 py-1.5 text-xs"
                          />
                        </div>
                      </div>

                      <div className="text-xs">
                        <label className="block font-bold text-slate-700 mb-1">Description / Help Text:</label>
                        <input
                          type="text"
                          value={selectedField.description || ''}
                          onChange={(e) => updateSelectedField({ description: e.target.value })}
                          className="w-full rounded-lg border border-indigo-200 px-2.5 py-1.5 text-xs"
                        />
                      </div>

                      {/* Auto Field Mapping Box */}
                      <div className="rounded-xl border border-purple-200 bg-purple-50/60 p-3 space-y-2 text-xs">
                        <div className="font-bold text-purple-800 flex items-center justify-between">
                          <span>অটো ফিল্ড ম্যাপিং (Product DB Sync)</span>
                          <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(selectedField.manualOverride)}
                              onChange={(e) =>
                                updateSelectedField({ manualOverride: e.target.checked })
                              }
                            />
                            <span>Manual Override</span>
                          </label>
                        </div>
                        <select
                          value={selectedField.autoMap || 'none'}
                          onChange={(e) =>
                            updateSelectedField({ autoMap: e.target.value as AutoMapSource })
                          }
                          className="w-full rounded-lg border border-purple-200 bg-white px-2.5 py-1.5 text-xs"
                        >
                          {AUTO_MAP_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Required + Column Span + Validation Rules */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs items-end">
                        <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer pb-1">
                          <input
                            type="checkbox"
                            checked={selectedField.required}
                            onChange={(e) => updateSelectedField({ required: e.target.checked })}
                          />
                          <span>Required (বাধ্যতামূলক)</span>
                        </label>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1">কলাম সাইজ:</label>
                          <select
                            value={selectedField.columnSpan || 1}
                            onChange={(e) =>
                              updateSelectedField({ columnSpan: Number(e.target.value) as 1 | 2 })
                            }
                            className="w-full rounded-lg border border-indigo-200 px-2 py-1.5 text-xs"
                          >
                            <option value={1}>Half Width (1 Col)</option>
                            <option value={2}>Full Width (2 Col)</option>
                          </select>
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Validation Rule:</label>
                          <select
                            value={selectedField.validationRule || 'none'}
                            onChange={(e) =>
                              updateSelectedField({
                                validationRule: e.target.value as ValidationRuleType,
                              })
                            }
                            className="w-full rounded-lg border border-indigo-200 px-2 py-1.5 text-xs"
                          >
                            <option value="none">None</option>
                            <option value="email">Valid Email</option>
                            <option value="phone_bd">BD Mobile (01XXXXXXXXX)</option>
                            <option value="url">Valid URL (http/https)</option>
                            <option value="numeric">Numeric Only</option>
                            <option value="alphanumeric">Alphanumeric</option>
                            <option value="custom_regex">Custom Regex</option>
                          </select>
                        </div>
                      </div>

                      {selectedField.validationRule === 'custom_regex' && (
                        <div className="text-xs">
                          <label className="block font-bold text-slate-700 mb-1">Custom Regex Pattern:</label>
                          <input
                            type="text"
                            placeholder="^[A-Z0-9]{6,12}$"
                            value={selectedField.customRegex || ''}
                            onChange={(e) => updateSelectedField({ customRegex: e.target.value })}
                            className="w-full font-mono rounded-lg border border-indigo-200 px-2.5 py-1.5 text-xs"
                          />
                        </div>
                      )}

                      {/* Min/Max Value & Length Limits */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                        <div>
                          <label className="block font-semibold text-slate-600 mb-1">Min Value:</label>
                          <input
                            type="number"
                            value={selectedField.minValue ?? ''}
                            onChange={(e) =>
                              updateSelectedField({
                                minValue: e.target.value === '' ? undefined : Number(e.target.value),
                              })
                            }
                            className="w-full rounded-lg border border-indigo-200 px-2 py-1 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-600 mb-1">Max Value:</label>
                          <input
                            type="number"
                            value={selectedField.maxValue ?? ''}
                            onChange={(e) =>
                              updateSelectedField({
                                maxValue: e.target.value === '' ? undefined : Number(e.target.value),
                              })
                            }
                            className="w-full rounded-lg border border-indigo-200 px-2 py-1 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-600 mb-1">Min Length:</label>
                          <input
                            type="number"
                            value={selectedField.minLength ?? ''}
                            onChange={(e) =>
                              updateSelectedField({
                                minLength: e.target.value === '' ? undefined : Number(e.target.value),
                              })
                            }
                            className="w-full rounded-lg border border-indigo-200 px-2 py-1 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-600 mb-1">Max Length:</label>
                          <input
                            type="number"
                            value={selectedField.maxLength ?? ''}
                            onChange={(e) =>
                              updateSelectedField({
                                maxLength: e.target.value === '' ? undefined : Number(e.target.value),
                              })
                            }
                            className="w-full rounded-lg border border-indigo-200 px-2 py-1 text-xs"
                          />
                        </div>
                      </div>

                      <div className="text-xs">
                        <label className="block font-bold text-slate-700 mb-1">Custom Error Message:</label>
                        <input
                          type="text"
                          placeholder="ভুল ইনপুট দিলে যে এরর মেসেজ দেখাবে..."
                          value={selectedField.customErrorMessage || ''}
                          onChange={(e) => updateSelectedField({ customErrorMessage: e.target.value })}
                          className="w-full rounded-lg border border-indigo-200 px-2.5 py-1.5 text-xs"
                        />
                      </div>

                      {/* Options Editor (Select / Multiselect / Radio / Checkbox / Toggle) */}
                      {['select', 'multiselect', 'radio', 'checkbox', 'toggle'].includes(
                        selectedField.type
                      ) && (
                        <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-3 space-y-2 text-xs">
                          <div className="flex items-center justify-between font-bold text-slate-800">
                            <span>কাস্টম অপশন ও মূল্য (+/- ৳)</span>
                            <button
                              type="button"
                              onClick={() =>
                                updateSelectedField({
                                  options: [
                                    ...(selectedField.options || []),
                                    {
                                      id: `opt-${Date.now()}`,
                                      label: `অপশন ${(selectedField.options?.length || 0) + 1}`,
                                      value: `option_${(selectedField.options?.length || 0) + 1}`,
                                      priceAdjustment: 0,
                                    },
                                  ],
                                })
                              }
                              className="rounded bg-purple-600 px-2 py-1 text-[10px] font-bold text-white"
                            >
                              + অপশন যোগ
                            </button>
                          </div>

                          <div className="space-y-1.5">
                            {(selectedField.options || []).map((opt, oIdx) => (
                              <div key={opt.id} className="grid grid-cols-12 gap-1.5 items-center">
                                <input
                                  type="text"
                                  placeholder="Label"
                                  value={opt.label}
                                  onChange={(e) => {
                                    const next = [...(selectedField.options || [])];
                                    next[oIdx] = { ...opt, label: e.target.value };
                                    updateSelectedField({ options: next });
                                  }}
                                  className="col-span-5 rounded border border-indigo-200 bg-white px-2 py-1 text-[11px]"
                                />
                                <input
                                  type="text"
                                  placeholder="Value"
                                  value={opt.value}
                                  onChange={(e) => {
                                    const next = [...(selectedField.options || [])];
                                    next[oIdx] = { ...opt, value: e.target.value };
                                    updateSelectedField({ options: next });
                                  }}
                                  className="col-span-4 rounded border border-indigo-200 bg-white px-2 py-1 text-[11px]"
                                />
                                <input
                                  type="number"
                                  placeholder="±৳"
                                  value={opt.priceAdjustment ?? 0}
                                  onChange={(e) => {
                                    const next = [...(selectedField.options || [])];
                                    next[oIdx] = { ...opt, priceAdjustment: Number(e.target.value) };
                                    updateSelectedField({ options: next });
                                  }}
                                  className="col-span-2 rounded border border-indigo-200 bg-white px-1.5 py-1 text-[11px] tabular-nums"
                                  title="অতিরিক্ত মূল্য যোগ বা বিয়োগ"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateSelectedField({
                                      options: (selectedField.options || []).filter((_, i) => i !== oIdx),
                                    })
                                  }
                                  className="col-span-1 text-red-500 hover:text-red-700 flex justify-center"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Conditional Visibility Builder */}
                      <div className="rounded-xl border border-amber-200 bg-amber-50/55 p-3 space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-amber-900 flex items-center gap-1.5">
                            <GitBranch className="h-3.5 w-3.5" />
                            <span>Conditional Field Logic (শর্তসাপেক্ষে দেখাবে)</span>
                          </span>
                          <input
                            type="checkbox"
                            checked={Boolean(selectedField.conditionalLogic?.enabled)}
                            onChange={(e) =>
                              updateSelectedField({
                                conditionalLogic: {
                                  enabled: e.target.checked,
                                  targetFieldId:
                                    selectedField.conditionalLogic?.targetFieldId ||
                                    activeForm.fields.find((x) => x.id !== selectedField.id)?.id ||
                                    '',
                                  operator: selectedField.conditionalLogic?.operator || 'equals',
                                  value: selectedField.conditionalLogic?.value || '',
                                },
                              })
                            }
                          />
                        </div>

                        {selectedField.conditionalLogic?.enabled && (
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <select
                              value={selectedField.conditionalLogic.targetFieldId}
                              onChange={(e) =>
                                updateSelectedField({
                                  conditionalLogic: {
                                    ...selectedField.conditionalLogic!,
                                    targetFieldId: e.target.value,
                                  },
                                })
                              }
                              className="rounded border border-amber-300 bg-white px-2 py-1 text-[11px]"
                            >
                              {activeForm.fields
                                .filter((x) => x.id !== selectedField.id)
                                .map((other) => (
                                  <option key={other.id} value={other.id}>
                                    {other.label}
                                  </option>
                                ))}
                            </select>

                            <select
                              value={selectedField.conditionalLogic.operator}
                              onChange={(e) =>
                                updateSelectedField({
                                  conditionalLogic: {
                                    ...selectedField.conditionalLogic!,
                                    operator: e.target.value as any,
                                  },
                                })
                              }
                              className="rounded border border-amber-300 bg-white px-2 py-1 text-[11px]"
                            >
                              <option value="equals">সমান (Equals)</option>
                              <option value="not_equals">সমান নয় (Not Equals)</option>
                              <option value="contains">অন্তর্ভুক্ত (Contains)</option>
                              <option value="not_empty">খালি নয় (Not Empty)</option>
                            </select>

                            <input
                              type="text"
                              placeholder="তুলনামূলক মান (Value)"
                              value={selectedField.conditionalLogic.value}
                              onChange={(e) =>
                                updateSelectedField({
                                  conditionalLogic: {
                                    ...selectedField.conditionalLogic!,
                                    value: e.target.value,
                                  },
                                })
                              }
                              className="rounded border border-amber-300 bg-white px-2 py-1 text-[11px]"
                            />
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* SUBTAB 2: AUTO PRODUCT DISPLAY & ADVANCED PRICING */}
          {builderSubTab === 'pricing' && (
            <div className="space-y-4">
              {/* Auto Product Card Integration Controls */}
              <div className="rounded-2xl border border-indigo-100 bg-white p-4 space-y-3 text-xs">
                <h4 className="font-black text-slate-900">
                  অটোমেটিক প্রোডাক্ট তথ্য প্রদর্শন (মূল প্রোডাক্ট ডেটা পরিবর্তন ছাড়াই কাস্টমাইজ করুন)
                </h4>
                <div className="flex flex-wrap gap-3">
                  {[
                    ['showProductCard', 'প্রোডাক্ট কার্ড দেখান'],
                    ['showName', 'পণ্যের নাম'],
                    ['showImage', 'ছবি'],
                    ['showCategory', 'ক্যাটাগরি ও মেয়াদ'],
                    ['showDescription', 'বিবরণ'],
                    ['showPrice', 'মূল্য'],
                    ['showVariants', 'ভ্যারিয়েন্ট ও অপশন'],
                  ].map(([prop, lbl]) => (
                    <label key={prop} className="flex items-center gap-1.5 font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean((activeForm.productDisplay as any)[prop])}
                        onChange={(e) =>
                          updateActiveForm((prev) => ({
                            ...prev,
                            productDisplay: {
                              ...prev.productDisplay,
                              [prop]: e.target.checked,
                            },
                          }))
                        }
                      />
                      <span>{lbl}</span>
                    </label>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-indigo-100">
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Display Name Override (ঐচ্ছিক):</label>
                    <input
                      type="text"
                      placeholder="খালি রাখলে পণ্যের আসল নাম"
                      value={activeForm.productDisplay.customNameOverride || ''}
                      onChange={(e) =>
                        updateActiveForm((prev) => ({
                          ...prev,
                          productDisplay: { ...prev.productDisplay, customNameOverride: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-indigo-200 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Display Desc Override:</label>
                    <input
                      type="text"
                      placeholder="খালি রাখলে পণ্যের আসল বিবরণ"
                      value={activeForm.productDisplay.customDescriptionOverride || ''}
                      onChange={(e) =>
                        updateActiveForm((prev) => ({
                          ...prev,
                          productDisplay: {
                            ...prev.productDisplay,
                            customDescriptionOverride: e.target.value,
                          },
                        }))
                      }
                      className="w-full rounded-lg border border-indigo-200 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Display Price Override (৳):</label>
                    <input
                      type="number"
                      placeholder="0"
                      value={activeForm.productDisplay.customPriceOverride ?? ''}
                      onChange={(e) =>
                        updateActiveForm((prev) => ({
                          ...prev,
                          productDisplay: {
                            ...prev.productDisplay,
                            customPriceOverride: e.target.value ? Number(e.target.value) : undefined,
                          },
                        }))
                      }
                      className="w-full rounded-lg border border-indigo-200 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Advanced Pricing Engine */}
              <div className="rounded-2xl border border-indigo-100 bg-white p-4 space-y-4 text-xs">
                <h4 className="font-black text-slate-900">উন্নত প্রাইসিং ও ক্যালকুলেশন সিস্টেম</h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Pricing Mode:</label>
                    <select
                      value={activeForm.pricing.pricingMode}
                      onChange={(e) =>
                        updateActiveForm((prev) => ({
                          ...prev,
                          pricing: { ...prev.pricing, pricingMode: e.target.value as PricingMode },
                        }))
                      }
                      className="w-full rounded-lg border border-indigo-200 px-2.5 py-2 text-xs font-bold"
                    >
                      <option value="fixed">Fixed Price (একক নির্ধারিত মূল্য)</option>
                      <option value="quantity">Quantity-Based Pricing (পরিমাণ × মূল্য)</option>
                      <option value="per_1000">Per 1000 Units</option>
                      <option value="option_based">Option-Based Pricing (অপশন অনুযায়ী)</option>
                      <option value="variant_based">Variant-Based Pricing (প্ল্যান/ভ্যারিয়েন্ট)</option>
                      <option value="custom">Custom Base Price</option>
                    </select>
                  </div>

                  {activeForm.pricing.pricingMode === 'custom' && (
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Custom Base Price (৳):</label>
                      <input
                        type="number"
                        value={activeForm.pricing.customBasePrice ?? 0}
                        onChange={(e) =>
                          updateActiveForm((prev) => ({
                            ...prev,
                            pricing: { ...prev.pricing, customBasePrice: Number(e.target.value) },
                          }))
                        }
                        className="w-full rounded-lg border border-indigo-200 px-2.5 py-2 text-xs tabular-nums"
                      />
                    </div>
                  )}

                  {activeForm.pricing.pricingMode === 'per_1000' && (
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Fallback Rate per 1000 Units (৳):</label>
                      <input
                        type="number"
                        value={activeForm.pricing.unitRate ?? 100}
                        onChange={(e) =>
                          updateActiveForm((prev) => ({
                            ...prev,
                            pricing: { ...prev.pricing, unitRate: Number(e.target.value) },
                          }))
                        }
                        className="w-full rounded-lg border border-indigo-200 px-2.5 py-2 text-xs tabular-nums"
                      />
                    </div>
                  )}
                </div>

                {/* Service Charge & Discount */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">সার্ভিস চার্জ (৳):</label>
                    <input
                      type="number"
                      min={0}
                      value={activeForm.pricing.additionalServiceCharge}
                      onChange={(e) =>
                        updateActiveForm((prev) => ({
                          ...prev,
                          pricing: {
                            ...prev.pricing,
                            additionalServiceCharge: Number(e.target.value),
                          },
                        }))
                      }
                      className="w-full rounded-lg border border-indigo-200 px-2.5 py-1.5 text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">সার্ভিস চার্জ নাম:</label>
                    <input
                      type="text"
                      value={activeForm.pricing.additionalServiceChargeLabel || ''}
                      onChange={(e) =>
                        updateActiveForm((prev) => ({
                          ...prev,
                          pricing: {
                            ...prev.pricing,
                            additionalServiceChargeLabel: e.target.value,
                          },
                        }))
                      }
                      className="w-full rounded-lg border border-indigo-200 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Discount Type:</label>
                    <select
                      value={activeForm.pricing.discountType}
                      onChange={(e) =>
                        updateActiveForm((prev) => ({
                          ...prev,
                          pricing: {
                            ...prev.pricing,
                            discountType: e.target.value as 'none' | 'fixed' | 'percentage',
                          },
                        }))
                      }
                      className="w-full rounded-lg border border-indigo-200 px-2 py-1.5 text-xs"
                    >
                      <option value="none">কোনো ছাড় নেই</option>
                      <option value="fixed">নির্দিষ্ট টাকা (৳)</option>
                      <option value="percentage">শতকরা (%)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Discount Value:</label>
                    <input
                      type="number"
                      min={0}
                      value={activeForm.pricing.discountValue}
                      onChange={(e) =>
                        updateActiveForm((prev) => ({
                          ...prev,
                          pricing: { ...prev.pricing, discountValue: Number(e.target.value) },
                        }))
                      }
                      className="w-full rounded-lg border border-indigo-200 px-2.5 py-1.5 text-xs tabular-nums"
                    />
                  </div>
                </div>

                {/* Delivery Charge Config */}
                <div className="rounded-xl border border-indigo-100 bg-sky-50/45 p-3 grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                  <label className="flex items-center gap-2 font-bold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activeForm.pricing.enableDeliveryCharge}
                      onChange={(e) =>
                        updateActiveForm((prev) => ({
                          ...prev,
                          pricing: { ...prev.pricing, enableDeliveryCharge: e.target.checked },
                        }))
                      }
                    />
                    <span>ডেলিভারি চার্জ প্রযোজ্য</span>
                  </label>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">ঢাকার ভেতরে (৳):</label>
                    <input
                      type="number"
                      disabled={!activeForm.pricing.enableDeliveryCharge}
                      value={activeForm.pricing.deliveryInsideDhaka}
                      onChange={(e) =>
                        updateActiveForm((prev) => ({
                          ...prev,
                          pricing: { ...prev.pricing, deliveryInsideDhaka: Number(e.target.value) },
                        }))
                      }
                      className="w-full rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">ঢাকার বাইরে (৳):</label>
                    <input
                      type="number"
                      disabled={!activeForm.pricing.enableDeliveryCharge}
                      value={activeForm.pricing.deliveryOutsideDhaka}
                      onChange={(e) =>
                        updateActiveForm((prev) => ({
                          ...prev,
                          pricing: { ...prev.pricing, deliveryOutsideDhaka: Number(e.target.value) },
                        }))
                      }
                      className="w-full rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-xs"
                    />
                  </div>
                </div>

                {/* Coupon Code Manager */}
                <div className="rounded-xl border border-purple-200 bg-purple-50/45 p-3 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-purple-900 flex items-center gap-1.5">
                      <Tag className="h-3.5 w-3.5" />
                      <span>কুপন কোড ম্যানেজার (Coupon System)</span>
                    </span>
                    <label className="flex items-center gap-1.5 font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={activeForm.pricing.enableCoupon}
                        onChange={(e) =>
                          updateActiveForm((prev) => ({
                            ...prev,
                            pricing: { ...prev.pricing, enableCoupon: e.target.checked },
                          }))
                        }
                      />
                      <span>সক্রিয়</span>
                    </label>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      placeholder="CODE (e.g. SAVE20)"
                      value={newCouponCode}
                      onChange={(e) => setNewCouponCode(e.target.value.toUpperCase())}
                      className="flex-1 min-w-[120px] font-mono uppercase rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs"
                    />
                    <select
                      value={newCouponType}
                      onChange={(e) => setNewCouponType(e.target.value as 'percentage' | 'fixed')}
                      className="rounded-lg border border-indigo-200 bg-white px-2 py-1.5 text-xs"
                    >
                      <option value="percentage">% ছাড়</option>
                      <option value="fixed">৳ ছাড়</option>
                    </select>
                    <input
                      type="number"
                      min={1}
                      value={newCouponVal}
                      onChange={(e) => setNewCouponVal(Number(e.target.value))}
                      className="w-20 rounded-lg border border-indigo-200 bg-white px-2 py-1.5 text-xs tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const clean = newCouponCode.trim().toUpperCase();
                        if (!clean || newCouponVal <= 0) return;
                        updateActiveForm((prev) => ({
                          ...prev,
                          pricing: {
                            ...prev.pricing,
                            coupons: [
                              ...prev.pricing.coupons.filter((c) => c.code !== clean),
                              {
                                code: clean,
                                discountType: newCouponType,
                                discountValue: newCouponVal,
                                active: true,
                              },
                            ],
                          },
                        }));
                        setNewCouponCode('');
                      }}
                      className="rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-bold text-white"
                    >
                      কুপন যোগ
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {activeForm.pricing.coupons.map((c) => (
                      <div
                        key={c.code}
                        className="flex items-center gap-2 rounded-lg border border-purple-200 bg-white px-2.5 py-1 text-[11px]"
                      >
                        <span className="font-mono font-bold text-purple-800">{c.code}</span>
                        <span className="text-slate-600">
                          ({c.discountType === 'percentage' ? `${c.discountValue}%` : `৳${c.discountValue}`})
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateActiveForm((prev) => ({
                              ...prev,
                              pricing: {
                                ...prev.pricing,
                                coupons: prev.pricing.coupons.filter((x) => x.code !== c.code),
                              },
                            }))
                          }
                          className="text-red-500 hover:text-red-700"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SUBTAB 3: DESIGN CUSTOMIZATION */}
          {builderSubTab === 'design' && (
            <div className="rounded-2xl border border-indigo-100 bg-white p-4 space-y-4 text-xs">
              <h4 className="font-black text-slate-900">ফর্ম ডিজাইন, কালার ও লেআউট কাস্টমাইজেশন</h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Form Title:</label>
                  <input
                    type="text"
                    value={activeForm.design.formTitle}
                    onChange={(e) =>
                      updateActiveForm((prev) => ({
                        ...prev,
                        design: { ...prev.design, formTitle: e.target.value },
                      }))
                    }
                    className="w-full rounded-lg border border-indigo-200 px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Submit Button Text:</label>
                  <input
                    type="text"
                    value={activeForm.design.submitButtonText}
                    onChange={(e) =>
                      updateActiveForm((prev) => ({
                        ...prev,
                        design: { ...prev.design, submitButtonText: e.target.value },
                      }))
                    }
                    className="w-full rounded-lg border border-indigo-200 px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Form Description:</label>
                <input
                  type="text"
                  value={activeForm.design.formDescription}
                  onChange={(e) =>
                    updateActiveForm((prev) => ({
                      ...prev,
                      design: { ...prev.design, formDescription: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg border border-indigo-200 px-2.5 py-1.5 text-xs"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Background Color:</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={activeForm.design.backgroundColor}
                      onChange={(e) =>
                        updateActiveForm((prev) => ({
                          ...prev,
                          design: { ...prev.design, backgroundColor: e.target.value },
                        }))
                      }
                      className="h-8 w-10 rounded border border-indigo-200 cursor-pointer"
                    />
                    <span className="font-mono text-[11px] text-slate-600">
                      {activeForm.design.backgroundColor}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Primary Accent:</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={activeForm.design.primaryColor}
                      onChange={(e) =>
                        updateActiveForm((prev) => ({
                          ...prev,
                          design: { ...prev.design, primaryColor: e.target.value },
                        }))
                      }
                      className="h-8 w-10 rounded border border-indigo-200 cursor-pointer"
                    />
                    <span className="font-mono text-[11px] text-slate-600">
                      {activeForm.design.primaryColor}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Button Color:</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={activeForm.design.buttonColor}
                      onChange={(e) =>
                        updateActiveForm((prev) => ({
                          ...prev,
                          design: { ...prev.design, buttonColor: e.target.value },
                        }))
                      }
                      className="h-8 w-10 rounded border border-indigo-200 cursor-pointer"
                    />
                    <span className="font-mono text-[11px] text-slate-600">
                      {activeForm.design.buttonColor}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Border Radius:</label>
                  <select
                    value={activeForm.design.borderRadius}
                    onChange={(e) =>
                      updateActiveForm((prev) => ({
                        ...prev,
                        design: { ...prev.design, borderRadius: e.target.value as any },
                      }))
                    }
                    className="w-full rounded-lg border border-indigo-200 px-2 py-1.5 text-xs"
                  >
                    <option value="none">Sharp (0px)</option>
                    <option value="sm">Small</option>
                    <option value="md">Medium</option>
                    <option value="lg">Large</option>
                    <option value="xl">Extra Large</option>
                    <option value="2xl">Soft 2XL</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Input Size:</label>
                  <select
                    value={activeForm.design.inputSize}
                    onChange={(e) =>
                      updateActiveForm((prev) => ({
                        ...prev,
                        design: { ...prev.design, inputSize: e.target.value as any },
                      }))
                    }
                    className="w-full rounded-lg border border-indigo-200 px-2 py-1.5 text-xs"
                  >
                    <option value="sm">Compact (SM)</option>
                    <option value="md">Medium (MD)</option>
                    <option value="lg">Large (LG)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Field Spacing:</label>
                  <select
                    value={activeForm.design.fieldSpacing}
                    onChange={(e) =>
                      updateActiveForm((prev) => ({
                        ...prev,
                        design: { ...prev.design, fieldSpacing: e.target.value as any },
                      }))
                    }
                    className="w-full rounded-lg border border-indigo-200 px-2 py-1.5 text-xs"
                  >
                    <option value="compact">Compact</option>
                    <option value="normal">Normal</option>
                    <option value="relaxed">Relaxed</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Label Placement:</label>
                  <select
                    value={activeForm.design.labelPlacement}
                    onChange={(e) =>
                      updateActiveForm((prev) => ({
                        ...prev,
                        design: { ...prev.design, labelPlacement: e.target.value as any },
                      }))
                    }
                    className="w-full rounded-lg border border-indigo-200 px-2 py-1.5 text-xs"
                  >
                    <option value="top">Top Label</option>
                    <option value="left">Left Inline Label</option>
                    <option value="floating">Compact Uppercase Top</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Column Layout:</label>
                  <select
                    value={activeForm.design.layoutColumns}
                    onChange={(e) =>
                      updateActiveForm((prev) => ({
                        ...prev,
                        design: { ...prev.design, layoutColumns: Number(e.target.value) as 1 | 2 },
                      }))
                    }
                    className="w-full rounded-lg border border-indigo-200 px-2 py-1.5 text-xs"
                  >
                    <option value={1}>One-Column Layout</option>
                    <option value={2}>Two-Column Layout</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Order Success Message:</label>
                <textarea
                  rows={2}
                  value={activeForm.design.successMessage}
                  onChange={(e) =>
                    updateActiveForm((prev) => ({
                      ...prev,
                      design: { ...prev.design, successMessage: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg border border-indigo-200 px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>
          )}

          {/* SUBTAB 4: ASSIGNMENT & PRIORITY */}
          {builderSubTab === 'assign' && (
            <div className="rounded-2xl border border-indigo-100 bg-white p-4 space-y-4 text-xs">
              <div>
                <h4 className="font-black text-slate-900">ক্যাটাগরি, সাব-ক্যাটাগরি ও প্রোডাক্ট অ্যাসাইনমেন্ট</h4>
                <p className="text-[11px] text-slate-500 mt-1">
                  অগ্রাধিকার নিয়ম: <strong>নির্দিষ্ট প্রোডাক্ট ফর্ম &gt; সাব-ক্যাটাগরি ফর্ম &gt; ক্যাটাগরি ফর্ম</strong>
                </p>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1.5">Assignment Level:</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    ['unassigned', 'Unassigned'],
                    ['category', 'Category Level'],
                    ['subcategory', 'Subcategory Level'],
                    ['product', 'Product Level'],
                  ].map(([lvl, lbl]) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() =>
                        updateActiveForm((prev) => ({
                          ...prev,
                          assignment: {
                            level: lvl as any,
                            categoryId:
                              lvl === 'category' || lvl === 'subcategory'
                                ? prev.assignment.categoryId || categories[0]?.id
                                : undefined,
                            subCategoryId:
                              lvl === 'subcategory'
                                ? prev.assignment.subCategoryId ||
                                  categories[0]?.subCategories[0]?.id
                                : undefined,
                            productId:
                              lvl === 'product'
                                ? prev.assignment.productId || products[0]?.id
                                : undefined,
                          },
                        }))
                      }
                      className={`rounded-xl border px-3 py-2 font-bold transition-all ${
                        activeForm.assignment.level === lvl
                          ? 'border-purple-600 bg-purple-600 text-white'
                          : 'border-indigo-200 bg-indigo-50/40 text-slate-700'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              {(activeForm.assignment.level === 'category' ||
                activeForm.assignment.level === 'subcategory') && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">ক্যাটাগরি নির্বাচন করুন:</label>
                  <select
                    value={activeForm.assignment.categoryId || ''}
                    onChange={(e) => {
                      const c = categories.find((x) => x.id === e.target.value);
                      updateActiveForm((prev) => ({
                        ...prev,
                        assignment: {
                          ...prev.assignment,
                          categoryId: e.target.value,
                          subCategoryId: c?.subCategories[0]?.id,
                        },
                      }));
                    }}
                    className="w-full rounded-lg border border-indigo-200 px-3 py-2 text-xs font-bold"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.nameEn})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {activeForm.assignment.level === 'subcategory' && assignedCategoryObj && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">সাব-ক্যাটাগরি নির্বাচন করুন:</label>
                  <select
                    value={activeForm.assignment.subCategoryId || ''}
                    onChange={(e) =>
                      updateActiveForm((prev) => ({
                        ...prev,
                        assignment: { ...prev.assignment, subCategoryId: e.target.value },
                      }))
                    }
                    className="w-full rounded-lg border border-indigo-200 px-3 py-2 text-xs font-bold"
                  >
                    {assignedCategoryObj.subCategories.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.name} ({sub.id})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {activeForm.assignment.level === 'product' && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">নির্দিষ্ট প্রোডাক্ট নির্বাচন করুন:</label>
                  <select
                    value={activeForm.assignment.productId || ''}
                    onChange={(e) =>
                      updateActiveForm((prev) => ({
                        ...prev,
                        assignment: { ...prev.assignment, productId: e.target.value },
                      }))
                    }
                    className="w-full rounded-lg border border-indigo-200 px-3 py-2 text-xs font-bold"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} ({p.categoryName} · ৳{p.price})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-3 text-[11px] text-slate-600 leading-relaxed">
                মনে রাখবেন: অ্যাসাইনমেন্ট সেভ করার পর <strong>Publish</strong> বাটনে ক্লিক করলে ওয়েবসাইটের কাস্টমার অর্ডার পেজে নতুন ফর্মটি লাইভ হবে।
              </div>
            </div>
          )}
        </div>

        {/* RIGHT PANE: REAL-TIME INTERACTIVE LIVE PREVIEW */}
        <div className="xl:col-span-5 rounded-2xl border border-indigo-200 bg-indigo-50/55 p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-100 pb-2.5">
            <div className="text-xs font-black text-slate-900">লাইভ প্রিভিউ (Live Form Preview)</div>

            <div className="flex items-center gap-1 rounded-lg bg-white p-1 border border-indigo-100">
              <button
                type="button"
                onClick={() => setPreviewDevice('desktop')}
                className={`flex items-center gap-1 rounded px-2.5 py-1 text-[11px] font-bold transition-colors ${
                  previewDevice === 'desktop'
                    ? 'bg-purple-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Monitor className="h-3.5 w-3.5" />
                <span>Desktop</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice('mobile')}
                className={`flex items-center gap-1 rounded px-2.5 py-1 text-[11px] font-bold transition-colors ${
                  previewDevice === 'mobile'
                    ? 'bg-purple-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span>Mobile</span>
              </button>
            </div>
          </div>

          {/* Preview Context Product Switcher */}
          <div className="text-xs">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              প্রিভিউ পণ্যের তথ্য (Auto-Sync Test Product):
            </label>
            <select
              value={previewProduct?.id || ''}
              onChange={(e) => setPreviewProductId(e.target.value)}
              className="w-full rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs font-semibold"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} ({p.categoryName} · ৳{p.price})
                </option>
              ))}
            </select>
          </div>

          {/* Responsive Framed Viewport */}
          <div className="flex justify-center overflow-x-auto py-1">
            <div
              className={`w-full rounded-2xl border border-indigo-200 bg-white shadow-lg p-4 max-h-[600px] overflow-y-auto transition-all ${
                previewDevice === 'mobile' ? 'max-w-[365px] ring-4 ring-slate-900/10' : 'max-w-full'
              }`}
            >
              {previewProduct ? (
                <DynamicOrderFormRenderer
                  product={previewProduct}
                  categories={categories}
                  schema={previewSchema}
                  settings={settings}
                  isPreviewMode={true}
                  previewDevice={previewDevice}
                />
              ) : (
                <p className="text-xs text-slate-500 py-8 text-center">প্রিভিউ দেখার জন্য অন্তত একটি পণ্য যোগ করুন।</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
