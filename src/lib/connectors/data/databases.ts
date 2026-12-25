import type { Connector, ConnectorSection } from "@/lib/connectors/types";

const QUERY = "Your server runs the query and sends the rows as JSON";

/** A database only a server can reach: the reader's server runs the query, and the page gets JSON. */
const onServer = (name: string, via: string, docs: string, how = QUERY): Connector => ({ name, how, route: "server", via, docs });

/** A database or backend built to be read from a web page: no secret is needed there, or it runs inside the page. */
const inBrowser = (name: string, how: string, via: string, docs: string): Connector => ({ name, how, route: "browser", via, docs });

/**
 * Databases, warehouses and backends. A browser cannot open a database connection, and a connection string in page
 * code would hand every visitor the database, so most of these go through the reader's server. The few built for
 * direct reads say what keeps them safe.
 */
export const DATABASES: ConnectorSection = {
  id: "databases",
  title: "Databases",
  groups: [
    {
      title: "SQL databases",
      items: [
        onServer("PostgreSQL", "node-postgres", "https://node-postgres.com/"),
        onServer("MySQL", "mysql2", "https://sidorares.github.io/node-mysql2/docs"),
        onServer("MariaDB", "MariaDB Connector/Node.js", "https://mariadb.com/docs/connectors/mariadb-connector-nodejs"),
        onServer("Microsoft SQL Server", "tedious", "https://learn.microsoft.com/en-us/sql/connect/node-js/node-js-driver-for-sql-server"),
        onServer("Azure SQL Database", "tedious", "https://learn.microsoft.com/en-us/azure/azure-sql/database/connect-query-nodejs", "Your server queries it with the same driver as SQL Server"),
        onServer("Oracle Database", "node-oracledb", "https://node-oracledb.readthedocs.io/en/latest/"),
        onServer("SQLite on the server", "node:sqlite", "https://nodejs.org/api/sqlite.html", "Your server opens the database file and sends the rows as JSON"),
        inBrowser("SQLite in the browser", "The page downloads the database file and queries it there", "SQLite Wasm", "https://sqlite.org/wasm/doc/trunk/index.md"),
        inBrowser("PGlite", "Postgres runs inside the page, with its own local data", "PGlite", "https://pglite.dev/docs/"),
        onServer("IBM Db2", "ibm_db", "https://github.com/ibmdb/node-ibm_db"),
        onServer("SAP HANA", "hdb", "https://github.com/SAP/node-hdb"),
        onServer("CockroachDB", "node-postgres", "https://docs.cockroachlabs.com/docs/stable/build-a-nodejs-app-with-cockroachdb", "It speaks the PostgreSQL protocol, so a Postgres driver works"),
        onServer("YugabyteDB", "node-postgres", "https://docs.yugabyte.com/stable/develop/drivers-orms/nodejs/", "It speaks the PostgreSQL protocol, so a Postgres driver works"),
        onServer("TiDB", "mysql2", "https://docs.pingcap.com/tidb/stable/dev-guide-sample-application-nodejs-mysql2/", "It speaks the MySQL protocol, so a MySQL driver works"),
        onServer("SingleStore", "SingleStore Data API", "https://docs.singlestore.com/cloud/reference/data-api/", "Your server sends SQL over HTTPS to its Data API"),
        onServer("PlanetScale", "@planetscale/database", "https://planetscale.com/docs/vitess/tutorials/planetscale-serverless-driver", "Your serverless function queries it over HTTP"),
        onServer("Neon", "@neondatabase/serverless", "https://neon.com/docs/serverless/serverless-driver", "Your serverless function queries it over HTTP"),
        onServer("Turso and libSQL", "@libsql/client", "https://docs.turso.tech/sdk/ts/quickstart", "Your server or edge function queries it over HTTP"),
        onServer("Cloudflare D1", "a Workers binding", "https://developers.cloudflare.com/d1/worker-api/", "A Cloudflare Worker queries it and returns JSON"),
        onServer("Amazon Aurora", "the RDS Data API", "https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/data-api.html", "Your server uses a SQL driver or calls the Data API"),
        onServer("Cloud SQL", "Cloud SQL Node.js Connector", "https://docs.cloud.google.com/sql/docs/postgres/connect-connectors", "Your server connects through the Cloud SQL connector"),
        onServer("AlloyDB for PostgreSQL", "AlloyDB Language Connectors", "https://docs.cloud.google.com/alloydb/docs/connect-language-connectors", "Your server connects through the AlloyDB connector"),
        onServer("Spanner", "@google-cloud/spanner", "https://docs.cloud.google.com/spanner/docs/getting-started/nodejs"),
        onServer("Firebird", "node-firebird", "https://github.com/hgourvest/node-firebird"),
        onServer("InterBase", "ODBC or JDBC", "https://docwiki.embarcadero.com/InterBase/15/en/Overview_of_ODBC", "Your server connects through its ODBC or JDBC driver"),
      ],
    },
    {
      title: "Document and key-value",
      items: [
        onServer("MongoDB", "MongoDB Node.js driver", "https://www.mongodb.com/docs/drivers/node/current/", "Your server runs the query or pipeline and sends JSON"),
        onServer("Amazon DynamoDB", "AWS SDK for JavaScript", "https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/programming-with-javascript.html", "Your server reads the items and sends them as JSON"),
        onServer("Azure Cosmos DB", "@azure/cosmos", "https://learn.microsoft.com/en-us/azure/cosmos-db/quickstart-nodejs", "Your server reads the items and sends them as JSON"),
        onServer("Couchbase", "Couchbase Node.js SDK", "https://docs.couchbase.com/nodejs-sdk/current/hello-world/start-using-sdk.html"),
        inBrowser("Apache CouchDB", "The page calls its HTTP API with the viewer's login once CORS is on", "its HTTP API", "https://docs.couchdb.org/en/stable/config/http.html"),
        onServer("Redis", "node-redis", "https://redis.io/docs/latest/develop/clients/nodejs/", "Your server reads the keys and sends the values as JSON"),
        onServer("Apache Cassandra", "cassandra-driver", "https://github.com/apache/cassandra-nodejs-driver"),
        onServer("Neo4j", "neo4j-driver", "https://neo4j.com/docs/javascript-manual/current/", "Your server runs a Cypher query and sends the result as JSON"),
      ],
    },
    {
      title: "Search and time series",
      items: [
        onServer("Elasticsearch", "@elastic/elasticsearch", "https://www.elastic.co/docs/reference/elasticsearch/clients/javascript/installation", "Your server runs the search or aggregation and sends JSON"),
        onServer("OpenSearch", "@opensearch-project/opensearch", "https://docs.opensearch.org/latest/clients/javascript/index/", "Your server runs the search or aggregation and sends JSON"),
        inBrowser("Algolia", "The page queries it directly with the search-only key", "algoliasearch", "https://www.algolia.com/doc/guides/security/api-keys/"),
        inBrowser("Meilisearch", "The page queries it directly with a search key", "meilisearch-js", "https://www.meilisearch.com/docs/resources/self_hosting/security/basic_security"),
        inBrowser("Typesense", "The page queries it directly with a search-only key", "typesense-js", "https://typesense.org/docs/guide/data-access-control.html"),
        onServer("InfluxDB", "InfluxDB JavaScript client", "https://docs.influxdata.com/influxdb3/core/reference/client-libraries/v3/javascript/"),
        onServer("TimescaleDB", "node-postgres", "https://www.tigerdata.com/docs/get-started/quickstart/connect-your-app","It is PostgreSQL underneath, so a Postgres driver works"),
        onServer("Prometheus", "its HTTP API", "https://prometheus.io/docs/prometheus/latest/querying/api/", "Your server calls the query API and sends the series as JSON"),
        onServer("QuestDB", "its REST API", "https://questdb.com/docs/connect/compatibility/rest-api/", "Your server calls the REST query endpoint and sends the rows"),
      ],
    },
    {
      title: "Warehouses and lakes",
      items: [
        onServer("Snowflake", "Snowflake SQL API", "https://docs.snowflake.com/en/developer-guide/sql-api/index", "Your server runs SQL through the Snowflake SQL API"),
        onServer("Google BigQuery", "BigQuery REST API", "https://docs.cloud.google.com/bigquery/docs/reference/rest/v2/jobs/query", "Your server runs the query through the BigQuery API"),
        onServer("Amazon Redshift", "Redshift Data API", "https://docs.aws.amazon.com/redshift/latest/mgmt/data-api.html", "Your server runs SQL through the Redshift Data API"),
        onServer("Databricks SQL", "SQL Statement Execution API", "https://docs.databricks.com/aws/en/dev-tools/sql-execution-tutorial", "Your server runs SQL through the Statement Execution API"),
        onServer("Azure Synapse Analytics", "tedious", "https://learn.microsoft.com/en-us/azure/synapse-analytics/sql/connect-overview", "Your server queries the SQL endpoint and sends the rows"),
        onServer("Microsoft Fabric", "Fabric API for GraphQL", "https://learn.microsoft.com/en-us/fabric/data-engineering/connect-apps-api-graphql", "Your server queries the SQL endpoint or the GraphQL API"),
        onServer("Amazon Athena", "AWS SDK for JavaScript", "https://docs.aws.amazon.com/athena/latest/APIReference/API_StartQueryExecution.html", "Your server starts the query and fetches the results"),
        onServer("ClickHouse", "@clickhouse/client", "https://clickhouse.com/docs/integrations/language-clients/js/index", "Your server queries it over HTTP and sends the rows as JSON"),
        inBrowser("DuckDB", "DuckDB runs inside the page and queries files with SQL", "DuckDB-Wasm", "https://duckdb.org/docs/stable/clients/wasm/overview"),
        inBrowser("MotherDuck", "Its Wasm client queries MotherDuck from the page", "MotherDuck Wasm client", "https://motherduck.com/docs/sql-reference/wasm-client/"),
        onServer("Trino", "trino-client", "https://trino.io/docs/current/develop/client-protocol.html", "Your server submits SQL to its client REST API"),
        onServer("Presto", "presto-client", "https://prestodb.io/docs/current/develop/client-protocol.html", "Your server submits SQL to its client REST API"),
        onServer("Apache Druid", "the Druid SQL API", "https://druid.apache.org/docs/latest/api-reference/sql-api/", "Your server posts SQL to the Druid SQL API"),
        onServer("Apache Pinot", "the broker query API", "https://docs.pinot.apache.org/reference/api-reference/query-api", "Your server posts SQL to the broker's query API"),
        onServer("Teradata", "teradatasql", "https://github.com/Teradata/nodejs-driver"),
        onServer("Firebolt", "firebolt-sdk", "https://docs.firebolt.io/guides/developing-with-firebolt/connecting-with-nodejs"),
        inBrowser("Tinybird", "The page calls an endpoint with a token your server signs", "Tinybird API endpoints", "https://www.tinybird.co/docs/forward/core-concepts/jwt"),
        onServer("Apache Iceberg tables", "a query engine", "https://duckdb.org/docs/stable/core_extensions/iceberg/overview", "Your server reads the table through a SQL engine"),
        onServer("Delta Lake tables", "a query engine", "https://duckdb.org/docs/stable/core_extensions/delta", "Your server reads the table through a SQL engine"),
      ],
    },
    {
      title: "Browser-ready backends",
      items: [
        inBrowser("Supabase", "The page queries it while row-level security decides access", "supabase-js", "https://supabase.com/docs/guides/getting-started/api-keys"),
        inBrowser("Cloud Firestore", "The page reads documents while Security Rules decide access", "Firebase JS SDK", "https://firebase.google.com/docs/firestore/query-data/get-data"),
        inBrowser("Firebase Realtime Database", "The page listens for changes while Security Rules decide access", "Firebase JS SDK", "https://firebase.google.com/docs/database/web/read-and-write"),
        inBrowser("Firebase SQL Connect", "The page calls queries you define through the Firebase SDK", "Firebase SQL Connect SDK", "https://firebase.google.com/docs/sql-connect"),
        inBrowser("Appwrite", "The page queries it while row permissions decide access", "Appwrite Web SDK", "https://appwrite.io/docs/products/databases/tablesdb/queries"),
        inBrowser("PocketBase", "The page queries it while each collection's rule decides access", "PocketBase JS SDK", "https://pocketbase.io/docs/api-rules-and-filters/"),
        inBrowser("Convex", "The page calls a query function you wrote", "Convex client", "https://docs.convex.dev/functions/query-functions"),
        inBrowser("Nhost", "The page sends GraphQL while role permissions decide access", "nhost-js", "https://docs.nhost.io/products/graphql"),
        inBrowser("Hasura", "The page sends GraphQL with a signed-in user's token", "GraphQL over HTTP", "https://hasura.io/docs/2.0/auth/authentication/jwt/"),
        inBrowser("AWS AppSync", "The page sends GraphQL with an API key or the viewer's sign-in", "aws-amplify", "https://docs.aws.amazon.com/appsync/latest/devguide/security-authz.html"),
        inBrowser("Neon Data API", "The page calls a REST API over Postgres with the viewer's token", "fetch", "https://neon.com/docs/data-api/overview"),
        inBrowser("PostgREST", "The page calls the REST API generated from your Postgres schema", "fetch", "https://docs.postgrest.org/en/stable/references/auth.html"),
        inBrowser("Azure Data API builder", "The page calls endpoints the builder generates over your database", "REST or GraphQL", "https://learn.microsoft.com/en-us/azure/data-api-builder/overview"),
      ],
    },
    {
      title: "Semantic layers",
      items: [
        inBrowser("Cube", "The page queries its REST API with a token your server signs", "@cubejs-client/core", "https://docs.cube.dev/reference/core-data-apis/rest-api"),
        onServer("dbt Semantic Layer", "its GraphQL API", "https://docs.getdbt.com/docs/dbt-apis/sl-graphql", "Your server queries its GraphQL API with a service token"),
        onServer("GoodData", "its REST API", "https://www.gooddata.ai/docs/cloud/api-and-sdk/api/", "Your server queries its API with a token"),
      ],
    },
  ],
};
