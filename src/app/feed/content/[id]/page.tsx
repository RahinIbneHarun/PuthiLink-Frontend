"use client";

import { useParams } from "next/navigation";
import { ContentDetail } from "@/components/feed/ContentDetail";

export default function ContentPage() {
  const { id } = useParams<{ id: string }>();
  return <ContentDetail id={id} />;
}
