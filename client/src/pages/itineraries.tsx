import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Plus, MapPin, Clock, Trash2, Calendar } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { format } from "date-fns";
import { useLocation } from "wouter";

export default function ItinerariesPage() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newItinerary, setNewItinerary] = useState({
    title: "",
    description: "",
    isPublic: false,
  });

  const { data: itineraries = [] } = useQuery<any[]>({
    queryKey: ['/api/itineraries'],
  });

  const createItinerary = async () => {
    try {
      const result: any = await apiRequest('POST', '/api/itineraries', newItinerary);
      queryClient.invalidateQueries({ queryKey: ['/api/itineraries'] });
      setIsCreateOpen(false);
      setNewItinerary({ title: "", description: "", isPublic: false });
      toast({
        title: "Itinerary created!",
        description: "Start adding activities to your date night plan.",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to create itinerary",
        variant: "destructive",
      });
    }
  };

  const deleteItinerary = async (id: string) => {
    if (!confirm("Are you sure you want to delete this itinerary?")) return;
    
    try {
      await apiRequest('DELETE', `/api/itineraries/${id}`);
      queryClient.invalidateQueries({ queryKey: ['/api/itineraries'] });
      toast({
        title: "Itinerary deleted",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete itinerary",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <MapPin className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold">My Itineraries</h1>
            <p className="text-muted-foreground">Plan multi-stop date nights</p>
          </div>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-create-itinerary">
              <Plus className="h-4 w-4 mr-2" />
              New Itinerary
            </Button>
          </DialogTrigger>
          <DialogContent data-testid="dialog-create-itinerary">
            <DialogHeader>
              <DialogTitle>Create New Itinerary</DialogTitle>
              <DialogDescription>
                Plan a multi-stop date night with activities in sequence
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  placeholder="Perfect Date Night"
                  value={newItinerary.title}
                  onChange={(e) => setNewItinerary({ ...newItinerary, title: e.target.value })}
                  data-testid="input-itinerary-title"
                />
              </div>
              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="What makes this date night special?"
                  value={newItinerary.description}
                  onChange={(e) => setNewItinerary({ ...newItinerary, description: e.target.value })}
                  data-testid="textarea-itinerary-description"
                />
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="public"
                  checked={newItinerary.isPublic}
                  onCheckedChange={(checked) => setNewItinerary({ ...newItinerary, isPublic: checked })}
                  data-testid="switch-itinerary-public"
                />
                <Label htmlFor="public">Make this itinerary public</Label>
              </div>
            </div>
            <DialogFooter>
              <Button 
                onClick={createItinerary} 
                disabled={!newItinerary.title}
                data-testid="button-submit-itinerary"
              >
                Create Itinerary
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {itineraries.length === 0 ? (
        <Card data-testid="card-empty-itineraries">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <MapPin className="h-16 w-16 text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold mb-2">No itineraries yet</h3>
            <p className="text-muted-foreground text-center mb-6">
              Create your first multi-stop date night itinerary
            </p>
            <Button onClick={() => setIsCreateOpen(true)} data-testid="button-create-first-itinerary">
              <Plus className="h-4 w-4 mr-2" />
              Create Your First Itinerary
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {itineraries.map((itinerary: any) => (
            <Card 
              key={itinerary.id} 
              className="hover-elevate cursor-pointer"
              onClick={() => setLocation(`/itineraries/${itinerary.id}`)}
              data-testid={`card-itinerary-${itinerary.id}`}
            >
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <CardTitle className="text-xl" data-testid={`text-itinerary-title-${itinerary.id}`}>
                      {itinerary.title}
                    </CardTitle>
                    {itinerary.description && (
                      <CardDescription className="mt-2" data-testid={`text-itinerary-description-${itinerary.id}`}>
                        {itinerary.description}
                      </CardDescription>
                    )}
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteItinerary(itinerary.id);
                    }}
                    data-testid={`button-delete-itinerary-${itinerary.id}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  <span data-testid={`text-itinerary-created-${itinerary.id}`}>
                    Created {format(new Date(itinerary.createdAt), "MMM d, yyyy")}
                  </span>
                </div>
                {itinerary.isPublic && (
                  <Badge variant="secondary" data-testid={`badge-itinerary-public-${itinerary.id}`}>
                    Public
                  </Badge>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
