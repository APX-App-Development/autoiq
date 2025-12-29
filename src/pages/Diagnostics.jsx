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
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-red-50 p-4 pb-24">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Diagnostics</h1>
          <p className="text-slate-500 text-sm">OBD-II Code Analysis</p>
        </div>
        <Button 
          onClick={() => setShowAddModal(true)}
          className="bg-slate-900 hover:bg-slate-800 rounded-full"
          disabled={!selectedVehicle}
        >
          <Plus className="w-5 h-5 mr-1" />
          Add Code
        </Button>
      </div>

      {/* Vehicle Selector */}
      <Card className="p-4 mb-6 border-0 shadow-sm">
        <Label className="text-sm text-slate-500 mb-2 block">Select Vehicle</Label>
        <Select value={selectedVehicle} onValueChange={setSelectedVehicle}>
          <SelectTrigger>
            <SelectValue placeholder="Choose a vehicle" />
          </SelectTrigger>
          <SelectContent>
            {vehicles.map(v => (
              <SelectItem key={v.id} value={v.id}>
                {v.nickname || `${v.year} ${v.make} ${v.model}`}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Card>

      {/* OBD Connection Status */}
      <Card className="p-4 mb-6 border-0 shadow-sm bg-gradient-to-r from-slate-100 to-slate-50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-slate-200 rounded-xl">
              <Bluetooth className="w-5 h-5 text-slate-600" />
            </div>
            <div>
              <p className="font-medium">OBD-II Scanner</p>
              <p className="text-sm text-slate-500">Not connected</p>
            </div>
          </div>
          <Button variant="outline" size="sm">
            <Scan className="w-4 h-4 mr-1" />
            Connect
          </Button>
        </div>
      </Card>

      {/* Summary Stats */}
      {activeCodes.length > 0 && (
        <div className="grid grid-cols-3 gap-3 mb-6">
          <Card className="p-3 text-center border-0 shadow-sm bg-gradient-to-br from-red-50 to-white">
            <AlertTriangle className="w-5 h-5 mx-auto text-red-500 mb-1" />
            <p className="text-xl font-bold text-red-600">{criticalCount}</p>
            <p className="text-xs text-slate-500">Critical</p>
          </Card>
          <Card className="p-3 text-center border-0 shadow-sm bg-gradient-to-br from-amber-50 to-white">
            <AlertCircle className="w-5 h-5 mx-auto text-amber-500 mb-1" />
            <p className="text-xl font-bold text-amber-600">{soonCount}</p>
            <p className="text-xs text-slate-500">Soon</p>
          </Card>
          <Card className="p-3 text-center border-0 shadow-sm bg-gradient-to-br from-blue-50 to-white">
            <Eye className="w-5 h-5 mx-auto text-blue-500 mb-1" />
            <p className="text-xl font-bold text-blue-600">{monitorCount}</p>
            <p className="text-xs text-slate-500">Monitor</p>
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
              <Card key={i} className="h-32 animate-pulse bg-slate-100 border-0" />
            ))}
          </div>
        ) : activeCodes.length === 0 ? (
          <Card className="p-8 text-center border-0 shadow-sm">
            <CheckCircle2 className="w-12 h-12 mx-auto text-emerald-500 mb-3" />
            <p className="font-medium text-emerald-700">All Clear!</p>
            <p className="text-sm text-slate-500">No active diagnostic codes</p>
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