type ToastProps = {
  type: "success" | "error";
  message: string;
};

export function Toast({ type, message }: ToastProps) {
  return (
    <div
      className={`fixed right-5 top-5 z-50 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-lg ${
        type === "success" ? "bg-emerald-600" : "bg-red-600"
      }`}
      role="status"
    >
      {message}
    </div>
  );
}
