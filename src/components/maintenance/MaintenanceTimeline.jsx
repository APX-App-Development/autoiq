import React from 'react';
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { format, isPast, isFuture, differenceInDays } from "date-fns";
import { 
  Droplets, 
  Disc, 
  Circle, 
  Zap, 
  Filter, 
  Battery, 
  Settings,
  ClipboardCheck,
  Wrench,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Clock
} from "lucide-react";

const typeConfig = {
  oil_change: { icon: Droplets, color: 'bg-amber-500', label: 'Oil Change' },
  brakes: { icon: Disc, color: 'bg-red-500', label: 'Brakes' },
  tires: { icon: Circle, color: 'bg-slate-700', label: 'Tires' },
  fluids: { icon: Droplets, color: 'bg-blue-500', label: 'Fluids' },
  filters: { icon: Filter, color: 'bg-purple-500', label: 'Filters' },
  battery: { icon: Battery, color: 'bg-green-500', label: 'Battery' },
  transmission: { icon: Settings, color: 'bg-orange-500', label: 'Transmission' },
  inspection: { icon: ClipboardCheck, color: 'bg-indigo-500', label: 'Inspection' },
  other: { icon: Wrench, color: 'bg-slate-500', label: 'Other' }
};

export default function MaintenanceTimeline({ logs, onComplete, onEdit }) {
  const getStatus = (log) => {
    if (log.is_completed) return 'completed';
    if (log.is_scheduled) {
      const dueDate = new Date(log.next_due_date || log.service_date);
      if (isPast(dueDate)) return 'overdue';
      const daysUntil = differenceInDays(dueDate, new Date());
      if (daysUntil <= 7) return 'upcoming';
      return 'scheduled';
    }
    return 'completed';
  };

  const statusBadge = (status) => {
    switch (status) {
      case 'overdue':
        return <Badge className="bg-red-100 text-red-700 border-0"><AlertCircle className="w-3 h-3 mr-1" /> Overdue</Badge>;
      case 'upcoming':
        return <Badge className="bg-amber-100 text-amber-700 border-0"><Clock className="w-3 h-3 mr-1" /> Upcoming</Badge>;
      case 'scheduled':
        return <Badge className="bg-blue-100 text-blue-700 border-0"><Calendar className="w-3 h-3 mr-1" /> Scheduled</Badge>;
      case 'completed':
        return <Badge className="bg-emerald-100 text-emerald-700 border-0"><CheckCircle2 className="w-3 h-3 mr-1" /> Done</Badge>;
      default:
        return null;
    }
  };

  const sortedLogs = [...logs].sort((a, b) => {
    // Scheduled items first, then by date
    if (a.is_scheduled && !b.is_scheduled) return -1;
    if (!a.is_scheduled && b.is_scheduled) return 1;
    return new Date(b.service_date || b.next_due_date) - new Date(a.service_date || a.next_due_date);
  });

  return (
    <div className="space-y-4">
      {sortedLogs.map((log, index) => {
        const config = typeConfig[log.type] || typeConfig.other;
        const TypeIcon = config.icon;
        const status = getStatus(log);

        return (
          <div key={log.id} className="relative flex gap-4">
            {/* Timeline line */}
            {index < sortedLogs.length - 1 && (
              <div className="absolute left-5 top-12 w-0.5 h-full bg-slate-200" />
            )}

            {/* Icon */}
            <div className={`relative z-10 w-10 h-10 rounded-full ${config.color} flex items-center justify-center flex-shrink-0 shadow-md`}>
              <TypeIcon className="w-5 h-5 text-white" />
            </div>

            {/* Content */}
            <Card className="flex-1 p-4 border-0 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <h4 className="font-semibold text-slate-900">{log.title}</h4>
                  <p className="text-sm text-slate-500">
                    {format(new Date(log.service_date || log.next_due_date), 'MMM d, yyyy')}
                    {log.mileage_at_service && ` • ${log.mileage_at_service.toLocaleString()} mi`}
                  </p>
                </div>
                {statusBadge(status)}
              </div>

              {log.description && (
                <p className="text-sm text-slate-600 mb-3">{log.description}</p>
              )}

              <div className="flex items-center justify-between">
                <div className="flex gap-4 text-sm text-slate-500">
                  {log.cost && (
                    <span>${log.cost.toLocaleString()}</span>
                  )}
                  {log.shop_name && (
                    <span>{log.shop_name}</span>
                  )}
                </div>
                
                {status !== 'completed' && (
                  <Button 
                    size="sm" 
                    variant="outline"
                    onClick={() => onComplete?.(log)}
                  >
                    <CheckCircle2 className="w-4 h-4 mr-1" />
                    Mark Complete
                  </Button>
                )}
              </div>
            </Card>
          </div>
        );
      })}

      {logs.length === 0 && (
        <div className="text-center py-12 text-slate-500">
          <Wrench className="w-12 h-12 mx-auto mb-3 text-slate-300" />
          <p>No maintenance records yet</p>
          <p className="text-sm">Add your first service to start tracking</p>
        </div>
      )}
    </div>
  );
}