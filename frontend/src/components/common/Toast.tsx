import { CheckCircle2 } from 'lucide-react';

interface ToastProps {
  message: string | null;
}

function Toast({ message }: ToastProps) {
  if (!message) return null;

  return (
    <div
      className="position-fixed bottom-0 end-0 m-4 px-4 py-3 rounded-3 shadow-lg bg-dark text-white d-flex align-items-center gap-2"
      style={{ zIndex: 1080 }}
    >
      <CheckCircle2 size={18} className="text-success" />
      <span className="small fw-medium">{message}</span>
    </div>
  );
}

export default Toast;
