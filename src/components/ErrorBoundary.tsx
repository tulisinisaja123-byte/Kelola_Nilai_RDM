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
        <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4 text-xs">
          <div className="bg-white rounded-2xl border border-rose-200 shadow-xl max-w-md w-full p-5 space-y-3">
            <h2 className="text-sm font-extrabold text-rose-700">
              Terjadi Gangguan pada Aplikasi
            </h2>
            <p className="text-slate-600 leading-relaxed">
              Data lokal Anda tetap aman di browser. Silakan muat ulang halaman untuk melanjutkan.
            </p>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-[11px] font-mono text-slate-600 break-words max-h-32 overflow-y-auto">
              {this.state.errorMessage}
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-2 rounded-lg transition"
            >
              Muat Ulang Aplikasi
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
