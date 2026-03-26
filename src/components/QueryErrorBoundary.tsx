import React from "react";
import { toast } from "sonner";

interface QueryErrorBoundaryProps {
  children: React.ReactNode;
  resetKey?: string;
}

interface QueryErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class QueryErrorBoundary extends React.Component<QueryErrorBoundaryProps, QueryErrorBoundaryState> {
  state: QueryErrorBoundaryState = {
    hasError: false,
    message: "",
  };

  static getDerivedStateFromError(error: Error): QueryErrorBoundaryState {
    return { hasError: true, message: error.message || "Something went wrong." };
  }

  componentDidCatch(error: Error) {
    toast.error(error.message || "Failed to load data. Please try again.");
  }

  componentDidUpdate(prevProps: QueryErrorBoundaryProps) {
    if (this.props.resetKey && this.props.resetKey !== prevProps.resetKey && this.state.hasError) {
      this.setState({ hasError: false, message: "" });
    }
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="max-w-3xl mx-auto px-4 py-10">
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
          <h2 className="text-lg font-semibold text-red-700 mb-2">Could not load this section</h2>
          <p className="text-sm text-red-600 mb-4">
            {this.state.message || "A data error occurred while loading this page."}
          </p>
          <button
            onClick={() => this.setState({ hasError: false, message: "" })}
            className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-700 transition-colors"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }
}
