import React from 'react';

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null, errorInfo: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, errorInfo) {
        this.setState({ errorInfo });
        console.error("ErrorBoundary caught an error", error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="p-10 bg-red-900/50 text-white rounded-xl m-10 border border-red-500 overflow-auto max-h-[80vh]">
                    <h2 className="text-2xl font-bold mb-4 text-rose-400">🚨 Error de renderizado en React 🚨</h2>
                    <div className="bg-black/50 p-4 rounded text-sm font-mono mb-4 whitespace-pre-wrap text-red-300">
                        {this.state.error && this.state.error.toString()}
                    </div>
                    <details className="whitespace-pre-wrap text-xs text-gray-400 bg-black/30 p-4 rounded">
                        {this.state.errorInfo && this.state.errorInfo.componentStack}
                    </details>
                    <button
                        className="mt-4 px-4 py-2 bg-rose-600 hover:bg-rose-500 rounded font-bold"
                        onClick={() => this.setState({ hasError: false, error: null })}
                    >
                        Reintentar
                    </button>
                </div>
            );
        }
        return this.props.children;
    }
}

export default ErrorBoundary;
