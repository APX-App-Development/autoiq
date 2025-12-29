import React from 'react';
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Car, Gauge, Calendar, MoreVertical, Star, Wrench } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { format } from "date-fns";

export default function VehicleCard({ vehicle, onSelect, onEdit, onDelete, compact = false }) {
  const getVehicleImage = () => {
    if (vehicle.image_url) return vehicle.image_url;
    return `https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=400&h=250&fit=crop`;
  };

  if (compact) {
    return (
      <Card 
        className="p-4 cursor-pointer hover:shadow-lg transition-all duration-300 border-0 bg-gradient-to-br from-slate-50 to-white"
        onClick={() => onSelect?.(vehicle)}
      >
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-xl overflow-hidden flex-shrink-0 bg-slate-100">
            <img src={getVehicleImage()} alt={vehicle.model} className="w-full h-full object-cover" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-slate-900 truncate">
              {vehicle.nickname || `${vehicle.year} ${vehicle.make} ${vehicle.model}`}
            </p>
            <p className="text-sm text-slate-500">{vehicle.trim || vehicle.engine}</p>
          </div>
          {vehicle.is_primary && (
            <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
          )}
        </div>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden border-0 shadow-lg hover:shadow-xl transition-all duration-300 bg-white">
      <div className="relative h-44 overflow-hidden">
        <img 
          src={getVehicleImage()} 
          alt={`${vehicle.year} ${vehicle.make} ${vehicle.model}`}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
        
        {vehicle.is_primary && (
          <Badge className="absolute top-3 left-3 bg-amber-500 hover:bg-amber-600 border-0">
            <Star className="w-3 h-3 mr-1 fill-current" /> Primary
          </Badge>
        )}
        
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button 
              variant="ghost" 
              size="icon" 
              className="absolute top-2 right-2 text-white hover:bg-white/20"
            >
              <MoreVertical className="w-5 h-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onEdit?.(vehicle)}>Edit Vehicle</DropdownMenuItem>
            <DropdownMenuItem onClick={() => onDelete?.(vehicle)} className="text-red-600">
              Remove Vehicle
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <div className="absolute bottom-3 left-3 right-3 text-white">
          <h3 className="text-xl font-bold">
            {vehicle.nickname || `${vehicle.make} ${vehicle.model}`}
          </h3>
          <p className="text-sm text-white/80">{vehicle.year} • {vehicle.trim}</p>
        </div>
      </div>

      <div className="p-4 space-y-4">
        <div className="grid grid-cols-3 gap-3">
          <div className="text-center p-3 bg-slate-50 rounded-xl">
            <Gauge className="w-5 h-5 mx-auto text-blue-600 mb-1" />
            <p className="text-xs text-slate-500">Mileage</p>
            <p className="font-semibold text-sm">{vehicle.mileage?.toLocaleString() || '—'}</p>
          </div>
          <div className="text-center p-3 bg-slate-50 rounded-xl">
            <Car className="w-5 h-5 mx-auto text-emerald-600 mb-1" />
            <p className="text-xs text-slate-500">Engine</p>
            <p className="font-semibold text-sm truncate">{vehicle.engine || '—'}</p>
          </div>
          <div className="text-center p-3 bg-slate-50 rounded-xl">
            <Wrench className="w-5 h-5 mx-auto text-purple-600 mb-1" />
            <p className="text-xs text-slate-500">Last Service</p>
            <p className="font-semibold text-sm">
              {vehicle.last_service_date ? format(new Date(vehicle.last_service_date), 'MMM d') : '—'}
            </p>
          </div>
        </div>

        <Button 
          className="w-full bg-slate-900 hover:bg-slate-800"
          onClick={() => onSelect?.(vehicle)}
        >
          View Details
        </Button>
      </div>
    </Card>
  );
}