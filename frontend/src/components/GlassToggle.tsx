import React from 'react';

interface GlassToggleProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  ariaLabel?: string;
}

/**
 * Serene cool-blue frosted glass toggle switch with soft gradients,
 * subtle inner lighting, and smooth layered depth.
 */
export const GlassToggle: React.FC<GlassToggleProps> = ({
  checked,
  onChange,
  ariaLabel = 'Toggle setting',
}) => {
  const handleToggle = () => {
    try {
      (window as any).Telegram?.WebApp?.HapticFeedback?.selectionChanged?.();
    } catch (_) {}
    onChange(!checked);
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={handleToggle}
      className="relative inline-flex items-center w-[54px] h-[30px] rounded-full p-[3px] transition-all duration-300 cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60"
      style={{
        background: checked
          ? 'linear-gradient(135deg, rgba(56, 189, 248, 0.42) 0%, rgba(14, 116, 144, 0.58) 55%, rgba(15, 23, 42, 0.78) 100%)'
          : 'linear-gradient(135deg, rgba(30, 41, 59, 0.72) 0%, rgba(15, 23, 42, 0.86) 100%)',
        backdropFilter: 'blur(24px) saturate(180%)',
        WebkitBackdropFilter: 'blur(24px) saturate(180%)',
        border: checked
          ? '1px solid rgba(186, 230, 253, 0.45)'
          : '1px solid rgba(148, 163, 184, 0.24)',
        boxShadow: checked
          ? 'inset 0 1.5px 2.5px rgba(224, 242, 254, 0.45), inset 0 -1.5px 3px rgba(7, 89, 133, 0.55), 0 6px 20px -4px rgba(56, 189, 248, 0.35)'
          : 'inset 0 1.5px 2px rgba(255, 255, 255, 0.14), inset 0 -2px 3px rgba(2, 6, 23, 0.65), 0 6px 16px -6px rgba(2, 6, 23, 0.6)',
      }}
    >
      {/* Subtle cool-blue inner aura when active */}
      <span
        className={`absolute inset-0 rounded-full pointer-events-none transition-opacity duration-300 ${
          checked ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background:
            'radial-gradient(circle at 72% 50%, rgba(125, 211, 252, 0.35) 0%, transparent 70%)',
        }}
      />

      {/* Frosted Glass Thumb */}
      <span
        className="relative z-10 w-[22px] h-[22px] rounded-full transition-transform will-change-transform flex items-center justify-center"
        style={{
          transform: checked ? 'translateX(24px)' : 'translateX(0px)',
          transitionDuration: '360ms',
          transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
          background: checked
            ? 'linear-gradient(145deg, rgba(240, 249, 255, 0.96) 0%, rgba(186, 230, 253, 0.85) 100%)'
            : 'linear-gradient(145deg, rgba(226, 232, 240, 0.72) 0%, rgba(148, 163, 184, 0.48) 100%)',
          border: '1px solid rgba(255, 255, 255, 0.7)',
          boxShadow: checked
            ? '0 4px 12px rgba(14, 165, 233, 0.45), inset 0 1px 1.5px rgba(255, 255, 255, 0.95)'
            : '0 3px 8px rgba(2, 6, 23, 0.5), inset 0 1px 1px rgba(255, 255, 255, 0.45)',
        }}
      >
        {/* Minimalist tranquil inner core dot */}
        <span
          className="w-1.5 h-1.5 rounded-full transition-all duration-300"
          style={{
            backgroundColor: checked ? '#0284c7' : 'rgba(15, 23, 42, 0.45)',
            boxShadow: checked ? '0 0 6px rgba(56, 189, 248, 0.8)' : 'none',
          }}
        />
      </span>
    </button>
  );
};
