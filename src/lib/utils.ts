import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function generateId(): string {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

export function formatDate(date: string | Date): string {
  if (typeof date === 'string') {
    return new Date(date).toLocaleDateString('ar-SA');
  }
  return date.toLocaleDateString('ar-SA');
}

export function formatDateTime(date: string | Date): string {
  if (typeof date === 'string') {
    return new Date(date).toLocaleString('ar-SA');
  }
  return date.toLocaleString('ar-SA');
}

export function formatDistanceToNow(date: string | Date): string {
  const now = new Date().getTime();
  const target = typeof date === 'string' ? new Date(date).getTime() : date.getTime();
  const diff = now - target;
  
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  
  if (seconds < 60) return 'الآن';
  if (minutes < 60) return `منذ ${minutes} دقيقة`;
  if (hours < 24) return `منذ ${hours} ساعة`;
  if (days < 7) return `منذ ${days} يوم`;
  if (days < 30) return `منذ ${Math.floor(days / 7)} أسبوع`;
  return `منذ ${Math.floor(days / 30)} شهر`;
}
