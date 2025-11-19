import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

interface FetchPhotoParams {
  businessName: string;
  address: string;
}

interface FetchPhotoResponse {
  success: boolean;
  photoUrl: string;
}

export function useGooglePlacesPhoto() {
  const mutation = useMutation({
    mutationFn: async ({ businessName, address }: FetchPhotoParams): Promise<FetchPhotoResponse> => {
      // apiRequest already returns parsed JSON and throws on errors
      const data = await apiRequest("POST", "/api/admin/fetch-business-photo", {
        businessName,
        address,
      }) as FetchPhotoResponse;
      
      return data;
    },
  });

  return {
    fetchPhoto: mutation.mutate,
    fetchPhotoAsync: mutation.mutateAsync,
    isLoading: mutation.isPending,
    error: mutation.error,
    data: mutation.data,
    reset: mutation.reset,
  };
}
