"use client"

import * as React from "react"

import { NavMain } from "@/components/nav-main"
import { NavUser } from "@/components/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { 
  LayoutDashboardIcon, 
  CameraIcon, 
  FileTextIcon,
  Captions
} from "lucide-react"
import Image from "next/image"

const data = {
  user: {
    name: "shadcn",
    email: "m@example.com",
    avatar: "/avatars/shadcn.jpg",
  },
  navMain: [
    {
      title: "Dashboard",
      url: "/dashboard",
      icon: (
        <LayoutDashboardIcon
        />
      ),
    },
    {
      title: "Transcription",
      url: "/dashboard/transcription",
      icon: (
        <FileTextIcon
        />
      ),
    },
    {
      title: "Subtitle",
      url: "/dashboard/subtitle",
      icon: (
        <Captions
        />
      ),
    },
    {
      title: "Dubbing",
      url: "/dashboard/dubbing",
      icon: (
        <CameraIcon
        />
      ),
    }
  ],
}


export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              className="data-[slot=sidebar-menu-button]:p-1.5!"
              render={<a href="/dashboard" />}
            >
              <span className="flex size-8 items-center justify-center rounded-lg bg-foreground">
                <Image
                  src="/icon.svg"
                  width={32}
                  height={32}
                  className="size-8"
                  alt=""
                />
              </span>
              <span className="text-base font-semibold tracking-tight">DubFlow</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={data.user} />
      </SidebarFooter>
    </Sidebar>
  )
}
