const ACCENTS = {
  purple: 'bg-[#2A1747] text-[#A855F7] border-[#8B5CF6]/30',
  emerald: 'bg-[#34D399]/15 text-[#34D399] border-[#34D399]/30',
  rose: 'bg-[#FB7185]/15 text-[#FB7185] border-[#FB7185]/30',
  amber: 'bg-[#FBBF24]/15 text-[#FBBF24] border-[#FBBF24]/30',
  cyan: 'bg-[#22D3EE]/15 text-[#22D3EE] border-[#22D3EE]/30',
};

const VALUE_TONES = {
  default: 'text-[#F8FAFC]',
  emerald: 'text-[#34D399]',
  rose: 'text-[#FB7185]',
  purple: 'text-[#A855F7]',
  amber: 'text-[#FBBF24]',
  cyan: 'text-[#22D3EE]',
};

export default function KpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = 'purple',
  valueTone = 'default',
  loading = false,
}) {
  if (loading) {
    return (
      <div className="bg-[#14101F] border border-[#2A2038] rounded-2xl p-5 animate-pulse space-y-3">
        <div className="h-3 w-24 bg-[#2A2038] rounded" />
        <div className="h-7 w-32 bg-[#2A2038] rounded" />
        <div className="h-3 w-28 bg-[#2A2038] rounded" />
      </div>
    );
  }

  return (
    <div className="print-card bg-[#14101F] hover:border-[#4C376B] border border-[#2A2038] rounded-2xl p-5 shadow-card transition-colors flex items-start justify-between gap-4">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#B4B4C0] truncate">
          {title}
        </p>
        <p
          className={`text-2xl font-bold mt-1.5 tracking-tight tabular-nums truncate ${
            VALUE_TONES[valueTone] || VALUE_TONES.default
          }`}
        >
          {value}
        </p>
        {subtitle && <p className="text-xs text-[#9494A6] mt-1 truncate">{subtitle}</p>}
      </div>
      {Icon && (
        <div
          className={`w-11 h-11 rounded-2xl border flex items-center justify-center flex-shrink-0 ${
            ACCENTS[accent] || ACCENTS.purple
          }`}
          aria-hidden="true"
        >
          <Icon size={22} />
        </div>
      )}
    </div>
  );
}
