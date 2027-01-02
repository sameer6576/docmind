import { FileSpreadsheet, FileText, FileType } from 'lucide-react';

function kind(name: string) {
  const extension = name.split('.').pop()?.toLowerCase() ?? '';
  if (extension === 'pdf') return { Icon: FileText, type: 'pdf' };
  if (extension === 'docx' || extension === 'doc') return { Icon: FileType, type: 'doc' };
  if (extension === 'csv') return { Icon: FileSpreadsheet, type: 'sheet' };
  return { Icon: FileText, type: 'text' };
}

/** File type icon, coloured by extension. `tile` puts it on a tinted square. */
export function FileIcon({ name, tile }: { name: string; tile?: boolean }) {
  const { Icon, type } = kind(name);
  return tile
    ? <span className={`chip-icon ${type}`}><Icon size={18} aria-hidden /></span>
    : <Icon size={16} className={`glyph ${type}`} aria-hidden />;
}
