import { Sparkles } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

const tools = [
  {
    desc: 'Keyword + DSL search over the metadata index.',
    name: 'search_metadata',
  },
  { desc: 'Vector embedding semantic search.', name: 'semantic_search' },
  { desc: 'Upstream / downstream traversal.', name: 'get_entity_lineage' },
  {
    desc: 'Investigate a data quality incident.',
    name: 'root_cause_analysis',
  },
];

export function AgentsPage() {
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Agents</h1>
        <p className="text-muted-foreground text-sm">
          Connect Claude, Cursor or any MCP-compatible agent to your metadata
          graph.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="size-4" />
            MCP server
          </CardTitle>
          <CardDescription>
            12 tools exposed: search, lineage, glossary, data quality, RCA.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="bg-muted/30 flex items-center justify-between gap-2 rounded-md border px-3 py-2 font-mono text-xs">
            <span className="truncate">https://datalore.local/mcp</span>
            <Button className="h-7" size="sm" variant="ghost">
              Copy
            </Button>
          </div>
          <div className="flex gap-2">
            <Button size="sm">Generate token</Button>
            <Button size="sm" variant="outline">
              View docs
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {tools.map((tool) => (
          <Card key={tool.name}>
            <CardContent className="flex flex-col gap-1">
              <code className="text-sm font-medium">{tool.name}</code>
              <p className="text-muted-foreground text-xs">{tool.desc}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
