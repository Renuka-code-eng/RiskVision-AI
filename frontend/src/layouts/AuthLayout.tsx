import { Link, Outlet } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '@/components/layout/BrandLogo';

export function AuthLayout() {
  return (
    <div className="min-h-screen bg-[#F7F9FC] flex flex-col justify-between p-4 sm:p-8">
      <div className="mx-auto w-full max-w-5xl flex items-center justify-between">
        <Link to="/" className="focus:outline-none">
          <BrandLogo size="md" showTagline />
        </Link>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#E5EAF1] bg-white px-3 py-2 text-xs font-medium text-[#172033] hover:bg-[#F1F5F9] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Dashboard
        </Link>
      </div>

      <div className="mx-auto my-8 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Auth Form Card */}
        <div className="lg:col-span-6 rounded-[14px] border border-[#E5EAF1] bg-white p-6 sm:p-8 shadow-sm flex flex-col justify-center">
          <Outlet />
        </div>

        {/* Right Platform Preview Panel (matches Gemini reference Auth card) */}
        <div className="hidden lg:flex lg:col-span-6 flex-col justify-between rounded-[14px] border border-[#E5EAF1] bg-white p-8 shadow-sm">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#2563EB]/10 px-3 py-1 text-xs font-semibold text-[#2563EB]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Institutional Risk Intelligence
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-[#172033]">
              See Beyond the Market. Understand Every Risk.
            </h2>
            <p className="text-sm text-[#64748B] leading-relaxed">
              Unify equity fundamentals, portfolio Value at Risk, geopolitical & climate developments,
              and evidence-grounded AI insights inside one transparent platform.
            </p>
          </div>

          <div className="mt-6 rounded-[12px] border border-[#E5EAF1] bg-[#F7F9FC] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#172033]">
                Live Platform Architecture
              </span>
              <span className="rounded-full bg-[#16A34A]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#16A34A]">
                Light Theme
              </span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Market Indices', value: '6 Tracked' },
                { label: 'Risk Pillars', value: '7 Modules' },
                { label: 'AI Grounding', value: 'Phase 6' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-[10px] border border-[#E5EAF1] bg-white p-3"
                >
                  <p className="text-[11px] text-[#64748B]">{stat.label}</p>
                  <p className="mt-1 text-sm font-bold text-[#172033]">{stat.value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <footer className="mx-auto w-full max-w-5xl text-center text-xs text-[#94A3B8]">
        RiskVision AI • Phase 1 Foundation • Authentication wiring via Supabase Auth in Phase 2
      </footer>
    </div>
  );
}
