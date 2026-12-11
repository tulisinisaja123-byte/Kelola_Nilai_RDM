import { AlertCircle } from "lucide-react";
import React from "react";

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || "Terjadi kesalahan tak terduga pada aplikasi.",
    };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#f4f6f5] flex items-center justify-center p-4 text-[13px]">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-md w-full overflow-hidden">
            <div className="px-4 py-3.5 bg-[#0b1915] text-white flex items-center gap-2.5 border-b border-emerald-900/50">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" strokeWidth={2} />
              <h2 className="text-sm font-bold text-white">Terjadi Gangguan pada Aplikasi</h2>
            </div>
            <div className="p-4 space-y-3">
              <p className="text-[13px] text-slate-700 leading-relaxed">
                Data lokal Anda tetap aman di browser. Silakan muat ulang halaman untuk melanjutkan.
              </p>
              <div className="bg-slate-50 border border-slate-200 rounded-md p-3 text-xs font-num text-slate-700 break-words max-h-32 overflow-y-auto">
                {this.state.errorMessage}
              </div>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="w-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold py-2 rounded-md transition-colors"
              >
                Muat Ulang Aplikasi
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
