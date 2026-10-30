import React from 'react';
import { ShieldCheck, Lock, EyeOff, Server } from 'lucide-react';

export const PrivacyPage: React.FC = () => {
  return (
    <div className="py-16 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
      <div className="mb-10 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 text-xs font-semibold uppercase tracking-wider mb-3 border border-emerald-200 dark:border-emerald-800/50">
          <ShieldCheck className="w-3.5 h-3.5" />
          Data Confidentiality Policy
        </div>
        <h1 className="text-4xl font-display font-extrabold text-gray-900 dark:text-white tracking-tight">
          Privacy Policy
        </h1>
        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          Last revised: October 2026 &bull; Strict Self-Hosted Principles
        </p>
      </div>

      <div className="space-y-8 glass-card p-8 sm:p-12 rounded-3xl border border-gray-200/80 dark:border-slate-800 text-sm leading-relaxed text-gray-700 dark:text-gray-300">
        <section>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
            <Lock className="w-5 h-5 text-brand-500" />
            1. Zero Third-Party Telemetry or Resale
          </h2>
          <p>
            Cherry Gold Interiors is built as an architectural generation engine. We do not transmit your floor plans, client images, or proprietary 3D renderings to third-party commercial AI model providers. All neural inference executes on your designated server or local compute runtime.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
            <Server className="w-5 h-5 text-purple-500" />
            2. Local & Server Storage of Uploads
          </h2>
          <p>
            When you upload photos for room redesign, virtual staging, or furniture inpainting, files are stored within your server's secure local media directory (<code className="text-xs bg-gray-100 dark:bg-slate-800 px-1 py-0.5 rounded">backend/uploads</code>) and referenced exclusively by hashed identifiers tied to your account.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
            <EyeOff className="w-5 h-5 text-amber-500" />
            3. User Data Control & Deletion
          </h2>
          <p>
            You retain absolute ownership of all generated visual assets. Whenever you delete a project or job from your dashboard, the database record and associated physical files on disk are immediately unlinked and scheduled for deletion.
          </p>
        </section>
      </div>
    </div>
  );
};
