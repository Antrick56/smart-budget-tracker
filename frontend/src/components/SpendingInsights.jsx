import {
  HiOutlineSparkles,
  HiOutlineExclamationCircle,
  HiOutlineCheckCircle,
  HiOutlineInformationCircle,
  HiOutlineLightningBolt,
} from 'react-icons/hi';

export default function SpendingInsights({ insights = [] }) {
  if (!insights || insights.length === 0) {
    return (
      <div className="bg-[#14101F] rounded-2xl border border-[#2A2038] p-5 shadow-card">
        <div className="flex items-center gap-2 mb-3">
          <HiOutlineSparkles className="text-[#A855F7]" size={18} />
          <h3 className="text-sm font-bold text-[#F8FAFC]">Smart Financial Insights</h3>
        </div>
        <div className="p-6 bg-[#0D0915] rounded-xl border border-[#2A2038] text-center space-y-1.5">
          <p className="text-xs font-semibold text-[#A1A1AA]">No dynamic insights generated yet</p>
          <p className="text-[11px] text-[#71717A] max-w-sm mx-auto">
            Once you log multiple categories and transactions over rolling months, our automated analytics engine will surface personalized spending patterns and anomaly detections here.
          </p>
        </div>
      </div>
    );
  }

  const getBadgeStyle = (type) => {
    switch (type) {
      case 'danger':
        return {
          icon: HiOutlineExclamationCircle,
          badgeClass: 'bg-[#FB7185]/15 text-[#FB7185] border-[#FB7185]/30',
          borderClass: 'border-l-4 border-l-[#FB7185]',
        };
      case 'warning':
        return {
          icon: HiOutlineLightningBolt,
          badgeClass: 'bg-[#FBBF24]/15 text-[#FBBF24] border-[#FBBF24]/30',
          borderClass: 'border-l-4 border-l-[#FBBF24]',
        };
      case 'success':
        return {
          icon: HiOutlineCheckCircle,
          badgeClass: 'bg-[#34D399]/15 text-[#34D399] border-[#34D399]/30',
          borderClass: 'border-l-4 border-l-[#34D399]',
        };
      default:
        return {
          icon: HiOutlineInformationCircle,
          badgeClass: 'bg-[#8B5CF6]/15 text-[#A855F7] border-[#8B5CF6]/30',
          borderClass: 'border-l-4 border-l-[#8B5CF6]',
        };
    }
  };

  return (
    <div className="bg-[#14101F] rounded-2xl border border-[#2A2038] p-5 shadow-card space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <HiOutlineSparkles className="text-[#A855F7]" size={18} />
          <h3 className="text-sm font-bold text-[#F8FAFC]">Smart Financial Insights</h3>
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#2A1747] text-[#A855F7] border border-[#8B5CF6]/30">
            Real Data
          </span>
        </div>
        <span className="text-[11px] text-[#71717A]">{insights.length} active triggers</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {insights.map((item, idx) => {
          const { icon: Icon, badgeClass, borderClass } = getBadgeStyle(item.type);
          return (
            <div
              key={idx}
              className={`p-3.5 bg-[#0D0915] rounded-xl border border-[#2A2038] ${borderClass} hover:border-[#8B5CF6]/40 transition-all flex items-start gap-3`}
            >
              <div className={`p-1.5 rounded-lg ${badgeClass} flex-shrink-0 mt-0.5`}>
                <Icon size={16} />
              </div>
              <div className="space-y-1 flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-bold text-[#F8FAFC] truncate">{item.title}</h4>
                  {item.tag && (
                    <span className="text-[10px] font-semibold text-[#71717A] uppercase tracking-wider flex-shrink-0">
                      {item.tag}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#A1A1AA] leading-relaxed">{item.message}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
