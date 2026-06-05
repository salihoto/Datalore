import { FileText, Library } from 'lucide-react';

import { WidgetCard, WidgetEmptyState } from './widget-card';

export function KnowledgeCenterWidget() {
  return (
    <WidgetCard
      icon={Library}
      testId="knowledge-center-widget"
      title="Knowledge Center">
      <WidgetEmptyState
        body="Build your knowledge base by creating helpful guides, FAQs, or documentation."
        cta={{ label: 'Create Article', to: '/context-center/articles' }}
        icon={FileText}
        title="No Knowledge Articles Available"
      />
    </WidgetCard>
  );
}
