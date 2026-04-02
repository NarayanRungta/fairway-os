"use client";

import { useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function WinnerProofUpload({
  winnerId,
  proofStatus,
}: {
  winnerId: string;
  proofStatus: "not_submitted" | "pending" | "approved" | "rejected";
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const fileToDataUrl = (file: File) =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ""));
      reader.onerror = () => reject(new Error("Could not read image"));
      reader.readAsDataURL(file);
    });

  if (proofStatus === "approved") {
    return <span className="text-xs font-semibold text-[#1f8f53]">Proof approved</span>;
  }

  if (proofStatus === "pending") {
    return <span className="text-xs font-semibold text-[#b76b1c]">Proof pending review</span>;
  }

  return (
    <div className="flex items-center gap-2">
      <input ref={inputRef} type="file" accept="image/*" className="hidden" />
      <Button
        size="sm"
        variant="outline"
        disabled={isPending}
        onClick={async () => {
          inputRef.current?.click();
          if (!inputRef.current) return;

          inputRef.current.onchange = () => {
            const file = inputRef.current?.files?.[0];
            if (!file) return;

            startTransition(async () => {
              const base64 = await fileToDataUrl(file);

              const response = await fetch("/api/winners", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  action: "submit-proof",
                  winnerId,
                  proofImageData: base64,
                }),
              });

              const payload = (await response.json()) as { error?: string };
              if (!response.ok) {
                toast.error(payload.error ?? "Could not submit proof");
                return;
              }

              toast.success("Proof submitted");
              router.refresh();
            });
          };
        }}
      >
        {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
        Upload proof
      </Button>
    </div>
  );
}
