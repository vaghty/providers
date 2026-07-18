import { Component, type ErrorInfo, type ReactNode } from 'react';
import { ErrorState } from '@/components/States';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

/** Last line of defence at the app root. A render crash here would otherwise
 *  leave a barber staring at a blank white screen mid-shift with no way back. */
export class ErrorBoundary extends Component<Props, State> {
  override state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Unhandled render error', error, info.componentStack);
  }

  override render(): ReactNode {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="grid min-h-dvh place-items-center p-6">
        <ErrorState
          title="مشکلی پیش آمد"
          description="برنامه به خطا خورد. صفحه را دوباره بارگذاری کنید."
          retryLabel="بارگذاری دوباره"
          onRetry={() => window.location.reload()}
        />
      </div>
    );
  }
}
