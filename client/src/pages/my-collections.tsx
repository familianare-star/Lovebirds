import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { ArrowLeft, Heart, Share2, Copy, Mail, Trash2, ExternalLink } from "lucide-react";
import { format } from "date-fns";
import { SEO } from "@/components/SEO";

interface Collection {
  id: string;
  name: string;
  message: string | null;
  activityIds: string[];
  shareToken: string;
  createdAt: string;
}

export default function MyCollections() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [shareId, setShareId] = useState<string | null>(null);
  const [recipientEmail, setRecipientEmail] = useState("");

  const { data: collections, isLoading } = useQuery<Collection[]>({
    queryKey: ['/api/collections'],
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest('DELETE', `/api/collections/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/collections'] });
      toast({
        title: "Collection deleted",
        description: "Your collection has been removed.",
      });
      setDeleteId(null);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete collection. Please try again.",
        variant: "destructive",
      });
    },
  });

  const sendEmailMutation = useMutation({
    mutationFn: async ({ id, email }: { id: string; email: string }) => {
      return await apiRequest('POST', `/api/collections/${id}/send-email`, {
        recipientEmail: email,
      });
    },
    onSuccess: () => {
      toast({
        title: "Email sent!",
        description: `Collection has been sent to ${recipientEmail}`,
      });
      setShareId(null);
      setRecipientEmail("");
    },
    onError: (error: any) => {
      console.error('Send email error:', error);
      toast({
        title: "Failed to send email",
        description: error?.message || "Please try again or copy the link to share manually.",
        variant: "destructive",
      });
    },
  });

  const handleCopyLink = async (shareToken: string, id: string) => {
    const url = `${window.location.origin}/collection/${shareToken}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      toast({
        title: "Link copied!",
        description: "Share this link with anyone to show them your collection.",
      });
      setTimeout(() => setCopiedId(null), 2000);
    } catch (error) {
      toast({
        title: "Failed to copy link",
        description: "Please copy the link manually from the collection page.",
        variant: "destructive",
      });
    }
  };

  const handleViewCollection = (shareToken: string) => {
    window.open(`/collection/${shareToken}`, '_blank');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <SEO title="My Collections - Lovebirds" description="Manage your date night collections" />
        <div className="container mx-auto px-4 py-8">
          <Skeleton className="h-10 w-48 mb-6" />
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-32 w-full" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <SEO 
        title="My Collections - Lovebirds"
        description="Manage and share your curated date night collections"
      />
      
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLocation("/")}
            className="mb-4"
            data-testid="button-back"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          
          <div className="flex items-center gap-3 mb-2">
            <Heart className="w-8 h-8 text-primary" />
            <h1 className="text-3xl font-serif font-semibold" data-testid="heading-collections">
              My Collections
            </h1>
          </div>
          <p className="text-muted-foreground">
            Manage your curated date night collections and share them with others
          </p>
        </div>

        {!collections || collections.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Heart className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h2 className="text-2xl font-semibold mb-2">No Collections Yet</h2>
              <p className="text-muted-foreground mb-4">
                Create your first collection by selecting activities on the home page
              </p>
              <Button onClick={() => setLocation("/")} data-testid="button-browse">
                <Share2 className="w-4 h-4 mr-2" />
                Browse Activities
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {collections.map((collection) => (
              <Card key={collection.id} className="hover-elevate transition-all" data-testid={`card-collection-${collection.id}`}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <CardTitle className="text-xl mb-1" data-testid={`text-collection-name-${collection.id}`}>
                        {collection.name}
                      </CardTitle>
                      <CardDescription className="flex items-center gap-3 flex-wrap">
                        <span data-testid={`text-activity-count-${collection.id}`}>
                          {collection.activityIds.length} {collection.activityIds.length === 1 ? 'activity' : 'activities'}
                        </span>
                        <span className="text-xs">•</span>
                        <span data-testid={`text-created-date-${collection.id}`}>
                          Created {format(new Date(collection.createdAt), 'MMM d, yyyy')}
                        </span>
                      </CardDescription>
                      {collection.message && (
                        <p className="text-sm text-muted-foreground mt-2 italic" data-testid={`text-message-${collection.id}`}>
                          "{collection.message}"
                        </p>
                      )}
                    </div>
                    <Badge variant="secondary" className="flex-shrink-0">
                      <Heart className="w-3 h-3 mr-1" />
                      Collection
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleViewCollection(collection.shareToken)}
                      data-testid={`button-view-${collection.id}`}
                    >
                      <ExternalLink className="w-4 h-4 mr-2" />
                      View
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleCopyLink(collection.shareToken, collection.id)}
                      data-testid={`button-copy-link-${collection.id}`}
                    >
                      {copiedId === collection.id ? (
                        <>
                          <span className="text-green-600">✓</span>
                          <span className="ml-2">Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4 mr-2" />
                          Copy Link
                        </>
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShareId(collection.id)}
                      data-testid={`button-share-${collection.id}`}
                    >
                      <Mail className="w-4 h-4 mr-2" />
                      Send Email
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setDeleteId(collection.id)}
                      className="text-destructive hover:text-destructive"
                      data-testid={`button-delete-${collection.id}`}
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
          <AlertDialogContent data-testid="dialog-delete-confirmation">
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Collection?</AlertDialogTitle>
              <AlertDialogDescription>
                This will permanently delete this collection. The share link will no longer work.
                This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => deleteId && deleteMutation.mutate(deleteId)}
                className="bg-destructive hover:bg-destructive/90"
                data-testid="button-confirm-delete"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <Dialog open={!!shareId} onOpenChange={(open) => !open && setShareId(null)}>
          <DialogContent data-testid="dialog-send-email">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Mail className="w-5 h-5 text-primary" />
                Send Collection via Email
              </DialogTitle>
              <DialogDescription>
                Share this collection by sending it to an email address
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div>
                <Label htmlFor="recipient-email">Recipient Email</Label>
                <Input
                  id="recipient-email"
                  type="email"
                  placeholder="partner@example.com"
                  value={recipientEmail}
                  onChange={(e) => setRecipientEmail(e.target.value)}
                  data-testid="input-recipient-email"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setShareId(null);
                  setRecipientEmail("");
                }}
                data-testid="button-cancel-send"
              >
                Cancel
              </Button>
              <Button
                onClick={() => {
                  if (shareId && recipientEmail) {
                    sendEmailMutation.mutate({ id: shareId, email: recipientEmail });
                  }
                }}
                disabled={!recipientEmail || sendEmailMutation.isPending}
                data-testid="button-confirm-send"
              >
                {sendEmailMutation.isPending ? "Sending..." : "Send Email"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
