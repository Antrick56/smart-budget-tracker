export default function SkeletonLoader({ type = 'card', count = 1 }) {
  if (type === 'table') {
    return (
      <div className="bg-[#14101F] rounded-2xl border border-[#2A2038] p-6 shadow-card animate-pulse space-y-4">
        <div className="h-6 bg-[#1B1429] rounded-lg w-1/4" />
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-10 bg-[#0D0915] rounded-xl flex items-center px-4 gap-4">
              <div className="h-4 bg-[#1B1429] rounded w-16" />
              <div className="h-4 bg-[#1B1429] rounded w-28" />
              <div className="h-4 bg-[#1B1429] rounded flex-1" />
              <div className="h-4 bg-[#1B1429] rounded w-20" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (type === 'chart') {
    return (
      <div className="bg-[#14101F] rounded-2xl border border-[#2A2038] p-6 shadow-card animate-pulse flex flex-col justify-between h-80">
        <div className="flex justify-between items-center mb-4">
          <div className="h-5 bg-[#1B1429] rounded-lg w-1/3" />
          <div className="h-4 bg-[#1B1429] rounded-lg w-16" />
        </div>
        <div className="flex-1 bg-[#0D0915] rounded-xl flex items-end gap-3 p-4">
          {[40, 75, 55, 90, 65, 80, 45].map((h, i) => (
            <div
              key={i}
              className="flex-1 bg-[#1B1429] rounded-t-lg transition-all"
              style={{ height: `${h}%` }}
            />
          ))}
        </div>
      </div>
    );
  }

  if (type === 'stats') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className="h-32 bg-[#14101F] rounded-2xl border border-[#2A2038] p-5 shadow-card animate-pulse flex flex-col justify-between"
          >
            <div className="flex justify-between items-center">
              <div className="h-4 bg-[#1B1429] rounded w-24" />
              <div className="w-8 h-8 rounded-xl bg-[#1B1429]" />
            </div>
            <div className="h-8 bg-[#1B1429] rounded-lg w-36" />
            <div className="h-3 bg-[#1B1429] rounded w-20" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
      {[...Array(count)].map((_, i) => (
        <div
          key={i}
          className="bg-[#14101F] rounded-2xl border border-[#2A2038] p-5 shadow-card animate-pulse space-y-3"
        >
          <div className="flex justify-between items-center">
            <div className="h-5 bg-[#1B1429] rounded-lg w-1/2" />
            <div className="h-5 bg-[#1B1429] rounded-full w-16" />
          </div>
          <div className="h-7 bg-[#1B1429] rounded-lg w-2/3" />
          <div className="h-2.5 bg-[#0D0915] rounded-full w-full" />
          <div className="flex justify-between items-center">
            <div className="h-3 bg-[#1B1429] rounded w-20" />
            <div className="h-3 bg-[#1B1429] rounded w-24" />
          </div>
        </div>
      ))}
    </div>
  );
}
