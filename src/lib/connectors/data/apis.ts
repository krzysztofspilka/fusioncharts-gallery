import type { Connector, ConnectorSection } from "@/lib/connectors/types";

/** A protocol the page speaks by itself, to a public address or to a service the reader runs. */
const inBrowser = (name: string, how: string, via: string, docs: string): Connector => ({ name, how, route: "browser", via, docs });

/** A protocol that needs the reader's own server in the middle, to hold a secret or to relay messages. */
const onServer = (name: string, how: string, via: string, docs: string): Connector => ({ name, how, route: "server", via, docs });

/**
 * Protocols and streams. FusionCharts fetches only its own JSON and XML, and opens no socket of its own, so the
 * reader's code makes the call and hands the result to the chart. A key that must stay secret moves the call to a server.
 */
export const APIS: ConnectorSection = {
  id: "apis",
  title: "APIs and streams",
  groups: [
    {
      title: "Request and response",
      items: [
        inBrowser("REST", "The page calls a public API and maps the JSON to chart data", "fetch", "https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch"),
        inBrowser("GraphQL", "The page posts a query to a public endpoint and maps the result", "fetch", "https://graphql.org/learn/serving-over-http/"),
        { ...inBrowser("OData", "The page asks a public service for a filtered JSON feed", "fetch", "https://www.odata.org/documentation/"), page: "odata" },
        inBrowser("JSON:API", "The page fetches the document and flattens it into rows", "fetch", "https://jsonapi.org/format/"),
        inBrowser("Connect RPC", "The page calls your service over ordinary HTTP", "@connectrpc/connect-web", "https://connectrpc.com/docs/web/getting-started"),
        inBrowser("gRPC-Web", "The page calls the service through a proxy you run", "grpc-web", "https://grpc.io/docs/platforms/web/basics/"),
        onServer("tRPC", "The page calls typed procedures on your own server", "@trpc/client", "https://trpc.io/docs/client/vanilla"),
        onServer("SOAP", "Your server calls the service and turns its XML into JSON", "node-soap", "https://github.com/vpulim/node-soap"),
        onServer("Webhooks", "The source posts events to your server, which relays them", "an endpoint you host", "https://www.standardwebhooks.com/"),
      ],
    },
    {
      title: "Live streams",
      items: [
        inBrowser("WebSocket", "The page opens a socket and feeds the chart on each message", "WebSocket", "https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API"),
        inBrowser("Server-sent events", "The page subscribes and feeds the chart on each event", "EventSource", "https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events"),
        inBrowser("MQTT", "The page subscribes to broker topics over a WebSocket", "MQTT.js", "https://github.com/mqttjs/MQTT.js"),
        inBrowser("WebTransport", "The page opens a session and reads streams of data", "WebTransport", "https://developer.mozilla.org/en-US/docs/Web/API/WebTransport_API"),
        inBrowser("GraphQL subscriptions", "The page subscribes and receives each new result", "graphql-ws", "https://the-guild.dev/graphql/ws"),
        onServer("Socket.IO", "The page connects to a Socket.IO server you run", "socket.io-client", "https://socket.io/docs/v4/client-api/"),
        onServer("SignalR", "The page connects to a hub you run", "@microsoft/signalr", "https://learn.microsoft.com/en-us/aspnet/core/signalr/javascript-client"),
      ],
    },
    {
      title: "Message brokers",
      items: [
        onServer("Apache Kafka", "Your server consumes the topic and relays messages to the page", "the Confluent JavaScript client", "https://docs.confluent.io/kafka-clients/javascript/current/overview.html"),
        onServer("Amazon Kinesis Data Streams", "Your server reads the records and relays them to the page", "AWS SDK for JavaScript", "https://docs.aws.amazon.com/kinesis/latest/APIReference/API_GetRecords.html"),
        onServer("Google Cloud Pub/Sub", "Your server pulls messages and relays them to the page", "@google-cloud/pubsub", "https://docs.cloud.google.com/pubsub/docs/pull"),
        onServer("RabbitMQ", "Your server consumes the queue and relays messages to the page", "amqplib", "https://www.rabbitmq.com/tutorials/tutorial-one-javascript"),
        inBrowser("NATS", "The page subscribes to subjects over a WebSocket", "nats.js", "https://github.com/nats-io/nats.js"),
        onServer("Azure Event Hubs", "Your server reads the events and relays them to the page", "@azure/event-hubs", "https://learn.microsoft.com/en-us/javascript/api/overview/azure/event-hubs-readme"),
        onServer("Redis Streams", "Your server reads the stream and relays entries to the page", "node-redis", "https://redis.io/docs/latest/develop/data-types/streams/"),
        onServer("Apache Pulsar", "Your server consumes the topic and relays messages to the page", "the Pulsar WebSocket API", "https://pulsar.apache.org/docs/client-libraries/websocket/"),
      ],
    },
    {
      title: "Hosted realtime",
      items: [
        inBrowser("Pusher Channels", "The page subscribes to public channels with the app key", "pusher-js", "https://pusher.com/docs/channels/getting_started/javascript/"),
        onServer("Ably", "The page subscribes with a short-lived token your server issues", "the Ably Pub/Sub SDK", "https://ably.com/docs/auth/token"),
      ],
    },
    {
      title: "Industrial protocols",
      items: [
        onServer("OPC UA", "A gateway reads the machine data and republishes it for the page", "node-opcua", "https://github.com/node-opcua/node-opcua"),
        onServer("Modbus", "A gateway polls the devices and republishes the values", "modbus-serial", "https://github.com/yaacov/node-modbus-serial"),
      ],
    },
  ],
};
