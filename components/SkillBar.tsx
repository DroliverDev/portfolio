type SkillBarProps = {
  name: string;
  level: number;
  maxLevel?: number;
};

export function SkillBar({ name, level, maxLevel = 5 }: SkillBarProps) {
  return (
    <div className="group flex items-center justify-between gap-4 rounded-xl border border-slate-200/70 bg-white px-4 py-3 transition duration-300 hover:-translate-y-0.5 hover:border-[#c5d9e8] hover:shadow-md hover:shadow-[#e8f0f7]/50">
      <span className="text-sm font-medium text-slate-700 sm:text-base">{name}</span>
      <div className="flex items-end gap-1.5" aria-label={`${name} level ${level}/${maxLevel}`}>
        {Array.from({ length: maxLevel }).map((_, index) => {
          const barHeight = 8 + index * 3;
          const active = index < level;

          return (
            <span
              key={`${name}-${index}`}
              className={`w-2.5 rounded-sm transition duration-300 ${
                active ? "bg-[#001540]" : "bg-slate-300/80"
              }`}
              style={{ height: `${barHeight}px` }}
            />
          );
        })}
      </div>
    </div>
  );
}
