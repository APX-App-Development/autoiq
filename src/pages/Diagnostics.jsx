import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  AlertTriangle, 
  Plus, 
  Scan, 
  Loader2,
  Bluetooth,
  CheckCircle2,
  AlertCircle,
  Eye
} from "lucide-react";
import DiagnosticCodeCard from "@/components/diagnostics/DiagnosticCodeCard";
import { motion, AnimatePresence } from "framer-motion";

export default function DiagnosticsPage() {
  const urlParams = new URLSearchParams(window.location.search);
  const vehicleIdParam = urlParams.get('vehicle');
  
  const [selectedVehicle, setSelectedVehicle] = useState(vehicleIdParam || '');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const queryClient = useQueryClient();

  const { data: vehicles = [] } = useQuery({
    queryKey: ['vehicles'],
    queryFn: () => base44.entities.Vehicle.list()
  });

  const { data: diagnosticCodes = [], isLoading } = useQuery({
    queryKey: ['diagnostics', selectedVehicle],
    queryFn: () => selectedVehicle 
      ? base44.entities.DiagnosticCode.filter({ vehicle_id: selectedVehicle }, '-created_date')
      : base44.entities.DiagnosticCode.list('-created_date'),
    enabled: true
  });

  const createCodeMutation = useMutation({
    mutationFn: (data) => base44.entities.DiagnosticCode.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['diagnostics'] });
      setShowAddModal(false);
      setNewCode('');
    }
  });

  const updateCodeMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.DiagnosticCode.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['diagnostics'] })
  });

  const handleAddCode = async () => {
    if (!newCode || !selectedVehicle) return;
    
    setAnalyzing(true);
    
    const vehicle = vehicles.find(v => v.id === selectedVehicle);
    const vehicleInfo = vehicle ? `${vehicle.year} ${vehicle.make} ${vehicle.model} ${vehicle.engine || ''}` : '';

    const analysis = await base44.integrations.Core.InvokeLLM({
      prompt: `Analyze this OBD-II diagnostic code: ${newCode.toUpperCase()} for a ${vehicleInfo}. Provide a plain English explanation, severity level, and suggested fix.`,
      response_json_schema: {
        type: "object",
        properties: {
          description: { type: "string" },
          ai_explanation: { type: "string" },
          severity: { type: "string", enum: ["critical", "soon", "monitor"] },
          suggested_fix: { type: "string" },
          estimated_cost_min: { type: "number" },
          estimated_cost_max: { type: "number" }
        }
      }
    });

    await createCodeMutation.mutateAsync({
      vehicle_id: selectedVehicle,
      code: newCode.toUpperCase(),
      ...analysis
    });

    setAnalyzing(false);
  };

  const handleMarkResolved = (code) => {
    updateCodeMutation.mutate({
      id: code.id,
      data: { is_resolved: true, resolved_date: new Date().toISOString().split('T')[0] }
    });
  };

  const activeCodes = diagnosticCodes.filter(c => !c.is_resolved);
  const resolvedCodes = diagnosticCodes.filter(c => c.is_resolved);
  const criticalCount = activeCodes.filter(c => c.severity === 'critical').length;
  const soonCount = activeCodes.filter(c => c.severity === 'soon').length;
  const monitorCount = activeCodes.filter(c => c.severity === 'monitor').length;

  return (
    <div className="min-h-screen bg-black p-4 lg:p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Diagnostics</h1>
          <p className="text-zinc-500 text-sm">OBD-II Code Analysis</p>
        </div>
        <Button 
          onClick={() => setShowAddModal(true)}
          className="bg-red-600 hover:bg-red-700 rounded-full shadow-lg shadow-red-500/20"
          disabled={!selectedVehicle}
        >
          <Plus className="w-5 h-5 mr-1" />
          Add Code
        </Button>
      </div>

      {/* Vehicle Selector */}
      <Card className="p-4 mb-6 bg-zinc-900 border-zinc-800">
        <Label className="text-sm text-zinc-500 mb-2 block">Select Vehicle</Label>
        <Select value={selectedVehicle} onValueChange={setSelectedVehicle}>
          <SelectTrigger className="bg-black border-zinc-800 text-white">
            <SelectValue placeholder="Choose a vehicle" />
          </SelectTrigger>
          <SelectContent className="bg-zinc-900 border-zinc-800">
            {vehicles.map(v => (
              <SelectItem key={v.id} value={v.id} className="text-white hover:bg-zinc-800">
                {v.nickname || `${v.year} ${v.make} ${v.model}`}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Card>

      {/* OBD Connection Status */}
      <Card className="p-4 mb-6 bg-gradient-to-r from-zinc-900 to-zinc-900/50 border-zinc-800">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-black/50 rounded-xl border border-zinc-800">
              <Bluetooth className="w-5 h-5 text-zinc-400" />
            </div>
            <div>
              <p className="font-medium text-white">OBD-II Scanner</p>
              <p className="text-sm text-zinc-500">Not connected</p>
            </div>
          </div>
          <Button variant="outline" size="sm" className="border-zinc-700 text-white hover:bg-zinc-800">
            <Scan className="w-4 h-4 mr-1" />
            Connect
          </Button>
        </div>
      </Card>

      {/* Summary Stats */}
      {activeCodes.length > 0 && (
        <div className="grid grid-cols-3 gap-3 mb-6">
          <Card className="p-3 text-center bg-zinc-900 border-zinc-800">
            <AlertTriangle className="w-5 h-5 mx-auto text-red-500 mb-1" />
            <p className="text-xl font-bold text-red-500">{criticalCount}</p>
            <p className="text-xs text-zinc-500">Critical</p>
          </Card>
          <Card className="p-3 text-center bg-zinc-900 border-zinc-800">
            <AlertCircle className="w-5 h-5 mx-auto text-amber-500 mb-1" />
            <p className="text-xl font-bold text-amber-500">{soonCount}</p>
            <p className="text-xs text-zinc-500">Soon</p>
          </Card>
          <Card className="p-3 text-center bg-zinc-900 border-zinc-800">
            <Eye className="w-5 h-5 mx-auto text-zinc-400 mb-1" />
            <p className="text-xl font-bold text-white">{monitorCount}</p>
            <p className="text-xs text-zinc-500">Monitor</p>
          </Card>
        </div>
      )}

      {/* Active Codes */}
      <div className="mb-6">
        <h3 className="font-semibold mb-3 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-red-500" />
          Active Codes ({activeCodes.length})
        </h3>
        
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2].map(i => (
              <Card key={i} className="h-32 animate-pulse bg-zinc-900 border-zinc-800" />
            ))}
          </div>
        ) : activeCodes.length === 0 ? (
          <Card className="p-8 text-center bg-zinc-900 border-zinc-800">
            <CheckCircle2 className="w-12 h-12 mx-auto text-emerald-500 mb-3" />
            <p className="font-medium text-emerald-500">All Clear!</p>
            <p className="text-sm text-zinc-500">No active diagnostic codes</p>
          </Card>
        ) : (
          <div className="space-y-3">
            <AnimatePresence>
              {activeCodes.map((code, idx) => (
                <motion.div
                  key={code.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ delay: idx * 0.05 }}
                >
                  <DiagnosticCodeCard 
                    code={code}
                    onMarkResolved={handleMarkResolved}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Resolved Codes */}
      {resolvedCodes.length > 0 && (
        <div>
          <h3 className="font-semibold mb-3 flex items-center gap-2 text-slate-500">
            <CheckCircle2 className="w-4 h-4" />
            Resolved ({resolvedCodes.length})
          </h3>
          <div className="space-y-3 opacity-60">
            {resolvedCodes.slice(0, 3).map(code => (
              <DiagnosticCodeCard key={code.id} code={code} />
            ))}
          </div>
        </div>
      )}

      {/* Add Code Modal */}
      <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Diagnostic Code</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>OBD-II Code</Label>
              <Input
                value={newCode}
                onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                placeholder="e.g., P0420"
                className="font-mono uppercase"
              />
              <p className="text-xs text-slate-500 mt-1">
                Enter the code from your scanner or check engine light
              </p>
            </div>
            <Button 
              onClick={handleAddCode}
              disabled={!newCode || analyzing}
              className="w-full bg-red-600 hover:bg-red-700"
            >
              {analyzing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Analyzing Code...
                </>
              ) : (
                <>
                  <Scan className="w-4 h-4 mr-2" />
                  Analyze Code
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}