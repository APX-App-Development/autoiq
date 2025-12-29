import React, { useState, useRef, useEffect } from 'react';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { base44 } from '@/api/base44Client';
import { Send, Loader2, Bot, User, Sparkles, Car } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const suggestedPrompts = [
  "Why is my check engine light on?",
  "What brakes do I need?",
  "Is it safe to drive?",
  "When should I change my oil?",
  "Explain this diagnostic code"
];

export default function AIAssistantChat({ vehicle, diagnosticCodes = [] }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const buildContext = () => {
    let context = '';
    
    if (vehicle) {
      context += `Vehicle: ${vehicle.year} ${vehicle.make} ${vehicle.model} ${vehicle.trim || ''}\n`;
      context += `Engine: ${vehicle.engine || 'Unknown'}\n`;
      context += `Mileage: ${vehicle.mileage?.toLocaleString() || 'Unknown'} miles\n`;
    }
    
    if (diagnosticCodes.length > 0) {
      context += '\nActive Diagnostic Codes:\n';
      diagnosticCodes.forEach(code => {
        context += `- ${code.code}: ${code.description || 'Unknown'} (${code.severity})\n`;
      });
    }
    
    return context;
  };

  const sendMessage = async (text = input) => {
    if (!text.trim()) return;
    
    const userMessage = { role: 'user', content: text };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    const vehicleContext = buildContext();
    const prompt = `You are AutoIQ, an expert AI vehicle assistant. Be helpful, concise, and reference the user's specific vehicle when relevant.

${vehicleContext ? `User's Vehicle Information:\n${vehicleContext}\n` : ''}

Chat History:
${messages.map(m => `${m.role}: ${m.content}`).join('\n')}

User: ${text}

Provide a helpful, conversational response. If discussing repairs, include rough cost estimates when possible. Keep responses concise but informative.`;

    const response = await base44.integrations.Core.InvokeLLM({
      prompt,
      response_json_schema: {
        type: "object",
        properties: {
          response: { type: "string" },
          has_safety_concern: { type: "boolean" },
          suggested_action: { type: "string" }
        }
      }
    });

    const assistantMessage = { 
      role: 'assistant', 
      content: response.response,
      safety_concern: response.has_safety_concern,
      action: response.suggested_action
    };
    
    setMessages(prev => [...prev, assistantMessage]);
    setLoading(false);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 p-4 border-b bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-t-xl">
        <div className="p-2 bg-blue-600 rounded-xl">
          <Bot className="w-6 h-6" />
        </div>
        <div>
          <h3 className="font-bold">AutoIQ Assistant</h3>
          {vehicle && (
            <p className="text-sm text-slate-300 flex items-center gap-1">
              <Car className="w-3 h-3" />
              {vehicle.year} {vehicle.make} {vehicle.model}
            </p>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
        {messages.length === 0 && (
          <div className="text-center py-8">
            <Sparkles className="w-12 h-12 mx-auto text-blue-500 mb-4" />
            <h4 className="font-semibold text-lg mb-2">How can I help?</h4>
            <p className="text-sm text-slate-500 mb-6">
              Ask me anything about your vehicle, maintenance, or diagnostic codes.
            </p>
            <div className="flex flex-wrap gap-2 justify-center">
              {suggestedPrompts.map((prompt, idx) => (
                <Button
                  key={idx}
                  variant="outline"
                  size="sm"
                  className="text-xs"
                  onClick={() => sendMessage(prompt)}
                >
                  {prompt}
                </Button>
              ))}
            </div>
          </div>
        )}

        <AnimatePresence>
          {messages.map((message, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className={`flex gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {message.role === 'assistant' && (
                <Avatar className="w-8 h-8 bg-blue-600">
                  <AvatarFallback><Bot className="w-4 h-4 text-white" /></AvatarFallback>
                </Avatar>
              )}
              
              <div className={`max-w-[80%] ${message.role === 'user' ? 'order-first' : ''}`}>
                <Card className={`p-3 ${
                  message.role === 'user' 
                    ? 'bg-slate-900 text-white border-0' 
                    : 'bg-white border-0 shadow-sm'
                }`}>
                  <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                  
                  {message.safety_concern && (
                    <div className="mt-2 p-2 bg-red-100 rounded-lg text-red-700 text-xs">
                      ⚠️ Safety concern detected. Consider professional inspection.
                    </div>
                  )}
                </Card>
                
                {message.action && message.role === 'assistant' && (
                  <p className="text-xs text-slate-500 mt-1 px-1">
                    💡 Suggested: {message.action}
                  </p>
                )}
              </div>

              {message.role === 'user' && (
                <Avatar className="w-8 h-8 bg-slate-200">
                  <AvatarFallback><User className="w-4 h-4 text-slate-600" /></AvatarFallback>
                </Avatar>
              )}
            </motion.div>
          ))}
        </AnimatePresence>

        {loading && (
          <div className="flex gap-3">
            <Avatar className="w-8 h-8 bg-blue-600">
              <AvatarFallback><Bot className="w-4 h-4 text-white" /></AvatarFallback>
            </Avatar>
            <Card className="p-3 bg-white border-0 shadow-sm">
              <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
            </Card>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t bg-white rounded-b-xl">
        <form 
          onSubmit={(e) => { e.preventDefault(); sendMessage(); }}
          className="flex gap-2"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about your vehicle..."
            className="flex-1"
            disabled={loading}
          />
          <Button 
            type="submit" 
            disabled={loading || !input.trim()}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <Send className="w-4 h-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}