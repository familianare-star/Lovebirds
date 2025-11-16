import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Heart, Mail, Share2 } from "lucide-react";
import { TipModal } from "./tip-modal";

interface CreateCollectionDialogProps {
  selectedActivityIds: string[];
  onSuccess?: () => void;
  trigger?: React.ReactNode;
}

export function CreateCollectionDialog({ selectedActivityIds, onSuccess, trigger }: CreateCollectionDialogProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [showTipModal, setShowTipModal] = useState(false);
  const [createdCollection, setCreatedCollection] = useState<{ id: string; name: string } | null>(null);
  const { toast } = useToast();

  const createMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', '/api/collections', {
        name,
        message: message || null,
        activityIds: selectedActivityIds,
      });
      return await response.json();
    },
    onSuccess: async (collection: any) => {
      console.log('[CREATE DIALOG] Collection response received:', collection);
      queryClient.invalidateQueries({ queryKey: ['/api/collections'] });
      
      if (recipientEmail) {
        try {
          console.log('[CREATE DIALOG] Attempting to send email for collection:', collection.id);
          console.log('[CREATE DIALOG] Recipient email:', recipientEmail);
          await apiRequest('POST', `/api/collections/${collection.id}/send-email`, {
            recipientEmail,
          });
        } catch (error: any) {
          console.error('[CREATE DIALOG] Email send failed:', error);
          console.error('[CREATE DIALOG] Error details:', {
            message: error?.message,
            response: error?.response,
            status: error?.status,
          });
        }
      }
      
      // Close the create dialog and show tip modal
      setOpen(false);
      setCreatedCollection({ id: collection.id, name: collection.name });
      setShowTipModal(true);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create collection. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast({
        title: "Name required",
        description: "Please enter a name for your collection",
        variant: "destructive",
      });
      return;
    }
    createMutation.mutate();
  };

  const handleTipComplete = () => {
    const emailSent = recipientEmail !== "";
    
    if (emailSent) {
      toast({
        title: "Collection created and sent!",
        description: `Your collection has been sent to ${recipientEmail}`,
      });
    } else {
      toast({
        title: "Collection created!",
        description: "Your date night collection has been created successfully.",
      });
    }
    
    setName("");
    setMessage("");
    setRecipientEmail("");
    setCreatedCollection(null);
    onSuccess?.();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button 
            disabled={selectedActivityIds.length === 0}
            data-testid="button-create-collection"
          >
            <Heart className="w-4 h-4 mr-2" />
            Create Gift Collection ({selectedActivityIds.length})
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Heart className="w-5 h-5 text-primary" />
            Create Date Night Collection
          </DialogTitle>
          <DialogDescription>
            Bundle {selectedActivityIds.length} activit{selectedActivityIds.length === 1 ? 'y' : 'ies'} into a shareable gift collection
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="collection-name">Collection Name *</Label>
            <Input
              id="collection-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Date Night Ideas for Us"
              required
              data-testid="input-collection-name"
            />
          </div>
          
          <div>
            <Label htmlFor="collection-message">Personal Message (optional)</Label>
            <Textarea
              id="collection-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Add a personal note for your recipient..."
              rows={3}
              data-testid="textarea-collection-message"
            />
          </div>
          
          <div>
            <Label htmlFor="recipient-email">Send to Email (optional)</Label>
            <Input
              id="recipient-email"
              type="email"
              value={recipientEmail}
              onChange={(e) => setRecipientEmail(e.target.value)}
              placeholder="partner@example.com"
              data-testid="input-recipient-email"
            />
            <p className="text-xs text-muted-foreground mt-1">
              <Mail className="w-3 h-3 inline mr-1" />
              Leave blank to save and share the link later
            </p>
          </div>

          <div className="flex gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              className="flex-1"
              data-testid="button-cancel-collection"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createMutation.isPending}
              className="flex-1"
              data-testid="button-submit-collection"
            >
              {createMutation.isPending ? "Creating..." : (
                <>
                  <Share2 className="w-4 h-4 mr-2" />
                  {recipientEmail ? "Create & Send" : "Create Collection"}
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>

      {createdCollection && (
        <TipModal
          open={showTipModal}
          onOpenChange={setShowTipModal}
          collectionId={createdCollection.id}
          collectionName={createdCollection.name}
          onComplete={handleTipComplete}
        />
      )}
    </Dialog>
  );
}
