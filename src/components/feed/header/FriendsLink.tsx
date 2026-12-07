"use client";

import { usePathname } from "next/navigation";
import { useGetFriendListsQuery } from "@/features/social/socialApi";
import { FeedIcon } from "../FeedIcon";
import { HeaderIconLink } from "./HeaderIconButton";

/** Header friends icon: goes straight to the Friends page; badge counts pending requests. */
export function FriendsLink() {
  const pathname = usePathname();
  const { data: lists } = useGetFriendListsQuery();
  const pending = lists?.incoming.length ?? 0;

  return (
    <HeaderIconLink
      href="/feed/friends"
      label={pending ? `Friends, ${pending} pending request${pending > 1 ? "s" : ""}` : "Friends"}
      badge={pending}
      active={pathname === "/feed/friends"}
    >
      <FeedIcon name="people" className="size-5" />
    </HeaderIconLink>
  );
}
