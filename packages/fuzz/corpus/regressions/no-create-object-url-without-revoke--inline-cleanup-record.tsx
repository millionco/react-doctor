// rule: no-create-object-url-without-revoke
// weakness: data-flow
import { useEffect, useState } from "react";

export function Preview({ file }: { file: File | null }) {
  const [preview, setPreview] = useState<string | null>(null);
  useEffect(() => {
    const previewUrl = file ? URL.createObjectURL(file) : null;
    setPreview(previewUrl);
    return () => URL.revokeObjectURL({ url: previewUrl }.url);
  }, [file]);
  return preview ? <img src={preview} alt="Preview" /> : null;
}
