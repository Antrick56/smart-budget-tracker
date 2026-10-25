export default function SummaryCard({ title, value, icon, color = 'emerald', subtitle }) {
  const colorStyles = {
    emerald: {
      bgIcon: 'bg-[#34D399]/15 text-[#34D399] border border-[#34D399]/30',
      textValue: 'text-[#34D399]',
      badgeBg: 'bg-[#34D399]/15 text-[#34D399] border border-[#34D399]/30',
      borderAccent: 'hover:border-[#34D399]/40',
    },
    blue: {
      bgIcon: 'bg-[#8B5CF6]/15 text-[#A855F7] border border-[#8B5CF6]/30',
      textValue: 'text-[#A855F7]',
      badgeBg: 'bg-[#8B5CF6]/15 text-[#A855F7] border border-[#8B5CF6]/30',
      borderAccent: 'hover:border-[#8B5CF6]/40',
    },
    red: {
      bgIcon: 'bg-[#FB7185]/15 text-[#FB7185] border border-[#FB7185]/30',
      textValue: 'text-[#FB7185]',
      badgeBg: 'bg-[#FB7185]/15 text-[#FB7185] border border-[#FB7185]/30',
      borderAccent: 'hover:border-[#FB7185]/40',
    },
    amber: {
      bgIcon: 'bg-[#FBBF24]/15 text-[#FBBF24] border border-[#FBBF24]/30',
      textValue: 'text-[#FBBF24]',
      badgeBg: 'bg-[#FBBF24]/15 text-[#FBBF24] border border-[#FBBF24]/30',
      borderAccent: 'hover:border-[#FBBF24]/40',
    },
    purple: {
      bgIcon: 'bg-[#8B5CF6]/15 text-[#A855F7] border border-[#8B5CF6]/30',
      textValue: 'text-[#A855F7]',
      badgeBg: 'bg-[#2A1747] text-[#A855F7] border border-[#8B5CF6]/40',
      borderAccent: 'hover:border-[#8B5CF6]/50',
    },
    cyan: {
      bgIcon: 'bg-[#EC4899]/15 text-[#EC4899] border border-[#EC4899]/30',
      textValue: 'text-[#EC4899]',
      badgeBg: 'bg-[#EC4899]/15 text-[#EC4899] border border-[#EC4899]/30',
      borderAccent: 'hover:border-[#EC4899]/40',
    },
  };

  const style = colorStyles[color] || colorStyles.emerald;

  return (
    <div
      className={`bg-[#14101F] rounded-2xl p-5 border border-[#2A2038] shadow-card hover:bg-[#1B1429] hover:shadow-card-hover transition-all duration-200 ${style.borderAccent}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">{title}</p>
          <p className={`text-2xl font-bold mt-1.5 tracking-tight truncate ${style.textValue}`}>
            {value}
          </p>
          {subtitle && (
            <div className="mt-2 flex items-center gap-1.5">
              <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${style.badgeBg}`}>
                {subtitle}
              </span>
            </div>
          )}
        </div>

        <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm ${style.bgIcon}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}
