import { api } from '@/lib/api/client';

export type TestCaseStatus = 'Success' | 'Failed' | 'Aborted' | 'Queued';

export type TestCaseResolutionStatusType =
  | 'Ack'
  | 'Assigned'
  | 'Resolved'
  | 'New';

export type IncidentTimeMetric = 'timeToResponse' | 'timeToResolution';

export interface EntityRef {
  id?: string;
  name?: string;
  displayName?: string;
  fullyQualifiedName?: string;
  type?: string;
}

export interface TagLabel {
  tagFQN: string;
  name?: string;
  displayName?: string;
}

export interface TestCaseResult {
  testCaseStatus?: TestCaseStatus;
  result?: string;
  timestamp?: number;
}

export interface TestCase {
  id: string;
  name: string;
  displayName?: string;
  fullyQualifiedName: string;
  description?: string;
  entityLink?: string;
  testDefinition?: EntityRef;
  testSuite?: EntityRef;
  testSuites?: EntityRef[];
  testCaseResult?: TestCaseResult;
  testPlatforms?: string[];
  dataQualityDimension?: string;
  incidentId?: string;
  owners?: EntityRef[];
  tags?: TagLabel[];
  columnName?: string;
  parameterValues?: { name?: string; value?: string }[];
}

export interface TestSuiteSummary {
  total?: number;
  success?: number;
  failed?: number;
  aborted?: number;
  queued?: number;
}

export interface TestSuite {
  id: string;
  name: string;
  displayName?: string;
  fullyQualifiedName: string;
  description?: string;
  basic?: boolean;
  basicEntityReference?: EntityRef;
  owners?: EntityRef[];
  summary?: TestSuiteSummary;
  testCaseResultSummary?: unknown[];
}

export interface Paging {
  total: number;
  after?: string;
  before?: string;
}

export interface PagingResponse<T> {
  data: T;
  paging: Paging;
}

export interface DataQualityReport {
  metadata: { keys: string[]; dimensions: string[]; metrics: string[] };
  data: Array<Record<string, string>>;
}

export interface DqFilters {
  ownerFqn?: string;
  tags?: string[];
  tier?: string[];
  certification?: string[];
  dataProductFqns?: string[];
  startTs?: number;
  endTs?: number;
  entityFQN?: string;
  entityType?: string;
  serviceName?: string;
  testPlatforms?: string[];
  dataQualityDimension?: string;
  testCaseStatus?: TestCaseStatus;
  testCaseType?: 'table' | 'column';
  domainFqn?: string;
}

type EsClause = Record<string, unknown>;

const TEST_SUITE_URL = '/api/v1/dataQuality/testSuites';
const TEST_CASE_URL = '/api/v1/dataQuality/testCases';

function buildMustEsFilterForTags(tags: string[], isTestCaseResult = false): EsClause {
  const path = isTestCaseResult ? 'testCase.tags' : 'tags';
  const field = isTestCaseResult ? 'testCase.tags.tagFQN' : 'tags.tagFQN';

  return {
    nested: {
      path,
      query: { bool: { should: tags.map((tag) => ({ match: { [field]: tag } })) } },
    },
  };
}

function buildMustEsFilterForOwner(ownerFqn: string, isTestCaseResult = false): EsClause {
  const path = isTestCaseResult ? 'testCase.owners' : 'owners';
  const field = isTestCaseResult ? 'testCase.owners.name' : 'owners.name';

  return { nested: { path, query: { term: { [field]: ownerFqn } } } };
}

function buildMustEsFilterForDataProducts(fqns: string[], prefix = ''): EsClause {
  const field = `${prefix}dataProducts.fullyQualifiedName`;

  return {
    bool: { should: fqns.map((fqn) => ({ term: { [field]: fqn } })), minimum_should_match: 1 },
  };
}

function buildDashboardFilters(opts: {
  filters?: DqFilters;
  unhealthy?: boolean;
  isTableApi?: boolean;
}): EsClause[] {
  const { filters, unhealthy = false, isTableApi = false } = opts;
  const must: EsClause[] = [];

  if (unhealthy) {
    must.push({ terms: { 'testCaseStatus.keyword': ['Failed', 'Aborted'] } });
  }
  if (filters?.ownerFqn) {
    must.push(buildMustEsFilterForOwner(filters.ownerFqn));
  }
  if (filters?.tags && isTableApi) {
    must.push({ bool: { should: filters.tags.map((t) => ({ term: { 'tags.tagFQN': t } })) } });
  }
  if (filters?.tier && isTableApi) {
    must.push({ bool: { should: filters.tier.map((t) => ({ term: { 'tier.tagFQN': t } })) } });
  }
  if (filters?.certification) {
    must.push({
      bool: {
        should: filters.certification.map((fqn) => ({
          term: { 'certification.tagLabel.tagFQN': fqn },
        })),
      },
    });
  }
  if ((filters?.tags || filters?.tier) && !isTableApi) {
    must.push(buildMustEsFilterForTags([...(filters?.tags ?? []), ...(filters?.tier ?? [])]));
  }
  if (filters?.dataProductFqns && filters.dataProductFqns.length > 0) {
    must.push(buildMustEsFilterForDataProducts(filters.dataProductFqns));
  }
  if (filters?.entityFQN) {
    must.push({
      term: {
        [isTableApi ? 'fullyQualifiedName.keyword' : 'originEntityFQN']: filters.entityFQN,
      },
    });
  }
  if (filters?.serviceName) {
    must.push({ term: { 'service.name.keyword': filters.serviceName } });
  }
  if (filters?.testPlatforms) {
    must.push({ terms: { testPlatforms: filters.testPlatforms } });
  }
  if (filters?.dataQualityDimension) {
    must.push({ term: { dataQualityDimension: filters.dataQualityDimension } });
  }
  if (filters?.testCaseStatus) {
    must.push({ term: { 'testCaseResult.testCaseStatus': filters.testCaseStatus } });
  }
  if (filters?.testCaseType === 'table') {
    must.push({ bool: { must_not: [{ regexp: { entityLink: '.*::columns::.*' } }] } });
  }
  if (filters?.testCaseType === 'column') {
    must.push({ regexp: { entityLink: '.*::columns::.*' } });
  }
  if (filters?.startTs && filters?.endTs && !isTableApi) {
    must.push({
      range: { 'testCaseResult.timestamp': { gte: filters.startTs, lte: filters.endTs } },
    });
  }
  must.push({ term: { deleted: false } });

  return must;
}

interface ReportParams {
  q: string;
  index: string;
  aggregationQuery: string;
  domain?: string;
}

export async function getDataQualityReport(params: ReportParams): Promise<DataQualityReport> {
  const sp = new URLSearchParams();
  sp.set('q', params.q);
  sp.set('index', params.index);
  sp.set('aggregationQuery', params.aggregationQuery);
  if (params.domain) sp.set('domain', params.domain);

  return api<DataQualityReport>(`${TEST_SUITE_URL}/dataQualityReport?${sp.toString()}`);
}

function boolMust(must: EsClause[], extra?: EsClause): string {
  return JSON.stringify({ query: { bool: { must, ...extra } } });
}

export function fetchEntityCoveredWithDQ(filters?: DqFilters, unhealthy = false) {
  return getDataQualityReport({
    q: boolMust(buildDashboardFilters({ filters, unhealthy })),
    index: 'testCase',
    aggregationQuery: 'bucketName=entityWithTests:aggType=cardinality:field=originEntityFQN',
    domain: filters?.domainFqn,
  });
}

export function fetchTotalEntityCount(filters?: DqFilters) {
  return getDataQualityReport({
    q: boolMust(buildDashboardFilters({ filters, isTableApi: true })),
    index: 'table',
    aggregationQuery: 'bucketName=count:aggType=cardinality:field=fullyQualifiedName',
    domain: filters?.domainFqn,
  });
}

export function fetchTestCaseSummary(filters?: DqFilters) {
  return getDataQualityReport({
    q: boolMust(buildDashboardFilters({ filters })),
    index: 'testCase',
    aggregationQuery: 'bucketName=status:aggType=terms:field=testCaseResult.testCaseStatus',
    domain: filters?.domainFqn,
  });
}

export function fetchTestCaseSummaryByDimension(filters?: DqFilters) {
  return getDataQualityReport({
    q: boolMust(buildDashboardFilters({ filters })),
    index: 'testCase',
    aggregationQuery:
      'bucketName=dimension:aggType=terms:field=dataQualityDimension,bucketName=status:aggType=terms:field=testCaseResult.testCaseStatus',
    domain: filters?.domainFqn,
  });
}

export function fetchTestCaseSummaryByNoDimension(filters?: DqFilters) {
  const must: EsClause[] = [];
  if (filters?.ownerFqn) must.push(buildMustEsFilterForOwner(filters.ownerFqn));
  const combinedTags = [...(filters?.tags ?? []), ...(filters?.tier ?? [])];
  if (combinedTags.length > 0) must.push(buildMustEsFilterForTags(combinedTags));
  if (filters?.dataProductFqns && filters.dataProductFqns.length > 0) {
    must.push(buildMustEsFilterForDataProducts(filters.dataProductFqns));
  }

  return getDataQualityReport({
    q: boolMust(must, { must_not: [{ exists: { field: 'dataQualityDimension' } }] }),
    index: 'testCase',
    aggregationQuery: 'bucketName=status:aggType=terms:field=testCaseResult.testCaseStatus',
    domain: filters?.domainFqn,
  });
}

function incidentMustFilters(filters?: DqFilters): EsClause[] {
  const must: EsClause[] = [];
  if (filters?.ownerFqn) must.push(buildMustEsFilterForOwner(filters.ownerFqn, true));
  const combinedTags = [...(filters?.tags ?? []), ...(filters?.tier ?? [])];
  if (combinedTags.length > 0) must.push(buildMustEsFilterForTags(combinedTags, true));
  if (filters?.dataProductFqns && filters.dataProductFqns.length > 0) {
    must.push(buildMustEsFilterForDataProducts(filters.dataProductFqns, 'testCase.'));
  }

  return must;
}

export function fetchCountOfIncidentStatusTypeByDays(
  status: TestCaseResolutionStatusType,
  filters?: DqFilters
) {
  const must: EsClause[] = [
    { term: { testCaseResolutionStatusType: status } },
    { range: { timestamp: { lte: filters?.endTs, gte: filters?.startTs } } },
    ...incidentMustFilters(filters),
  ];

  return getDataQualityReport({
    q: boolMust(must),
    index: 'testCaseResolutionStatus',
    aggregationQuery:
      'bucketName=byDay:aggType=date_histogram:field=timestamp&calendar_interval=day,bucketName=newIncidents:aggType=cardinality:field=stateId',
    domain: filters?.domainFqn,
  });
}

export function fetchIncidentTimeMetrics(type: IncidentTimeMetric, filters?: DqFilters) {
  const must: EsClause[] = [
    { range: { timestamp: { lte: filters?.endTs, gte: filters?.startTs } } },
    {
      nested: {
        path: 'metrics',
        query: { bool: { must: [{ match: { 'metrics.name.keyword': type } }] } },
      },
    },
    ...incidentMustFilters(filters),
  ];

  return getDataQualityReport({
    q: boolMust(must),
    index: 'testCaseResolutionStatus',
    aggregationQuery:
      'bucketName=byDay:aggType=date_histogram:field=timestamp&calendar_interval=day,bucketName=metrics:aggType=nested:path=metrics,bucketName=byName:aggType=terms:field=metrics.name.keyword,bucketName=avgValue:aggType=avg:field=metrics.value',
    domain: filters?.domainFqn,
  });
}

export function fetchTestCaseStatusMetricsByDays(status: TestCaseStatus, filters?: DqFilters) {
  const must: EsClause[] = [
    { term: { testCaseStatus: status } },
    { range: { timestamp: { lte: filters?.endTs, gte: filters?.startTs } } },
    ...incidentMustFilters(filters),
  ];
  if (filters?.entityFQN) {
    must.push({
      term: {
        [filters.entityType
          ? `${filters.entityType}.fullyQualifiedName.keyword`
          : 'testCase.entityFQN']: filters.entityFQN,
      },
    });
  }

  return getDataQualityReport({
    q: boolMust(must),
    index: 'testCaseResult',
    aggregationQuery:
      'bucketName=byDay:aggType=date_histogram:field=timestamp&calendar_interval=day,bucketName=newIncidents:aggType=cardinality:field=testCase.fullyQualifiedName',
    domain: filters?.domainFqn,
  });
}

export async function getTestCaseByName(
  fqn: string,
  fields = 'testCaseResult,testDefinition,testSuite,incidentId'
): Promise<TestCase> {
  return api<TestCase>(
    `${TEST_CASE_URL}/name/${encodeURIComponent(fqn)}?fields=${fields}`
  );
}

export interface TestCaseResultRow {
  timestamp?: number;
  testCaseStatus?: TestCaseStatus;
  result?: string;
}

export async function getTestCaseResults(
  fqn: string,
  startTs: number,
  endTs: number
): Promise<TestCaseResultRow[]> {
  const sp = new URLSearchParams();
  sp.set('startTs', String(startTs));
  sp.set('endTs', String(endTs));
  const res = await api<PagingResponse<TestCaseResultRow[]>>(
    `${TEST_CASE_URL}/testCaseResults/${encodeURIComponent(fqn)}?${sp.toString()}`
  );

  return res.data ?? [];
}

export async function getTestSuiteByName(
  fqn: string,
  fields = 'owners,summary,basicEntityReference'
): Promise<TestSuite> {
  return api<TestSuite>(
    `${TEST_SUITE_URL}/name/${encodeURIComponent(fqn)}?fields=${fields}`
  );
}

export interface TestCaseParameterValue {
  name?: string;
  value?: string;
}

export interface ListTestCaseParams {
  q?: string;
  offset?: number;
  limit?: number;
  fields?: string[];
  testSuiteId?: string;
  testCaseStatus?: TestCaseStatus;
  testCaseType?: 'table' | 'column';
  testPlatforms?: string[];
  dataQualityDimension?: string;
  tier?: string;
  tags?: string[];
  serviceName?: string;
  entityLink?: string;
  sortField?: string;
  sortType?: 'asc' | 'desc';
  startTimestamp?: number;
  endTimestamp?: number;
  includeAllTests?: boolean;
}

export function listTestCasesBySearch(
  params: ListTestCaseParams
): Promise<PagingResponse<TestCase[]>> {
  const sp = new URLSearchParams();
  sp.set('q', params.q ?? '');
  sp.set('limit', String(params.limit ?? 10));
  sp.set('offset', String(params.offset ?? 0));
  if (params.fields?.length) sp.set('fields', params.fields.join(','));
  if (params.testSuiteId) sp.set('testSuiteId', params.testSuiteId);
  if (params.includeAllTests) sp.set('includeAllTests', 'true');
  if (params.testCaseStatus) sp.set('testCaseStatus', params.testCaseStatus);
  if (params.testCaseType) sp.set('testCaseType', params.testCaseType);
  if (params.testPlatforms?.length) sp.set('testPlatforms', params.testPlatforms.join(','));
  if (params.dataQualityDimension) sp.set('dataQualityDimension', params.dataQualityDimension);
  if (params.tier) sp.set('tier', params.tier);
  if (params.tags?.length) sp.set('tags', params.tags.join(','));
  if (params.serviceName) sp.set('serviceName', params.serviceName);
  if (params.entityLink) sp.set('entityLink', params.entityLink);
  if (params.sortField) sp.set('sortField', params.sortField);
  if (params.sortType) sp.set('sortType', params.sortType);
  if (params.startTimestamp) sp.set('startTimestamp', String(params.startTimestamp));
  if (params.endTimestamp) sp.set('endTimestamp', String(params.endTimestamp));

  return api<PagingResponse<TestCase[]>>(`${TEST_CASE_URL}/search/list?${sp.toString()}`);
}

export interface ListTestSuiteParams {
  q?: string;
  owner?: string;
  offset?: number;
  limit?: number;
  fields?: string[];
  testSuiteType?: 'basic' | 'logical';
  includeEmptyTestSuites?: boolean;
  sortField?: string;
  sortType?: 'asc' | 'desc';
}

export function listTestSuitesBySearch(
  params: ListTestSuiteParams
): Promise<PagingResponse<TestSuite[]>> {
  const sp = new URLSearchParams();
  if (params.q) sp.set('q', params.q);
  if (params.owner) sp.set('owner', params.owner);
  sp.set('limit', String(params.limit ?? 10));
  sp.set('offset', String(params.offset ?? 0));
  if (params.fields?.length) sp.set('fields', params.fields.join(','));
  if (params.testSuiteType) sp.set('testSuiteType', params.testSuiteType);
  sp.set('includeEmptyTestSuites', String(params.includeEmptyTestSuites ?? false));
  sp.set('sortField', params.sortField ?? 'lastResultTimestamp');
  sp.set('sortType', params.sortType ?? 'desc');

  return api<PagingResponse<TestSuite[]>>(`${TEST_SUITE_URL}/search/list?${sp.toString()}`);
}

function valueKey(report: DataQualityReport): string {
  return report.metadata.metrics[0] ?? 'document_count';
}

export function reportToMap(report: DataQualityReport, key: string): Record<string, number> {
  const vk = valueKey(report);
  const out: Record<string, number> = {};
  for (const row of report.data) {
    const k = row[key];
    if (k !== undefined) out[k] = (out[k] ?? 0) + Number(row[vk] ?? 0);
  }

  return out;
}

export function reportSingleValue(report: DataQualityReport): number {
  return Number(report.data[0]?.[valueKey(report)] ?? 0);
}

export interface TrendPoint {
  timestamp: number;
  value: number;
}

export function reportToTrend(report: DataQualityReport): TrendPoint[] {
  const tsKey = report.metadata.dimensions[0] ?? 'timestamp';
  const vk = valueKey(report);

  return report.data
    .map((row) => ({
      timestamp: Number(row[tsKey] ?? 0),
      value: Number(row[vk] ?? 0),
    }))
    .sort((a, b) => a.timestamp - b.timestamp);
}

export interface TestSummary {
  total: number;
  success: number;
  failed: number;
  aborted: number;
  healthy: number;
  totalDQEntities: number;
  totalEntityCount: number;
}

export async function fetchTestCaseSummaryPanel(filters?: DqFilters): Promise<TestSummary> {
  const [summaryR, coveredR, unhealthyR, totalR] = await Promise.all([
    fetchTestCaseSummary(filters),
    fetchEntityCoveredWithDQ(filters),
    fetchEntityCoveredWithDQ(filters, true),
    fetchTotalEntityCount(filters),
  ]);
  const status = reportToMap(summaryR, 'testCaseResult.testCaseStatus');
  const success = status.success ?? status.Success ?? 0;
  const failed = status.failed ?? status.Failed ?? 0;
  const aborted = status.aborted ?? status.Aborted ?? 0;
  const totalDQEntities = reportSingleValue(coveredR);
  const unhealthy = reportSingleValue(unhealthyR);

  return {
    total: success + failed + aborted,
    success,
    failed,
    aborted,
    healthy: Math.max(totalDQEntities - unhealthy, 0),
    totalDQEntities,
    totalEntityCount: reportSingleValue(totalR),
  };
}

export interface IncidentResolutionStatus {
  id?: string;
  testCaseResolutionStatusType?: TestCaseResolutionStatusType;
  testCaseReference?: EntityRef;
  severity?: string;
  stateId?: string;
}

export async function getIncidentByStateId(
  stateId: string
): Promise<IncidentResolutionStatus[]> {
  const res = await api<PagingResponse<IncidentResolutionStatus[]>>(
    `/api/v1/dataQuality/testCases/testCaseIncidentStatus/stateId/${encodeURIComponent(stateId)}`
  );

  return res.data ?? [];
}

export async function deleteTestCaseById(id: string, hardDelete = true): Promise<void> {
  await api(`${TEST_CASE_URL}/${id}?hardDelete=${hardDelete}&recursive=false`, {
    method: 'DELETE',
  });
}

export async function addTestCasesToBundle(
  testSuiteId: string,
  testCaseIds: string[]
): Promise<TestSuite> {
  return api<TestSuite>(`${TEST_CASE_URL}/logicalTestCases/bulk`, {
    method: 'POST',
    body: { testSuiteId, mode: 'IDS', selection: { ids: testCaseIds } },
  });
}

export interface TestDefinitionParam {
  name: string;
  displayName?: string;
  dataType?: string;
  required?: boolean;
}

export interface TestDefinition {
  id: string;
  name: string;
  displayName?: string;
  fullyQualifiedName: string;
  description?: string;
  parameterDefinition?: TestDefinitionParam[];
}

export async function listTestDefinitions(
  search = ''
): Promise<TestDefinition[]> {
  const sp = new URLSearchParams();
  sp.set('limit', '50');
  sp.set('entityType', 'TABLE');
  sp.set('testPlatform', 'OpenMetadata');
  if (search) sp.set('q', search);
  const res = await api<PagingResponse<TestDefinition[]>>(
    `/api/v1/dataQuality/testDefinitions?${sp.toString()}`
  );

  return res.data ?? [];
}

export async function createTestCase(payload: {
  name: string;
  entityLink: string;
  testDefinition: string;
  parameterValues: { name: string; value: string }[];
  description?: string;
}): Promise<TestCase> {
  return api<TestCase>(TEST_CASE_URL, { method: 'POST', body: payload });
}

export async function createBundleSuite(
  name: string,
  description: string
): Promise<TestSuite> {
  return api<TestSuite>(TEST_SUITE_URL, {
    method: 'POST',
    body: { name, description, testSuiteType: 'logical' },
  });
}

export function reportToDimensionMap(
  report: DataQualityReport
): Record<string, Record<string, number>> {
  const dimKey = 'dataQualityDimension';
  const statusKey = 'testCaseResult.testCaseStatus';
  const vk = valueKey(report);
  const out: Record<string, Record<string, number>> = {};
  for (const row of report.data) {
    const dim = row[dimKey];
    const status = row[statusKey];
    if (!dim || !status) continue;
    out[dim] = out[dim] ?? {};
    out[dim][status] = (out[dim][status] ?? 0) + Number(row[vk] ?? 0);
  }

  return out;
}
