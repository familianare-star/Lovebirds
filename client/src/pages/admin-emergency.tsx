import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { AlertTriangle, CheckCircle } from "lucide-react";

export default function AdminEmergency() {
  const [partnerId, setPartnerId] = useState("");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleApprove = async () => {
    if (!partnerId.trim()) {
      toast({
        title: "Error",
        description: "Please enter a Partner ID",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(
        `/api/admin/partners/${partnerId}/approve-emergency?token=ADMIN_BYPASS_2024`,
        { method: "POST" }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to approve partner");
      }

      const data = await response.json();
      toast({
        title: "Success",
        description: `Partner approved: ${data.contact?.businessName || partnerId}`,
      });
      setPartnerId("");
    } catch (error) {
      console.error("Approval error:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to approve partner",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-2xl mx-auto">
        <Card className="p-8">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-8 h-8 text-amber-500" />
              <div>
                <h1 className="text-2xl font-bold">Emergency Partner Approval</h1>
                <p className="text-sm text-muted-foreground">
                  Temporary bypass while authentication is being fixed
                </p>
              </div>
            </div>

            <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
              <p className="text-sm text-amber-900 dark:text-amber-200">
                <strong>Note:</strong> This tool bypasses normal authentication.
                Only use it for approving partners while the auth system is being fixed by Replit support.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="partnerId" className="block text-sm font-medium mb-2">
                  Partner ID
                </label>
                <Input
                  id="partnerId"
                  data-testid="input-partner-id"
                  placeholder="Enter partner contact ID (e.g., f2ad7899-44b2-487a-be25-d16c0338ba34)"
                  value={partnerId}
                  onChange={(e) => setPartnerId(e.target.value)}
                  className="font-mono text-sm"
                />
                <p className="text-xs text-muted-foreground mt-2">
                  Copy the ID from the partner contact card in the admin dashboard
                </p>
              </div>

              <Button
                onClick={handleApprove}
                disabled={loading || !partnerId.trim()}
                className="w-full bg-teal hover:bg-teal/90"
                data-testid="button-emergency-approve"
              >
                <CheckCircle className="w-4 h-4 mr-2" />
                {loading ? "Approving..." : "Approve Partner"}
              </Button>
            </div>

            <div className="bg-muted rounded-lg p-4 space-y-2">
              <h3 className="font-semibold text-sm">How to get Partner ID:</h3>
              <ol className="text-xs text-muted-foreground space-y-1 list-decimal list-inside">
                <li>Open browser DevTools (F12)</li>
                <li>Go to the admin dashboard</li>
                <li>Right-click the "Approve" button for the partner</li>
                <li>Click "Inspect Element"</li>
                <li>Look for the partner ID in the data attributes or parent element</li>
              </ol>
            </div>
          </div>
        </Card>

        <div className="mt-6 p-4 bg-muted rounded-lg">
          <h3 className="font-semibold text-sm mb-2">Alternative: Browser Console Method</h3>
          <p className="text-xs text-muted-foreground mb-2">
            Open browser console (F12) and paste this command:
          </p>
          <code className="block bg-background p-3 rounded text-xs font-mono overflow-x-auto">
            fetch('/api/admin/partners/PARTNER_ID_HERE/approve-emergency?token=ADMIN_BYPASS_2024',
            {'{'} method: 'POST' {'}'}).then(r =&gt; r.json()).then(console.log)
          </code>
          <p className="text-xs text-muted-foreground mt-2">
            Replace PARTNER_ID_HERE with the actual partner ID
          </p>
        </div>
      </div>
    </div>
  );
}
