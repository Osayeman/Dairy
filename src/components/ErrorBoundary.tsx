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
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('Uncaught application error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen sketch-paper-bg flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#fffafb] pencil-frame p-8 text-center">
            <h1 className="font-sketch text-4xl font-bold text-[#3a2429] mb-3">
              Oops, a smudged page
            </h1>
            <p className="text-sm text-[#6e4f56] leading-relaxed mb-6">
              Something went wrong while loading your memory sketchpad. Try refreshing the page.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="pencil-button bg-[#9e3b4b] hover:bg-[#872f3e] text-[#fffafb] border-[#6d2432] px-5 py-2.5 text-sm font-medium cursor-pointer"
            >
              Reload Sketchpad
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
