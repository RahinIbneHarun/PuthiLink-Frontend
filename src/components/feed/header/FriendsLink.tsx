"use client";

import { usePathname } from "next/navigation";
import { FeedIcon } from "../FeedIcon";
import { HeaderIconLink } from "./HeaderIconButton";

/** Header People icon: navigates to the People directory (/feed/friends). */
export function FriendsLink() {
  const pathname = usePathname();

  return (
    <HeaderIconLink
      href="/feed/friends"
      label="People"
      active={pathname === "/feed/friends"}
    >
      <FeedIcon name="people" className="size-5" />
    </HeaderIconLink>
  );
}
