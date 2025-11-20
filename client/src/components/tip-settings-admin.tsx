import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Pencil, Plus, Trash2 } from "lucide-react";

interface TipSettings {
  id: string;
  presetAmountsCents: number[];
  updatedAt: string;
}

export function TipSettingsAdmin() {
  const { toast } = useToast();
  const [editMode, setEditMode] = useState(false);
  const [presetAmounts, setPresetAmounts] = useState<number[]>([]);

  const { data: settings, isLoading, refetch } = useQuery<TipSettings>({
    queryKey: ["/api/admin/tip-settings"],
  });

  const initializeMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/admin/tip-settings/initialize", {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/tip-settings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/tip-settings"] });
      refetch();
      toast({
        title: "Success",
        description: "Tip settings initialized with default amounts",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to initialize tip settings",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (amounts: number[]) => {
      if (!settings) return;
      return await apiRequest("PATCH", `/api/admin/tip-settings/${settings.id}`, {
        presetAmountsCents: amounts,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/tip-settings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/tip-settings"] });
      toast({
        title: "Success",
        description: "Tip preset amounts updated successfully",
      });
      setEditMode(false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update tip settings",
        variant: "destructive",
      });
    },
  });

  const handleEditClick = () => {
    if (settings) {
      setPresetAmounts([...settings.presetAmountsCents]);
    }
    setEditMode(true);
  };

  const handleCancelClick = () => {
    setEditMode(false);
    setPresetAmounts([]);
  };

  const handleAddAmount = () => {
    if (presetAmounts.length < 5) {
      setPresetAmounts([...presetAmounts, 500]);
    }
  };

  const handleRemoveAmount = (index: number) => {
    setPresetAmounts(presetAmounts.filter((_, i) => i !== index));
  };

  const handleAmountChange = (index: number, value: string) => {
    const dollars = parseFloat(value);
    if (!isNaN(dollars) && dollars >= 0) {
      const cents = Math.round(dollars * 100);
      const newAmounts = [...presetAmounts];
      newAmounts[index] = cents;
      setPresetAmounts(newAmounts);
    }
  };

  const handleSave = () => {
    if (presetAmounts.length === 0) {
      toast({
        title: "Error",
        description: "Please add at least one preset amount",
        variant: "destructive",
      });
      return;
    }
    updateMutation.mutate(presetAmounts);
  };

  if (isLoading) {
    return <div className="text-center py-8">Loading tip settings...</div>;
  }

  if (!settings) {
    return (
      <Card className="p-6">
        <div className="text-center py-8">
          <h3 className="font-serif text-lg font-medium mb-2">Tip Settings Not Found</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Initialize the tip settings to configure preset amounts for user tips
          </p>
          <Button
            onClick={() => initializeMutation.mutate()}
            disabled={initializeMutation.isPending}
            data-testid="button-initialize-tip-settings"
          >
            {initializeMutation.isPending ? "Initializing..." : "Initialize Tip Settings"}
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h3 className="font-serif text-lg font-medium">Tip Preset Amounts</h3>
          <p className="text-sm text-muted-foreground mt-1">
            Configure the preset tipping amounts shown to users
          </p>
        </div>
        {!editMode ? (
          <Button
            size="sm"
            variant="outline"
            onClick={handleEditClick}
            data-testid="button-edit-tip-settings"
          >
            <Pencil className="w-4 h-4 mr-1" />
            Edit
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={handleCancelClick}
              data-testid="button-cancel-tip-settings"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleSave}
              disabled={updateMutation.isPending}
              data-testid="button-save-tip-settings"
            >
              {updateMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        )}
      </div>

      {!editMode ? (
        <div className="space-y-2">
          <Label className="text-muted-foreground">Current Preset Amounts</Label>
          <div className="flex flex-wrap gap-2">
            {settings.presetAmountsCents.map((cents, index) => (
              <div
                key={index}
                className="bg-muted px-3 py-1.5 rounded-md font-medium"
                data-testid={`tip-amount-${index}`}
              >
                ${(cents / 100).toFixed(2)}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <Label>Preset Amounts (up to 5)</Label>
            <div className="space-y-2 mt-2">
              {presetAmounts.map((cents, index) => (
                <div key={index} className="flex items-center gap-2">
                  <div className="flex-1 flex items-center gap-2">
                    <span className="text-muted-foreground">$</span>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      value={(cents / 100).toFixed(2)}
                      onChange={(e) => handleAmountChange(index, e.target.value)}
                      className="flex-1"
                      data-testid={`input-tip-amount-${index}`}
                    />
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => handleRemoveAmount(index)}
                    disabled={presetAmounts.length === 1}
                    data-testid={`button-remove-amount-${index}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          {presetAmounts.length < 5 && (
            <Button
              size="sm"
              variant="outline"
              onClick={handleAddAmount}
              data-testid="button-add-preset-amount"
            >
              <Plus className="w-4 h-4 mr-1" />
              Add Preset Amount
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}
