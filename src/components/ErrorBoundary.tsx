import { AlertCircle, RefreshCw } from 'lucide-react';
import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let message = 'অপ্রত্যাশিত সমস্যা হয়েছে। অনুগ্রহ করে পেজটি রিফ্রেশ করুন।';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed && typeof parsed.error === 'string') {
        if (parsed.error.toLowerCase().includes('permission')) {
          message = 'এই তথ্য দেখার বা পরিবর্তনের অনুমতি নেই। সঠিক Google অ্যাকাউন্টে লগইন করুন।';
        } else {
          message = parsed.error;
        }
      }
    } catch {
      if (error?.message) message = error.message;
    }
    return { hasError: true, message };
  }

  componentDidCatch(error: Error): void {
    console.error('ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#070A09] text-[#F5F2EA] flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-2xl bg-[#0D1411] border border-red-800/50 p-6 text-center space-y-4">
            <AlertCircle className="w-10 h-10 text-red-400 mx-auto" />
            <h1 className="font-sans text-lg font-bold text-[#F5F2EA]">একটি সমস্যা হয়েছে</h1>
            <p className="text-xs text-[#B9C4BE] leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-5 min-h-[42px] rounded-xl bg-gold-metallic text-[#070A09] text-xs font-bold cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>পুনরায় লোড করুন</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
