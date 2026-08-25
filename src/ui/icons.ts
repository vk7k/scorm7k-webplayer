// Lucide Icons Helper for clean rendering
import {
  createElement,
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
  const icon = iconMap[name];
  if (!icon) return '';
  const svgEl = createElement(icon);
  svgEl.setAttribute('class', className);
  return svgEl.outerHTML;
}
