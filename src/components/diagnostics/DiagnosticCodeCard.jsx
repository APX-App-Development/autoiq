import React from 'react';
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertTriangle, AlertCircle, Eye, CheckCircle, ChevronRight, DollarSign } from "lucide-react";

const severityConfig = {
  critical: {
    icon: AlertTriangle,
    color: 'bg-red-100 text-red-700 border-red-200',
    iconColor: 'text-red-600',
    label: 'Critical',
    bgGradient: 'from-red-50 to-white'
  },
  soon: {
    icon: AlertCircle,
    color: 'bg-amber-100 text-amber-700 border-amber-200',
    iconColor: 'text-amber-600',
    label: 'Address Soon',
    bgGradient: 'from-amber-50 to-white'
  },
  monitor: {
    icon: Eye,
    color: 'bg-blue-100 text-blue-700 border-blue-200',
    iconColor: 'text-blue-600',
    label: 'Monitor',
    bgGradient: 'from-blue-50 to-white'
  }
};

export default function DiagnosticCodeCard({ code, onViewDetails, onMarkResolved }) {
  const severity = severityConfig[code.severity] || severityConfig.monitor;
  const SeverityIcon = severity.icon;

  return (
    <Card className={`overflow-hidden border-0 shadow-md bg-gradient-to-br ${severity.bgGradient}`}>
      <div className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-xl ${severity.color}`}>
              <SeverityIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg font-mono">{code.code}</h3>
              <Badge variant="outline" className={`${severity.color} border text-xs`}>
                {severity.label}
              </Badge>
            </div>
          </div>
          {code.is_resolved && (
            <Badge className="bg-emerald-100 text-emerald-700 border-0">
              <CheckCircle className="w-3 h-3 mr-1" /> Resolved
            </Badge>
          )}
        </div>

        <p className="text-sm text-slate-700 mb-3 line-clamp-2">
          {code.description || 'Loading description...'}
        </p>

        {code.ai_explanation && (
          <div className="bg-white/70 rounded-lg p-3 mb-3">
            <p className="text-sm text-slate-600 italic">
              "{code.ai_explanation}"
            </p>
          </div>
        )}

        {(code.estimated_cost_min || code.estimated_cost_max) && (
          <div className="flex items-center gap-2 text-sm text-slate-600 mb-3">
            <DollarSign className="w-4 h-4" />
            <span>
              Estimated repair: ${code.estimated_cost_min?.toLocaleString() || '?'} - ${code.estimated_cost_max?.toLocaleString() || '?'}
            </span>
          </div>
        )}

        <div className="flex gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            className="flex-1"
            onClick={() => onViewDetails?.(code)}
          >
            View Details
            <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
          {!code.is_resolved && (
            <Button 
              size="sm" 
              className="bg-emerald-600 hover:bg-emerald-700"
              onClick={() => onMarkResolved?.(code)}
            >
              <CheckCircle className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}