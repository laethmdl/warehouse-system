'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronLeft, Home } from 'lucide-react';

interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
}

export function Breadcrumb({ items }: BreadcrumbProps) {
  return (
    <nav className="flex items-center gap-2 text-sm mb-6 animate-fade-in">
      <Link 
        href="/" 
        className="flex items-center gap-1 text-[#64748b] hover:text-[#1e3a5f] transition-colors"
      >
        <Home className="h-4 w-4" />
        <span>الرئيسية</span>
      </Link>
      
      {items.map((item, index) => (
        <React.Fragment key={index}>
          <ChevronLeft className="h-4 w-4 text-[#94a3b8]" />
          {item.href ? (
            <Link 
              href={item.href}
              className="text-[#64748b] hover:text-[#1e3a5f] transition-colors"
            >
              {item.label}
            </Link>
          ) : (
            <span className="text-[#1e3a5f] font-medium">{item.label}</span>
          )}
        </React.Fragment>
      ))}
    </nav>
  );
}
