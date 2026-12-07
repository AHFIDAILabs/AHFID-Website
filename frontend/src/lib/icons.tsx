import {
  Award, Briefcase, ChartColumn, Compass, Cpu, FileText, GraduationCap, Handshake, Layers, Lightbulb, Search, Users, Workflow,
  type LucideIcon,
} from 'lucide-react';

const MAP: Record<string, LucideIcon> = {
  workflow: Workflow, compass: Compass, chart: ChartColumn, search: Search, cpu: Cpu, users: Users,
  handshake: Handshake, award: Award, lightbulb: Lightbulb, briefcase: Briefcase, layers: Layers, graduation: GraduationCap,
};

export function iconFor(name?: string): LucideIcon {
  return (name && MAP[name]) || FileText;
}

/** Core values icons (by value title) — real icons, matched to the printed banner's themes. */
export const VALUE_ICONS: Record<string, LucideIcon> = {
  collaboration: Users, innovation: Lightbulb, inclusivity: Layers, excellence: Award, integrity: Handshake,
};
