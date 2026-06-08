import { ChevronDown, Lightbulb, Plus } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import { DashboardTab } from './dashboard-tab';
import { TestCasesTab } from './test-cases-tab';
import { TestSuitesTab } from './test-suites-tab';

type DqTab = 'dashboard' | 'test-cases' | 'test-suites';

const TABS: { key: DqTab; label: string }[] = [
  { key: 'dashboard', label: 'Summary' },
  { key: 'test-cases', label: 'Test Cases' },
  { key: 'test-suites', label: 'Test Suites' },
];

function HeaderActions({ activeTab }: { activeTab: DqTab }) {
  const navigate = useNavigate();

  if (activeTab === 'test-cases') {
    return (
      <button
        className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium"
        data-testid="add-test-case-btn"
        onClick={() => navigate('/data-quality/test-cases?create=test-case')}
        type="button">
        <Plus className="size-4" /> Add Test Case
      </button>
    );
  }

  if (activeTab === 'test-suites') {
    return (
      <button
        className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium"
        data-testid="add-test-suite-btn"
        onClick={() => navigate('/data-quality/test-suites?create=bundle-suite')}
        type="button">
        <Plus className="size-4" /> Add Bundle Suite
      </button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium"
          data-testid="data-quality-add-button-menu"
          type="button">
          <Plus className="size-4" /> Add
          <ChevronDown className="size-4 opacity-80" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => navigate('/data-quality/test-cases?create=test-case')}>
          Test Case
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => navigate('/data-quality/test-suites?create=bundle-suite')}>
          Bundle Suite
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function DataQualityPage() {
  const { tab = 'dashboard', subTab } = useParams<{
    tab?: DqTab;
    subTab?: string;
  }>();
  const navigate = useNavigate();
  const activeTab: DqTab = TABS.some((t) => t.key === tab) ? (tab as DqTab) : 'dashboard';

  return (
    <div className="flex flex-col gap-5" data-testid="data-quality-page">
      <header className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1.5">
            <h1 className="text-2xl font-semibold tracking-tight">Data Quality</h1>
            <Lightbulb className="text-primary size-4" />
          </div>
          <p className="text-muted-foreground text-sm">
            Build trust in your data with quality tests and create reliable data
            products.
          </p>
        </div>
        <HeaderActions activeTab={activeTab} />
      </header>

      <Tabs
        onValueChange={(v) => navigate(`/data-quality/${v}`)}
        value={activeTab}>
        <TabsList className="bg-transparent h-auto w-full justify-start gap-5 rounded-none border-b p-0">
          {TABS.map((t) => (
            <TabsTrigger
              className="text-muted-foreground data-[state=active]:text-primary data-[state=active]:border-primary h-auto rounded-none border-0 border-b-2 border-transparent bg-transparent px-0.5 pb-2.5 font-medium shadow-none data-[state=active]:bg-transparent data-[state=active]:shadow-none"
              data-testid={`tab-${t.key}`}
              key={t.key}
              value={t.key}>
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent className="mt-4" value="dashboard">
          {activeTab === 'dashboard' ? <DashboardTab /> : null}
        </TabsContent>
        <TabsContent className="mt-4" value="test-cases">
          {activeTab === 'test-cases' ? <TestCasesTab /> : null}
        </TabsContent>
        <TabsContent className="mt-4" value="test-suites">
          {activeTab === 'test-suites' ? <TestSuitesTab subTab={subTab} /> : null}
        </TabsContent>
      </Tabs>
    </div>
  );
}
