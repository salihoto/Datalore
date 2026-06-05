import airflow from '@/assets/services/service-icon-airflow.png';
import amundsen from '@/assets/services/service-icon-amundsen.png';
import athena from '@/assets/services/service-icon-athena.png';
import azuresql from '@/assets/services/service-icon-azuresql.png';
import bigtable from '@/assets/services/service-icon-bigtable.png';
import cassandra from '@/assets/services/service-icon-cassandra.png';
import clickhouse from '@/assets/services/service-icon-clickhouse.png';
import cockroach from '@/assets/services/service-icon-cockroach.png';
import databrick from '@/assets/services/service-icon-databrick.png';
import datalake from '@/assets/services/service-icon-datalake.png';
import dbt from '@/assets/services/service-icon-dbt.png';
import deltalake from '@/assets/services/service-icon-delta-lake.png';
import dynamodb from '@/assets/services/service-icon-dynamodb.png';
import elasticsearch from '@/assets/services/service-icon-elasticsearch.svg';
import glue from '@/assets/services/service-icon-glue.png';
import googledrive from '@/assets/services/service-icon-google-drive.svg';
import hive from '@/assets/services/service-icon-hive.png';
import kafka from '@/assets/services/service-icon-kafka.png';
import looker from '@/assets/services/service-icon-looker.png';
import mariadb from '@/assets/services/service-icon-mariadb.png';
import metabase from '@/assets/services/service-icon-metabase.png';
import mlflow from '@/assets/services/service-icon-mlflow.png';
import mongodb from '@/assets/services/service-icon-mongodb.png';
import mssql from '@/assets/services/service-icon-mssql.png';
import oracle from '@/assets/services/service-icon-oracle.png';
import postgres from '@/assets/services/service-icon-post.png';
import powerbi from '@/assets/services/service-icon-power-bi.png';
import presto from '@/assets/services/service-icon-presto.png';
import bigquery from '@/assets/services/service-icon-query.png';
import redash from '@/assets/services/service-icon-redash.png';
import redshift from '@/assets/services/service-icon-redshift.png';
import rest from '@/assets/services/service-icon-rest.svg';
import s3 from '@/assets/services/service-icon-amazon-s3.svg';
import sagemaker from '@/assets/services/service-icon-sagemaker.png';
import salesforce from '@/assets/services/service-icon-salesforce.png';
import snowflake from '@/assets/services/service-icon-snowflakes.png';
import mysql from '@/assets/services/service-icon-sql.png';
import sqlite from '@/assets/services/service-icon-sqlite.png';
import superset from '@/assets/services/service-icon-superset.png';
import tableau from '@/assets/services/service-icon-tableau.png';
import testsuite from '@/assets/services/service-icon-testsuite.svg';
import trino from '@/assets/services/service-icon-trino.png';
import vertica from '@/assets/services/service-icon-vertica.png';

const SERVICE_ICONS: Record<string, string> = {
  airflow,
  amundsen,
  athena,
  azuresql,
  bigquery,
  bigtable,
  cassandra,
  clickhouse,
  cockroach,
  databricks: databrick,
  databrick,
  datalake,
  dbt,
  dbtcloud: dbt,
  deltalake,
  dynamodb,
  elasticsearch,
  glue,
  googledrive,
  hive,
  kafka,
  looker,
  mariadb,
  metabase,
  mlflow,
  mongodb,
  mssql,
  mysql,
  oracle,
  postgres,
  powerbi,
  presto,
  redash,
  redshift,
  rest,
  restservice: rest,
  s3,
  sagemaker,
  salesforce,
  snowflake,
  sqlite,
  superset,
  tableau,
  testsuite,
  trino,
  vertica,
};

const SERVICE_LABELS: Record<string, string> = {
  airflow: 'Airflow',
  amundsen: 'Amundsen',
  athena: 'Athena',
  azuresql: 'Azure SQL',
  bigquery: 'Big Query',
  bigtable: 'Bigtable',
  cassandra: 'Cassandra',
  clickhouse: 'ClickHouse',
  cockroach: 'CockroachDB',
  databricks: 'Databricks',
  datalake: 'Data Lake',
  dbt: 'dbt',
  dbtcloud: 'dbt Cloud',
  deltalake: 'Delta Lake',
  dynamodb: 'DynamoDB',
  elasticsearch: 'Elastic Search',
  glue: 'Glue',
  googledrive: 'Google Drive',
  hive: 'Hive',
  kafka: 'Kafka',
  looker: 'Looker',
  mariadb: 'MariaDB',
  metabase: 'Metabase',
  mlflow: 'ML Flow',
  mongodb: 'MongoDB',
  mssql: 'MSSQL',
  mysql: 'MySQL',
  oracle: 'Oracle',
  postgres: 'Postgres',
  powerbi: 'Power BI',
  presto: 'Presto',
  redash: 'Redash',
  redshift: 'Redshift',
  rest: 'REST',
  s3: 'S3',
  sagemaker: 'SageMaker',
  salesforce: 'Salesforce',
  snowflake: 'Snowflake',
  sqlite: 'SQLite',
  superset: 'Superset',
  tableau: 'Tableau',
  testsuite: 'Test Suite',
  trino: 'Trino',
  vertica: 'Vertica',
};

function normalizeKey(key: string): string {
  return key.toLowerCase().replace(/[_-]/g, '');
}

export function getServiceIcon(serviceType: string): string | null {
  return SERVICE_ICONS[normalizeKey(serviceType)] ?? null;
}

export function getServiceLabel(serviceType: string): string {
  const k = normalizeKey(serviceType);
  if (SERVICE_LABELS[k]) return SERVICE_LABELS[k];

  return serviceType.charAt(0).toUpperCase() + serviceType.slice(1);
}
