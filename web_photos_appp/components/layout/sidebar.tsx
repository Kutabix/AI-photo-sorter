"use client"

import {
  Grid,
  Upload,
  FolderOpen,
  Tag,
  X,
  Sparkles,
  MapPin,
  Heart,
  Smile,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { UserMenu } from "./user-menu"

interface SidebarProps {
  open: boolean
  onToggle: () => void
}

export function Sidebar({ open, onToggle }: SidebarProps) {
  const pathname = usePathname()

  // Główne akcje
  const mainNavItems = [
    { id: "gallery", icon: Grid, label: "Gallery", href: "/" },
    { id: "upload", icon: Upload, label: "Upload", href: "/upload" },
  ]

  // Zasoby / Biblioteka
  const libraryItems = [
    { id: "collections", icon: FolderOpen, label: "Albums", href: "/albums" },
    { id: "favourite", icon: Heart, label: "Favourite", href: "/favourite" },
    { id: "locations", icon: MapPin, label: "Locations", href: "/locations" },
    { id: "faces", icon: Smile, label: "Faces", href: "/faces" },
  ]


  const NavButton = ({
    item,
    isActive,
    variant = "ghost",
  }: {
    item: { icon: any; label: string; href: string }
    isActive: boolean
    variant?: "default" | "ghost" | "secondary"
  }) => (
    <Link href={item.href}>
      <Button
        variant={isActive ? (variant === "ghost" ? "default" : variant) : "ghost"}
        className={cn(
          "w-full justify-start transition-all duration-200 rounded-lg",
          isActive 
            ? "bg-primary text-white shadow-md" 
            : "text-foreground hover:bg-muted hover:translate-x-1" // Dodalem mały efekt ruchu
        )}
      >
        <item.icon className="mr-3 h-4 w-4" />
        <span className="text-sm font-medium">{item.label}</span>
      </Button>
    </Link>
  )

  const renderContent = () => (
    <nav className="flex-1 overflow-y-auto p-4 space-y-8">
      {/* Primary navigation */}
      <div className="space-y-2">
        {mainNavItems.map((item) => (
          <NavButton
            key={item.id}
            item={item}
            isActive={pathname === item.href}
            variant="default"
          />
        ))}
      </div>

      {/* Library Section - To wypełnia lukę po wyszukiwarce */}
      <div className="space-y-3">
        <p className="px-2 text-xs font-bold uppercase text-muted-foreground tracking-widest opacity-70">
          Collection
        </p>
        <div className="space-y-1">
          {libraryItems.map((item) => (
            <NavButton
              key={item.id}
              item={item}
              isActive={pathname === item.href}
              variant="secondary"
            />
          ))}
        </div>
      </div>


    </nav>
  )

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden md:flex border-r border-border bg-card/50 backdrop-blur-xl transition-all duration-300 flex-col w-64 h-screen sticky top-0"
        )}
      >
        {/* Logo */}
        <div className="p-6 border-b border-border/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-lg shadow-primary/20">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-lg text-foreground leading-none">PhotoAI</h1>
              <span className="text-[10px] text-muted-foreground font-medium">Smart Gallery</span>
            </div>
          </div>
        </div>

        {renderContent()}

        <div className="p-4 border-t border-border/50 bg-card/30">
          <UserMenu />
        </div>
      </aside>

      {/* Mobile Sidebar */}
      <aside
        className={cn(
          "fixed left-0 top-0 z-50 h-screen w-64 border-r border-border bg-card transition-transform duration-300 flex flex-col md:hidden",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex items-center justify-between border-b border-border p-6">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <h2 className="font-bold text-foreground">PhotoAI</h2>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggle}
            className="text-foreground hover:bg-muted rounded-lg"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Reuse the same content render function but wrap links in onClick for mobile closing */}
        <div className="flex-1 overflow-y-auto" onClick={onToggle}>
            {renderContent()}
        </div>

        <div className="p-4 border-t border-border">
          <UserMenu />
        </div>
      </aside>

      {/* Mobile overlay */}
      {open && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden"
          onClick={onToggle}
          aria-hidden="true"
        />
      )}
    </>
  )
}