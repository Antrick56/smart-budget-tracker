import { Component } from 'react';
import { HiOutlineExclamationCircle, HiOutlineRefresh } from 'react-icons/hi';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error('[UI ErrorBoundary]', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#08060D] text-[#F8FAFC] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#14101F] border border-[#FB7185]/40 rounded-3xl p-8 text-center shadow-2xl space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FB7185]/15 border border-[#FB7185]/30 text-[#FB7185] flex items-center justify-center">
              <HiOutlineExclamationCircle size={28} aria-hidden="true" />
            </div>
            <h1 className="text-xl font-bold">Something went wrong</h1>
            <p className="text-sm text-[#B4B4C0]">
              An unexpected rendering error occurred. Your saved financial records remain safe.
            </p>
            <button
              type="button"
              onClick={() => window.location.assign('/dashboard')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#8B5CF6] to-[#DB2777] hover:opacity-95 transition"
            >
              <HiOutlineRefresh size={16} aria-hidden="true" />
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
