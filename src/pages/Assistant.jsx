import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Car, Bot } from "lucide-react";
import AIAssistantChat from "@/components/chat/AIAssistantChat";

export default function AssistantPage() {
  const urlParams = new URLSearchParams(window.location.search);
  const vehicleIdParam = urlParams.get('vehicle');
  
  const [selectedVehicle, setSelectedVehicle] = useState(vehicleIdParam || '');

  const { data: vehicles = [] } = useQuery({
    queryKey: ['vehicles'],
    queryFn: () => base44.entities.Vehicle.list()
  });

  const { data: diagnosticCodes = [] } = useQuery({
    queryKey: ['diagnostics', selectedVehicle],
    queryFn: () => selectedVehicle 
      ? base44.entities.DiagnosticCode.filter({ vehicle_id: selectedVehicle, is_resolved: false })
      : [],
    enabled: !!selectedVehicle
  });

  const selectedVehicleData = vehicles.find(v => v.id === selectedVehicle);

  // Auto-select first vehicle if available
  useEffect(() => {
    if (!selectedVehicle && vehicles.length > 0) {
      setSelectedVehicle(vehicles[0].id);
    }
  }, [vehicles, selectedVehicle]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50 flex flex-col pb-24">
      {/* Vehicle Selector Header */}
      <div className="p-4 bg-white border-b">
        <Label className="text-sm text-slate-500 mb-2 block">Vehicle Context</Label>
        <Select value={selectedVehicle} onValueChange={setSelectedVehicle}>
          <SelectTrigger className="bg-slate-50 border-0">
            <SelectValue placeholder="Select a vehicle for personalized help" />
          </SelectTrigger>
          <SelectContent>
            {vehicles.map(v => (
              <SelectItem key={v.id} value={v.id}>
                <div className="flex items-center gap-2">
                  <Car className="w-4 h-4 text-slate-400" />
                  {v.nickname || `${v.year} ${v.make} ${v.model}`}
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Chat Interface */}
      <div className="flex-1 overflow-hidden">
        <Card className="h-full mx-4 my-4 border-0 shadow-lg overflow-hidden rounded-xl flex flex-col" style={{ height: 'calc(100vh - 180px)' }}>
          <AIAssistantChat 
            vehicle={selectedVehicleData}
            diagnosticCodes={diagnosticCodes}
          />
        </Card>
      </div>
    </div>
  );
}