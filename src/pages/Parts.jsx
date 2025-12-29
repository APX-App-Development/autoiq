import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Search, 
  Filter,
  ShoppingBag,
  Loader2,
  TrendingDown,
  Star,
  ExternalLink,
  Car
} from "lucide-react";
import PartCard from "@/components/parts/PartCard";
import { motion, AnimatePresence } from "framer-motion";

const CATEGORIES = [
  { id: 'all', label: 'All Parts' },
  { id: 'brakes', label: 'Brakes' },
  { id: 'suspension', label: 'Suspension' },
  { id: 'engine', label: 'Engine' },
  { id: 'electrical', label: 'Electrical' },
  { id: 'maintenance', label: 'Maintenance' },
  { id: 'performance', label: 'Performance' }
];

export default function PartsPage() {
  const urlParams = new URLSearchParams(window.location.search);
  const vehicleIdParam = urlParams.get('vehicle');
  
  const [selectedVehicle, setSelectedVehicle] = useState(vehicleIdParam || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState([]);

  const { data: vehicles = [] } = useQuery({
    queryKey: ['vehicles'],
    queryFn: () => base44.entities.Vehicle.list()
  });

  const { data: parts = [], isLoading } = useQuery({
    queryKey: ['parts', category],
    queryFn: () => category === 'all' 
      ? base44.entities.Part.list('-created_date', 20)
      : base44.entities.Part.filter({ category }, '-created_date', 20)
  });

  const trackClickMutation = useMutation({
    mutationFn: (data) => base44.entities.AffiliateClick.create(data)
  });

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    
    setSearching(true);
    
    const vehicle = vehicles.find(v => v.id === selectedVehicle);
    const vehicleInfo = vehicle 
      ? `${vehicle.year} ${vehicle.make} ${vehicle.model} ${vehicle.engine || ''}` 
      : 'generic vehicle';

    const results = await base44.integrations.Core.InvokeLLM({
      prompt: `Find auto parts matching "${searchQuery}" for a ${vehicleInfo}. Return 5 relevant parts with pricing from major retailers.`,
      add_context_from_internet: true,
      response_json_schema: {
        type: "object",
        properties: {
          parts: {
            type: "array",
            items: {
              type: "object",
              properties: {
                name: { type: "string" },
                brand: { type: "string" },
                part_number: { type: "string" },
                category: { type: "string" },
                description: { type: "string" },
                prices: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      retailer: { type: "string" },
                      price: { type: "number" },
                      rating: { type: "number" },
                      in_stock: { type: "boolean" }
                    }
                  }
                }
              }
            }
          }
        }
      }
    });

    setSearchResults(results.parts || []);
    setSearching(false);
  };

  const handleBuy = (part, price) => {
    trackClickMutation.mutate({
      part_id: part.id || 'search-result',
      retailer: price.retailer,
      price_at_click: price.price
    });
    
    // In production, redirect to affiliate URL
    if (price.affiliate_url) {
      window.open(price.affiliate_url, '_blank');
    }
  };

  const displayParts = searchResults.length > 0 ? searchResults : parts;
  const selectedVehicleData = vehicles.find(v => v.id === selectedVehicle);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-emerald-50 p-4 pb-24">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Find Parts</h1>
        <p className="text-slate-500 text-sm">Compare prices across retailers</p>
      </div>

      {/* Vehicle Selector */}
      <Card className="p-4 mb-4 border-0 shadow-sm">
        <div className="flex items-center gap-3">
          <Car className="w-5 h-5 text-slate-400" />
          <Select value={selectedVehicle} onValueChange={setSelectedVehicle}>
            <SelectTrigger className="border-0 bg-slate-50">
              <SelectValue placeholder="Select your vehicle for exact fit parts" />
            </SelectTrigger>
            <SelectContent>
              {vehicles.map(v => (
                <SelectItem key={v.id} value={v.id}>
                  {v.nickname || `${v.year} ${v.make} ${v.model}`}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {selectedVehicleData && (
          <Badge variant="outline" className="mt-2 text-xs">
            Showing exact-fit parts for {selectedVehicleData.year} {selectedVehicleData.make} {selectedVehicleData.model}
          </Badge>
        )}
      </Card>

      {/* Search */}
      <Card className="p-4 mb-6 border-0 shadow-sm">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="Search parts (e.g., brake pads, oil filter)"
              className="pl-10 border-0 bg-slate-50"
            />
          </div>
          <Button 
            onClick={handleSearch}
            disabled={searching}
            className="bg-emerald-600 hover:bg-emerald-700"
          >
            {searching ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Search className="w-4 h-4" />
            )}
          </Button>
        </div>
      </Card>

      {/* Categories */}
      <div className="mb-6 overflow-x-auto pb-2 -mx-4 px-4">
        <div className="flex gap-2 min-w-max">
          {CATEGORIES.map(cat => (
            <Button
              key={cat.id}
              variant={category === cat.id ? 'default' : 'outline'}
              size="sm"
              onClick={() => {
                setCategory(cat.id);
                setSearchResults([]);
              }}
              className={category === cat.id ? 'bg-slate-900' : ''}
            >
              {cat.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Results Header */}
      {searchResults.length > 0 && (
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm text-slate-500">
            {searchResults.length} results for "{searchQuery}"
          </p>
          <Button 
            variant="ghost" 
            size="sm"
            onClick={() => setSearchResults([])}
          >
            Clear
          </Button>
        </div>
      )}

      {/* Featured Deals Banner */}
      {searchResults.length === 0 && (
        <Card className="p-4 mb-6 border-0 shadow-sm bg-gradient-to-r from-emerald-600 to-emerald-700 text-white">
          <div className="flex items-center gap-3">
            <TrendingDown className="w-8 h-8" />
            <div>
              <p className="font-bold">Price Drop Alerts</p>
              <p className="text-sm text-emerald-100">Save up to 40% on popular parts</p>
            </div>
          </div>
        </Card>
      )}

      {/* Parts Grid */}
      {isLoading || searching ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[1, 2, 3, 4].map(i => (
            <Card key={i} className="h-80 animate-pulse bg-slate-100 border-0" />
          ))}
        </div>
      ) : displayParts.length === 0 ? (
        <div className="text-center py-12">
          <ShoppingBag className="w-16 h-16 mx-auto text-slate-300 mb-4" />
          <p className="font-medium text-slate-700">No parts found</p>
          <p className="text-sm text-slate-500">Try a different search or category</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <AnimatePresence>
            {displayParts.map((part, idx) => (
              <motion.div
                key={part.id || idx}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ delay: idx * 0.05 }}
              >
                <PartCard 
                  part={part}
                  onBuy={handleBuy}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Retailers */}
      <div className="mt-8">
        <h3 className="text-sm font-medium text-slate-500 mb-3">Trusted Retailers</h3>
        <div className="flex gap-4 overflow-x-auto pb-2">
          {['AutoZone', 'Advance Auto', 'Amazon', 'eBay', 'CarParts.com'].map(retailer => (
            <Badge key={retailer} variant="outline" className="whitespace-nowrap py-2 px-4">
              {retailer}
            </Badge>
          ))}
        </div>
      </div>
    </div>
  );
}