// Lucide Icons Helper for clean SVG rendering
import {
  Upload,
  FolderOpen,
  Play,
  RotateCcw,
  Maximize2,
  Minimize2,
  Terminal,
  Database,
  ListTree,
  User,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Download,
  Trash2,
  Search,
  ExternalLink,
  Smartphone,
  Tablet,
  Monitor,
  Sparkles,
  Layers,
  FileCode,
  HelpCircle,
  Copy,
  Check
} from 'lucide';

const iconMap: Record<string, any> = {
  upload: Upload,
  folder: FolderOpen,
  play: Play,
  reset: RotateCcw,
  maximize: Maximize2,
  minimize: Minimize2,
  terminal: Terminal,
  database: Database,
  tree: ListTree,
  user: User,
  check: CheckCircle2,
  x: XCircle,
  alert: AlertTriangle,
  download: Download,
  trash: Trash2,
  search: Search,
  external: ExternalLink,
  mobile: Smartphone,
  tablet: Tablet,
  desktop: Monitor,
  sparkles: Sparkles,
  layers: Layers,
  file: FileCode,
  help: HelpCircle,
  copy: Copy,
  checkIcon: Check
};

export function renderIcon(name: string, className = 'w-4 h-4'): string {
  const iconNodes = iconMap[name];
  if (!iconNodes || !Array.isArray(iconNodes)) return '';

  const childrenHtml = iconNodes
    .map(([tag, attrs]: [string, any]) => {
      const attrEntries = Object.entries(attrs || {})
        .map(([k, v]) => `${k}="${v}"`)
        .join(' ');
      return `<${tag} ${attrEntries}></${tag}>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" class="${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${childrenHtml}</svg>`;
}
