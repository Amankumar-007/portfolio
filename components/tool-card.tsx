import React from "react";

interface ToolCardProps {
  id: string;
  name: string;
  subtitle: string;
  icon: React.ReactNode;
}

export const ToolCard = React.memo(({ id, name, subtitle, icon }: ToolCardProps) => (
  <div
    key={id}
    className="flex items-center gap-3 sm:gap-4 group p-2.5 sm:p-3 rounded-2xl bg-zinc-900/30 border border-zinc-800/50 hover:bg-zinc-900/70 hover:border-zinc-700/70 transition-colors"
  >
    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-white rounded-xl sm:rounded-[14px] flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform duration-300">
      {icon}
    </div>

    <div className="min-w-0 flex-1">
      <h3 className="text-[13px] sm:text-[15px] font-semibold text-zinc-100 tracking-normal group-hover:text-[#F05335] transition-colors leading-tight truncate font-poppins">
        {name}
      </h3>
      <p className="text-[10px] sm:text-xs font-normal text-zinc-500 mt-1 leading-tight truncate font-poppins">
        {subtitle}
      </p>
    </div>
  </div>
));

ToolCard.displayName = "ToolCard";
