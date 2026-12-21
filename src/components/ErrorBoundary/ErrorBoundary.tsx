import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import styles from "./ErrorBoundary.module.css";

type ErrorBoundaryProps = {
  children: ReactNode;
};

type ErrorBoundaryState = {
  hasError: boolean;
  error: Error | null;
};

export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  // Log the error and the component stack so render crashes can be diagnosed
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[SkyCast] Error de render no controlado:", error, info.componentStack);
  }

  // Re-render the app without reloading: useful for transient errors
  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className={styles.container} role="alert">
          <AlertTriangle size={40} className={styles.icon} aria-hidden="true" />
          <h2 className={styles.title}>Algo salió mal</h2>
          <p className={styles.text}>
            Ha ocurrido un error inesperado. Puedes intentarlo de nuevo o recargar la página.
          </p>
          <div className={styles.actions}>
            <button className={styles.primaryBtn} onClick={() => window.location.reload()}>
              Recargar página
            </button>
            <button className={styles.secondaryBtn} onClick={this.handleReset}>
              Intentar de nuevo
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
