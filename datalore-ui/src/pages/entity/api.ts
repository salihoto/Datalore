import { api } from '@/lib/api/client';

export interface EntityRef {
  deleted?: boolean;
  description?: string;
  displayName?: string;
  fullyQualifiedName?: string;
  href?: string;
  id: string;
  name: string;
  type?: string;
}

export interface TagLabel {
  description?: string;
  labelType?: string;
  name?: string;
  source?: string;
  state?: string;
  tagFQN: string;
}

export interface UsageSummary {
  date?: string;
  dailyStats?: { count: number; percentileRank: number };
  monthlyStats?: { count: number; percentileRank: number };
  weeklyStats?: { count: number; percentileRank: number };
}

export interface Votes {
  downVoters?: EntityRef[];
  downVotes?: number;
  upVoters?: EntityRef[];
  upVotes?: number;
}

export interface AssetCertification {
  appliedDate?: number;
  expiryDate?: number;
  tagLabel: TagLabel;
}

export interface BaseEntity {
  certification?: AssetCertification;
  changeDescription?: unknown;
  dataProducts?: EntityRef[];
  deleted?: boolean;
  description?: string;
  displayName?: string;
  domains?: EntityRef[];
  followers?: EntityRef[];
  fullyQualifiedName: string;
  href?: string;
  id: string;
  name: string;
  owners?: EntityRef[];
  service?: EntityRef;
  serviceType?: string;
  sourceUrl?: string;
  tags?: TagLabel[];
  tier?: TagLabel;
  updatedAt?: number;
  updatedBy?: string;
  usageSummary?: UsageSummary;
  version?: number;
  votes?: Votes;
}

// Tables
export interface Column {
  children?: Column[];
  constraint?: string;
  dataLength?: number;
  dataType: string;
  dataTypeDisplay?: string;
  description?: string;
  displayName?: string;
  fullyQualifiedName?: string;
  name: string;
  ordinalPosition?: number;
  tags?: TagLabel[];
}

export interface TableConstraint {
  columns: string[];
  constraintType: string;
  referredColumns?: string[];
}

export interface Table extends BaseEntity {
  columns: Column[];
  database?: EntityRef;
  databaseSchema?: EntityRef;
  retentionPeriod?: string;
  schemaDefinition?: string;
  tableConstraints?: TableConstraint[];
  tableType?: string;
}

const TABLE_FIELDS =
  'owners,tags,domains,dataProducts,certification,retentionPeriod,followers,votes,columns,service,database,databaseSchema,tableConstraints,usageSummary';

export function fetchTable(fqn: string): Promise<Table> {
  return api<Table>(
    `/api/v1/tables/name/${encodeURIComponent(fqn)}?fields=${TABLE_FIELDS}`
  );
}

// Generic — used by all entities for follow / vote
export function toggleFollow(
  entityType: string,
  entityId: string,
  userId: string,
  follow: boolean
): Promise<unknown> {
  if (follow) {
    return api(`/api/v1/${entityType}/${entityId}/followers`, {
      body: userId,
      headers: { 'Content-Type': 'application/json' },
      method: 'PUT',
    });
  }

  return api(`/api/v1/${entityType}/${entityId}/followers/${userId}`, {
    method: 'DELETE',
  });
}

export function vote(
  entityType: string,
  entityId: string,
  updatedVoteType: 'votedUp' | 'votedDown' | 'unVoted'
): Promise<unknown> {
  return api(`/api/v1/${entityType}/${entityId}/vote`, {
    body: { updatedVoteType },
    method: 'PUT',
  });
}

// Databases / DatabaseSchemas
export interface Database extends BaseEntity {
  retentionPeriod?: string;
}

export interface DatabaseSchema extends BaseEntity {
  database?: EntityRef;
  retentionPeriod?: string;
}

const DB_FIELDS =
  'owners,tags,domains,dataProducts,certification,retentionPeriod,followers,votes,service,usageSummary';
const SCHEMA_FIELDS =
  'owners,tags,domains,dataProducts,certification,retentionPeriod,followers,votes,service,database,usageSummary';

export function fetchDatabase(fqn: string): Promise<Database> {
  return api<Database>(
    `/api/v1/databases/name/${encodeURIComponent(fqn)}?fields=${DB_FIELDS}`
  );
}

export function fetchDatabaseSchema(fqn: string): Promise<DatabaseSchema> {
  return api<DatabaseSchema>(
    `/api/v1/databaseSchemas/name/${encodeURIComponent(
      fqn
    )}?fields=${SCHEMA_FIELDS}`
  );
}

export interface ChildListItem {
  description?: string;
  displayName?: string;
  entityType: string;
  fullyQualifiedName: string;
  id: string;
  name: string;
  owners?: EntityRef[];
  serviceType?: string;
  tags?: TagLabel[];
  updatedAt?: number;
}

// Dashboards
export interface Chart {
  chartType?: string;
  description?: string;
  displayName?: string;
  fullyQualifiedName?: string;
  id: string;
  name: string;
  tags?: TagLabel[];
}

export interface Dashboard extends BaseEntity {
  charts?: Chart[];
  dashboardType?: string;
  project?: string;
}

const DASHBOARD_FIELDS =
  'owners,tags,domains,dataProducts,certification,followers,votes,service,charts,usageSummary,project';

export function fetchDashboard(fqn: string): Promise<Dashboard> {
  return api<Dashboard>(
    `/api/v1/dashboards/name/${encodeURIComponent(fqn)}?fields=${DASHBOARD_FIELDS}`
  );
}

// Pipelines
export interface Task {
  description?: string;
  displayName?: string;
  name: string;
  owners?: EntityRef[];
  sourceUrl?: string;
  taskType?: string;
}

export interface Pipeline extends BaseEntity {
  concurrency?: number;
  pipelineLocation?: string;
  scheduleInterval?: string;
  startDate?: string;
  state?: string;
  tasks?: Task[];
}

const PIPELINE_FIELDS =
  'owners,tags,domains,dataProducts,certification,followers,votes,service,tasks,usageSummary,scheduleInterval,startDate,state,concurrency,pipelineLocation';

export function fetchPipeline(fqn: string): Promise<Pipeline> {
  return api<Pipeline>(
    `/api/v1/pipelines/name/${encodeURIComponent(fqn)}?fields=${PIPELINE_FIELDS}`
  );
}

// Topics
export interface TopicSchemaField {
  children?: TopicSchemaField[];
  dataType: string;
  description?: string;
  name: string;
  tags?: TagLabel[];
}

export interface Topic extends BaseEntity {
  cleanupPolicies?: string[];
  maximumMessageSize?: number;
  messageSchema?: {
    schemaFields?: TopicSchemaField[];
    schemaText?: string;
    schemaType?: string;
  };
  partitions?: number;
  replicationFactor?: number;
  retentionSize?: number;
}

const TOPIC_FIELDS =
  'owners,tags,domains,dataProducts,certification,followers,votes,service,topicConfig';

export function fetchTopic(fqn: string): Promise<Topic> {
  return api<Topic>(
    `/api/v1/topics/name/${encodeURIComponent(fqn)}?fields=${TOPIC_FIELDS}`
  );
}

// MLModels
export interface MLFeature {
  dataType?: string;
  description?: string;
  featureAlgorithm?: string;
  name: string;
  tags?: TagLabel[];
}

export interface MLModel extends BaseEntity {
  algorithm?: string;
  dashboard?: EntityRef;
  mlFeatures?: MLFeature[];
  target?: string;
}

const MLMODEL_FIELDS =
  'owners,tags,domains,dataProducts,certification,followers,votes,service,dashboard,usageSummary';

export function fetchMlModel(fqn: string): Promise<MLModel> {
  return api<MLModel>(
    `/api/v1/mlmodels/name/${encodeURIComponent(fqn)}?fields=${MLMODEL_FIELDS}`
  );
}

// Containers
export interface Container extends BaseEntity {
  dataModel?: { columns?: Column[]; isPartitioned?: boolean };
  numberOfObjects?: number;
  parent?: EntityRef;
  prefix?: string;
  size?: number;
}

const CONTAINER_FIELDS =
  'owners,tags,domains,dataProducts,certification,followers,votes,service,parent,dataModel,numberOfObjects,size,prefix';

export function fetchContainer(fqn: string): Promise<Container> {
  return api<Container>(
    `/api/v1/containers/name/${encodeURIComponent(fqn)}?fields=${CONTAINER_FIELDS}`
  );
}

// Stored Procedures
export interface StoredProcedureCode {
  code?: string;
  language?: string;
}

export interface StoredProcedure extends BaseEntity {
  database?: EntityRef;
  databaseSchema?: EntityRef;
  storedProcedureCode?: StoredProcedureCode;
  storedProcedureType?: string;
}

const STORED_PROCEDURE_FIELDS =
  'owners,tags,domains,dataProducts,certification,followers,votes,service,database,databaseSchema,storedProcedureCode';

export function fetchStoredProcedure(fqn: string): Promise<StoredProcedure> {
  return api<StoredProcedure>(
    `/api/v1/storedProcedures/name/${encodeURIComponent(
      fqn
    )}?fields=${STORED_PROCEDURE_FIELDS}`
  );
}

// ---- Tag (classification) ----

export interface TagEntity extends BaseEntity {
  classification?: { id: string; name: string; fullyQualifiedName?: string };
  deprecated?: boolean;
  disabled?: boolean;
  mutuallyExclusive?: boolean;
  provider?: string;
}

export function fetchTag(fqn: string): Promise<TagEntity> {
  return api<TagEntity>(`/api/v1/tags/name/${encodeURIComponent(fqn)}`);
}

// ---- Metric ----

export interface MetricEntity extends BaseEntity {
  granularity?: string;
  metricExpression?: { code?: string; language?: string };
  metricType?: string;
  relatedMetrics?: EntityRef[];
  unitOfMeasurement?: string;
}

const METRIC_FIELDS =
  'owners,tags,domains,dataProducts,certification,followers,votes,relatedMetrics';

export function fetchMetric(fqn: string): Promise<MetricEntity> {
  return api<MetricEntity>(
    `/api/v1/metrics/name/${encodeURIComponent(fqn)}?fields=${METRIC_FIELDS}`
  );
}

// ---- Glossary Term ----

export interface GlossaryTermEntity extends BaseEntity {
  children?: EntityRef[];
  glossary?: EntityRef;
  parent?: EntityRef;
  references?: { endpoint?: string; name: string }[];
  relatedTerms?: EntityRef[];
  synonyms?: string[];
}

const GLOSSARY_TERM_FIELDS =
  'owners,tags,domains,dataProducts,certification,followers,votes,glossary,parent,children,relatedTerms';

export function fetchGlossaryTerm(fqn: string): Promise<GlossaryTermEntity> {
  return api<GlossaryTermEntity>(
    `/api/v1/glossaryTerms/name/${encodeURIComponent(
      fqn
    )}?fields=${GLOSSARY_TERM_FIELDS}`
  );
}

// ---- Domain (governance) ----

export interface DomainEntity extends BaseEntity {
  children?: EntityRef[];
  domainType?: string;
  experts?: EntityRef[];
  parent?: EntityRef;
  style?: { color?: string; iconURL?: string };
}

const DOMAIN_FIELDS = 'owners,tags,parent,children,experts';

export function fetchDomain(fqn: string): Promise<DomainEntity> {
  return api<DomainEntity>(
    `/api/v1/domains/name/${encodeURIComponent(fqn)}?fields=${DOMAIN_FIELDS}`
  );
}

// ---- Data Product (governance) ----

export interface DataProduct extends BaseEntity {
  assets?: EntityRef[];
  experts?: EntityRef[];
  lifecycleStage?: string;
  style?: { color?: string; iconURL?: string };
}

const DATA_PRODUCT_FIELDS = 'owners,tags,domains,assets,experts,followers';

export function fetchDataProduct(fqn: string): Promise<DataProduct> {
  return api<DataProduct>(
    `/api/v1/dataProducts/name/${encodeURIComponent(
      fqn
    )}?fields=${DATA_PRODUCT_FIELDS}`
  );
}

// ---- Chart ----

export interface ChartEntity extends BaseEntity {
  chartType?: string;
}

const CHART_FIELDS =
  'owners,tags,domains,dataProducts,certification,followers,votes,service';

export function fetchChart(fqn: string): Promise<ChartEntity> {
  return api<ChartEntity>(
    `/api/v1/charts/name/${encodeURIComponent(fqn)}?fields=${CHART_FIELDS}`
  );
}

// ---- Search Index ----

export interface SearchIndexField {
  children?: SearchIndexField[];
  dataType: string;
  dataTypeDisplay?: string;
  description?: string;
  name: string;
  tags?: TagLabel[];
}

export interface SearchIndex extends BaseEntity {
  fields?: SearchIndexField[];
  indexType?: string;
}

const SEARCH_INDEX_FIELDS =
  'owners,tags,domains,dataProducts,certification,followers,votes,service,fields';

export function fetchSearchIndex(fqn: string): Promise<SearchIndex> {
  return api<SearchIndex>(
    `/api/v1/searchIndexes/name/${encodeURIComponent(
      fqn
    )}?fields=${SEARCH_INDEX_FIELDS}`
  );
}

// ---- API Collection ----

export interface APICollection extends BaseEntity {
  endpointURL?: string;
}

const API_COLLECTION_FIELDS =
  'owners,tags,domains,dataProducts,certification,votes,service';

export function fetchAPICollection(fqn: string): Promise<APICollection> {
  return api<APICollection>(
    `/api/v1/apiCollections/name/${encodeURIComponent(
      fqn
    )}?fields=${API_COLLECTION_FIELDS}`
  );
}

// ---- API Endpoint ----

export interface APISchema {
  schemaFields?: TopicSchemaField[];
  schemaType?: string;
}

export interface APIEndpoint extends BaseEntity {
  apiCollection?: EntityRef;
  endpointURL?: string;
  requestMethod?: string;
  requestSchema?: APISchema;
  responseSchema?: APISchema;
}

const API_ENDPOINT_FIELDS =
  'owners,tags,domains,dataProducts,certification,followers,votes,service,apiCollection,requestSchema,responseSchema';

export function fetchAPIEndpoint(fqn: string): Promise<APIEndpoint> {
  return api<APIEndpoint>(
    `/api/v1/apiEndpoints/name/${encodeURIComponent(
      fqn
    )}?fields=${API_ENDPOINT_FIELDS}`
  );
}

// ---- Drive entities (namespaced under /api/v1/drives/<sub>) ----

export interface DriveDirectory extends BaseEntity {
  directoryType?: string;
  isShared?: boolean;
  parent?: EntityRef;
  path?: string;
}

const DRIVE_DIRECTORY_FIELDS =
  'owners,tags,domains,dataProducts,certification,followers,votes,service,parent,children';

export function fetchDriveDirectory(fqn: string): Promise<DriveDirectory> {
  return api<DriveDirectory>(
    `/api/v1/drives/directories/name/${encodeURIComponent(
      fqn
    )}?fields=${DRIVE_DIRECTORY_FIELDS}`
  );
}

export interface DriveFile extends BaseEntity {
  checksum?: string;
  columns?: Column[];
  directory?: EntityRef;
  downloadLink?: string;
  fileExtension?: string;
  fileType?: string;
  fileVersion?: string;
  isShared?: boolean;
  mimeType?: string;
  path?: string;
  size?: number;
  webViewLink?: string;
}

const DRIVE_FILE_FIELDS =
  'owners,tags,domains,dataProducts,certification,followers,votes,service,directory,columns,usageSummary';

export function fetchDriveFile(fqn: string): Promise<DriveFile> {
  return api<DriveFile>(
    `/api/v1/drives/files/name/${encodeURIComponent(
      fqn
    )}?fields=${DRIVE_FILE_FIELDS}`
  );
}

export interface DriveSpreadsheet extends BaseEntity {
  directory?: EntityRef;
  mimeType?: string;
  path?: string;
  size?: number;
}

const DRIVE_SPREADSHEET_FIELDS =
  'owners,tags,domains,dataProducts,certification,followers,votes,service,directory,usageSummary';

export function fetchDriveSpreadsheet(fqn: string): Promise<DriveSpreadsheet> {
  return api<DriveSpreadsheet>(
    `/api/v1/drives/spreadsheets/name/${encodeURIComponent(
      fqn
    )}?fields=${DRIVE_SPREADSHEET_FIELDS}`
  );
}

export interface DriveWorksheet extends BaseEntity {
  columns?: Column[];
  isHidden?: boolean;
  spreadsheet?: EntityRef;
}

const DRIVE_WORKSHEET_FIELDS =
  'owners,tags,domains,dataProducts,certification,followers,votes,service,spreadsheet,columns,usageSummary';

export function fetchDriveWorksheet(fqn: string): Promise<DriveWorksheet> {
  return api<DriveWorksheet>(
    `/api/v1/drives/worksheets/name/${encodeURIComponent(
      fqn
    )}?fields=${DRIVE_WORKSHEET_FIELDS}`
  );
}

export async function searchChildren(opts: {
  entityType: string;
  from?: number;
  parentField: string;
  parentValue: string;
  query?: string;
  size?: number;
}): Promise<{ items: ChildListItem[]; total: number }> {
  const sp = new URLSearchParams();
  sp.set('q', opts.query?.trim() ? `*${opts.query.trim()}*` : '*');
  sp.set('from', String(opts.from ?? 0));
  sp.set('size', String(opts.size ?? 25));
  sp.set('index', 'all');
  const filter = {
    query: {
      bool: {
        must: [
          { term: { 'entityType.keyword': opts.entityType } },
          { term: { [opts.parentField]: opts.parentValue } },
        ],
      },
    },
  };
  sp.set('query_filter', JSON.stringify(filter));
  sp.set('sort_field', 'name.keyword');
  sp.set('sort_order', 'asc');

  const res = await api<{
    hits: {
      hits: { _id: string; _source: ChildListItem }[];
      total: { relation: string; value: number } | number;
    };
  }>(`/api/v1/search/query?${sp.toString()}`);
  const total = res.hits.total;
  const items = res.hits.hits.map((h) => ({
    ...h._source,
    id: h._id,
  }));

  return {
    items,
    total: typeof total === 'number' ? total : total?.value ?? 0,
  };
}
