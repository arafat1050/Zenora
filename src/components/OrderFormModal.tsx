import React, { useMemo } from 'react';
import { X } from 'lucide-react';
import { Category, Order, OrderFormTemplate, Product } from '../types';
import { resolveOrderFormForProduct } from '../utils/formEngine';
import { DynamicOrderFormRenderer } from './DynamicOrderFormRenderer';

interface OrderFormModalProps {
  product: Product;
  categories?: Category[];
  orderForms?: OrderFormTemplate[];
  initialOptions?: {
    activePrice?: number;
    quantity?: number;
    selectedSize?: string;
    selectedColor?: string;
    selectedPlan?: string;
    selectedAccountType?: string;
    selectedPrintFormat?: string;
    selectedFrameSize?: string;
    selectedFrameColor?: string;
    customQuoteText?: string;
  } | null;
  onClose: () => void;
  onSubmitOrder: (order: Order) => void;
  settings?: {
    bkashNumber?: string;
    nagadNumber?: string;
    rocketNumber?: string;
  };
}

export const OrderFormModal: React.FC<OrderFormModalProps> = ({
  product,
  categories,
  orderForms = [],
  initialOptions,
  onClose,
  onSubmitOrder,
  settings,
}) => {
  const resolvedSchema = useMemo(
    () => resolveOrderFormForProduct(product, orderForms, { useDraft: false }),
    [product, orderForms]
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto bg-black/60 backdrop-blur-md">
      <div className="relative w-full max-w-2xl max-h-[94vh] overflow-y-auto rounded-3xl border border-indigo-100 bg-white p-6 sm:p-8 shadow-2xl text-slate-900">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-indigo-50 border border-indigo-200 text-slate-500 hover:text-slate-900 transition-all"
          aria-label="বন্ধ করুন"
        >
          <X className="h-5 w-5" />
        </button>

        <DynamicOrderFormRenderer
          product={product}
          categories={categories}
          schema={resolvedSchema}
          initialOptions={initialOptions}
          settings={settings}
          isPreviewMode={false}
          onSubmitOrder={onSubmitOrder}
        />
      </div>
    </div>
  );
};
