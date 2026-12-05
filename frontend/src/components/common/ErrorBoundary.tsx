import * as React from 'react';
import { ErrorState } from '@/components/common/ErrorState';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage?: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, errorMessage: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <ErrorState
          title="Module rendering error"
          message={
            this.state.errorMessage ??
            'Something went wrong while rendering this view.'
          }
          onRetry={() => this.setState({ hasError: false, errorMessage: undefined })}
        />
      );
    }
    return this.props.children;
  }
}
