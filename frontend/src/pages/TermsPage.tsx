import React from 'react';
import { FileText, CheckCircle2 } from 'lucide-react';

export const TermsPage: React.FC = () => {
  return (
    <div className="py-16 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
      <div className="mb-10 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 text-xs font-semibold uppercase tracking-wider mb-3 border border-brand-200 dark:border-brand-900/50">
          <FileText className="w-3.5 h-3.5" />
          Platform Agreement
        </div>
        <h1 className="text-4xl font-display font-extrabold text-gray-900 dark:text-white tracking-tight">
          Terms of Service
        </h1>
        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          Last updated: October 2026 &bull; Open Source Commercial License
        </p>
      </div>

      <div className="space-y-8 glass-card p-8 sm:p-12 rounded-3xl border border-gray-200/80 dark:border-slate-800 text-sm leading-relaxed text-gray-700 dark:text-gray-300">
        <section>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-3">
            1. Open Weights & Commercial Use
          </h2>
          <p>
            The software components in Cherry Gold Interiors are designed for professional architectural and interior design workflows. Underlying neural models permit commercial architectural rendering, client presentation, and production staging.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-3">
            2. Server Performance & Resource Disclosure
          </h2>
          <p>
            Inference execution times are subject to the host hardware provisioned by the operator. When deployed onto CPU-only hosting (such as standard VPS instances), image synthesis operates at appropriate CPU latency expectations (10-30s per batch) compared to dedicated GPU clusters.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-3">
            3. Disclaimer of Architectural Liability
          </h2>
          <p>
            Visual designs, floor-plan overlays, and 3D meshes created by generative AI models are intended for conceptualization, mood boarding, and aesthetic visualization. They do not substitute for licensed civil engineering drawings, structural load calculations, or municipal building code verification.
          </p>
        </section>
      </div>
    </div>
  );
};
