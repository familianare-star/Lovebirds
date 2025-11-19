import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, CheckCircle2, Database, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface SchemaCheckResult {
  success: boolean;
  columnInfo: {
    column_name: string;
    data_type: string;
    character_maximum_length: number | null;
    is_nullable: string;
  } | null;
  expectedType: string;
  needsMigration: boolean;
}

export function DatabaseDiagnostic() {
  const { toast } = useToast();
  const [showDetails, setShowDetails] = useState(false);

  const { data: schemaCheck, isLoading, refetch } = useQuery<SchemaCheckResult>({
    queryKey: ["/api/admin/database/schema-check"],
    enabled: showDetails,
  });

  const fixMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/admin/database/fix-image-url-column", {});
    },
    onSuccess: (data: any) => {
      if (data.alreadyFixed) {
        toast({
          title: "Already Fixed",
          description: "The database schema is already up to date",
        });
      } else {
        toast({
          title: "Success!",
          description: "Database schema updated successfully. Google Photos should now work!",
        });
      }
      refetch();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: `Failed to fix database: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  if (!showDetails) {
    return (
      <Card className="p-4 bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Database className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <div>
              <h3 className="font-medium text-sm">Database Diagnostics</h3>
              <p className="text-xs text-muted-foreground">
                Check and fix database schema issues
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowDetails(true)}
            data-testid="button-show-database-diagnostics"
          >
            Check Status
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-4">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Database className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h3 className="font-medium">Database Schema Status</h3>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowDetails(false)}
            data-testid="button-hide-database-diagnostics"
          >
            Hide
          </Button>
        </div>

        {isLoading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Checking database schema...</span>
          </div>
        ) : schemaCheck ? (
          <div className="space-y-3">
            <div className="flex items-start gap-2">
              {schemaCheck.needsMigration ? (
                <AlertCircle className="w-5 h-5 text-orange-500 mt-0.5 flex-shrink-0" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" />
              )}
              <div className="flex-1">
                <p className="text-sm font-medium">
                  {schemaCheck.needsMigration
                    ? "Migration Needed"
                    : "Schema Up to Date"}
                </p>
                <p className="text-xs text-muted-foreground">
                  Column: {schemaCheck.columnInfo?.column_name || "unknown"}
                </p>
                <div className="flex items-center gap-2 mt-2">
                  <Badge variant={schemaCheck.needsMigration ? "destructive" : "default"}>
                    Current: {schemaCheck.columnInfo?.data_type || "unknown"}
                    {schemaCheck.columnInfo?.character_maximum_length && 
                      `(${schemaCheck.columnInfo.character_maximum_length})`}
                  </Badge>
                  <span className="text-xs text-muted-foreground">→</span>
                  <Badge variant="outline">Expected: {schemaCheck.expectedType}</Badge>
                </div>
              </div>
            </div>

            {schemaCheck.needsMigration && (
              <div className="pt-3 border-t">
                <p className="text-xs text-muted-foreground mb-3">
                  The image_url column needs to be upgraded to TEXT to support long Google Places photo URLs.
                  Click below to fix it automatically.
                </p>
                <Button
                  onClick={() => fixMutation.mutate()}
                  disabled={fixMutation.isPending}
                  data-testid="button-fix-database-schema"
                  className="w-full"
                >
                  {fixMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Fixing Database...
                    </>
                  ) : (
                    <>
                      <Database className="w-4 h-4 mr-2" />
                      Fix Database Schema
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </Card>
  );
}
