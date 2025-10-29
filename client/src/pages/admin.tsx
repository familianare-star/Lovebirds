import { useEffect, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Pencil, Trash2, ArrowLeft, MapPin, Lightbulb, User, Building2, Check, X } from "lucide-react";
import type { Category, ActivityWithCategory, InsertActivity, InsertCategory, SuggestionWithUser, UserWithStats, PartnerContactWithUser } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDistanceToNow } from "date-fns";
import { ObjectUploader } from "@/components/ObjectUploader";
import type { UploadResult } from "@uppy/core";

export default function Admin() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  const [activityDialogOpen, setActivityDialogOpen] = useState(false);
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<ActivityWithCategory | null>(null);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deletingActivity, setDeletingActivity] = useState<string | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<string | null>(null);
  const [deletingSuggestion, setDeletingSuggestion] = useState<string | null>(null);

  // Redirect if not authenticated or not admin
  useEffect(() => {
    if (!authLoading && (!isAuthenticated || !user?.isAdmin)) {
      toast({
        title: "Unauthorized",
        description: "You need admin access to view this page.",
        variant: "destructive",
      });
      setTimeout(() => {
        setLocation("/");
      }, 500);
    }
  }, [isAuthenticated, user, authLoading, toast, setLocation]);

  // Fetch data
  const { data: categories = [], isLoading: categoriesLoading } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  const { data: activities = [], isLoading: activitiesLoading } = useQuery<ActivityWithCategory[]>({
    queryKey: ["/api/activities"],
  });

  const { data: suggestions = [], isLoading: suggestionsLoading } = useQuery<SuggestionWithUser[]>({
    queryKey: ["/api/admin/suggestions"],
  });

  const { data: users = [], isLoading: usersLoading } = useQuery<UserWithStats[]>({
    queryKey: ["/api/admin/users"],
  });

  const { data: partnerContacts = [], isLoading: partnersLoading } = useQuery<PartnerContactWithUser[]>({
    queryKey: ["/api/admin/partners"],
  });

  // Activity form state
  const [activityForm, setActivityForm] = useState({
    title: "",
    description: "",
    categoryId: "",
    location: "",
    latitude: undefined as number | undefined,
    longitude: undefined as number | undefined,
    imageUrl: "",
    imageUrls: [] as string[],
    priceRange: "",
    timeOfDay: "",
    duration: "",
  });

  // Category form state
  const [categoryForm, setCategoryForm] = useState({
    name: "",
    description: "",
    icon: "",
  });

  // Reset activity form
  const resetActivityForm = () => {
    setActivityForm({
      title: "",
      description: "",
      categoryId: "",
      location: "",
      latitude: undefined,
      longitude: undefined,
      imageUrl: "",
      imageUrls: [],
      priceRange: "",
      timeOfDay: "",
      duration: "",
    });
    setEditingActivity(null);
  };

  // Reset category form
  const resetCategoryForm = () => {
    setCategoryForm({
      name: "",
      description: "",
      icon: "",
    });
    setEditingCategory(null);
  };

  // Activity mutations
  const createActivityMutation = useMutation({
    mutationFn: async (data: InsertActivity) => {
      await apiRequest("POST", "/api/admin/activities", data);
    },
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: ["/api/activities"] });
      toast({ title: "Success", description: "Activity created successfully" });
      setActivityDialogOpen(false);
      resetActivityForm();
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => window.location.href = "/api/login", 500);
        return;
      }
      toast({ title: "Error", description: "Failed to create activity", variant: "destructive" });
    },
  });

  const updateActivityMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: InsertActivity }) => {
      await apiRequest("PATCH", `/api/admin/activities/${id}`, data);
    },
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: ["/api/activities"] });
      toast({ title: "Success", description: "Activity updated successfully" });
      setActivityDialogOpen(false);
      resetActivityForm();
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => window.location.href = "/api/login", 500);
        return;
      }
      toast({ title: "Error", description: "Failed to update activity", variant: "destructive" });
    },
  });

  const deleteActivityMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/admin/activities/${id}`);
    },
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: ["/api/activities"] });
      toast({ title: "Success", description: "Activity deleted successfully" });
      setDeleteDialogOpen(false);
      setDeletingActivity(null);
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => window.location.href = "/api/login", 500);
        return;
      }
      toast({ title: "Error", description: "Failed to delete activity", variant: "destructive" });
    },
  });

  // Category mutations
  const createCategoryMutation = useMutation({
    mutationFn: async (data: InsertCategory) => {
      await apiRequest("POST", "/api/admin/categories", data);
    },
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: ["/api/categories"] });
      toast({ title: "Success", description: "Category created successfully" });
      setCategoryDialogOpen(false);
      resetCategoryForm();
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => window.location.href = "/api/login", 500);
        return;
      }
      toast({ title: "Error", description: "Failed to create category", variant: "destructive" });
    },
  });

  const updateCategoryMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: InsertCategory }) => {
      await apiRequest("PATCH", `/api/admin/categories/${id}`, data);
    },
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: ["/api/categories"] });
      toast({ title: "Success", description: "Category updated successfully" });
      setCategoryDialogOpen(false);
      resetCategoryForm();
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => window.location.href = "/api/login", 500);
        return;
      }
      toast({ title: "Error", description: "Failed to update category", variant: "destructive" });
    },
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/admin/categories/${id}`);
    },
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: ["/api/categories"] });
      toast({ title: "Success", description: "Category deleted successfully" });
      setDeleteDialogOpen(false);
      setDeletingCategory(null);
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => window.location.href = "/api/login", 500);
        return;
      }
      toast({ title: "Error", description: "Failed to delete category", variant: "destructive" });
    },
  });

  // Suggestion mutations
  const updateSuggestionStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      await apiRequest("PATCH", `/api/admin/suggestions/${id}`, { status });
    },
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: ["/api/admin/suggestions"] });
      toast({ title: "Success", description: "Suggestion status updated" });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => window.location.href = "/api/login", 500);
        return;
      }
      toast({ title: "Error", description: "Failed to update suggestion", variant: "destructive" });
    },
  });

  const deleteSuggestionMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/admin/suggestions/${id}`);
    },
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: ["/api/admin/suggestions"] });
      toast({ title: "Success", description: "Suggestion deleted successfully" });
      setDeleteDialogOpen(false);
      setDeletingSuggestion(null);
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => window.location.href = "/api/login", 500);
        return;
      }
      toast({ title: "Error", description: "Failed to delete suggestion", variant: "destructive" });
    },
  });

  // Partner mutations
  const approvePartnerMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("POST", `/api/admin/partners/${id}/approve`);
    },
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: ["/api/admin/partners"] });
      toast({ title: "Success", description: "Partner approved! Business account created." });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => window.location.href = "/api/login", 500);
        return;
      }
      toast({ title: "Error", description: "Failed to approve partner", variant: "destructive" });
    },
  });

  const rejectPartnerMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("POST", `/api/admin/partners/${id}/reject`);
    },
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: ["/api/admin/partners"] });
      toast({ title: "Success", description: "Partner rejected" });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => window.location.href = "/api/login", 500);
        return;
      }
      toast({ title: "Error", description: "Failed to reject partner", variant: "destructive" });
    },
  });

  const deletePartnerMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/admin/partners/${id}`);
    },
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: ["/api/admin/partners"] });
      toast({ title: "Success", description: "Partner contact deleted" });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => window.location.href = "/api/login", 500);
        return;
      }
      toast({ title: "Error", description: "Failed to delete partner contact", variant: "destructive" });
    },
  });

  // Seed database mutation (one-time use for empty production database)
  const seedDatabaseMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/admin/seed-database");
    },
    onSuccess: async (data: any) => {
      await queryClient.refetchQueries({ queryKey: ["/api/categories"] });
      await queryClient.refetchQueries({ queryKey: ["/api/activities"] });
      toast({ 
        title: "Success!", 
        description: `Database seeded with ${data.stats.categoriesCreated} categories and ${data.stats.activitiesCreated} activities!`,
      });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => window.location.href = "/api/login", 500);
        return;
      }
      toast({ 
        title: "Error", 
        description: error.message || "Failed to seed database. It may already contain data.",
        variant: "destructive" 
      });
    },
  });

  const handleActivitySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingActivity) {
      updateActivityMutation.mutate({ id: editingActivity.id, data: activityForm });
    } else {
      createActivityMutation.mutate(activityForm);
    }
  };

  const handleCategorySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingCategory) {
      updateCategoryMutation.mutate({ id: editingCategory.id, data: categoryForm });
    } else {
      createCategoryMutation.mutate(categoryForm);
    }
  };

  const handleEditActivity = (activity: ActivityWithCategory) => {
    setEditingActivity(activity);
    setActivityForm({
      title: activity.title,
      description: activity.description,
      categoryId: activity.categoryId,
      location: activity.location,
      latitude: activity.latitude ?? undefined,
      longitude: activity.longitude ?? undefined,
      imageUrl: activity.imageUrl || "",
      imageUrls: activity.imageUrls || [],
      priceRange: activity.priceRange || "",
      timeOfDay: activity.timeOfDay || "",
      duration: activity.duration || "",
    });
    setActivityDialogOpen(true);
  };

  const handleEditCategory = (category: Category) => {
    setEditingCategory(category);
    setCategoryForm({
      name: category.name,
      description: category.description || "",
      icon: category.icon,
    });
    setCategoryDialogOpen(true);
  };

  const handleDeleteActivity = (id: string) => {
    setDeletingActivity(id);
    setDeleteDialogOpen(true);
  };

  const handleDeleteCategory = (id: string) => {
    setDeletingCategory(id);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (deletingActivity) {
      deleteActivityMutation.mutate(deletingActivity);
    } else if (deletingCategory) {
      deleteCategoryMutation.mutate(deletingCategory);
    } else if (deletingSuggestion) {
      deleteSuggestionMutation.mutate(deletingSuggestion);
    }
  };

  const handleDeleteSuggestion = (id: string) => {
    setDeletingSuggestion(id);
    setDeleteDialogOpen(true);
  };

  if (authLoading || categoriesLoading || activitiesLoading || suggestionsLoading || usersLoading) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b border-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center">
            <Skeleton className="h-6 w-32" />
          </div>
        </header>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Skeleton className="h-32 w-full mb-8" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-background sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setLocation("/")}
                data-testid="button-back-home"
              >
                <ArrowLeft className="w-4 h-4" />
              </Button>
              <span className="font-serif text-xl font-semibold">Admin Dashboard</span>
            </div>
            <Button
              variant="ghost"
              onClick={() => window.location.href = '/api/logout'}
              data-testid="button-logout"
            >
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Seed Database Alert (only shown when database is empty) */}
        {categories.length === 0 && activities.length === 0 && (
          <Card className="p-6 mb-8 border-primary/20 bg-primary/5">
            <div className="flex flex-col md:flex-row items-start md:items-center gap-4 justify-between">
              <div className="flex-1">
                <h3 className="font-serif text-lg font-semibold mb-2">Database is Empty</h3>
                <p className="text-sm text-muted-foreground mb-2">
                  Your production database doesn't have any categories or activities yet. 
                  Click the button below to populate it with sample data to get started quickly.
                </p>
                <p className="text-xs text-muted-foreground">
                  This will create 6 categories and 12 sample activities. You can edit or delete them later.
                </p>
              </div>
              <Button
                onClick={() => seedDatabaseMutation.mutate()}
                disabled={seedDatabaseMutation.isPending}
                size="lg"
                data-testid="button-seed-database"
              >
                {seedDatabaseMutation.isPending ? "Seeding..." : "🌱 Seed Database"}
              </Button>
            </div>
          </Card>
        )}

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="p-6">
            <div className="text-3xl font-bold mb-1">{activities.length}</div>
            <div className="text-sm text-muted-foreground">Total Activities</div>
          </Card>
          <Card className="p-6">
            <div className="text-3xl font-bold mb-1">{categories.length}</div>
            <div className="text-sm text-muted-foreground">Categories</div>
          </Card>
          <Card className="p-6">
            <div className="text-3xl font-bold mb-1">{suggestions.filter(s => s.status === 'pending').length}</div>
            <div className="text-sm text-muted-foreground">Pending Suggestions</div>
          </Card>
          <Card className="p-6">
            <div className="text-3xl font-bold mb-1">
              {activities.filter(a => new Date(a.createdAt!).getTime() > Date.now() - 7 * 24 * 60 * 60 * 1000).length}
            </div>
            <div className="text-sm text-muted-foreground">New This Week</div>
          </Card>
        </div>

        {/* Categories Section */}
        <div className="mb-12">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-serif text-2xl font-semibold">Categories</h2>
            <Dialog open={categoryDialogOpen} onOpenChange={(open) => {
              setCategoryDialogOpen(open);
              if (!open) resetCategoryForm();
            }}>
              <DialogTrigger asChild>
                <Button data-testid="button-add-category">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Category
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{editingCategory ? "Edit Category" : "Create Category"}</DialogTitle>
                  <DialogDescription>
                    {editingCategory ? "Update the category details" : "Add a new category for date night ideas"}
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleCategorySubmit} className="space-y-4">
                  <div>
                    <Label htmlFor="category-name">Name</Label>
                    <Input
                      id="category-name"
                      value={categoryForm.name}
                      onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                      required
                      data-testid="input-category-name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="category-description">Description</Label>
                    <Textarea
                      id="category-description"
                      value={categoryForm.description}
                      onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                      data-testid="input-category-description"
                    />
                  </div>
                  <div>
                    <Label htmlFor="category-icon">Icon Name (from lucide-react)</Label>
                    <Input
                      id="category-icon"
                      value={categoryForm.icon}
                      onChange={(e) => setCategoryForm({ ...categoryForm, icon: e.target.value })}
                      placeholder="e.g., Heart, MapPin, Sparkles"
                      required
                      data-testid="input-category-icon"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setCategoryDialogOpen(false);
                        resetCategoryForm();
                      }}
                      data-testid="button-cancel-category"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={createCategoryMutation.isPending || updateCategoryMutation.isPending}
                      data-testid="button-save-category"
                    >
                      {editingCategory ? "Update" : "Create"}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {categories.map((category) => (
              <Card key={category.id} className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <Badge variant="secondary">{category.name}</Badge>
                  <div className="flex gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => handleEditCategory(category)}
                      data-testid={`button-edit-category-${category.id}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => handleDeleteCategory(category.id)}
                      data-testid={`button-delete-category-${category.id}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
                {category.description && (
                  <p className="text-sm text-muted-foreground">{category.description}</p>
                )}
              </Card>
            ))}
          </div>
        </div>

        {/* Partner Pipeline Section */}
        <div className="mb-12">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <Building2 className="w-6 h-6" />
              <h2 className="font-serif text-2xl font-semibold">Partner Pipeline</h2>
            </div>
          </div>

          <div className="space-y-4">
            {partnerContacts.length === 0 ? (
              <Card className="p-8">
                <div className="text-center text-muted-foreground">
                  <Building2 className="w-12 h-12 mx-auto mb-2 opacity-30" />
                  <p>No partnership inquiries yet</p>
                </div>
              </Card>
            ) : (
              partnerContacts.map(contact => (
                <Card key={contact.id} className="p-6" data-testid={`partner-${contact.id}`}>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="font-serif text-lg font-medium">{contact.businessName}</h3>
                        <Badge 
                          variant={
                            contact.status === 'pending' ? 'secondary' :
                            contact.status === 'approved' ? 'default' :
                            'outline'
                          }
                          data-testid={`badge-partner-status-${contact.id}`}
                        >
                          {contact.status}
                        </Badge>
                      </div>
                      
                      <div className="space-y-2 mb-3">
                        <div className="text-sm">
                          <span className="font-medium">Contact:</span> {contact.contactName}
                        </div>
                        <div className="text-sm">
                          <span className="font-medium">Email:</span> {contact.email}
                        </div>
                        {contact.phone && (
                          <div className="text-sm">
                            <span className="font-medium">Phone:</span> {contact.phone}
                          </div>
                        )}
                        <div className="text-sm">
                          <span className="font-medium">Type:</span> {contact.businessType}
                        </div>
                        <div className="text-sm">
                          <span className="font-medium">Location:</span> {contact.location}
                        </div>
                        {contact.website && (
                          <div className="text-sm">
                            <span className="font-medium">Website:</span>{' '}
                            <a href={contact.website} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                              {contact.website}
                            </a>
                          </div>
                        )}
                      </div>
                      
                      {contact.message && (
                        <p className="text-sm text-muted-foreground mb-3 p-3 bg-muted/30 rounded-md">
                          {contact.message}
                        </p>
                      )}
                      
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        {contact.createdAt && (
                          <span>{formatDistanceToNow(new Date(contact.createdAt), { addSuffix: true })}</span>
                        )}
                        {contact.user && (
                          <>
                            <span>•</span>
                            <span>Linked to: {contact.user.firstName} {contact.user.lastName}</span>
                          </>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex flex-col gap-2">
                      {contact.status === 'pending' && (
                        <>
                          <Button
                            size="sm"
                            onClick={() => approvePartnerMutation.mutate(contact.id)}
                            disabled={approvePartnerMutation.isPending}
                            data-testid={`button-approve-partner-${contact.id}`}
                            className="bg-teal hover:bg-teal/90"
                          >
                            <Check className="w-4 h-4 mr-1" />
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => rejectPartnerMutation.mutate(contact.id)}
                            disabled={rejectPartnerMutation.isPending}
                            data-testid={`button-reject-partner-${contact.id}`}
                          >
                            <X className="w-4 h-4 mr-1" />
                            Reject
                          </Button>
                        </>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => deletePartnerMutation.mutate(contact.id)}
                        disabled={deletePartnerMutation.isPending}
                        data-testid={`button-delete-partner-${contact.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </Card>
              ))
            )}
          </div>
        </div>

        {/* User Suggestions Section */}
        <div className="mb-12">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <Lightbulb className="w-6 h-6" />
              <h2 className="font-serif text-2xl font-semibold">User Suggestions</h2>
            </div>
          </div>

          <div className="space-y-4">
            {suggestions.length === 0 ? (
              <Card className="p-8">
                <div className="text-center text-muted-foreground">
                  <Lightbulb className="w-12 h-12 mx-auto mb-2 opacity-30" />
                  <p>No user suggestions yet</p>
                </div>
              </Card>
            ) : (
              suggestions.map(suggestion => (
                <Card key={suggestion.id} className="p-6" data-testid={`suggestion-${suggestion.id}`}>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="font-serif text-lg font-medium">{suggestion.title}</h3>
                        <Badge 
                          variant={
                            suggestion.status === 'pending' ? 'secondary' :
                            suggestion.status === 'approved' ? 'default' :
                            'outline'
                          }
                          data-testid={`badge-status-${suggestion.id}`}
                        >
                          {suggestion.status}
                        </Badge>
                      </div>
                      
                      <p className="text-sm text-muted-foreground mb-3">{suggestion.description}</p>
                      
                      {suggestion.location && (
                        <div className="flex items-center gap-1 text-sm text-muted-foreground mb-2">
                          <MapPin className="w-3 h-3" />
                          {suggestion.location}
                        </div>
                      )}
                      
                      {suggestion.category && (
                        <div className="mb-2">
                          <Badge variant="outline">{suggestion.category}</Badge>
                        </div>
                      )}
                      
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <User className="w-3 h-3" />
                        <span>{suggestion.user.firstName} {suggestion.user.lastName}</span>
                        {suggestion.createdAt && (
                          <>
                            <span>•</span>
                            <span>{formatDistanceToNow(new Date(suggestion.createdAt), { addSuffix: true })}</span>
                          </>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex flex-col gap-2">
                      <Select
                        value={suggestion.status}
                        onValueChange={(value) => updateSuggestionStatusMutation.mutate({ id: suggestion.id, status: value })}
                      >
                        <SelectTrigger className="w-32" data-testid={`select-status-${suggestion.id}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="approved">Approved</SelectItem>
                          <SelectItem value="rejected">Rejected</SelectItem>
                        </SelectContent>
                      </Select>
                      
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDeleteSuggestion(suggestion.id)}
                        data-testid={`button-delete-suggestion-${suggestion.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </Card>
              ))
            )}
          </div>
        </div>

        {/* Activities Section */}
        <div>
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-serif text-2xl font-semibold">Activities</h2>
            <Dialog open={activityDialogOpen} onOpenChange={(open) => {
              setActivityDialogOpen(open);
              if (!open) resetActivityForm();
            }}>
              <DialogTrigger asChild>
                <Button data-testid="button-add-activity">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Activity
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>{editingActivity ? "Edit Activity" : "Create Activity"}</DialogTitle>
                  <DialogDescription>
                    {editingActivity ? "Update the activity details" : "Add a new date night idea"}
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleActivitySubmit} className="space-y-4">
                  <div>
                    <Label htmlFor="activity-title">Title</Label>
                    <Input
                      id="activity-title"
                      value={activityForm.title}
                      onChange={(e) => setActivityForm({ ...activityForm, title: e.target.value })}
                      required
                      data-testid="input-activity-title"
                    />
                  </div>
                  <div>
                    <Label htmlFor="activity-description">Description</Label>
                    <Textarea
                      id="activity-description"
                      value={activityForm.description}
                      onChange={(e) => setActivityForm({ ...activityForm, description: e.target.value })}
                      rows={4}
                      required
                      data-testid="input-activity-description"
                    />
                  </div>
                  <div>
                    <Label htmlFor="activity-category">Category</Label>
                    <Select
                      value={activityForm.categoryId}
                      onValueChange={(value) => setActivityForm({ ...activityForm, categoryId: value })}
                      required
                    >
                      <SelectTrigger id="activity-category" data-testid="select-activity-category">
                        <SelectValue placeholder="Select a category" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((category) => (
                          <SelectItem key={category.id} value={category.id}>
                            {category.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="activity-location">Location</Label>
                    <Input
                      id="activity-location"
                      value={activityForm.location}
                      onChange={(e) => setActivityForm({ ...activityForm, location: e.target.value })}
                      required
                      data-testid="input-activity-location"
                      placeholder="e.g., Downtown Seattle, WA"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="activity-latitude">Latitude (Optional)</Label>
                      <Input
                        id="activity-latitude"
                        type="number"
                        step="any"
                        value={activityForm.latitude ?? ""}
                        onChange={(e) => setActivityForm({ 
                          ...activityForm, 
                          latitude: e.target.value ? parseFloat(e.target.value) : undefined 
                        })}
                        data-testid="input-activity-latitude"
                        placeholder="e.g., 47.6062"
                      />
                    </div>
                    <div>
                      <Label htmlFor="activity-longitude">Longitude (Optional)</Label>
                      <Input
                        id="activity-longitude"
                        type="number"
                        step="any"
                        value={activityForm.longitude ?? ""}
                        onChange={(e) => setActivityForm({ 
                          ...activityForm, 
                          longitude: e.target.value ? parseFloat(e.target.value) : undefined 
                        })}
                        data-testid="input-activity-longitude"
                        placeholder="e.g., -122.3321"
                      />
                    </div>
                  </div>
                  <div>
                    <Label>Images (up to 7)</Label>
                    <div className="space-y-3">
                      {activityForm.imageUrls.length > 0 && (
                        <div className="grid grid-cols-2 gap-3">
                          {activityForm.imageUrls.map((url, index) => (
                            <div key={index} className="relative h-32 border border-border rounded-md overflow-hidden bg-muted">
                              <img 
                                src={url} 
                                alt={`Activity image ${index + 1}`} 
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  const target = e.target as HTMLImageElement;
                                  target.style.display = 'none';
                                }}
                              />
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="absolute top-1 right-1 bg-background/80 hover:bg-background h-6 w-6 p-0"
                                onClick={() => {
                                  const newImages = activityForm.imageUrls.filter((_, i) => i !== index);
                                  setActivityForm({ ...activityForm, imageUrls: newImages });
                                }}
                              >
                                <Trash2 className="w-3 h-3" />
                              </Button>
                              <div className="absolute bottom-1 left-1 bg-background/80 px-1.5 py-0.5 rounded text-xs">
                                {index + 1}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                      {activityForm.imageUrls.length < 7 && (
                        <ObjectUploader
                          maxNumberOfFiles={7 - activityForm.imageUrls.length}
                          maxFileSize={10485760}
                          onGetUploadParameters={async () => {
                            const response = await fetch('/api/objects/upload', {
                              method: 'POST',
                              credentials: 'include',
                            });
                            if (!response.ok) {
                              throw new Error('Failed to get upload URL');
                            }
                            const { uploadURL } = await response.json();
                            return {
                              method: 'PUT' as const,
                              url: uploadURL,
                            };
                          }}
                          onComplete={async (result: UploadResult<Record<string, unknown>, Record<string, unknown>>) => {
                            const uploadedFiles = result.successful || [];
                            const newImagePaths: string[] = [];
                            
                            for (const file of uploadedFiles) {
                              const response = await fetch('/api/activity-images', {
                                method: 'PUT',
                                headers: { 'Content-Type': 'application/json' },
                                credentials: 'include',
                                body: JSON.stringify({ imageURL: file.uploadURL }),
                              });
                              if (response.ok) {
                                const { objectPath } = await response.json();
                                newImagePaths.push(objectPath);
                              }
                            }
                            
                            if (newImagePaths.length > 0) {
                              setActivityForm({ 
                                ...activityForm, 
                                imageUrls: [...activityForm.imageUrls, ...newImagePaths].slice(0, 7)
                              });
                              toast({ 
                                title: "Success", 
                                description: `${newImagePaths.length} image(s) uploaded successfully` 
                              });
                            }
                          }}
                          buttonVariant="outline"
                          buttonSize="sm"
                        >
                          <div className="flex items-center gap-2">
                            <span>
                              {activityForm.imageUrls.length === 0 
                                ? 'Upload Images' 
                                : `Add More (${activityForm.imageUrls.length}/7)`}
                            </span>
                          </div>
                        </ObjectUploader>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="activity-price">Price Range</Label>
                      <Select
                        value={activityForm.priceRange}
                        onValueChange={(value) => setActivityForm({ ...activityForm, priceRange: value })}
                      >
                        <SelectTrigger id="activity-price" data-testid="select-activity-price">
                          <SelectValue placeholder="Select price" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="free">Free</SelectItem>
                          <SelectItem value="budget">Budget</SelectItem>
                          <SelectItem value="moderate">Moderate</SelectItem>
                          <SelectItem value="expensive">Expensive</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="activity-time">Time of Day</Label>
                      <Select
                        value={activityForm.timeOfDay}
                        onValueChange={(value) => setActivityForm({ ...activityForm, timeOfDay: value })}
                      >
                        <SelectTrigger id="activity-time" data-testid="select-activity-time">
                          <SelectValue placeholder="Select time" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="morning">Morning</SelectItem>
                          <SelectItem value="afternoon">Afternoon</SelectItem>
                          <SelectItem value="evening">Evening</SelectItem>
                          <SelectItem value="night">Night</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="activity-duration">Duration</Label>
                      <Select
                        value={activityForm.duration}
                        onValueChange={(value) => setActivityForm({ ...activityForm, duration: value })}
                      >
                        <SelectTrigger id="activity-duration" data-testid="select-activity-duration">
                          <SelectValue placeholder="Select duration" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="quick">Quick (1-2 hours)</SelectItem>
                          <SelectItem value="half-day">Half Day (3-5 hours)</SelectItem>
                          <SelectItem value="full-day">Full Day (6+ hours)</SelectItem>
                          <SelectItem value="multi-day">Multi-Day</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setActivityDialogOpen(false);
                        resetActivityForm();
                      }}
                      data-testid="button-cancel-activity"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={createActivityMutation.isPending || updateActivityMutation.isPending}
                      data-testid="button-save-activity"
                    >
                      {editingActivity ? "Update" : "Create"}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="space-y-4">
            {activities.map((activity) => (
              <Card key={activity.id} className="p-4">
                <div className="flex gap-4">
                  <div className="w-24 h-24 rounded-md overflow-hidden bg-muted flex-shrink-0">
                    {activity.imageUrl ? (
                      <img
                        src={activity.imageUrl}
                        alt={activity.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/10 to-accent/10">
                        <MapPin className="w-6 h-6 text-muted-foreground/30" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4 mb-2">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-serif text-lg font-medium mb-1 truncate">{activity.title}</h3>
                        <div className="flex items-center gap-2 mb-2">
                          <Badge variant="secondary">{activity.category.name}</Badge>
                          <span className="text-sm text-muted-foreground flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {activity.location}
                          </span>
                        </div>
                      </div>
                      <div className="flex gap-1 flex-shrink-0">
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => handleEditActivity(activity)}
                          data-testid={`button-edit-activity-${activity.id}`}
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => handleDeleteActivity(activity.id)}
                          data-testid={`button-delete-activity-${activity.id}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2">{activity.description}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* Members Section */}
        <div>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <User className="w-6 h-6" />
              <h2 className="font-serif text-2xl font-semibold">Members</h2>
            </div>
            <Badge variant="secondary" data-testid="badge-total-members">
              {users.length} Total Members
            </Badge>
          </div>

          {users.length === 0 ? (
            <Card className="p-8 text-center">
              <User className="w-12 h-12 mx-auto mb-4 text-muted-foreground/30" />
              <p className="text-muted-foreground">No members yet</p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {users.map((member) => (
                <Card key={member.id} className="p-4" data-testid={`card-member-${member.id}`}>
                  <div className="flex items-start gap-3">
                    {member.profileImageUrl ? (
                      <img
                        src={member.profileImageUrl}
                        alt={`${member.firstName} ${member.lastName}`}
                        className="w-12 h-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                        <User className="w-6 h-6 text-primary" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-medium truncate" data-testid={`text-member-name-${member.id}`}>
                          {member.firstName && member.lastName
                            ? `${member.firstName} ${member.lastName}`
                            : member.email || 'Unknown User'}
                        </h3>
                        {member.isAdmin && (
                          <Badge variant="default" className="text-xs">Admin</Badge>
                        )}
                      </div>
                      {member.email && (
                        <p className="text-sm text-muted-foreground truncate mb-2" data-testid={`text-member-email-${member.id}`}>
                          {member.email}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                        <span data-testid={`text-member-favorites-${member.id}`}>❤️ {member.favoritesCount} favorites</span>
                        <span data-testid={`text-member-reviews-${member.id}`}>⭐ {member.reviewsCount} reviews</span>
                        <span data-testid={`text-member-suggestions-${member.id}`}>💡 {member.suggestionsCount} ideas</span>
                      </div>
                      {member.createdAt && (
                        <p className="text-xs text-muted-foreground mt-2">
                          Joined {formatDistanceToNow(new Date(member.createdAt), { addSuffix: true })}
                        </p>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete this{" "}
              {deletingActivity ? "activity" : deletingCategory ? "category" : "suggestion"}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              disabled={deleteActivityMutation.isPending || deleteCategoryMutation.isPending || deleteSuggestionMutation.isPending}
              data-testid="button-confirm-delete"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
