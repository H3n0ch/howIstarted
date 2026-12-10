const styles: Record<string, string> = {
  new: "bg-purple-900/10 text-purple-900",
  story: "bg-lime-500 text-purple-900",
  video: "bg-purple-600 text-white",
  rejected: "bg-red-100 text-red-800",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-block rounded-full px-3 py-0.5 text-xs font-semibold capitalize ${styles[status] ?? styles.new}`}>
      {status}
    </span>
  );
}
