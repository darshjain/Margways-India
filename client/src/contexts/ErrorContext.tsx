import React, { createContext, useContext, useState, useCallback } from 'react';

interface ErrorInfo {
    message: string;
    code?: string;
    timestamp: string;
    context?: string;
    stack?: string;
}

interface ErrorContextType {
    errors: ErrorInfo[];
    addError: (error: Error | string, context?: string) => void;
    removeError: (index: number) => void;
    clearErrors: () => void;
    isOnline: boolean;
}

const ErrorContext = createContext<ErrorContextType | undefined>(undefined);

export const useError = () => {
    const context = useContext(ErrorContext);
    if (context === undefined) {
        throw new Error('useError must be used within an ErrorProvider');
    }
    return context;
};

export const ErrorProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [errors, setErrors] = useState<ErrorInfo[]>([]);
    const [isOnline, setIsOnline] = useState(navigator.onLine);

    // Monitor online/offline status
    React.useEffect(() => {
        const handleOnline = () => setIsOnline(true);
        const handleOffline = () => setIsOnline(false);

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);

    const addError = useCallback((error: Error | string, context?: string) => {
        const errorInfo: ErrorInfo = {
            message: typeof error === 'string' ? error : error.message,
            code: typeof error === 'object' && 'code' in error ? String(error.code) : undefined,
            timestamp: new Date().toISOString(),
            context,
            stack: typeof error === 'object' ? error.stack : undefined
        };

        setErrors(prev => [...prev, errorInfo]);

        // Log to console in development
        console.error('Error caught by ErrorProvider:', errorInfo);

        // Auto-remove error after 10 seconds
        setTimeout(() => {
            setErrors(prev => prev.filter((_, index) => index !== prev.length - 1));
        }, 10000);
    }, []);

    const removeError = useCallback((index: number) => {
        setErrors(prev => prev.filter((_, i) => i !== index));
    }, []);

    const clearErrors = useCallback(() => {
        setErrors([]);
    }, []);

    const value = {
        errors,
        addError,
        removeError,
        clearErrors,
        isOnline
    };

    return (
        <ErrorContext.Provider value={value}>
            {children}
        </ErrorContext.Provider>
    );
};

// Error Boundary Component
interface ErrorBoundaryState {
    hasError: boolean;
    error?: Error;
    errorInfo?: React.ErrorInfo;
}

export class ErrorBoundary extends React.Component<
    { children: React.ReactNode; fallback?: React.ComponentType<{ error: Error; resetError: () => void }> },
    ErrorBoundaryState
> {
    constructor(props: any) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError(error: Error): ErrorBoundaryState {
        return { hasError: true, error };
    }

    componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
        this.setState({ error, errorInfo });

        // Log error to console in development
        console.error('ErrorBoundary caught an error:', error, errorInfo);
    }

    resetError = () => {
        this.setState({ hasError: false, error: undefined, errorInfo: undefined });
    };

    render() {
        if (this.state.hasError) {
            const FallbackComponent = this.props.fallback || DefaultErrorFallback;
            return <FallbackComponent error={this.state.error!} resetError={this.resetError} />;
        }

        return this.props.children;
    }
}

const DefaultErrorFallback: React.FC<{ error: Error; resetError: () => void }> = ({ error, resetError }) => (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center mb-4">
                <div className="h-12 w-12 bg-red-100 rounded-full flex items-center justify-center">
                    <svg className="h-6 w-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                    </svg>
                </div>
                <h2 className="ml-3 text-xl font-semibold text-gray-900">Something went wrong</h2>
            </div>

            <div className="mb-4">
                <p className="text-gray-600 mb-2">An unexpected error occurred:</p>
                <div className="bg-gray-100 rounded p-3 text-sm font-mono text-gray-800">
                    {error.message}
                </div>
            </div>

            <div className="flex space-x-3">
                <button
                    onClick={resetError}
                    className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
                >
                    Try Again
                </button>
                <button
                    onClick={() => window.location.reload()}
                    className="flex-1 bg-gray-600 text-white px-4 py-2 rounded-md hover:bg-gray-700 transition-colors"
                >
                    Reload Page
                </button>
            </div>
        </div>
    </div>
);

// Error Toast Component
export const ErrorToast: React.FC<{ error: ErrorInfo; onDismiss: () => void }> = ({ error, onDismiss }) => (
    <div className="fixed top-4 right-4 z-50 max-w-sm w-full bg-white rounded-lg shadow-lg border-l-4 border-red-500 p-4">
        <div className="flex items-start">
            <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
            </div>
            <div className="ml-3 flex-1">
                <h3 className="text-sm font-medium text-gray-900">Error</h3>
                <p className="mt-1 text-sm text-gray-600">{error.message}</p>
                {error.context && (
                    <p className="mt-1 text-xs text-gray-500">Context: {error.context}</p>
                )}
            </div>
            <div className="ml-4 flex-shrink-0">
                <button
                    onClick={onDismiss}
                    className="inline-flex text-gray-400 hover:text-gray-600"
                >
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            </div>
        </div>
    </div>
);

// Error Display Component
export const ErrorDisplay: React.FC = () => {
    const { errors, removeError, isOnline } = useError();

    if (!isOnline) {
        return (
            <div className="fixed top-4 left-4 z-50 bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded">
                <div className="flex items-center">
                    <svg className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                    </svg>
                    <span className="font-medium">You're offline</span>
                </div>
            </div>
        );
    }

    return (
        <>
            {errors.map((error, index) => (
                <ErrorToast
                    key={`${error.timestamp}-${index}`}
                    error={error}
                    onDismiss={() => removeError(index)}
                />
            ))}
        </>
    );
};
