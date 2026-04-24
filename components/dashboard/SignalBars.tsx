type SignalBarsProps = {
  level: number;
  max?: number;
};

export function SignalBars({ level, max = 5 }: SignalBarsProps) {
  return (
    <div className="flex items-end gap-1" aria-label={`Level ${level} of ${max}`}>
      {Array.from({ length: max }).map((_, index) => {
        const active = index < level;
        const height = 8 + index * 3;

        return (
          <span
            key={index}
            className={`w-2 rounded-sm ${active ? "bg-[#001540]" : "bg-slate-300"}`}
            style={{ height }}
          />
        );
      })}
    </div>
  );
}
