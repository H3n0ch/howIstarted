"use client";

import { useState } from "react";
import { SignupModal } from "../../../components/SignupModal";

export function ModalPreview({ photos }: { photos: string[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="btn-primary mt-6">
        Open the modal
      </button>
      <SignupModal open={open} onClose={() => setOpen(false)} source="preview" photos={photos} />
    </>
  );
}
