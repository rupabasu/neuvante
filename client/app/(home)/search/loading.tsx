import { Loader2 } from "lucide-react";

export default function SearchLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <Loader2 className="animate-spin text-primary size-8" />
    </div>
  );
}
