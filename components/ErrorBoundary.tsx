'use client';

import { Component, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  message: string;
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { message: error.message || 'Something went wrong.' };
  }

  render() {
    if (!this.state.message) return this.props.children;
    return (
      <div className="min-h-[50vh] flex items-center justify-center px-4">
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 w-full max-w-md text-center space-y-3">
          <h1 className="text-[20px] font-bold text-gray-900 dark:text-slate-100">This screen could not open</h1>
          <p className="text-[14px] text-gray-500">{this.state.message}</p>
          <button
            type="button"
            onClick={() => {
              this.setState({ message: '' });
              window.location.assign('/welcome/');
            }}
            className="w-full min-h-[48px] rounded-full bg-red-600 text-white font-semibold"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }
}
