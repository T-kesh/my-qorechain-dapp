"use client";

import React from "react";
import {
  ShieldAlert,
  Terminal,
  History,
  BookOpen,
  Settings,
  PlusCircle,
  Cpu,
  Layers,
  ChevronRight,
} from "lucide-react";
import { ActiveNav } from "../types";

interface SidebarProps {
  activeNav: ActiveNav;
  onSelectNav: (nav: ActiveNav) => void;
  auditCount: number;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activeNav,
  onSelectNav,
  auditCount,
  isOpenMobile,
  onCloseMobile,
}: SidebarProps) {
  const navItems = [
    {
      id: "workspace" as ActiveNav,
      label: "Audit Workspace",
      icon: Terminal,
      badge: null,
    },
    {
      id: "history" as ActiveNav,
      label: "Audit History",
      icon: History,
      badge: auditCount > 0 ? String(auditCount) : null,
    },
    {
      id: "rules" as ActiveNav,
      label: "Detection Rules",
      icon: ShieldAlert,
      badge: "17",
    },
    {
      id: "docs" as ActiveNav,
      label: "PQC Standards",
      icon: BookOpen,
      badge: "NIST",
    },
    {
      id: "settings" as ActiveNav,
      label: "Engine Settings",
      icon: Settings,
      badge: null,
    },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-charcoal-900 border-r border-charcoal-800 flex flex-col transition-transform duration-200 ease-in-out lg:translate-x-0 ${
          isOpenMobile ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand Header */}
        <div className="h-14 px-5 flex items-center justify-between border-b border-charcoal-800">
          <div className="flex items-center gap-2.5">
            {/* Geometric Lattice Icon */}
            <div className="w-7 h-7 rounded-md bg-qore-blue/15 border border-qore-blue/30 flex items-center justify-center text-qore-blue">
              <Cpu className="w-4 h-4" />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-sm tracking-tight text-white">
                  QoreScan
                </span>
                <span className="text-[10px] font-mono uppercase px-1 py-0.2 rounded bg-charcoal-800 text-zinc-400 border border-charcoal-700">
                  v1.0
                </span>
              </div>
              <span className="text-[10px] font-mono text-zinc-500 tracking-wider">
                QUANTUM AUDIT
              </span>
            </div>
          </div>
        </div>

        {/* Quick Action Button */}
        <div className="p-3 border-b border-charcoal-800/60">
          <button
            onClick={() => {
              onSelectNav("workspace");
              onCloseMobile();
            }}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 text-xs font-medium text-white bg-qore-blue hover:bg-blue-600 rounded-md transition-all shadow-sm border border-blue-400/20"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>New Security Audit</span>
          </button>
        </div>

        {/* Navigation Links */}
        <div className="flex-1 py-3 px-2 space-y-1 overflow-y-auto">
          <div className="px-3 pb-1.5 text-[10px] font-mono font-medium tracking-wider uppercase text-zinc-500">
            Platform
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeNav === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onSelectNav(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-medium transition-all group ${
                  isActive
                    ? "bg-charcoal-800 text-white border border-charcoal-700/80 shadow-xs"
                    : "text-zinc-400 hover:text-zinc-200 hover:bg-charcoal-850/60"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon
                    className={`w-4 h-4 transition-colors ${
                      isActive
                        ? "text-qore-blue"
                        : "text-zinc-500 group-hover:text-zinc-300"
                    }`}
                  />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span
                    className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                      isActive
                        ? "bg-charcoal-750 text-zinc-300"
                        : "bg-charcoal-800 text-zinc-500"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Sidebar Footer: Engine Status */}
        <div className="p-3 border-t border-charcoal-800 bg-charcoal-950/40">
          <div className="p-2.5 rounded-md bg-charcoal-850 border border-charcoal-800">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                Engine Status
              </span>
              <span className="flex items-center gap-1 text-[10px] font-mono text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Active
              </span>
            </div>
            <p className="mt-1 text-[11px] text-zinc-500 leading-tight">
              Shor&apos;s Algorithm Defense. Offline rule matching for EVM, Rust & JS.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
