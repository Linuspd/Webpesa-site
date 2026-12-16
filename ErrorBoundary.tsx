import React from 'react';
import { siteConfig } from '../config/siteConfig.ts';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Hitilafu imetokea.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="wrap" style={{ paddingTop: 40 }}>
          <div className="box" style={{ textAlign: 'center' }}>
            <h2>{siteConfig.brand.name}</h2>
            <p style={{ marginBottom: 16 }}>
              Samahani, hitilafu ya muda imetokea wakati wa kupakia akaunti yako.
            </p>
            <button
              type="button"
              className="open"
              onClick={() => window.location.reload()}
            >
              Pakia Upya
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
