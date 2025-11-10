import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertGiftSchema, type Gift } from "@shared/schema";
import { z } from "zod";
import { Plus, Pencil, Trash2, ExternalLink, Upload, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const formSchema = insertGiftSchema.extend({
  price: z.number().optional().nullable(),
}).transform((data) => ({
  ...data,
  price: data.price ? Math.round(data.price * 100) : null,
}));

type FormValues = z.infer<typeof formSchema>;

export default function AdminGifts() {
  const [editingGift, setEditingGift] = useState<Gift | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string>("");
  const [isUploading, setIsUploading] = useState(false);
  const { toast } = useToast();

  const { data: gifts = [], isLoading, error } = useQuery<Gift[]>({
    queryKey: ['/api/admin/gifts'],
  });

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      description: "",
      price: null,
      imageUrl: "",
      affiliateLink: "",
      category: "",
      featured: false,
      isActive: true,
    },
  });

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid file",
        description: "Please upload an image file",
        variant: "destructive",
      });
      return;
    }

    setIsUploading(true);

    try {
      const response = await apiRequest("POST", "/api/upload/gift-image", {});
      const { uploadURL } = await response.json() as { uploadURL: string };

      const uploadResponse = await fetch(uploadURL, {
        method: "PUT",
        body: file,
        headers: {
          "Content-Type": file.type,
        },
      });

      if (!uploadResponse.ok) {
        throw new Error("Failed to upload image");
      }

      const imageURL = uploadResponse.url.split("?")[0];

      setUploadedImageUrl(imageURL);
      form.setValue('imageUrl', imageURL);
      toast({ title: "Image uploaded successfully" });
    } catch (error) {
      toast({
        title: "Upload failed",
        description: "Failed to upload image. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveImage = () => {
    setUploadedImageUrl("");
    form.setValue('imageUrl', "");
  };

  const createMutation = useMutation({
    mutationFn: async (data: FormValues) => {
      const res = await fetch('/api/admin/gifts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to create gift');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/gifts'] });
      toast({ title: "Gift created successfully" });
      setDialogOpen(false);
      form.reset();
    },
    onError: () => {
      toast({ title: "Failed to create gift", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: FormValues }) => {
      const res = await fetch(`/api/admin/gifts/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to update gift');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/gifts'] });
      toast({ title: "Gift updated successfully" });
      setDialogOpen(false);
      setEditingGift(null);
      form.reset();
    },
    onError: () => {
      toast({ title: "Failed to update gift", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/admin/gifts/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Failed to delete gift');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/gifts'] });
      toast({ title: "Gift deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete gift", variant: "destructive" });
    },
  });

  const onSubmit = (data: FormValues) => {
    if (editingGift) {
      updateMutation.mutate({ id: editingGift.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (gift: Gift) => {
    setEditingGift(gift);
    setUploadedImageUrl(gift.imageUrl || "");
    form.reset({
      name: gift.name,
      description: gift.description,
      price: gift.price ? gift.price / 100 : null,
      imageUrl: gift.imageUrl || "",
      affiliateLink: gift.affiliateLink || "",
      category: gift.category,
      featured: gift.featured,
      isActive: gift.isActive,
    });
    setDialogOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this gift?")) {
      deleteMutation.mutate(id);
    }
  };

  const handleDialogClose = () => {
    setDialogOpen(false);
    setEditingGift(null);
    setUploadedImageUrl("");
    form.reset();
  };

  if (isLoading) {
    return <div className="p-8">Loading...</div>;
  }

  if (error) {
    return (
      <div className="container mx-auto p-6 max-w-6xl">
        <Card className="p-8">
          <CardContent className="text-center">
            <h2 className="text-xl font-semibold mb-2 text-destructive">Access Denied</h2>
            <p className="text-muted-foreground">
              You need admin permissions to access the gift shop management page.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">Gift Shop Management</h1>
          <p className="text-muted-foreground">Manage curated romantic gifts for members</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) {
            setEditingGift(null);
            form.reset();
          }
        }}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-gift">
              <Plus className="w-4 h-4 mr-2" />
              Add Gift
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingGift ? "Edit Gift" : "Add New Gift"}</DialogTitle>
              <DialogDescription>
                {editingGift ? "Update the gift details" : "Add a new romantic gift to the shop"}
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Gift Name</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Rose Bouquet" data-testid="input-gift-name" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea {...field} placeholder="A beautiful arrangement of red roses..." data-testid="input-gift-description" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="price"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Price (USD) - Optional</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.01"
                            value={field.value ?? ""}
                            onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : null)}
                            placeholder="49.99 (optional)"
                            data-testid="input-gift-price"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="category"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Category</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-gift-category">
                              <SelectValue placeholder="Select category" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Flowers">Flowers</SelectItem>
                            <SelectItem value="Jewelry">Jewelry</SelectItem>
                            <SelectItem value="Chocolates">Chocolates</SelectItem>
                            <SelectItem value="Perfume">Perfume</SelectItem>
                            <SelectItem value="Gifts">Gifts</SelectItem>
                            <SelectItem value="Experiences">Experiences</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="space-y-4">
                  <FormLabel>Gift Image</FormLabel>
                  
                  {uploadedImageUrl && (
                    <div className="relative inline-block">
                      <img
                        src={uploadedImageUrl}
                        alt="Gift preview"
                        className="w-32 h-32 object-cover rounded border"
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        className="absolute -top-2 -right-2 h-6 w-6"
                        onClick={handleRemoveImage}
                        data-testid="button-remove-image"
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  )}
                  
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <Input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        disabled={isUploading}
                        className="cursor-pointer"
                        data-testid="input-gift-image-file"
                      />
                      {isUploading && (
                        <p className="text-xs text-muted-foreground mt-1">Uploading...</p>
                      )}
                    </div>
                  </div>
                  
                  <div className="text-xs text-muted-foreground text-center">OR</div>
                  
                  <FormField
                    control={form.control}
                    name="imageUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Input
                            {...field}
                            value={field.value || ""}
                            placeholder="Or paste image URL (https://...)"
                            data-testid="input-gift-image-url"
                            onChange={(e) => {
                              field.onChange(e);
                              setUploadedImageUrl(e.target.value);
                            }}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="affiliateLink"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Affiliate Purchase Link (Optional)</FormLabel>
                      <FormControl>
                        <Input {...field} value={field.value || ""} placeholder="https://amazon.com/..." data-testid="input-gift-affiliate" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex gap-4">
                  <FormField
                    control={form.control}
                    name="featured"
                    render={({ field }) => (
                      <FormItem className="flex items-center gap-2">
                        <FormLabel>Featured</FormLabel>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            data-testid="switch-gift-featured"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="isActive"
                    render={({ field }) => (
                      <FormItem className="flex items-center gap-2">
                        <FormLabel>Active</FormLabel>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            data-testid="switch-gift-active"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={handleDialogClose}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending} data-testid="button-submit-gift">
                    {editingGift ? "Update" : "Create"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4">
        {gifts.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center text-muted-foreground">
              No gifts added yet. Click "Add Gift" to create one.
            </CardContent>
          </Card>
        ) : (
          gifts.map((gift) => (
            <Card key={gift.id} data-testid={`card-gift-${gift.id}`}>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <CardTitle>{gift.name}</CardTitle>
                      {gift.featured && (
                        <span className="text-xs bg-primary text-primary-foreground px-2 py-1 rounded">Featured</span>
                      )}
                      {!gift.isActive && (
                        <span className="text-xs bg-muted text-muted-foreground px-2 py-1 rounded">Inactive</span>
                      )}
                    </div>
                    <CardDescription>
                      {gift.category}
                      {gift.price && ` • $${(gift.price / 100).toFixed(2)}`}
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="ghost" size="icon" onClick={() => handleEdit(gift)} data-testid={`button-edit-gift-${gift.id}`}>
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(gift.id)} data-testid={`button-delete-gift-${gift.id}`}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">{gift.description}</p>
                {gift.imageUrl && (
                  <img src={gift.imageUrl} alt={gift.name} className="w-32 h-32 object-cover rounded mb-4" />
                )}
                {gift.affiliateLink ? (
                  <Button asChild variant="outline" className="w-full" data-testid={`button-purchase-gift-${gift.id}`}>
                    <a href={gift.affiliateLink} target="_blank" rel="noopener noreferrer">
                      Purchase Gift <ExternalLink className="w-4 h-4 ml-2" />
                    </a>
                  </Button>
                ) : (
                  <Button variant="outline" className="w-full" disabled>
                    No Purchase Link
                  </Button>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
