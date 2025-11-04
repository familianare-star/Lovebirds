import { useState } from 'react';
import { MessageCircle, X, Send, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useMutation } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { Link } from 'wouter';
import type { Activity } from '@shared/schema';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  activities?: Activity[];
}

export function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content: "Hi! I'm your date night planning assistant. Ask me anything like 'romantic dinner ideas' or 'outdoor activities for couples'!"
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');

  const chatMutation = useMutation({
    mutationFn: async (message: string) => {
      const response = await apiRequest('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message })
      });
      return response;
    },
    onSuccess: (data) => {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: data.response,
        activities: data.recommendedActivities
      }]);
    }
  });

  const handleSend = () => {
    if (!inputMessage.trim() || chatMutation.isPending) return;

    setMessages(prev => [...prev, { role: 'user', content: inputMessage }]);
    chatMutation.mutate(inputMessage);
    setInputMessage('');
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (!isOpen) {
    return (
      <Button
        onClick={() => setIsOpen(true)}
        size="icon"
        className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-lg z-50"
        data-testid="button-chat-open"
      >
        <MessageCircle className="h-6 w-6" />
      </Button>
    );
  }

  return (
    <div className="fixed bottom-6 right-6 w-96 h-[600px] shadow-2xl rounded-lg flex flex-col z-50 bg-background border" data-testid="chat-widget">
      <div className="flex items-center justify-between p-4 border-b bg-primary text-primary-foreground rounded-t-lg">
        <div className="flex items-center gap-2">
          <MessageCircle className="h-5 w-5" />
          <h3 className="font-semibold">Date Night Assistant</h3>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsOpen(false)}
          className="h-8 w-8 text-primary-foreground hover:bg-primary/90"
          data-testid="button-chat-close"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      <ScrollArea className="flex-1 p-4">
        <div className="space-y-4">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-lg p-3 ${
                  msg.role === 'user'
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted'
                }`}
                data-testid={`chat-message-${msg.role}-${idx}`}
              >
                <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                
                {msg.activities && msg.activities.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {msg.activities.map((activity) => (
                      <Link key={activity.id} href={`/activity/${activity.id}`}>
                        <Card className="hover-elevate cursor-pointer" data-testid={`chat-activity-${activity.id}`}>
                          <CardHeader className="p-3">
                            <CardTitle className="text-sm">{activity.title}</CardTitle>
                            <CardDescription className="text-xs line-clamp-2">
                              {activity.description}
                            </CardDescription>
                          </CardHeader>
                          {(activity.location || activity.priceRange) && (
                            <CardContent className="p-3 pt-0">
                              <div className="flex gap-2 text-xs text-muted-foreground">
                                {activity.location && <span>📍 {activity.location}</span>}
                                {activity.priceRange && <span>💰 {activity.priceRange}</span>}
                              </div>
                            </CardContent>
                          )}
                        </Card>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          
          {chatMutation.isPending && (
            <div className="flex justify-start">
              <div className="bg-muted rounded-lg p-3">
                <Loader2 className="h-4 w-4 animate-spin" />
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      <div className="p-4 border-t">
        <div className="flex gap-2">
          <Input
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Ask me anything..."
            disabled={chatMutation.isPending}
            className="flex-1"
            data-testid="input-chat-message"
          />
          <Button
            onClick={handleSend}
            disabled={!inputMessage.trim() || chatMutation.isPending}
            size="icon"
            data-testid="button-chat-send"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
