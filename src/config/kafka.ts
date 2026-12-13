import config from "config";
import { Kafka, KafkaConfig, Producer } from "kafkajs";
import { MessageProducerBroker } from "../common/types/broker";
import logger from "./logger";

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
                ssl: true,
                connectionTimeout: 45000,
                sasl: {
                    mechanism: "plain",
                    username: config.get("kafka.sasl.username"),
                    password: config.get("kafka.sasl.password"),
                },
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
