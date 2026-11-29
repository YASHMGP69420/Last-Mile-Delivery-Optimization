import React from 'react';
import { Delivery } from '../../types';
import { StatusBadge } from '../common/StatusBadge';
import { MapPin, Phone, Clock, Weight, ChevronRight } from 'lucide-react';
import { clsx } from 'clsx';

interface ManifestMobileCardProps {
  delivery: Delivery;
  isSelected: boolean;
  onToggleSelect: (id: string) => void;
  onViewConsignment: (delivery: Delivery) => void;
}

export const ManifestMobileCard: React.FC<ManifestMobileCardProps> = ({
  delivery,
  isSelected,
  onToggleSelect,
  onViewConsignment,
}) => {
  return (
    <div
      className={clsx(
        'rounded-xl border p-3.5 bg-surface-lowest dark:bg-obsidian-900 transition-colors shadow-xs select-none',
        isSelected
          ? 'border-emerald-500/50 bg-emerald-500/5 dark:bg-emerald-500/10'
          : 'border-outline-variant/60 dark:border-obsidian-750 hover:border-outline-variant'
      )}
    >
      <div className="flex items-start gap-2.5">
        {/* Selection Checkbox with 44px touch area */}
        <div
          onClick={(e) => {
            e.stopPropagation();
            onToggleSelect(delivery.id);
          }}
          className="w-8 h-8 -ml-1.5 -mt-1 flex items-center justify-center cursor-pointer shrink-0"
        >
          <input
            type="checkbox"
            checked={isSelected}
            onChange={() => onToggleSelect(delivery.id)}
            className="w-4 h-4 rounded border-outline-variant bg-surface-lowest accent-emerald-600 focus:ring-emerald-500 cursor-pointer"
          />
        </div>

        {/* Card Body — tap to inspect */}
        <div
          onClick={() => onViewConsignment(delivery)}
          className="flex-1 min-w-0 cursor-pointer"
        >
          {/* Header Row: Order Ref & Status Badge */}
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="font-mono text-xs font-semibold text-on-surface tracking-tight truncate">
              {delivery.orderReference}
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              {delivery.priority && delivery.priority !== 'Standard' && (
                <span
                  className={clsx(
                    'px-1.5 py-0.5 rounded text-[10px] font-semibold tracking-wide uppercase',
                    delivery.priority === 'Urgent'
                      ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20'
                      : 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20'
                  )}
                >
                  {delivery.priority}
                </span>
              )}
              <StatusBadge status={delivery.status} />
            </div>
          </div>

          {/* Customer info */}
          <div className="flex items-center justify-between text-xs text-on-surface-variant mb-1">
            <span className="font-medium text-on-surface truncate">
              {delivery.customer?.name || 'Customer'}
            </span>
            {delivery.customer?.phone && (
              <span className="font-mono text-[11px] text-on-surface-variant flex items-center gap-1 shrink-0">
                <Phone className="w-3 h-3 text-on-surface-variant/70" strokeWidth={1.5} />
                {delivery.customer.phone}
              </span>
            )}
          </div>

          {/* Address & Zone */}
          <div className="flex items-start gap-1 text-[11px] text-on-surface-variant mb-2">
            <MapPin className="w-3.5 h-3.5 text-on-surface-variant/70 shrink-0 mt-0.5" strokeWidth={1.5} />
            <span className="line-clamp-1">{delivery.address?.street || 'Address'}</span>
            {delivery.address?.zone && (
              <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-surface-low dark:bg-obsidian-850 border border-outline-variant/40 dark:border-obsidian-750 shrink-0 ml-auto">
                {delivery.address.zone}
              </span>
            )}
          </div>

          {/* Footer Row: Weight, Window, and View trigger */}
          <div className="flex items-center justify-between pt-2 border-t border-outline-variant/30 dark:border-obsidian-800 text-[11px] text-on-surface-variant">
            <div className="flex items-center gap-3 font-mono tabular-nums">
              <span className="flex items-center gap-1">
                <Weight className="w-3 h-3 text-on-surface-variant/70" strokeWidth={1.5} />
                {(delivery.weightKg || 0).toFixed(1)} kg
              </span>
              {delivery.timeWindow && (
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3 text-on-surface-variant/70" strokeWidth={1.5} />
                  {delivery.timeWindow.start} - {delivery.timeWindow.end}
                </span>
              )}
            </div>

            <span className="flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400 font-medium text-[11px]">
              Details
              <ChevronRight className="w-3 h-3" strokeWidth={1.5} />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
