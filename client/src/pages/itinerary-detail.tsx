import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Plus, MapPin, Clock, DollarSign, Trash2, GripVertical } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import type { Itinerary, ItineraryStop, Activity } from "@shared/schema";

export default function ItineraryDetailPage() {
  const { toast } = useToast();
  const [, params] = useRoute("/itineraries/:id");
  const [, setLocation] = useLocation();
  const [isAddStopOpen, setIsAddStopOpen] = useState(false);
  const [stopType, setStopType] = useState<"activity" | "custom">("activity");
  const [newStop, setNewStop] = useState({
    activityId: "",
    customTitle: "",
    customLocation: "",
    notes: "",
    estimatedCost: "",
    estimatedDuration: "",
    sortOrder: 0,
  });

  const itineraryId = params?.id;

  const { data: itinerary, isLoading: loadingItinerary, error: itineraryError } = useQuery<Itinerary>({
    queryKey: ['/api/itineraries', itineraryId],
    enabled: !!itineraryId,
    retry: false,
  });

  const { data: stopsData = [] } = useQuery<ItineraryStop[]>({
    queryKey: ['/api/itineraries', itineraryId, 'stops'],
    enabled: !!itineraryId,
  });
  
  const stops = Array.isArray(stopsData) ? stopsData : [];

  const { data: activities = [] } = useQuery<Activity[]>({
    queryKey: ['/api/activities'],
  });

  const createStopMutation = useMutation({
    mutationFn: async (stop: any) => {
      return await apiRequest('POST', `/api/itineraries/${itineraryId}/stops`, stop);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/itineraries', itineraryId, 'stops'] });
      setIsAddStopOpen(false);
      resetStopForm();
      toast({
        title: "Stop added!",
        description: "Your itinerary has been updated.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to add stop",
        variant: "destructive",
      });
    },
  });

  const deleteStopMutation = useMutation({
    mutationFn: async (stopId: string) => {
      return await apiRequest('DELETE', `/api/itinerary-stops/${stopId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/itineraries', itineraryId, 'stops'] });
      toast({
        title: "Stop removed",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to remove stop",
        variant: "destructive",
      });
    },
  });

  const resetStopForm = () => {
    setNewStop({
      activityId: "",
      customTitle: "",
      customLocation: "",
      notes: "",
      estimatedCost: "",
      estimatedDuration: "",
      sortOrder: stops.length,
    });
    setStopType("activity");
  };

  const handleAddStop = () => {
    const stopData: any = {
      sortOrder: stops.length,
      notes: newStop.notes || undefined,
    };

    if (stopType === "activity") {
      if (!newStop.activityId) {
        toast({
          title: "Error",
          description: "Please select an activity",
          variant: "destructive",
        });
        return;
      }
      stopData.activityId = newStop.activityId;
    } else {
      if (!newStop.customTitle) {
        toast({
          title: "Error",
          description: "Please enter a title for the custom stop",
          variant: "destructive",
        });
        return;
      }
      stopData.customTitle = newStop.customTitle;
      stopData.customLocation = newStop.customLocation || undefined;
      if (newStop.estimatedCost) {
        stopData.estimatedCost = Math.round(parseFloat(newStop.estimatedCost) * 100);
      }
      if (newStop.estimatedDuration) {
        stopData.estimatedDuration = parseInt(newStop.estimatedDuration);
      }
    }

    createStopMutation.mutate(stopData);
  };

  const handleDeleteStop = (stopId: string) => {
    if (!confirm("Remove this stop from your itinerary?")) return;
    deleteStopMutation.mutate(stopId);
  };

  if (loadingItinerary) {
    return (
      <div className="container mx-auto p-6 max-w-7xl">
        <div className="flex items-center gap-2 mb-8">
          <Button 
            variant="ghost" 
            onClick={() => setLocation('/itineraries')}
            data-testid="button-back-to-itineraries"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
        </div>
        <div className="text-center py-16">
          <p className="text-muted-foreground">Loading itinerary...</p>
        </div>
      </div>
    );
  }

  if (itineraryError || (!loadingItinerary && !itinerary)) {
    return (
      <div className="container mx-auto p-6 max-w-7xl">
        <div className="flex items-center gap-2 mb-8">
          <Button 
            variant="ghost" 
            onClick={() => setLocation('/itineraries')}
            data-testid="button-back-to-itineraries"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
        </div>
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <h3 className="text-xl font-semibold mb-2">
              {itineraryError ? "Access Denied" : "Itinerary not found"}
            </h3>
            <p className="text-muted-foreground">
              {itineraryError 
                ? "You don't have permission to view this itinerary."
                : "This itinerary may have been deleted."
              }
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!itinerary) {
    return null;
  }

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <Button 
            variant="ghost" 
            onClick={() => setLocation('/itineraries')}
            data-testid="button-back-to-itineraries"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex items-center gap-3">
            <MapPin className="h-8 w-8 text-primary" />
            <div>
              <h1 className="text-3xl font-bold" data-testid="text-itinerary-title">{itinerary.title}</h1>
              {itinerary.description && (
                <p className="text-muted-foreground" data-testid="text-itinerary-description">
                  {itinerary.description}
                </p>
              )}
            </div>
          </div>
          {itinerary.isPublic && (
            <Badge variant="secondary" data-testid="badge-public">Public</Badge>
          )}
        </div>
        <Dialog open={isAddStopOpen} onOpenChange={setIsAddStopOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-stop">
              <Plus className="h-4 w-4 mr-2" />
              Add Stop
            </Button>
          </DialogTrigger>
          <DialogContent data-testid="dialog-add-stop">
            <DialogHeader>
              <DialogTitle>Add Stop to Itinerary</DialogTitle>
              <DialogDescription>
                Choose an existing activity or create a custom stop
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="stop-type">Stop Type</Label>
                <Select 
                  value={stopType} 
                  onValueChange={(value: "activity" | "custom") => setStopType(value)}
                >
                  <SelectTrigger data-testid="select-stop-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="activity">Existing Activity</SelectItem>
                    <SelectItem value="custom">Custom Stop</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {stopType === "activity" ? (
                <div>
                  <Label htmlFor="activity">Activity</Label>
                  <Select 
                    value={newStop.activityId} 
                    onValueChange={(value) => setNewStop({ ...newStop, activityId: value })}
                  >
                    <SelectTrigger data-testid="select-activity">
                      <SelectValue placeholder="Select an activity" />
                    </SelectTrigger>
                    <SelectContent>
                      {activities.map((activity) => (
                        <SelectItem key={activity.id} value={activity.id!}>
                          {activity.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : (
                <>
                  <div>
                    <Label htmlFor="title">Title</Label>
                    <Input
                      id="title"
                      placeholder="Dinner at favorite spot"
                      value={newStop.customTitle}
                      onChange={(e) => setNewStop({ ...newStop, customTitle: e.target.value })}
                      data-testid="input-custom-title"
                    />
                  </div>
                  <div>
                    <Label htmlFor="location">Location</Label>
                    <Input
                      id="location"
                      placeholder="123 Main St"
                      value={newStop.customLocation}
                      onChange={(e) => setNewStop({ ...newStop, customLocation: e.target.value })}
                      data-testid="input-custom-location"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="cost">Estimated Cost ($)</Label>
                      <Input
                        id="cost"
                        type="number"
                        step="0.01"
                        placeholder="25.00"
                        value={newStop.estimatedCost}
                        onChange={(e) => setNewStop({ ...newStop, estimatedCost: e.target.value })}
                        data-testid="input-estimated-cost"
                      />
                    </div>
                    <div>
                      <Label htmlFor="duration">Duration (min)</Label>
                      <Input
                        id="duration"
                        type="number"
                        placeholder="60"
                        value={newStop.estimatedDuration}
                        onChange={(e) => setNewStop({ ...newStop, estimatedDuration: e.target.value })}
                        data-testid="input-estimated-duration"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <Label htmlFor="notes">Notes (optional)</Label>
                <Textarea
                  id="notes"
                  placeholder="Any special instructions or details..."
                  value={newStop.notes}
                  onChange={(e) => setNewStop({ ...newStop, notes: e.target.value })}
                  data-testid="textarea-notes"
                />
              </div>
            </div>
            <DialogFooter>
              <Button 
                onClick={handleAddStop}
                disabled={createStopMutation.isPending}
                data-testid="button-submit-stop"
              >
                {createStopMutation.isPending ? "Adding..." : "Add Stop"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {stops.length === 0 ? (
        <Card data-testid="card-empty-stops">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <MapPin className="h-16 w-16 text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold mb-2">No stops yet</h3>
            <p className="text-muted-foreground text-center mb-6">
              Add activities or custom stops to build your perfect date night
            </p>
            <Button onClick={() => setIsAddStopOpen(true)} data-testid="button-add-first-stop">
              <Plus className="h-4 w-4 mr-2" />
              Add First Stop
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {stops
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map((stop, index) => {
              const activity = stop.activityId 
                ? activities.find(a => a.id === stop.activityId)
                : null;

              return (
                <Card key={stop.id} data-testid={`card-stop-${stop.id}`}>
                  <CardHeader>
                    <div className="flex items-start gap-4">
                      <div className="flex items-center gap-2">
                        <GripVertical className="h-5 w-5 text-muted-foreground" />
                        <Badge variant="outline" data-testid={`badge-stop-number-${stop.id}`}>
                          Stop {index + 1}
                        </Badge>
                      </div>
                      <div className="flex-1">
                        <CardTitle data-testid={`text-stop-title-${stop.id}`}>
                          {activity ? activity.title : stop.customTitle}
                        </CardTitle>
                        {(activity?.location || stop.customLocation) && (
                          <CardDescription className="flex items-center gap-1 mt-1">
                            <MapPin className="h-3 w-3" />
                            <span data-testid={`text-stop-location-${stop.id}`}>
                              {activity?.location || stop.customLocation}
                            </span>
                          </CardDescription>
                        )}
                      </div>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => handleDeleteStop(stop.id)}
                        data-testid={`button-delete-stop-${stop.id}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {activity?.description && (
                      <p className="text-sm text-muted-foreground" data-testid={`text-stop-description-${stop.id}`}>
                        {activity.description}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-4 text-sm">
                      {(stop.estimatedCost || activity?.price) && (
                        <div className="flex items-center gap-1 text-muted-foreground">
                          <DollarSign className="h-4 w-4" />
                          <span data-testid={`text-stop-cost-${stop.id}`}>
                            ${((stop.estimatedCost || activity?.price || 0) / 100).toFixed(2)}
                          </span>
                        </div>
                      )}
                      {stop.estimatedDuration && (
                        <div className="flex items-center gap-1 text-muted-foreground">
                          <Clock className="h-4 w-4" />
                          <span data-testid={`text-stop-duration-${stop.id}`}>
                            {stop.estimatedDuration} min
                          </span>
                        </div>
                      )}
                    </div>
                    {stop.notes && (
                      <div className="mt-3 pt-3 border-t">
                        <p className="text-sm" data-testid={`text-stop-notes-${stop.id}`}>
                          <span className="font-medium">Notes:</span> {stop.notes}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
        </div>
      )}
    </div>
  );
}
