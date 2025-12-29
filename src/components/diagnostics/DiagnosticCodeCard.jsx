import React from 'react';
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertTriangle, AlertCircle, Eye, CheckCircle, ChevronRight, DollarSign } from "lucide-react";

const severityConfig = {
  critical: {
    icon: AlertTriangle,
    color: 'bg-red-600/20 text-red-400 border-red-600/30',
    iconColor: 'text-red-500',
    label: 'Critical',
    bgGradient: 'from-red-950/30 to-zinc-900'
  },
  soon: {
    icon: AlertCircle,
    color: 'bg-amber-600/20 text-amber-400 border-amber-600/30',
    iconColor: 'text-amber-500',
    label: 'Address Soon',
    bgGradient: 'from-amber-950/30 to-zinc-900'
  },
  monitor: {
    icon: Eye,
    color: 'bg-zinc-700/30 text-zinc-400 border-zinc-700/50',
    iconColor: 'text-zinc-400',
    label: 'Monitor',
    bgGradient: 'from-zinc-900 to-zinc-900/50'
  }
};

export default function DiagnosticCodeCard({ code, onViewDetails, onMarkResolved }) {
  const severity = severityConfig[code.severity] || severityConfig.monitor;
  const SeverityIcon = severity.icon;

  return (
    <Card className={`overflow-hidden shadow-lg bg-gradient-to-br ${severity.bgGradient} border-zinc-800`}>
      <div className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-xl ${severity.color}`}>
              <SeverityIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg font-mono text-white">{code.code}</h3>
              <Badge variant="outline" className={`${severity.color} border text-xs`}>
                {severity.label}
              </Badge>
            </div>
          </div>
          {code.is_resolved && (
            <Badge className="bg-emerald-600/20 text-emerald-400 border-emerald-600/30">
              <CheckCircle className="w-3 h-3 mr-1" /> Resolved
            </Badge>
          )}
        </div>

        <p className="text-sm text-zinc-300 mb-3 line-clamp-2">
          {code.description || 'Loading description...'}
        </p>

        {code.ai_explanation && (
          <div className="bg-black/30 rounded-lg p-3 mb-3 border border-zinc-800">
            <p className="text-sm text-zinc-400 italic">
              "{code.ai_explanation}"
            </p>
          </div>
        )}

        {(code.estimated_cost_min || code.estimated_cost_max) && (
          <div className="flex items-center gap-2 text-sm text-zinc-400 mb-3">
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
            className="flex-1 border-zinc-700 text-white hover:bg-zinc-800"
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