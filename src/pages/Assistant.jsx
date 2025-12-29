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
    <div className="min-h-screen bg-black flex flex-col">
      {/* Vehicle Selector Header */}
      <div className="p-4 lg:p-8 bg-black border-b border-zinc-800">
        <Label className="text-sm text-zinc-500 mb-2 block">Vehicle Context</Label>
        <Select value={selectedVehicle} onValueChange={setSelectedVehicle}>
          <SelectTrigger className="bg-zinc-900 border-zinc-800 text-white">
            <SelectValue placeholder="Select a vehicle for personalized help" />
          </SelectTrigger>
          <SelectContent className="bg-zinc-900 border-zinc-800">
            {vehicles.map(v => (
              <SelectItem key={v.id} value={v.id} className="text-white hover:bg-zinc-800">
                <div className="flex items-center gap-2">
                  <Car className="w-4 h-4 text-zinc-400" />
                  {v.nickname || `${v.year} ${v.make} ${v.model}`}
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Chat Interface */}
      <div className="flex-1 overflow-hidden p-4 lg:p-8">
        <Card className="h-full shadow-lg overflow-hidden rounded-xl flex flex-col bg-zinc-900 border-zinc-800" style={{ height: 'calc(100vh - 200px)' }}>
          <AIAssistantChat 
            vehicle={selectedVehicleData}
            diagnosticCodes={diagnosticCodes}
          />
        </Card>
      </div>
    </div>
  );
}