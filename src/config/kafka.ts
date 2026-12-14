import fs from "node:fs";
import path from "node:path";
import config from "config";
import { Kafka, KafkaConfig, Producer, SASLOptions } from "kafkajs";
import { MessageProducerBroker } from "../common/types/broker";
import logger from "./logger";

function resolveKafkaSsl(): KafkaConfig["ssl"] {
    const inlineCa = config.has("kafka.ssl.ca")
        ? config.get<string | null>("kafka.ssl.ca")?.trim()
        : null;
    if (inlineCa) {
        return {
            rejectUnauthorized: true,
            ca: [inlineCa.replace(/\\n/g, "\n")],
        };
    }

    const explicitCaPath = config.has("kafka.ssl.caPath")
        ? config.get<string | null>("kafka.ssl.caPath")?.trim()
        : null;
    if (explicitCaPath) {
        const resolved = path.resolve(explicitCaPath);
        if (!fs.existsSync(resolved)) {
            throw new Error(`Kafka CA certificate not found at ${resolved}`);
        }
        return {
            rejectUnauthorized: true,
            ca: [fs.readFileSync(resolved, "utf-8")],
        };
    }

    const defaultCaPath = path.resolve(process.cwd(), "certs/ca.pem");
    if (fs.existsSync(defaultCaPath)) {
        return {
            rejectUnauthorized: true,
            ca: [fs.readFileSync(defaultCaPath, "utf-8")],
        };
    }

    return true;
}

/** Build typed KafkaJS SASL options from config (defaults to Aiven SCRAM-SHA-256). */
function resolveKafkaSasl(): SASLOptions {
    const username = config.has("kafka.sasl.username")
        ? config.get<string | null>("kafka.sasl.username")?.trim()
        : null;
    const password = config.has("kafka.sasl.password")
        ? config.get<string | null>("kafka.sasl.password")?.trim()
        : null;

    if (!username || !password) {
        throw new Error(
            "Kafka SASL credentials (kafka.sasl.username and kafka.sasl.password) must be configured in production",
        );
    }

    const rawMechanism = config.has("kafka.sasl.mechanism")
        ? config
              .get<string | null>("kafka.sasl.mechanism")
              ?.trim()
              .toLowerCase()
        : null;
    const mechanism = rawMechanism || "scram-sha-256";

    switch (mechanism) {
        case "plain":
            return { mechanism: "plain", username, password };
        case "scram-sha-256":
            return { mechanism: "scram-sha-256", username, password };
        case "scram-sha-512":
            return { mechanism: "scram-sha-512", username, password };
        default:
            throw new Error(`Unsupported Kafka SASL mechanism: ${mechanism}`);
    }
}

export class KafkaProducerBroker implements MessageProducerBroker {
    private producer: Producer;

    constructor(clientId: string, brokers: string[]) {
        let kafkaConfig: KafkaConfig = {
            clientId,
            brokers,
        };

        if (process.env.NODE_ENV === "production") {
            kafkaConfig = {
                ...kafkaConfig,
                ssl: resolveKafkaSsl(),
                connectionTimeout: 45000,
                sasl: resolveKafkaSasl(),
            };
        }
        const kafka = new Kafka(kafkaConfig);
        this.producer = kafka.producer();
    }

    async connect() {
        await this.producer.connect();
    }

    async disconnect() {
        if (this.producer) {
            await this.producer.disconnect();
        }
    }

    /**
     * Publish a JSON string message to a Kafka topic.
     * @param topic topic name
     * @param message serialized message payload
     */
    async sendMessage(topic: string, message: string) {
        try {
            await this.producer.send({
                topic,
                messages: [{ value: message }],
            });
        } catch (error) {
            logger.error("Failed to send message to Kafka", {
                topic,
                error,
            });
        }
    }
}

export type { MessageProducerBroker };
