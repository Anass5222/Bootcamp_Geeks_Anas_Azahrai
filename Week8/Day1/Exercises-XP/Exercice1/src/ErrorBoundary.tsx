import { Component, type ErrorInfo, type ReactNode } from 'react';
import {
  createInitialErrorState,
  ERROR_FALLBACK_HEADING,
  transitionToErrorState,
  type ErrorBoundaryState,
} from '../utils/errorBoundaryState';

interface ErrorBoundaryProps {
  children: ReactNode;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = createInitialErrorState();
  }

  static getDerivedStateFromError(_error: Error): ErrorBoundaryState {
    return transitionToErrorState();
  }

  componentDidCatch(_error: Error, _errorInfo: ErrorInfo): void {
    this.setState(transitionToErrorState());
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return <h1>{ERROR_FALLBACK_HEADING}</h1>;
    }

    return this.props.children;
  }
}

export default ErrorBoundary;