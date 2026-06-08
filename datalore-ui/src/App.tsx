import { Navigate, Route, Routes } from 'react-router-dom';

import { Shell } from '@/components/shell/shell';
import { RequireAuth } from '@/lib/auth/require-auth';
import { APICollectionDetailPage } from '@/pages/entity/api-collection/api-collection-detail-page';
import { APIEndpointDetailPage } from '@/pages/entity/api-endpoint/api-endpoint-detail-page';
import { ChartDetailPage } from '@/pages/entity/chart/chart-detail-page';
import { ContainerDetailPage } from '@/pages/entity/container/container-detail-page';
import { DataQualityPage } from '@/pages/data-quality/data-quality-page';
import { TestCaseDetailPage } from '@/pages/data-quality/test-case-detail-page';
import { TestSuiteDetailPage } from '@/pages/data-quality/test-suite-detail-page';
import { DashboardDetailPage } from '@/pages/entity/dashboard/dashboard-detail-page';
import { DatabaseDetailPage } from '@/pages/entity/database/database-detail-page';
import { DatabaseSchemaDetailPage } from '@/pages/entity/database-schema/database-schema-detail-page';
import { DataProductDetailPage } from '@/pages/entity/data-product/data-product-detail-page';
import { DomainDetailPage } from '@/pages/entity/domain/domain-detail-page';
import { DriveDirectoryDetailPage } from '@/pages/entity/drive-directory/drive-directory-detail-page';
import { DriveFileDetailPage } from '@/pages/entity/drive-file/drive-file-detail-page';
import { DriveSpreadsheetDetailPage } from '@/pages/entity/drive-spreadsheet/drive-spreadsheet-detail-page';
import { DriveWorksheetDetailPage } from '@/pages/entity/drive-worksheet/drive-worksheet-detail-page';
import { GlossaryTermDetailPage } from '@/pages/entity/glossary-term/glossary-term-detail-page';
import { LineagePage } from '@/pages/lineage/lineage-page';
import { MetricDetailPage } from '@/pages/entity/metric/metric-detail-page';
import { MLModelDetailPage } from '@/pages/entity/mlmodel/mlmodel-detail-page';
import { PipelineDetailPage } from '@/pages/entity/pipeline/pipeline-detail-page';
import { SearchIndexDetailPage } from '@/pages/entity/search-index/search-index-detail-page';
import { StoredProcedureDetailPage } from '@/pages/entity/stored-procedure/stored-procedure-detail-page';
import { TableDetailPage } from '@/pages/entity/table/table-detail-page';
import { TagDetailPage } from '@/pages/entity/tag/tag-detail-page';
import { TopicDetailPage } from '@/pages/entity/topic/topic-detail-page';
import { ExplorePage } from '@/pages/explore/explore-page';
import { ForgotPasswordPage } from '@/pages/forgot-password/forgot-password-page';
import { LoginPage } from '@/pages/login/login-page';
import { MyDataPage } from '@/pages/my-data/my-data-page';
import { PlaceholderPage } from '@/pages/placeholder';
import { RegisterPage } from '@/pages/register/register-page';

function App() {
  return (
    <Routes>
      <Route element={<LoginPage />} path="/login" />
      <Route element={<LoginPage />} path="/signin" />
      <Route element={<RegisterPage />} path="/register" />
      <Route element={<ForgotPasswordPage />} path="/forgot-password" />

      <Route
        element={
          <RequireAuth>
            <Shell />
          </RequireAuth>
        }>
        <Route element={<Navigate replace to="/my-data" />} index />

        <Route element={<MyDataPage />} path="my-data" />
        <Route element={<ExplorePage />} path="explore" />
        <Route element={<LineagePage />} path="lineage" />

        <Route element={<DataQualityPage />} path="data-quality" />
        <Route element={<DataQualityPage />} path="data-quality/:tab" />
        <Route element={<DataQualityPage />} path="data-quality/:tab/:subTab" />
        <Route element={<TestCaseDetailPage />} path="test-case/:fqn" />
        <Route element={<TestCaseDetailPage />} path="test-case/:fqn/:tab" />
        <Route element={<TestSuiteDetailPage />} path="test-suite/:fqn" />
        <Route
          element={<PlaceholderPage label="Incident Manager" />}
          path="incident-manager"
        />
        <Route
          element={<PlaceholderPage label="Alerts" />}
          path="observability/alerts"
        />
        <Route
          element={<PlaceholderPage label="Test Library" />}
          path="test-library"
        />

        <Route
          element={<PlaceholderPage label="Insights" />}
          path="data-insights"
        />

        <Route
          element={<PlaceholderPage label="Data Marketplace" />}
          path="data-marketplace"
        />
        <Route element={<PlaceholderPage label="Domains" />} path="domain" />
        <Route
          element={<PlaceholderPage label="Data Products" />}
          path="dataProduct"
        />

        <Route
          element={<PlaceholderPage label="Glossary" />}
          path="glossary"
        />
        <Route
          element={<PlaceholderPage label="Ontology Explorer" />}
          path="governance/ontology"
        />
        <Route
          element={<PlaceholderPage label="Classification" />}
          path="tags"
        />
        <Route element={<PlaceholderPage label="Metrics" />} path="metrics" />
        <Route
          element={<PlaceholderPage label="Column Bulk Operations" />}
          path="column-bulk-operations"
        />
        <Route
          element={<PlaceholderPage label="Workflows" />}
          path="workflows"
        />

        <Route
          element={<PlaceholderPage label="Context Center · Dashboard" />}
          path="context-center/dashboard"
        />
        <Route
          element={<PlaceholderPage label="Context Center · Articles" />}
          path="context-center/articles"
        />
        <Route
          element={<PlaceholderPage label="Context Center · Documents" />}
          path="context-center/documents"
        />

        <Route
          element={<PlaceholderPage label="Settings" />}
          path="settings"
        />

        <Route
          element={<PlaceholderPage label="Service" />}
          path="service/:serviceType/:fqn"
        />
        <Route element={<DatabaseDetailPage />} path="database/:fqn" />
        <Route
          element={<DatabaseSchemaDetailPage />}
          path="databaseSchema/:fqn"
        />
        <Route element={<TableDetailPage />} path="table/:fqn" />
        <Route
          element={<StoredProcedureDetailPage />}
          path="storedProcedure/:fqn"
        />
        <Route element={<DashboardDetailPage />} path="dashboard/:fqn" />
        <Route element={<ChartDetailPage />} path="chart/:fqn" />
        <Route element={<PipelineDetailPage />} path="pipeline/:fqn" />
        <Route element={<TopicDetailPage />} path="topic/:fqn" />
        <Route element={<MLModelDetailPage />} path="mlmodel/:fqn" />
        <Route element={<ContainerDetailPage />} path="container/:fqn" />
        <Route
          element={<DriveDirectoryDetailPage />}
          path="directory/:fqn"
        />
        <Route element={<DriveFileDetailPage />} path="file/:fqn" />
        <Route
          element={<DriveSpreadsheetDetailPage />}
          path="spreadsheet/:fqn"
        />
        <Route
          element={<DriveWorksheetDetailPage />}
          path="worksheet/:fqn"
        />
        <Route element={<APIEndpointDetailPage />} path="apiEndpoint/:fqn" />
        <Route
          element={<APICollectionDetailPage />}
          path="apiCollection/:fqn"
        />
        <Route
          element={<SearchIndexDetailPage />}
          path="searchIndex/:fqn"
        />
        <Route element={<DomainDetailPage />} path="domain/:fqn" />
        <Route element={<DataProductDetailPage />} path="dataProduct/:fqn" />
        <Route element={<TagDetailPage />} path="tag/:fqn" />
        <Route element={<MetricDetailPage />} path="metric/:fqn" />
        <Route
          element={<GlossaryTermDetailPage />}
          path="glossaryTerm/:fqn"
        />
      </Route>

      <Route element={<Navigate replace to="/my-data" />} path="*" />
    </Routes>
  );
}

export default App;
