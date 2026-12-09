import { Component } from 'react';

// One error boundary per remote: if an MFE is down or throws,
// only its slot shows a fallback. The rest of the page keeps working.
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    console.error(`[shell] remote "${this.props.name}" failed:`, error);
  }

  render() {
    if (this.state.error) return this.props.fallback;
    return this.props.children;
  }
}
