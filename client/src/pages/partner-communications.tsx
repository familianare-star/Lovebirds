import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { MessageCircle, Bell, AlertCircle, CheckCircle2, Info } from "lucide-react";
import { format } from "date-fns";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useMutation } from "@tanstack/react-query";

interface Message {
  id: string;
  subject: string;
  body: string;
  fromUserId?: string;
  isRead: boolean;
  createdAt: string;
}

interface Announcement {
  id: string;
  title: string;
  content: string;
  type: 'info' | 'warning' | 'success' | 'urgent';
  targetTier?: string;
  expiresAt?: string;
  createdAt: string;
}

function MessageCard({ message }: { message: Message }) {
  const markAsReadMutation = useMutation({
    mutationFn: async () => {
      return apiRequest('PATCH', `/api/partner/messages/${message.id}/read`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/partner/messages'] });
      queryClient.invalidateQueries({ queryKey: ['/api/partner/messages/unread-count'] });
    }
  });

  const handleClick = () => {
    if (!message.isRead) {
      markAsReadMutation.mutate();
    }
  };

  return (
    <Card 
      className={`cursor-pointer transition-all ${!message.isRead ? 'border-primary' : ''}`}
      onClick={handleClick}
      data-testid={`card-message-${message.id}`}
    >
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <CardTitle className="text-base">{message.subject}</CardTitle>
              {!message.isRead && <Badge variant="default">New</Badge>}
            </div>
            <CardDescription className="text-xs">
              {format(new Date(message.createdAt), 'MMM dd, yyyy • h:mm a')}
            </CardDescription>
          </div>
          <MessageCircle className="h-4 w-4 text-muted-foreground" />
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground whitespace-pre-wrap">{message.body}</p>
      </CardContent>
    </Card>
  );
}

function AnnouncementCard({ announcement }: { announcement: Announcement }) {
  const getIcon = () => {
    switch (announcement.type) {
      case 'success': return <CheckCircle2 className="h-5 w-5 text-green-500" />;
      case 'warning': return <AlertCircle className="h-5 w-5 text-yellow-500" />;
      case 'urgent': return <AlertCircle className="h-5 w-5 text-red-500" />;
      default: return <Info className="h-5 w-5 text-blue-500" />;
    }
  };

  const getVariant = () => {
    switch (announcement.type) {
      case 'success': return 'default';
      case 'warning': return 'secondary';
      case 'urgent': return 'destructive';
      default: return 'outline';
    }
  };

  return (
    <Card data-testid={`card-announcement-${announcement.id}`}>
      <CardHeader>
        <div className="flex items-start gap-3">
          {getIcon()}
          <div className="flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <CardTitle className="text-base">{announcement.title}</CardTitle>
              <Badge variant={getVariant()}>{announcement.type}</Badge>
            </div>
            <CardDescription className="text-xs">
              {format(new Date(announcement.createdAt), 'MMM dd, yyyy')}
              {announcement.expiresAt && (
                <> • Expires {format(new Date(announcement.expiresAt), 'MMM dd, yyyy')}</>
              )}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-sm whitespace-pre-wrap">{announcement.content}</p>
      </CardContent>
    </Card>
  );
}

export default function PartnerCommunications() {
  const { data: messages, isLoading: messagesLoading } = useQuery<Message[]>({
    queryKey: ['/api/partner/messages'],
  });

  const { data: unreadData } = useQuery<{ count: number }>({
    queryKey: ['/api/partner/messages/unread-count'],
  });

  const { data: announcements, isLoading: announcementsLoading } = useQuery<Announcement[]>({
    queryKey: ['/api/partner/announcements'],
  });

  const unreadCount = unreadData?.count || 0;

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Communications</h1>
        <p className="text-muted-foreground">Messages and announcements from the platform</p>
      </div>

      <Tabs defaultValue="messages" className="space-y-4">
        <TabsList>
          <TabsTrigger value="messages" className="relative" data-testid="tab-messages">
            <MessageCircle className="mr-2 h-4 w-4" />
            Messages
            {unreadCount > 0 && (
              <Badge className="ml-2 h-5 min-w-5 px-1 text-xs" variant="destructive" data-testid="badge-unread-count">
                {unreadCount}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="announcements" data-testid="tab-announcements">
            <Bell className="mr-2 h-4 w-4" />
            Announcements
          </TabsTrigger>
        </TabsList>

        <TabsContent value="messages" className="space-y-4">
          {messagesLoading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-[150px]" />
              ))}
            </div>
          ) : messages && messages.length > 0 ? (
            <ScrollArea className="h-[600px]">
              <div className="space-y-3">
                {messages.map((message) => (
                  <MessageCard key={message.id} message={message} />
                ))}
              </div>
            </ScrollArea>
          ) : (
            <Card className="p-12">
              <div className="text-center space-y-4">
                <MessageCircle className="mx-auto h-12 w-12 text-muted-foreground" />
                <h3 className="text-xl font-semibold">No messages yet</h3>
                <p className="text-muted-foreground">
                  You'll receive messages here when our team reaches out to you
                </p>
              </div>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="announcements" className="space-y-4">
          {announcementsLoading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-[150px]" />
              ))}
            </div>
          ) : announcements && announcements.length > 0 ? (
            <ScrollArea className="h-[600px]">
              <div className="space-y-3">
                {announcements.map((announcement) => (
                  <AnnouncementCard key={announcement.id} announcement={announcement} />
                ))}
              </div>
            </ScrollArea>
          ) : (
            <Card className="p-12">
              <div className="text-center space-y-4">
                <Bell className="mx-auto h-12 w-12 text-muted-foreground" />
                <h3 className="text-xl font-semibold">No announcements</h3>
                <p className="text-muted-foreground">
                  Platform announcements and updates will appear here
                </p>
              </div>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {unreadCount > 0 && (
        <Card className="bg-primary/5 border-primary/20">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <Info className="h-5 w-5 text-primary" />
              <p className="text-sm">
                You have <span className="font-semibold">{unreadCount} unread message{unreadCount !== 1 ? 's' : ''}</span>. 
                Click on a message to mark it as read.
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
