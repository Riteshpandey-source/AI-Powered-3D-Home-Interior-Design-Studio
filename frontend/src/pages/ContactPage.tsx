import React, { useState } from 'react';
import { Mail, MessageSquare, Send, CheckCircle2, Terminal } from 'lucide-react';

export const ContactPage: React.FC = () => {
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', subject: 'Deployment Support', message: '' });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="py-16 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <h1 className="text-4xl font-display font-extrabold text-gray-900 dark:text-white tracking-tight">
          Contact Engineering & Support
        </h1>
        <p className="mt-3 text-base text-gray-600 dark:text-gray-400">
          Have questions about self-hosting on your Ubuntu VPS, fine-tuning design models, or commercial architectural integration?
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-1 space-y-6">
          <div className="glass-card p-6 rounded-2xl border border-gray-200/80 dark:border-slate-800">
            <div className="flex items-center gap-3 mb-2 text-brand-600 dark:text-brand-400">
              <Mail className="w-5 h-5" />
              <h3 className="font-bold text-gray-900 dark:text-white">Email Us</h3>
            </div>
            <p className="text-xs text-gray-500 mb-2">Direct engineer inbox</p>
            <a href="mailto:support@cherrygoldinteriors.com" className="text-sm font-semibold text-brand-600 dark:text-brand-400 hover:underline">
              support@cherrygoldinteriors.com
            </a>
          </div>

          <div className="glass-card p-6 rounded-2xl border border-gray-200/80 dark:border-slate-800">
            <div className="flex items-center gap-3 mb-2 text-purple-600 dark:text-purple-400">
              <Terminal className="w-5 h-5" />
              <h3 className="font-bold text-gray-900 dark:text-white">Hostinger Setup</h3>
            </div>
            <p className="text-xs text-gray-500 leading-relaxed">
              Standard KVM VPS deployment scripts and automated systemd worker instructions are available in the repository.
            </p>
          </div>
        </div>

        <div className="md:col-span-2">
          <div className="glass-card p-8 rounded-3xl border border-gray-200/80 dark:border-slate-800 shadow-xl">
            {submitted ? (
              <div className="text-center py-12">
                <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto mb-4 animate-bounce" />
                <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Message Received</h3>
                <p className="text-gray-600 dark:text-gray-400 max-w-sm mx-auto text-sm">
                  Thank you! Our engineering team will review your inquiry and respond within 24 business hours.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={e => setForm({ ...form, name: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-brand-500 text-sm outline-none"
                      placeholder="Jane Doe"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={form.email}
                      onChange={e => setForm({ ...form, email: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-brand-500 text-sm outline-none"
                      placeholder="jane@studio.com"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Subject / Topic
                  </label>
                  <select
                    value={form.subject}
                    onChange={e => setForm({ ...form, subject: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-brand-500 text-sm outline-none"
                  >
                    <option value="Deployment Support">Hostinger VPS / Linux Deployment Support</option>
                    <option value="Custom Model Fine-tuning">Custom Interior Style Fine-tuning</option>
                    <option value="Bug Report">Bug or Issue Report</option>
                    <option value="Feature Request">Feature Request</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    Message
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={form.message}
                    onChange={e => setForm({ ...form, message: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-brand-500 text-sm outline-none resize-none"
                    placeholder="How can we assist your architectural rendering or deployment workflow?"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm shadow-lg shadow-brand-500/25 transition-all"
                >
                  <Send className="w-4 h-4" />
                  <span>Send Message</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
