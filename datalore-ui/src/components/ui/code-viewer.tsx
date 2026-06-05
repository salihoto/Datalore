import { Check, Copy } from 'lucide-react';
import { ComponentType, useState } from 'react';
import { Prism as PrismHighlighter } from 'react-syntax-highlighter';
import { oneLight } from 'react-syntax-highlighter/dist/esm/styles/prism';

// react-syntax-highlighter's typing is incompatible with React 18 Component shape.
// Cast to a generic ComponentType<any> to satisfy JSX typing without affecting behavior.
const SyntaxHighlighter = PrismHighlighter as unknown as ComponentType<{
  children?: string;
  customStyle?: Record<string, string | number>;
  language?: string;
  showLineNumbers?: boolean;
  style?: Record<string, unknown>;
  wrapLongLines?: boolean;
}>;

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface Props {
  className?: string;
  code: string;
  language?: string;
  showLineNumbers?: boolean;
}

function normalizeLanguage(lang?: string): string {
  if (!lang) return 'text';
  const l = lang.toLowerCase();
  if (l === 'plsql' || l === 'pl/sql') return 'sql';
  if (l === 'tsql' || l === 't-sql') return 'sql';

  return l;
}

export function CodeViewer({
  className,
  code,
  language,
  showLineNumbers = true,
}: Props) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      /* ignore */
    }
  };

  return (
    <div
      className={cn(
        'group bg-card relative overflow-hidden rounded-xl border',
        className
      )}
      data-testid="code-viewer">
      <div className="border-b px-4 py-2 flex items-center justify-between">
        <span className="text-muted-foreground text-[10px] font-semibold uppercase tracking-wider">
          {language ?? 'Code'}
        </span>
        <Button
          className="text-muted-foreground hover:text-foreground size-7"
          onClick={handleCopy}
          size="icon"
          title="Copy code"
          variant="ghost">
          {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
        </Button>
      </div>
      <SyntaxHighlighter
        customStyle={{
          background: 'transparent',
          fontSize: '12.5px',
          margin: 0,
          padding: '12px 16px',
        }}
        language={normalizeLanguage(language)}
        showLineNumbers={showLineNumbers}
        style={oneLight}
        wrapLongLines>
        {code}
      </SyntaxHighlighter>
    </div>
  );
}
