import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { ActivityWithCategory } from "@shared/schema";

interface ReportActivityDialogProps {
  activity: ActivityWithCategory;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ReportActivityDialog({ activity, open, onOpenChange }: ReportActivityDialogProps) {
  const { toast } = useToast();
  const [reportType, setReportType] = useState("");
  const [description, setDescription] = useState("");

  const reportMutation = useMutation({
    mutationFn: async () => {
      if (!reportType) throw new Error("Please select a report type");
      // Use public endpoint that doesn't require authentication
      const response = await fetch("/api/public/activity-reports", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          activityId: activity.id,
          reportType,
          description: description || undefined,
        }),
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: response.statusText }));
        throw new Error(errorData.message || "Failed to submit report");
      }
      
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Thank you for reporting this activity. Our team will review it.",
      });
      setReportType("");
      setDescription("");
      onOpenChange(false);
    },
    onError: (error: Error) => {
      console.error("Report submission error:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to submit report",
        variant: "destructive",
      });
    },
  });

  const handleDialogEvent = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent 
        className="sm:max-w-[425px]"
        onMouseDown={handleDialogEvent}
        onTouchStart={handleDialogEvent}
        onPointerDown={handleDialogEvent}
      >
        <DialogHeader>
          <DialogTitle>Report Activity</DialogTitle>
          <DialogDescription>
            Let us know if there's an issue with this activity.
          </DialogDescription>
        </DialogHeader>

        <div 
          className="space-y-4"
          onMouseDown={handleDialogEvent}
          onTouchStart={handleDialogEvent}
          onPointerDown={handleDialogEvent}
        >
          <div className="space-y-2">
            <Label>Activity: {activity.title}</Label>
          </div>

          <div className="space-y-2">
            <Label htmlFor="reportType">Report Type *</Label>
            <Select value={reportType} onValueChange={setReportType}>
              <SelectTrigger 
                id="reportType" 
                data-testid="select-report-type"
                onMouseDown={handleDialogEvent}
                onTouchStart={handleDialogEvent}
                onPointerDown={handleDialogEvent}
              >
                <SelectValue placeholder="Select a reason" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="expired">Activity is no longer available</SelectItem>
                <SelectItem value="abuse">Inappropriate content or abuse</SelectItem>
                <SelectItem value="incorrect_info">Incorrect information</SelectItem>
                <SelectItem value="other">Other issue</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Additional Details (optional)</Label>
            <Textarea
              id="description"
              placeholder="Please provide any additional information..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={1000}
              className="resize-none"
              data-testid="textarea-report-description"
              onMouseDown={handleDialogEvent}
              onTouchStart={handleDialogEvent}
              onPointerDown={handleDialogEvent}
            />
            <p className="text-xs text-muted-foreground">
              {description.length}/1000
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button
              variant="outline"
              onClick={(e) => {
                e.stopPropagation();
                onOpenChange(false);
              }}
              onMouseDown={handleDialogEvent}
              onTouchStart={handleDialogEvent}
              onPointerDown={handleDialogEvent}
              data-testid="button-cancel-report"
            >
              Cancel
            </Button>
            <Button
              onClick={(e) => {
                e.stopPropagation();
                reportMutation.mutate();
              }}
              onMouseDown={handleDialogEvent}
              onTouchStart={handleDialogEvent}
              onPointerDown={handleDialogEvent}
              disabled={reportMutation.isPending || !reportType}
              data-testid="button-submit-report"
            >
              {reportMutation.isPending ? "Submitting..." : "Submit Report"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
