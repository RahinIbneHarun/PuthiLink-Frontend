"use client";

import { useParams } from "next/navigation";
import { CreatorProfile } from "@/components/feed/CreatorProfile";

export default function CreatorProfilePage() {
  const { id } = useParams<{ id: string }>();
  return <CreatorProfile id={id} />;
}
