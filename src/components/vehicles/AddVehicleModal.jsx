import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { base44 } from '@/api/base44Client';
import { Loader2, Car, Hash, CheckCircle2, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function AddVehicleModal({ open, onClose, onSuccess }) {
  const [vin, setVin] = useState('');
  const [loading, setLoading] = useState(false);
  const [decodedData, setDecodedData] = useState(null);
  const [error, setError] = useState('');
  const [step, setStep] = useState('input'); // input, decoded, saving
  const [additionalData, setAdditionalData] = useState({
    nickname: '',
    mileage: '',
    color: ''
  });

  const decodeVin = async () => {
    if (vin.length !== 17) {
      setError('VIN must be 17 characters');
      return;
    }
    
    setLoading(true);
    setError('');
    
    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `Decode this VIN: ${vin}. Provide vehicle details.`,
      add_context_from_internet: true,
      response_json_schema: {
        type: "object",
        properties: {
          year: { type: "number" },
          make: { type: "string" },
          model: { type: "string" },
          trim: { type: "string" },
          engine: { type: "string" },
          drivetrain: { type: "string" },
          transmission: { type: "string" },
          fuel_type: { type: "string" },
          body_style: { type: "string" },
          country_of_origin: { type: "string" }
        }
      }
    });
    
    setDecodedData(result);
    setStep('decoded');
    setLoading(false);
  };

  const saveVehicle = async () => {
    setLoading(true);
    
    const vehicleData = {
      vin: vin.toUpperCase(),
      ...decodedData,
      nickname: additionalData.nickname || `${decodedData.year} ${decodedData.make} ${decodedData.model}`,
      mileage: additionalData.mileage ? parseInt(additionalData.mileage) : null,
      color: additionalData.color || null
    };

    await base44.entities.Vehicle.create(vehicleData);
    
    setLoading(false);
    onSuccess?.();
    handleClose();
  };

  const handleClose = () => {
    setVin('');
    setDecodedData(null);
    setError('');
    setStep('input');
    setAdditionalData({ nickname: '', mileage: '', color: '' });
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Car className="w-5 h-5" />
            Add Vehicle
          </DialogTitle>
        </DialogHeader>

        <AnimatePresence mode="wait">
          {step === 'input' && (
            <motion.div
              key="input"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-4"
            >
              <Tabs defaultValue="vin" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="vin">VIN Lookup</TabsTrigger>
                  <TabsTrigger value="manual">Manual Entry</TabsTrigger>
                </TabsList>
                
                <TabsContent value="vin" className="space-y-4 mt-4">
                  <div className="space-y-2">
                    <Label htmlFor="vin" className="flex items-center gap-2">
                      <Hash className="w-4 h-4" />
                      Vehicle Identification Number
                    </Label>
                    <Input
                      id="vin"
                      value={vin}
                      onChange={(e) => setVin(e.target.value.toUpperCase())}
                      placeholder="Enter 17-character VIN"
                      maxLength={17}
                      className="font-mono uppercase"
                    />
                    <p className="text-xs text-slate-500">
                      {vin.length}/17 characters
                    </p>
                  </div>
                  
                  {error && (
                    <div className="flex items-center gap-2 text-red-600 text-sm">
                      <AlertCircle className="w-4 h-4" />
                      {error}
                    </div>
                  )}
                  
                  <Button 
                    onClick={decodeVin} 
                    disabled={loading || vin.length !== 17}
                    className="w-full bg-blue-600 hover:bg-blue-700"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Decoding VIN...
                      </>
                    ) : (
                      'Decode VIN'
                    )}
                  </Button>
                </TabsContent>
                
                <TabsContent value="manual" className="mt-4">
                  <p className="text-sm text-slate-500 text-center py-8">
                    Manual entry coming soon. Please use VIN lookup for now.
                  </p>
                </TabsContent>
              </Tabs>
            </motion.div>
          )}

          {step === 'decoded' && decodedData && (
            <motion.div
              key="decoded"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-4"
            >
              <div className="flex items-center gap-2 text-emerald-600 mb-4">
                <CheckCircle2 className="w-5 h-5" />
                <span className="font-medium">Vehicle Found!</span>
              </div>

              <div className="bg-slate-50 rounded-xl p-4 space-y-2">
                <h3 className="font-bold text-lg">
                  {decodedData.year} {decodedData.make} {decodedData.model}
                </h3>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-slate-500">Trim:</span>
                    <span className="ml-2 font-medium">{decodedData.trim || '—'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Engine:</span>
                    <span className="ml-2 font-medium">{decodedData.engine || '—'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Drivetrain:</span>
                    <span className="ml-2 font-medium">{decodedData.drivetrain || '—'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Fuel:</span>
                    <span className="ml-2 font-medium">{decodedData.fuel_type || '—'}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <Label htmlFor="nickname">Nickname (optional)</Label>
                  <Input
                    id="nickname"
                    value={additionalData.nickname}
                    onChange={(e) => setAdditionalData({...additionalData, nickname: e.target.value})}
                    placeholder="e.g., My Daily Driver"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="mileage">Current Mileage</Label>
                    <Input
                      id="mileage"
                      type="number"
                      value={additionalData.mileage}
                      onChange={(e) => setAdditionalData({...additionalData, mileage: e.target.value})}
                      placeholder="e.g., 45000"
                    />
                  </div>
                  <div>
                    <Label htmlFor="color">Color</Label>
                    <Input
                      id="color"
                      value={additionalData.color}
                      onChange={(e) => setAdditionalData({...additionalData, color: e.target.value})}
                      placeholder="e.g., Black"
                    />
                  </div>
                </div>
              </div>

              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setStep('input')} className="flex-1">
                  Back
                </Button>
                <Button 
                  onClick={saveVehicle} 
                  disabled={loading}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    'Save Vehicle'
                  )}
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  );
}